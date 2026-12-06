const $=id=>document.getElementById(id);
const money=n=>"₹"+(Number(n)||0).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
const fmt=n=>(Number(n)||0).toLocaleString("en-IN",{maximumFractionDigits:2});
const latexQty=n=>{const kg=Number(n)||0;const barrels=kg/200;return kg>=200?`${fmt(barrels)} ${barrels===1?"barrel":"barrels"} (${fmt(kg)} kg)`:`${fmt(kg)} kg`;};
const todayISO=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
let logsCache=[], backupTimer=null;
const defaultPrices={"RSS 4":0,"RSS 5":0,"ISNR 20":0,"Latex 60%":0};
function toast(t){const el=$("toast");el.textContent=t;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2300)}
function dateLabel(s){if(!s)return "";return new Date(s+"T12:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}
function navigate(page){
 document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+page));
 document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active",t.dataset.page===page));
 if(page==="dashboard")renderDashboard();if(page==="history")renderHistory();if(page==="labour")renderLabour();if(page==="prices")renderPrices();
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
 const pricesSetting=await DB.getSetting("prices"),latexRate=Number(pricesSetting?.value?.["Latex 60%"]||0);
 const valueOf=x=>(Number(x.latexKg)||0)*(Number(x.rate)>0?Number(x.rate):latexRate);
 const todayValue=t.reduce((a,x)=>a+valueOf(x),0),totalValue=logsCache.reduce((a,x)=>a+valueOf(x),0);
 $("todayTrees").textContent=fmt(sum(t,"trees"));$("todayLatex").textContent=latexQty(sum(t,"latexKg"));
 $("monthDays").textContent=m.length;$("monthTrees").textContent=fmt(sum(m,"trees"));$("monthLatex").textContent=latexQty(sum(m,"latexKg"));
 $("monthAverage").textContent=latexQty(m.length?sum(m,"latexKg")/m.length:0);
 $("todayStockValue").textContent=money(todayValue);$("totalStockValue").textContent=money(totalValue);
 $("todayDate").textContent=dateLabel(today);$("monthLabel").textContent=new Date().toLocaleDateString("en-IN",{month:"long",year:"numeric"});
 $("latestEntry").innerHTML=logsCache.length?entryHTML(logsCache[0],false):"No tapping records yet. Add your first daily log.";
}
function entryHTML(x,actions=true){
 const payment=(Number(x.rate)>0)?`<br>Sale value ${money(x.latexKg*x.rate)} · received ${money(x.paid||0)} · balance ${money(Math.max(0,x.latexKg*x.rate-(x.paid||0)))}`:"";
 return `<div class="entry-top"><div><div class="entry-date">${dateLabel(x.date)}</div><div class="entry-meta">${fmt(x.trees)} trees · ${latexQty(x.latexKg)} latex${x.weather?" · "+escapeHTML(x.weather):""}${payment}${x.notes?"<br>"+escapeHTML(x.notes):""}</div></div><strong>${latexQty(x.latexKg)}</strong></div>${actions?`<div class="entry-actions"><button class="link-btn" data-edit="${x.id}">Edit</button><button class="link-btn delete-btn" data-delete="${x.id}">Delete</button></div>`:""}`;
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
 scheduleBackup();await renderDashboard();
}
function calcStock(){$("stockValue").textContent=money((Number($("calcQty").value)||0)*(Number($("calcPrice").value)||0));}
async function updateBackupInfo(){
 const last=await DB.getSetting("lastDriveBackup");$("lastBackup").textContent=last?.value?new Date(last.value).toLocaleString():"Not backed up";
 const saved=logsCache.reduce((a,x)=>Math.max(a,Date.parse(x.updatedAt||x.createdAt||0)||0),0);
 $("lastSaved").textContent=saved?new Date(saved).toLocaleString():"No records yet";
}

function mondayISO(){const d=new Date();const day=(d.getDay()+6)%7;d.setDate(d.getDate()-day);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function updateLabourSalary(){const days=Number($("labourDays").value)||0;const rate=Number($("labourDailySalary").value)||0;$("labourTotalSalary").value=(days*rate).toFixed(2);}
function clearLabourForm(){$("labourForm").reset();$("labourId").value="";$("labourWeek").value=mondayISO();$("labourTotalSalary").value="0.00";$("labourMessage").textContent="";}
async function renderLabour(){const rows=await DB.allLabour();rows.sort((a,b)=>b.week.localeCompare(a.week)||a.name.localeCompare(b.name));$("labourList").innerHTML=rows.length?rows.map(x=>{const details=Number.isFinite(Number(x.days))&&x.dailySalary!==undefined?`${fmt(x.days)} days × ${money(x.dailySalary)} per day<br><strong>Total salary: ${money(x.salary)}</strong>`:`Legacy record: ${fmt(x.trees)} trees tapped<br>Recorded weekly salary: ${money(x.salary)}`;return `<article class="entry-card"><div class="entry-top"><div><div class="entry-date">Week of ${dateLabel(x.week)}</div><div class="entry-meta"><strong>${escapeHTML(x.name)}</strong><br>${details}</div></div></div><div class="entry-actions"><button class="link-btn" data-labour-edit="${x.id}">Edit</button><button class="link-btn delete-btn" data-labour-delete="${x.id}">Delete</button></div></article>`;}).join(""):'<div class="empty-card">No labour records yet. Add the first weekly record.</div>'; }
async function createEstateWorkbookBlob(){
 if(!window.XLSX)throw new Error("Excel support has not loaded. Check your internet connection and reload the app.");
 const data=await DB.exportAll();
 const priceSetting=(data.settings||[]).find(x=>x.key==="prices"),boardLatexRate=Number(priceSetting?.value?.["Latex 60%"]||0);
 const rows=[["Record type","Date / week starting","Labour name","Trees tapped","Days worked","Latex collected (kg)","Weather","Rate per kg (₹)","Sale value (₹)","Estimated stock value (₹)","Amount received (₹)","Balance due (₹)","Payment method","Daily salary (₹)","Total labour salary (₹)","Notes"]];
 data.logs.sort((a,b)=>a.date.localeCompare(b.date)).forEach(x=>rows.push(["Daily tapping",x.date,"",x.trees,"",x.latexKg,x.weather||"",x.rate||0,(Number(x.rate)||0)*(Number(x.latexKg)||0),(Number(x.latexKg)||0)*(Number(x.rate)>0?Number(x.rate):boardLatexRate),x.paid||0,Math.max(0,(Number(x.rate)||0)*(Number(x.latexKg)||0)-(Number(x.paid)||0)),x.paymentMethod||"","","",x.notes||""]));
 (data.labour||[]).sort((a,b)=>a.week.localeCompare(b.week)||a.name.localeCompare(b.name)).forEach(x=>rows.push(["Weekly labour",x.week,x.name,"",x.days??"","","","","","","","","",x.dailySalary??"",x.salary,""]));
 const ws=XLSX.utils.aoa_to_sheet(rows);ws["!cols"]=[{wch:18},{wch:18},{wch:22},{wch:14},{wch:14},{wch:22},{wch:14},{wch:18},{wch:18},{wch:24},{wch:20},{wch:18},{wch:18},{wch:18},{wch:24},{wch:36}];
 const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"Farm Records");
 return XLSX.write(wb,{bookType:"xlsx",type:"array"});
}
window.createEstateWorkbookBlob=createEstateWorkbookBlob;

async function init(){
 $("todayLabel").textContent=new Date().toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"});
 $("logDate").value=todayISO();await refreshLogs();await renderDashboard();await renderPrices();await renderHistory();await renderLabour();await updateBackupInfo();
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
 clearLabourForm();
 $("labourDays").addEventListener("input",updateLabourSalary);$("labourDailySalary").addEventListener("input",updateLabourSalary);
 $("labourForm").addEventListener("submit",async e=>{e.preventDefault();const id=$("labourId").value||crypto.randomUUID();const old=await DB.getLabour(id);const days=Number($("labourDays").value),dailySalary=Number($("labourDailySalary").value),salary=Number((days*dailySalary).toFixed(2));const item={id,week:$("labourWeek").value,name:$("labourName").value.trim(),days,dailySalary,salary,createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};await DB.putLabour(item);$("labourMessage").textContent="Saved on this iPhone.";toast("Labour record saved");clearLabourForm();await renderLabour();scheduleBackup();});
 $("clearLabour").addEventListener("click",clearLabourForm);
 $("labourList").addEventListener("click",async e=>{const edit=e.target.closest("[data-labour-edit]"),del=e.target.closest("[data-labour-delete]");if(edit){const x=await DB.getLabour(edit.dataset.labourEdit);if(x){$("labourId").value=x.id;$("labourWeek").value=x.week;$("labourName").value=x.name;$("labourDays").value=x.days??"";$("labourDailySalary").value=x.dailySalary??"";updateLabourSalary();window.scrollTo({top:0,behavior:"smooth"});}}if(del&&confirm("Delete this weekly labour record?")){await DB.deleteLabour(del.dataset.labourDelete);await renderLabour();scheduleBackup();toast("Labour record deleted");}});
 $("exportExcel").addEventListener("click",async()=>{try{const bytes=await createEstateWorkbookBlob();const blob=new Blob([bytes],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="MILLIL_ESTATE.xlsx";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("Excel file exported");}catch(err){alert(err.message);}});
 $("historyMonth").addEventListener("change",renderHistory);$("clearFilter").addEventListener("click",()=>{$("historyMonth").value="";renderHistory();});
 $("historyList").addEventListener("click",async e=>{
  const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");
  if(edit){const x=await DB.getLog(edit.dataset.edit);if(x)loadForm(x);}
  if(del&&confirm("Delete this daily log? This cannot be undone unless you have a backup.")){await DB.deleteLog(del.dataset.delete);await afterSave();await updateBackupInfo();toast("Record deleted");}
 });
 $("priceList").addEventListener("change",savePrices);
 $("calcMaterial").addEventListener("change",async()=>{const p=await DB.getSetting("prices");$("calcPrice").value=p?.value?.[$("calcMaterial").value]||"";calcStock();});
 $("calcQty").addEventListener("input",calcStock);$("calcPrice").addEventListener("input",calcStock);
 $("connectDrive").addEventListener("click",()=>{
  const clientId=$("clientId").value.trim();
  $("backupMessage").textContent="Opening Google sign-in…";
  const connection=DriveBackup.connect(clientId);
  DB.putSetting("googleClientId",clientId).catch(e=>console.error(e));
  connection.then(async ok=>{if(ok){const stamp=await DriveBackup.upload();$("lastBackup").textContent=new Date(stamp).toLocaleString();toast("Google Drive backup complete");}}).catch(e=>{$("backupMessage").textContent=e.message;});
 });
 const storedClient=await DB.getSetting("googleClientId");if(storedClient?.value)$("clientId").value=storedClient.value;
 $("backupNow").addEventListener("click",async()=>{try{const stamp=await DriveBackup.upload();$("lastBackup").textContent=new Date(stamp).toLocaleString();DriveBackup.setMessage("Backup uploaded successfully.");toast("Backup complete");}catch(e){DriveBackup.setMessage(e.message);}});
 $("exportBackup").addEventListener("click",async()=>{
  const data=await DB.exportAll(),blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="millil-estate-recovery-"+todayISO()+".json";a.click();URL.revokeObjectURL(url);toast("Backup file exported");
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
