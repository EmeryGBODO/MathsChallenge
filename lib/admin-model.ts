import {QUESTIONS,BY_ID,RUBRIC_INFO,RUBRICS,PROFILES,rubric,questionPoints,shuffle,type ProfileId,type Question,type Rubric,type Level} from './model.ts';

export const PLAYERS=['4e','2c'] as const;
export type Player=ProfileId;
export type Turn={id:string;player:Player;questionId:string;points:number|null;shared?:boolean;buzzer?:Player;failed?:Player};
export type MatchStatus='draft'|'running'|'completed';
export type Match={id:string;name:string;players:Record<Player,string>;createdAt:number;startedAt:number|null;finishedAt:number|null;status:MatchStatus;turns:Turn[];discardedQuestionIds?:string[]};
export type Pin={salt:string;hash:string};
export type AdminData={version:1;pin:Pin|null;matches:Match[]};
export const emptyAdmin=():AdminData=>({version:1,pin:null,matches:[]});
export const turnQuestion=(t:Turn)=>BY_ID.get(t.questionId)!;
export const turnRubric=(t:Turn)=>rubric(turnQuestion(t));
export const turnMax=(t:Turn)=>questionPoints(turnQuestion(t));
export const turnTime=(t:Turn)=>RUBRIC_INFO[turnRubric(t)].time;
export const matchStatusLabel:Record<MatchStatus,string>={draft:'Prêt à jouer',running:'En cours',completed:'Terminé'};
const levels=['F','M','D'] as const;
const desiredCG:Record<Level,number>={F:5,M:3,D:2};
const id=()=>crypto.randomUUID();
export function usedQuestions(matches:Match[],exclude?:string):Set<string>{return new Set(matches.filter(m=>m.id!==exclude).flatMap(m=>m.turns.map(t=>t.questionId)))}
function pick(pool:Question[],count:number,used:Set<string>,current:Set<string>):Question[]{
 const available=pool.filter(q=>!current.has(q.id));
 const chosen=[...shuffle(available.filter(q=>!used.has(q.id))),...shuffle(available.filter(q=>used.has(q.id)))].slice(0,count);
 if(chosen.length!==count)throw new Error('Banque de questions insuffisante.');
 chosen.forEach(q=>current.add(q.id));return chosen;
}
export function createMatch(name:string,players:Record<Player,string>,matches:Match[],avoidRepeat=true,first:Player|'random'='random'):Match{
 const used=avoidRepeat?usedQuestions(matches):new Set<string>(),current=new Set<string>();
 const selections:Record<Player,Question[]>={'4e':[],'2c':[]};
 for(const p of PLAYERS){
  for(const l of levels)selections[p].push(...pick(QUESTIONS.filter(q=>q.bank===p&&q.level===l),RUBRIC_INFO[l].count,used,current));

 }
 const turns:Turn[]=[];
 const starter=first==='random'?PLAYERS[Math.floor(Math.random()*2)]:first;
 for(let i=0;i<23;i++){const lead=i>=10&&i<19?otherPlayer(starter):starter;for(const p of [lead,otherPlayer(lead)])turns.push({id:id(),player:p,questionId:selections[p][i].id,points:null});}
 for(const l of levels)for(const q of pick(QUESTIONS.filter(q=>q.bank==='cg'&&q.level===l),desiredCG[l],used,current))turns.push({id:id(),player:starter,questionId:q.id,points:null,shared:true});
 return {id:id(),name:name.trim()||'Maths Challenge',players:{'4e':players['4e'].trim()||PROFILES['4e'].label,'2c':players['2c'].trim()||PROFILES['2c'].label},createdAt:Date.now(),startedAt:null,finishedAt:null,status:'draft',turns};
}
export const canReplaceQuestion=(m:Match,t:Turn)=> (m.status==='draft'||m.status==='running')&&t.points===null;
export function replacementPool(m:Match,turn:Turn,matches:Match[]):Question[]{
 if(!canReplaceQuestion(m,turn))return [];
 const original=turnQuestion(turn),other=new Set([...m.turns.map(t=>t.questionId),...(m.discardedQuestionIds??[])]),used=usedQuestions(matches,m.id);
 return QUESTIONS.filter(q=>q.bank===original.bank&&q.level===original.level&&!other.has(q.id)).sort((a,b)=>Number(b.chapter===original.chapter)-Number(a.chapter===original.chapter)||Number(used.has(a.id))-Number(used.has(b.id))||a.number-b.number);
}
export function replaceQuestion(m:Match,turnId:string,questionId:string):Match{
 const t=m.turns.find(t=>t.id===turnId);
 if(!t||!canReplaceQuestion(m,t)||!replacementPool(m,t,[]).some(v=>v.id===questionId))return m;
 const {buzzer,failed,...rest}=t;
 const result:Match={...m,turns:m.turns.map(v=>v.id===turnId?{...rest,questionId}:v)};
 if(m.status==='running')result.discardedQuestionIds=[...(m.discardedQuestionIds??[]),t.questionId];
 return result;
}
export function startMatch(m:Match,now=Date.now()):Match{return m.status==='draft'?{...m,status:'running',startedAt:now}:m}
export const otherPlayer=(p:Player):Player=>p==='4e'?'2c':'4e';
export function buzz(m:Match,id:string,p:Player):Match{return {...m,turns:m.turns.map(t=>m.status==='running'&&t.id===id&&t.shared&&t.points===null&&!t.buzzer?{...t,buzzer:p}:t)}}
export function answerBuzz(m:Match,id:string,correct:boolean):Match{return {...m,turns:m.turns.map(t=>{if(m.status!=='running'||t.id!==id||!t.shared||!t.buzzer||t.points!==null)return t;return correct?{...t,player:t.buzzer,points:10}:t.failed?{...t,points:0}:{...t,failed:t.buzzer,buzzer:otherPlayer(t.buzzer)}})}}
export function gradeTurn(m:Match,turnId:string,points:number|null):Match{
 const t=m.turns.find(t=>t.id===turnId);
 if(m.status!=='running'||!t||points!==null&&(!Number.isInteger(points)||points<0||points>turnMax(t)))return m;
 if(t.shared&&points!==null&&points!==0)return m;
 return {...m,turns:m.turns.map(v=>v.id===turnId?{...v,points,...(v.shared&&points===null?{buzzer:undefined,failed:undefined}:{})}:v)};
}
export const gradedCount=(m:Match)=>m.turns.filter(t=>t.points!==null).length;
export function finishMatch(m:Match,now=Date.now()):Match{return m.status==='running'&&gradedCount(m)===m.turns.length?{...m,status:'completed',finishedAt:now}:m}
export function reopenMatch(m:Match):Match{return m.status==='completed'?{...m,status:'running',finishedAt:null}:m}
export function playerScore(m:Match,p:Player){
 const scores:Record<Rubric,number>={F:0,M:0,D:0,cg:0};let total=0,answered=0;
 for(const t of m.turns)if(t.player===p&&t.points!==null&&(!t.shared||t.points>0)){scores[turnRubric(t)]+=t.points;total+=t.points;answered++}
 return {scores,total,answered};
}
export function winner(m:Match):Player|'tie'|null{
 if(m.status!=='completed')return null;
 const a=playerScore(m,'4e').total,b=playerScore(m,'2c').total;
 return a===b?'tie':a>b?'4e':'2c';
}
export function validMatch(x:unknown):x is Match{
 if(!x||typeof x!=='object')return false;
 const m=x as Match;
 if(typeof m.id!=='string'||!m.id||typeof m.name!=='string'||!m.name||!m.players||!PLAYERS.every(p=>typeof m.players[p]==='string'&&m.players[p].trim())||!Number.isFinite(m.createdAt)||!['draft','running','completed'].includes(m.status)||!Array.isArray(m.turns)||![56,66].includes(m.turns.length))return false;
 if(m.status==='draft'&&(m.startedAt!==null||m.finishedAt!==null)||m.status==='running'&&(!Number.isFinite(m.startedAt)||m.finishedAt!==null)||m.status==='completed'&&(!Number.isFinite(m.startedAt)||!Number.isFinite(m.finishedAt)))return false;
 if(new Set(m.turns.map(t=>t?.id)).size!==m.turns.length||new Set(m.turns.map(t=>t?.questionId)).size!==m.turns.length)return false;
 if(m.discardedQuestionIds!==undefined){const current=new Set(m.turns.map(t=>t?.questionId));if(!Array.isArray(m.discardedQuestionIds)||new Set(m.discardedQuestionIds).size!==m.discardedQuestionIds.length||m.discardedQuestionIds.some(id=>typeof id!=='string'||!BY_ID.has(id)||current.has(id)))return false;}
 const legacy=m.turns.length===66;const starter=m.turns[0]?.player;
 for(const [i,t] of m.turns.entries()){
  if(!t||typeof t.id!=='string'||!PLAYERS.includes(t.player))return false;
  if(legacy?t.shared||t.player!==PLAYERS[i%2]:i<46?t.shared||t.player!==((i%2===0)===(i<20||i>=38)?starter:otherPlayer(starter)):!t.shared)return false;
  if(t.shared&&(t.points!==null&&t.points!==0&&t.points!==10||t.buzzer!==undefined&&!PLAYERS.includes(t.buzzer)||t.failed!==undefined&&(!PLAYERS.includes(t.failed)||t.buzzer!==otherPlayer(t.failed))||t.points===10&&t.player!==t.buzzer))return false;
  const q=BY_ID.get(t.questionId);if(!q||q.bank!==t.player&&q.bank!=='cg')return false;
  const index=Math.floor(i/2),expected=index<10?'F':index<19?'M':index<23?'D':'cg';if(rubric(q)!==expected)return false;
  if(t.points!==null&&(!Number.isInteger(t.points)||t.points<0||t.points>questionPoints(q)))return false;
  if(m.status==='draft'&&t.points!==null||m.status==='completed'&&t.points===null)return false;
 }
 if(!legacy)return levels.every(l=>m.turns.filter(t=>t.shared&&turnQuestion(t).level===l).length===desiredCG[l]);
 return PLAYERS.every(p=>levels.every(l=>m.turns.filter(t=>t.player===p&&turnQuestion(t).bank==='cg'&&turnQuestion(t).level===l).length===desiredCG[l])&&RUBRICS.every(r=>m.turns.filter(t=>t.player===p&&turnRubric(t)===r).length===RUBRIC_INFO[r].count));
}
export function isAdminData(x:unknown):x is AdminData{
 if(!x||typeof x!=='object')return false;const a=x as AdminData;
 return a.version===1&&(a.pin===null||!!a.pin&&typeof a.pin.salt==='string'&&/^[0-9a-f]{32}$/.test(a.pin.salt)&&typeof a.pin.hash==='string'&&/^[0-9a-f]{64}$/.test(a.pin.hash))&&Array.isArray(a.matches)&&a.matches.every(validMatch)&&new Set(a.matches.map(m=>m.id)).size===a.matches.length;
}

export function deleteMatches(data:AdminData,ids:readonly string[]):AdminData{const selected=new Set(ids);return {...data,matches:data.matches.filter(m=>!selected.has(m.id))}}
