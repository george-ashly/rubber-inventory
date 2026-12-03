const $=id=>document.getElementById(id);
const money=n=>"₹"+(Number(n)||0).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
const fmt=n=>(Number(n)||0).toLocaleString("en-IN",{maximumFractionDigits:2});
const todayISO=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
let logsCache=[], backupTimer=null;
const defaultPrices={"RSS 4":0,"RSS 5":0,"ISNR 20":0,"Latex 60%":0};
function toast(t){const el=$("toast");el.textContent=t;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2300)}
function dateLabel(s){if(!s)return "";return new Date(s+"T12:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}
function navigate(page){
 document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+page));
 document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active",t.dataset.page===page));
 if(page==="dashboard")renderDashboard();if(page==="history")renderHistory();if(page==="prices")renderPrices();
 window.scrollTo({top:0,behavior:"smooth"});
}
async function refreshLogs(){logsCache=await DB.allLogs();logsCache.sort((a,b)=>b.date.localeCompare(a.date));}
async function scheduleBackup(){
 clearTimeout(backupTimer);
 backupTimer=setTimeout(async()=>{
  if(!DriveBackup.valid())return;
  try{const t=await DriveBackup.upload();$("lastBackup").textContent=new Date(t).toLocaleString();}
  catch(e){$("backupMessage").textContent=e.message;}
 },1200);
}
async function afterSave(){await refreshLogs();await renderDashboard();await renderHistory();await scheduleBackup();}
function setPaymentCalc(){
 const total=(Number($("latex").value)||0)*(Number($("rate").value)||0),paid=Number($("paid").value)||0;
 $("paymentTotal").textContent=money(total);$("balanceDue").textContent=money(Math.max(0,total-paid));
}
function clearForm(){
 $("logForm").reset();$("entryId").value="";$("logDate").value=todayISO();$("logHeading").textContent="Daily log";$("formMessage").textContent="";setPaymentCalc();
}
function loadForm(x){
 $("entryId").value=x.id;$("logDate").value=x.date;$("trees").value=x.trees;$("latex").value=x.latexKg;
 $("weather").value=x.weather||"";$("rate").value=x.rate??"";$("paid").value=x.paid??"";$("paymentMethod").value=x.paymentMethod||"";$("notes").value=x.notes||"";
 $("logHeading").textContent="Edit daily log";setPaymentCalc();navigate("log");
}
async function renderDashboard(){
 await refreshLogs();const today=todayISO(),month=today.slice(0,7);
 const t=logsCache.filter(x=>x.date===today),m=logsCache.filter(x=>x.date.startsWith(month));
 const sum=(arr,k)=>arr.reduce((a,x)=>a+(Number(x[k])||0),0);
 $("todayTrees").textContent=fmt(sum(t,"trees"));$("todayLatex").textContent=fmt(sum(t,"latexKg"));
 $("monthDays").textContent=m.length;$("monthTrees").textContent=fmt(sum(m,"trees"));$("monthLatex").textContent=fmt(sum(m,"latexKg"));
 $("monthAverage").textContent=fmt(m.length?sum(m,"latexKg")/m.length:0);
 $("todayDate").textContent=dateLabel(today);$("monthLabel").textContent=new Date().toLocaleDateString("en-IN",{month:"long",year:"numeric"});
 $("latestEntry").innerHTML=logsCache.length?entryHTML(logsCache[0],false):"No tapping records yet. Add your first daily log.";
}
function entryHTML(x,actions=true){
 const payment=(Number(x.rate)>0)?`<br>Sale value ${money(x.latexKg*x.rate)} · received ${money(x.paid||0)} · balance ${money(Math.max(0,x.latexKg*x.rate-(x.paid||0)))}`:"";
 return `<div class="entry-top"><div><div class="entry-date">${dateLabel(x.date)}</div><div class="entry-meta">${fmt(x.trees)} trees · ${fmt(x.latexKg)} kg latex${x.weather?" · "+escapeHTML(x.weather):""}${payment}${x.notes?"<br>"+escapeHTML(x.notes):""}</div></div><strong>${fmt(x.latexKg)} kg</strong></div>${actions?`<div class="entry-actions"><button class="link-btn" data-edit="${x.id}">Edit</button><button class="link-btn delete-btn" data-delete="${x.id}">Delete</button></div>`:""}`;
}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function renderHistory(){
 await refreshLogs();const filter=$("historyMonth").value;
 const list=logsCache.filter(x=>!filter||x.date.startsWith(filter));
 $("historyList").innerHTML=list.length?list.map(x=>`<article class="entry-card">${entryHTML(x)}</article>`).join(""):'<div class="empty-card">No records for this period yet.</div>';
}
async function renderPrices(){
 const p=await DB.getSetting("prices"),prices={...defaultPrices,...(p?.value||{})};
 $("priceList").innerHTML=Object.entries(prices).map(([name,value])=>`<div class="price-row"><div><strong>${name}</strong><span>Indicative rate (₹ / kg)</span></div><input type="number" min="0" step="0.01" inputmode="decimal" data-price="${name}" value="${value||""}" placeholder="Enter price"></div>`).join("");
 $("calcPrice").value=prices[$("calcMaterial").value]||"";calcStock();
}
async function savePrices(){
 const obj={};document.querySelectorAll("[data-price]").forEach(el=>obj[el.dataset.price]=Number(el.value)||0);
 await DB.putSetting("prices",obj);if($("calcPrice")){$("calcPrice").value=obj[$("calcMaterial").value]||"";calcStock();}
 scheduleBackup();
}
function calcStock(){$("stockValue").textContent=money((Number($("calcQty").value)||0)*(Number($("calcPrice").value)||0));}
async function updateBackupInfo(){
 const last=await DB.getSetting("lastDriveBackup");$("lastBackup").textContent=last?.value?new Date(last.value).toLocaleString():"Not backed up";
 const saved=logsCache.reduce((a,x)=>Math.max(a,Date.parse(x.updatedAt||x.createdAt||0)||0),0);
 $("lastSaved").textContent=saved?new Date(saved).toLocaleString():"No records yet";
}
async function init(){
 $("todayLabel").textContent=new Date().toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"});
 $("logDate").value=todayISO();await refreshLogs();await renderDashboard();await renderPrices();await renderHistory();await updateBackupInfo();
 document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.page)));
 document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.go)));
 $("latex").addEventListener("input",setPaymentCalc);$("rate").addEventListener("input",setPaymentCalc);$("paid").addEventListener("input",setPaymentCalc);
 $("logForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const id=$("entryId").value||crypto.randomUUID(),old=await DB.getLog(id);
  const log={id,date:$("logDate").value,trees:Number($("trees").value),latexKg:Number($("latex").value),weather:$("weather").value,rate:Number($("rate").value)||0,paid:Number($("paid").value)||0,paymentMethod:$("paymentMethod").value,notes:$("notes").value.trim(),createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
  if(log.paid>log.rate*log.latexKg&&log.rate>0){if(!confirm("Amount received is greater than the calculated latex value. Save anyway?"))return;}
  await DB.putLog(log);$("formMessage").textContent="Saved on this iPhone.";toast("Daily log saved");clearForm();await afterSave();await updateBackupInfo();navigate("dashboard");
 });
 $("clearForm").addEventListener("click",clearForm);
 $("historyMonth").addEventListener("change",renderHistory);$("clearFilter").addEventListener("click",()=>{$("historyMonth").value="";renderHistory();});
 $("historyList").addEventListener("click",async e=>{
  const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");
  if(edit){const x=await DB.getLog(edit.dataset.edit);if(x)loadForm(x);}
  if(del&&confirm("Delete this daily log? This cannot be undone unless you have a backup.")){await DB.deleteLog(del.dataset.delete);await afterSave();await updateBackupInfo();toast("Record deleted");}
 });
 $("priceList").addEventListener("change",savePrices);
 $("calcMaterial").addEventListener("change",async()=>{const p=await DB.getSetting("prices");$("calcPrice").value=p?.value?.[$("calcMaterial").value]||"";calcStock();});
 $("calcQty").addEventListener("input",calcStock);$("calcPrice").addEventListener("input",calcStock);
 $("connectDrive").addEventListener("click",async()=>{
  const clientId=$("clientId").value.trim();await DB.putSetting("googleClientId",clientId);
  $("backupMessage").textContent="Opening Google sign-in…";
  try{const ok=await DriveBackup.connect(clientId);if(ok){const stamp=await DriveBackup.upload();$("lastBackup").textContent=new Date(stamp).toLocaleString();toast("Google Drive backup complete");}}
  catch(e){$("backupMessage").textContent=e.message;}
 });
 const storedClient=await DB.getSetting("googleClientId");if(storedClient?.value)$("clientId").value=storedClient.value;
 $("backupNow").addEventListener("click",async()=>{try{const stamp=await DriveBackup.upload();$("lastBackup").textContent=new Date(stamp).toLocaleString();DriveBackup.setMessage("Backup uploaded successfully.");toast("Backup complete");}catch(e){DriveBackup.setMessage(e.message);}});
 $("exportBackup").addEventListener("click",async()=>{
  const data=await DB.exportAll(),blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="rubber-inventory-backup-"+todayISO()+".json";a.click();URL.revokeObjectURL(url);toast("Backup file exported");
 });
 $("importBackup").addEventListener("change",async e=>{
  const file=e.target.files[0];if(!file)return;
  try{const data=JSON.parse(await file.text());if(!confirm("Restore this backup? Existing records and settings on this iPhone will be replaced."))return;
   await DB.replaceAll(data);await refreshLogs();await renderDashboard();await renderHistory();await renderPrices();await updateBackupInfo();toast("Backup restored");
  }catch(err){alert("Could not restore backup: "+err.message);}finally{e.target.value="";}
 });
 window.addEventListener("online",()=>{if(DriveBackup.valid())scheduleBackup();});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden&&DriveBackup.valid())scheduleBackup();});
 if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});
}
document.addEventListener("DOMContentLoaded",()=>init().catch(e=>console.error(e)));
