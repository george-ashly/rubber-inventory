const DB_NAME="RubberInventoryLocal", DB_VERSION=1;
let dbPromise;
function openDB(){
 if(dbPromise)return dbPromise;
 dbPromise=new Promise((resolve,reject)=>{
  const req=indexedDB.open(DB_NAME,DB_VERSION);
  req.onupgradeneeded=()=>{
   const db=req.result;
   if(!db.objectStoreNames.contains("logs")){const s=db.createObjectStore("logs",{keyPath:"id"});s.createIndex("date","date",{unique:false});}
   if(!db.objectStoreNames.contains("settings"))db.createObjectStore("settings",{keyPath:"key"});
  };
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 });
 return dbPromise;
}
async function dbRequest(store,mode,operation){
 const db=await openDB();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(store,mode), s=tx.objectStore(store);let req;
  try{req=operation(s);}catch(e){reject(e);return;}
  tx.oncomplete=()=>resolve(req?req.result:undefined);
  tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
 });
}
const DB={
 allLogs:()=>dbRequest("logs","readonly",s=>s.getAll()),
 getLog:id=>dbRequest("logs","readonly",s=>s.get(id)),
 putLog:log=>dbRequest("logs","readwrite",s=>s.put(log)),
 deleteLog:id=>dbRequest("logs","readwrite",s=>s.delete(id)),
 getSetting:key=>dbRequest("settings","readonly",s=>s.get(key)),
 putSetting:(key,value)=>dbRequest("settings","readwrite",s=>s.put({key,value})),
 async exportAll(){
  const [logs,settings]=await Promise.all([this.allLogs(),dbRequest("settings","readonly",s=>s.getAll())]);
  return {app:"Rubber Inventory",version:1,exportedAt:new Date().toISOString(),logs,settings};
 },
 async replaceAll(data){
  if(!data||data.app!=="Rubber Inventory"||!Array.isArray(data.logs)||!Array.isArray(data.settings))throw new Error("This is not a valid Rubber Inventory backup.");
  const db=await openDB();
  await new Promise((resolve,reject)=>{
   const tx=db.transaction(["logs","settings"],"readwrite");
   tx.objectStore("logs").clear();tx.objectStore("settings").clear();
   data.logs.forEach(x=>tx.objectStore("logs").put(x));
   data.settings.forEach(x=>tx.objectStore("settings").put(x));
   tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  });
 }
};
