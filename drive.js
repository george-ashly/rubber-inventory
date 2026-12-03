/* Google Drive Excel backup using Google Identity Services. No client secret is stored here. */
const DriveBackup=(()=>{
 let accessToken=null,expiresAt=0,tokenClient=null,pendingResolve=null;
 const BACKUP_NAME="MILLIL_ESTATE.xlsx";
 const MIME="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
 function setStatus(text,connected=false){const s=document.getElementById("driveStatus"),d=document.getElementById("driveDot");if(s)s.textContent=text;if(d)d.classList.toggle("on",connected);}
 function setMessage(text){const el=document.getElementById("backupMessage");if(el)el.textContent=text;}
 function valid(){return !!accessToken&&Date.now()<expiresAt-60000;}
 function init(clientId){
  if(!window.google?.accounts?.oauth2)throw new Error("Google sign-in has not loaded yet. Check your internet connection and try again.");
  tokenClient=google.accounts.oauth2.initTokenClient({client_id:clientId,scope:"https://www.googleapis.com/auth/drive.file",callback:resp=>{
   if(resp.error){setStatus("Not connected");setMessage("Google authorisation failed: "+resp.error);pendingResolve?.(false);pendingResolve=null;return;}
   accessToken=resp.access_token;expiresAt=Date.now()+(Number(resp.expires_in)||3600)*1000;setStatus("Connected for this app session",true);setMessage("Google Drive connected. Uploading MILLIL ESTATE.xlsx…");pendingResolve?.(true);pendingResolve=null;
  },error_callback:()=>{setMessage("Google sign-in could not open. Allow pop-ups and try again.");pendingResolve?.(false);pendingResolve=null;}});
 }
 function connect(clientId){if(!clientId)return Promise.reject(new Error("Enter your Google OAuth Client ID first."));init(clientId);return new Promise(resolve=>{pendingResolve=resolve;tokenClient.requestAccessToken({prompt:"consent"});});}
 async function api(url,options={}){if(!valid())throw new Error("Google Drive authorisation expired. Tap Connect Google Drive again.");const res=await fetch(url,{...options,headers:{...(options.headers||{}),Authorization:"Bearer "+accessToken}});if(!res.ok){const body=await res.text();if(res.status===401){accessToken=null;expiresAt=0;setStatus("Reconnect required");}throw new Error("Google Drive error ("+res.status+"): "+body.slice(0,180));}if(res.status===204)return null;return res.json();}
 async function findBackup(){const q=encodeURIComponent("name='"+BACKUP_NAME+"' and trashed=false");const r=await api("https://www.googleapis.com/drive/v3/files?q="+q+"&spaces=drive&fields=files(id,name,modifiedTime)&pageSize=10");return r.files?.[0]||null;}
 async function upload(){
  if(!valid())throw new Error("Connect Google Drive first. Google access needs to be renewed when its token expires.");
  if(typeof window.createEstateWorkbookBlob!=="function")throw new Error("Excel export is not ready. Reload the app and try again.");
  const bytes=await window.createEstateWorkbookBlob();const blob=new Blob([bytes],{type:MIME});const existing=await findBackup();let result;
  if(existing){result=await api("https://www.googleapis.com/upload/drive/v3/files/"+existing.id+"?uploadType=media",{method:"PATCH",headers:{"Content-Type":MIME},body:blob});result.id=existing.id;}
  else{const boundary="millil_estate_boundary_2026";const metadata={name:BACKUP_NAME,mimeType:MIME,description:"MILLIL ESTATE farm records workbook"};const prefix="--"+boundary+"\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n"+JSON.stringify(metadata)+"\r\n--"+boundary+"\r\nContent-Type: "+MIME+"\r\n\r\n";const suffix="\r\n--"+boundary+"--";const body=new Blob([prefix,blob,suffix],{type:"multipart/related; boundary="+boundary});result=await api("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime",{method:"POST",headers:{"Content-Type":"multipart/related; boundary="+boundary},body});}
  const stamp=new Date().toISOString();await DB.putSetting("lastDriveBackup",stamp);setMessage("MILLIL_ESTATE.xlsx uploaded successfully.");return stamp;
 }
 return {connect,upload,valid,setStatus,setMessage};
})();
