const DB_NAME="RubberInventoryLocal", DB_VERSION=2;
let dbPromise;
function openDB(){
 if(dbPromise)return dbPromise;
 dbPromise=new Promise((resolve,reject)=>{
  const req=indexedDB.open(DB_NAME,DB_VERSION);
  req.onupgradeneeded=()=>{
   const db=req.result;
   if(!db.objectStoreNames.contains("logs")){const s=db.createObjectStore("logs",{keyPath:"id"});s.createIndex("date","date",{unique:false});}
   if(!db.objectStoreNames.contains("settings"))db.createObjectStore("settings",{keyPath:"key"});
   if(!db.objectStoreNames.contains("labour")){const s=db.createObjectStore("labour",{keyPath:"id"});s.createIndex("week","week",{unique:false});}
  };
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 });return dbPromise;
}
async function dbRequest(store,mode,operation){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(store,mode),s=tx.objectStore(store);let req;try{req=operation(s);}catch(e){reject(e);return;}tx.oncomplete=()=>resolve(req?req.result:undefined);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}
const DB={
 allLogs:()=>dbRequest("logs","readonly",s=>s.getAll()),getLog:id=>dbRequest("logs","readonly",s=>s.get(id)),putLog:x=>dbRequest("logs","readwrite",s=>s.put(x)),deleteLog:id=>dbRequest("logs","readwrite",s=>s.delete(id)),
 allLabour:()=>dbRequest("labour","readonly",s=>s.getAll()),getLabour:id=>dbRequest("labour","readonly",s=>s.get(id)),putLabour:x=>dbRequest("labour","readwrite",s=>s.put(x)),deleteLabour:id=>dbRequest("labour","readwrite",s=>s.delete(id)),
 getSetting:key=>dbRequest("settings","readonly",s=>s.get(key)),putSetting:(key,value)=>dbRequest("settings","readwrite",s=>s.put({key,value})),
 async exportAll(){const [logs,settings,labour]=await Promise.all([this.allLogs(),dbRequest("settings","readonly",s=>s.getAll()),this.allLabour()]);return {app:"MILLIL ESTATE",version:2,exportedAt:new Date().toISOString(),logs,labour,settings};},
 async replaceAll(data){if(!data||!["MILLIL ESTATE","Rubber Inventory"].includes(data.app)||!Array.isArray(data.logs)||!Array.isArray(data.settings))throw new Error("This is not a valid MILLIL ESTATE backup.");const db=await openDB();await new Promise((resolve,reject)=>{const tx=db.transaction(["logs","settings","labour"],"readwrite");tx.objectStore("logs").clear();tx.objectStore("settings").clear();tx.objectStore("labour").clear();data.logs.forEach(x=>tx.objectStore("logs").put(x));(data.labour||[]).forEach(x=>tx.objectStore("labour").put(x));data.settings.forEach(x=>tx.objectStore("settings").put(x));tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}
};
