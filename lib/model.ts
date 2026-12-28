import raw from '../data/questions.json' with {type:'json'};
import rawChapters from '../data/chapters.json' with {type:'json'};
export type ProfileId='4e'|'2c';
export type Bank=ProfileId|'cg';
export type Level='F'|'M'|'D';
export type Rating='again'|'hesitant'|'mastered';
export type Question={id:string;bank:Bank;chapter:string;number:number;level:Level;question:string;answer:string;tip:string};
export type Chapter={id:string;bank:Bank;title:string;number:number;count:number};
export const QUESTIONS=raw as Question[];
export const CHAPTERS=(rawChapters as Chapter[]).map(c=>({...c,title:c.title.trim()}));
export const BY_ID=new Map(QUESTIONS.map(q=>[q.id,q]));
export const PROFILES:Record<ProfileId,{label:string;short:string;description:string}>={'4e':{label:'Quatrième',short:'4ᵉ',description:'Calcul, géométrie et raisonnement'},'2c':{label:'Seconde C',short:'2de C',description:'Fonctions, logique et géométrie'}};
export const LEVELS:Record<Level,string>={F:'Fondamentaux',M:'Maîtrise',D:'Défis'};
export const RUBRICS=['F','M','D','cg'] as const;
export type Rubric=typeof RUBRICS[number];
export const RUBRIC_INFO:Record<Rubric,{label:string;time:number;points:number;count:number;max:number}>={F:{label:'Fondamentaux',time:10,points:10,count:10,max:100},M:{label:'Maîtrise',time:20,points:20,count:9,max:180},D:{label:'Défis',time:30,points:30,count:4,max:120},cg:{label:'Culture générale',time:15,points:10,count:10,max:100}};
// Le challenge individuel inclut 15 secondes pour lire et saisir la réponse.
export const studentChallengeTime=(r:Rubric)=>RUBRIC_INFO[r].time+15;
export type RecordProgress={questionId:string;rating:Rating;attempts:number;correctAttempts:number;lastReviewed:number;nextReview:number};
export type Attempt={id:string;answer:string;correct:boolean;points:number;max:number;rubric:Rubric;manual?:boolean};
export type History={id:string;date:number;mode:'quiz'|'challenge';attempts:Attempt[]};
export type ReviewDraft={ids:string[];index:number;title:string;initialCount:number;repeatIds:string[];repeatsAdded:boolean;correct:number;ratings:number};
export type ProfileData={progress:Record<string,RecordProgress>;history:History[];days:Record<string,string[]>;xp:number;goal:number;lastChapter:string|null;draft:ReviewDraft|null};
export const emptyProfile=():ProfileData=>({progress:{},history:[],days:{},xp:0,goal:10,lastChapter:null,draft:null});
export type AppData={version:1;profiles:Record<ProfileId,ProfileData>;active:ProfileId|null;theme:'light'|'dark'};
export const emptyData=():AppData=>({version:1,profiles:{'4e':emptyProfile(),'2c':emptyProfile()},active:null,theme:'light'});
export const userQuestions=(profile:ProfileId)=>QUESTIONS.filter(q=>q.bank===profile||q.bank==='cg');
export const rubric=(q:Question):Rubric=>q.bank==='cg'?'cg':q.level;
export const questionPoints=(q:Question)=>RUBRIC_INFO[rubric(q)].points;
export function shuffle<T>(a:T[]):T[]{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b}
export function challengeQuestions(profile:ProfileId):Question[]{const math=QUESTIONS.filter(q=>q.bank===profile),cg=QUESTIONS.filter(q=>q.bank==='cg');return [...(['F','M','D'] as const).flatMap(l=>shuffle(math.filter(q=>q.level===l)).slice(0,RUBRIC_INFO[l].count)),...(['F','M','D'] as const).flatMap((l,i)=>shuffle(cg.filter(q=>q.level===l)).slice(0,[5,3,2][i]))]}
export function dayKey(timestamp=Date.now()):string{const d=new Date(timestamp);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function streak(p:ProfileData){const d=new Date();let n=0;if(!p.days[dayKey(d.getTime())]?.length)d.setDate(d.getDate()-1);while(p.days[dayKey(d.getTime())]?.length){n++;d.setDate(d.getDate()-1)}return n}
export function nextDate(r:Rating,now=Date.now()){const d=new Date(now);if(r==='again')return now;d.setDate(d.getDate()+(r==='hesitant'?1:3));return d.getTime()}
export function updateRating(p:ProfileData,id:string,r:Rating,now=Date.now()):ProfileData{const old=p.progress[id];const date=dayKey(now),today=p.days[date]||[];const firstToday=!today.includes(id);return {...p,progress:{...p.progress,[id]:{questionId:id,rating:r,attempts:(old?.attempts||0)+1,correctAttempts:(old?.correctAttempts||0)+(r==='mastered'?1:0),lastReviewed:now,nextReview:nextDate(r,now)}},days:{...p.days,[date]:firstToday?[...today,id]:today},xp:p.xp+(firstToday?10:0)}}
export function selectReview(questions:Question[],progress:ProfileData['progress'],limit=10):Question[]{const now=Date.now();const due=shuffle(questions).sort((a,b)=>{const rank=(q:Question)=>{const p=progress[q.id];return !p?1:p.nextReview<=now?0:2};return rank(a)-rank(b)});return due.slice(0,Math.min(limit,due.length))}
export function mastered(p:ProfileData,bank:Bank){return QUESTIONS.filter(q=>q.bank===bank&&p.progress[q.id]?.rating==='mastered').length}
export function needsReview(p:ProfileData,profile:ProfileId){return userQuestions(profile).filter(q=>{const x=p.progress[q.id];return x&&(x.rating!=='mastered'||x.nextReview<=Date.now())})}
export function normalize(s:string):string{return s.normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[−–—]/g,'-').replace(/[’‘]/g,"'").replace(/\s+/g,'').replace(/[.!?]+$/,'').replace(/[×·]/g,'*').trim()}
function numeric(s:string):number|null{const n=normalize(s).replace(/,/g,'.');if(/^[-+]?\d+(\.\d+)?$/.test(n))return Number(n);if(/^[-+]?\d+(\.\d+)?\/[-+]?\d+(\.\d+)?$/.test(n)){const[a,b]=n.split('/').map(Number);return b!==0?a/b:null}if(/^[-+]?\d+(\.\d+)?%$/.test(n))return Number(n.slice(0,-1))/100;return null}
export function isExact(answer:string,expected:string){if(!answer.trim())return false;const a=normalize(answer),b=normalize(expected);if(a===b)return true;const na=numeric(answer),nb=numeric(expected);return na!==null&&nb!==null&&Math.abs(na-nb)<1e-10}
export function totals(history:History){return history.attempts.reduce((s,a)=>({...s,[a.rubric]:s[a.rubric]+a.points,total:s.total+a.points}),{F:0,M:0,D:0,cg:0,total:0})}
export function isBackup(x:unknown):x is AppData{if(!x||typeof x!=='object')return false;const d=x as AppData;if(d.version!==1||!d.profiles||!(d.active===null||d.active==='4e'||d.active==='2c')||!['light','dark'].includes(d.theme))return false;for(const id of ['4e','2c'] as const){const p=d.profiles[id];if(!p||!p.progress||typeof p.progress!=='object'||!Array.isArray(p.history)||!p.days||!Number.isFinite(p.xp)||p.xp<0||!Number.isInteger(p.goal)||p.goal<5||p.goal>50)return false;const validId=(q:string)=>{const a=BY_ID.get(q);return a&&(a.bank===id||a.bank==='cg')};for(const [q,r] of Object.entries(p.progress)){if(!validId(q)||!r||r.questionId!==q||!['again','hesitant','mastered'].includes(r.rating)||![r.attempts,r.correctAttempts,r.lastReviewed,r.nextReview].every(Number.isFinite))return false;}for(const a of Object.values(p.days)){if(!Array.isArray(a)||!a.every(validId))return false}for(const h of p.history){if(!h||!Number.isFinite(h.date)||typeof h.id!=='string'||!['quiz','challenge'].includes(h.mode)||!Array.isArray(h.attempts)||h.attempts.length>33||!h.attempts.every(a=>a&&validId(a.id)&&typeof a.answer==='string'&&typeof a.correct==='boolean'&&RUBRICS.includes(a.rubric)&&Number.isFinite(a.points)&&Number.isFinite(a.max)&&a.max>=0&&a.points>=0&&a.points<=a.max))return false}if(p.lastChapter!==null&&(!CHAPTERS.some(c=>c.id===p.lastChapter&&(c.bank===id||c.bank==='cg'))))return false;if(p.draft&&(!Array.isArray(p.draft.ids)||p.draft.ids.length>20||!p.draft.ids.every(validId)||!Number.isInteger(p.draft.index)||p.draft.index<0||p.draft.index>=p.draft.ids.length||!Array.isArray(p.draft.repeatIds)||!p.draft.repeatIds.every(validId)||typeof p.draft.title!=='string'||!Number.isFinite(p.draft.ratings)||!Number.isFinite(p.draft.correct)))return false;}return true}
