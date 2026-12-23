import {emptyData,isBackup,type AppData} from './model';
const DB='maths-challenge-v1',STORE='app',KEY='state';
let opening:Promise<IDBDatabase>|null=null;
function connect(){if(!opening)opening=new Promise<IDBDatabase>((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE)};req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();opening=null};resolve(req.result)};req.onerror=()=>{opening=null;reject(req.error)};req.onblocked=()=>{opening=null;reject(new Error('Base locale bloquée'))}});return opening}
export async function readLocal(key:string):Promise<unknown>{const db=await connect();return new Promise((resolve,reject)=>{const req=db.transaction(STORE,'readonly').objectStore(STORE).get(key);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
export async function writeLocal(key:string,value:unknown){const db=await connect();return new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(value,key);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}
export async function loadState():Promise<AppData>{const d=await readLocal(KEY);return isBackup(d)?d:emptyData()}
export async function saveState(state:AppData){return writeLocal(KEY,state)}
export function saveFile(blob:Blob,name:string){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
export function downloadBackup(state:AppData){const d=new Date();const date=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');saveFile(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),'Maths-Challenge-Sauvegarde-'+date+'.json')}
