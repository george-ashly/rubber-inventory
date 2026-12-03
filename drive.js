/* Google Drive backup using Google Identity Services browser token flow.
   No client secret is stored in this app. Access tokens are held in memory only. */
const DriveBackup=(()=>{
 let accessToken=null, expiresAt=0, tokenClient=null, pendingResolve=null;
 const BACKUP_NAME="RubberInventoryBackup.json";
 function setStatus(text,connected=false){
  const s=document.getElementById("driveStatus"),d=document.getElementById("driveDot");
  if(s)s.textContent=text;if(d)d.classList.toggle("on",connected);
 }
 function setMessage(text){const el=document.getElementById("backupMessage");if(el)el.textContent=text;}
 function valid(){return !!accessToken && Date.now()<expiresAt-60000;}
 function init(clientId){
  if(!window.google?.accounts?.oauth2)throw new Error("Google sign-in has not loaded yet. Check your internet connection and try again.");
  tokenClient=google.accounts.oauth2.initTokenClient({
   client_id:clientId,
   scope:"https://www.googleapis.com/auth/drive.file",
   callback:resp=>{
    if(resp.error){setStatus("Not connected");setMessage("Google authorisation failed: "+resp.error);pendingResolve?.(false);pendingResolve=null;return;}
    accessToken=resp.access_token;expiresAt=Date.now()+(Number(resp.expires_in)||3600)*1000;
    setStatus("Connected for this app session",true);setMessage("Google Drive connected. A backup will be uploaded now.");
    pendingResolve?.(true);pendingResolve=null;
   },
   error_callback:err=>{setMessage("Google sign-in could not open. Allow pop-ups and try again.");pendingResolve?.(false);pendingResolve=null;}
  });
 }
 async function connect(clientId){
  if(!clientId)throw new Error("Enter your Google OAuth Client ID first.");
  init(clientId);
  return new Promise(resolve=>{
   pendingResolve=resolve;
   tokenClient.requestAccessToken({prompt:"consent"});
  });
 }
 async function api(url,options={}){
  if(!valid())throw new Error("Google Drive authorisation expired. Tap Connect Google Drive again.");
  const res=await fetch(url,{...options,headers:{...(options.headers||{}),Authorization:"Bearer "+accessToken}});
  if(!res.ok){const body=await res.text();if(res.status===401){accessToken=null;expiresAt=0;setStatus("Reconnect required");}throw new Error("Google Drive error ("+res.status+"): "+body.slice(0,180));}
  if(res.status===204)return null;
  return res.json();
 }
 async function findBackup(){
  const q=encodeURIComponent("name='"+BACKUP_NAME+"' and trashed=false");
  const result=await api("https://www.googleapis.com/drive/v3/files?q="+q+"&spaces=drive&fields=files(id,name,modifiedTime)&pageSize=10");
  return result.files?.[0]||null;
 }
 async function upload(){
  if(!valid())throw new Error("Connect Google Drive first. Google access needs to be renewed when its token expires.");
  const data=await DB.exportAll();
  data.backupCreatedAt=new Date().toISOString();
  const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
  const existing=await findBackup();
  let result;
  if(existing){
   result=await api("https://www.googleapis.com/upload/drive/v3/files/"+existing.id+"?uploadType=media",{method:"PATCH",headers:{"Content-Type":"application/json"},body:blob});
   result.id=existing.id;
  }else{
   const boundary="rubber_backup_boundary";
   const metadata={name:BACKUP_NAME,mimeType:"application/json",description:"Backup created by Rubber Inventory app"};
   const body="--"+boundary+"\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n"+JSON.stringify(metadata)+"\r\n--"+boundary+"\r\nContent-Type: application/json\r\n\r\n"+await blob.text()+"\r\n--"+boundary+"--";
   result=await api("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime",{method:"POST",headers:{"Content-Type":"multipart/related; boundary="+boundary},body});
  }
  const stamp=new Date().toISOString();
  await DB.putSetting("lastDriveBackup",stamp);
  return stamp;
 }
 return {connect,upload,valid,setStatus,setMessage};
})();
