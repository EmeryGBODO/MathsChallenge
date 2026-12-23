import {emptyAdmin,isAdminData,type AdminData,type Pin} from './admin-model';
import {readLocal,writeLocal} from './db';
const KEY='organizer-v1';
export async function loadAdmin():Promise<AdminData>{const s=await readLocal(KEY);if(s===undefined)return emptyAdmin();if(!isAdminData(s))throw new Error('Données organisateur illisibles.');return s}
export function saveAdmin(state:AdminData){return writeLocal(KEY,state)}
const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
async function digest(pin:string,salt:string){return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+':'+pin))))}
export async function createPin(pin:string):Promise<Pin>{if(!/^\d{4,8}$/.test(pin))throw new Error('Choisis un code de 4 à 8 chiffres.');const salt=hex(crypto.getRandomValues(new Uint8Array(16)));return {salt,hash:await digest(pin,salt)}}
export async function checkPin(pin:string,p:Pin){return await digest(pin,p.salt)===p.hash}
