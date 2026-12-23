import {jsPDF} from 'jspdf';
import {CHAPTERS,QUESTIONS,PROFILES,mastered,needsReview,streak,totals,dayKey,RUBRICS,RUBRIC_INFO,LEVELS,type ProfileId,type ProfileData} from './model.ts';
import {PLAYERS,playerScore,turnQuestion,turnMax,turnTime,turnRubric,winner,gradedCount,type Match} from './admin-model.ts';
export type FontData={regular:string;bold:string};
const INK='#14233C',MUTED='#5B6576',CORAL='#E64E49',LINE='#E3E7EE',PALE='#FFF0EE',GREEN='#268464';
const date=(n:number)=>new Intl.DateTimeFormat('fr-FR',{dateStyle:'long'}).format(n);
const percent=(n:number,max:number)=>max?new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1}).format(100*n/max):'0';
const filename=(name:string)=>name.normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,65)||'Maths-Challenge';

class Report{
 doc:jsPDF; width:number;height:number; margin=11;y=27; content:number; title:string;
 constructor(fonts:FontData,title:string,size:'a5'|'a4'='a5'){
  this.title=title;this.doc=new jsPDF({orientation:'portrait',unit:'mm',format:size,compress:true,putOnlyUsedFonts:true});
  this.doc.addFileToVFS('DejaVuSans.ttf',fonts.regular);this.doc.addFont('DejaVuSans.ttf','DejaVu','normal');
  this.doc.addFileToVFS('DejaVuSans-Bold.ttf',fonts.bold);this.doc.addFont('DejaVuSans-Bold.ttf','DejaVu','bold');
  this.width=this.doc.internal.pageSize.getWidth();this.height=this.doc.internal.pageSize.getHeight();this.content=this.width-2*this.margin;
  this.doc.setProperties({title,author:'Maths Challenge',creator:'Maths Challenge'});this.header();
 }
 font(size=10.5,bold=false,color=INK){this.doc.setFont('DejaVu',bold?'bold':'normal');this.doc.setFontSize(size);this.doc.setTextColor(color)}
 header(){this.doc.setFillColor(CORAL);this.doc.rect(0,0,this.width,4,'F');this.font(9.5,true);this.doc.text('MATHS CHALLENGE',this.margin,13);this.font(8,false,MUTED);this.doc.text(this.title,this.margin,18);this.doc.setDrawColor(LINE);this.doc.line(this.margin,21,this.width-this.margin,21);this.y=27}
 next(){this.doc.addPage();this.header()}
 ensure(h:number){if(this.y+h>this.height-15)this.next()}
 lines(text:string,width=this.content,size=10.5,bold=false){this.font(size,bold);return this.doc.splitTextToSize(text,width) as string[]}
 text(text:string,size=10.5,bold=false,color=INK,indent=0){
  const lines=this.lines(text,this.content-indent,size,bold),lh=size*.43;
  for(const l of lines){this.ensure(lh+1);this.font(size,bold,color);this.doc.text(l,this.margin+indent,this.y);this.y+=lh}this.y+=1.5;
 }
 h1(s:string){this.text(s,20,true);this.y+=1}
 section(s:string){this.ensure(18);this.y+=3;this.text(s,13,true);this.doc.setDrawColor(LINE);this.doc.line(this.margin,this.y-1,this.width-this.margin,this.y-1);this.y+=3}
 stat(label:string,value:string,detail?:string){this.ensure(detail?24:19);this.doc.setFillColor(PALE);this.doc.roundedRect(this.margin,this.y-4,this.content,detail?21:16,2,2,'F');this.font(9,true,MUTED);this.doc.text(label,this.margin+4,this.y+1);this.font(16,true,CORAL);this.doc.text(value,this.margin+4,this.y+9);if(detail){this.font(8,false,MUTED);this.doc.text(detail,this.margin+4,this.y+14)}this.y+=detail?24:19}
 bar(label:string,n:number,max:number,detail?:string,shade=CORAL){
  const lines=this.lines(label,this.content-26,10,true);const h=lines.length*4.3+11+(detail?4:0);this.ensure(h);
  this.font(10,true);this.doc.text(lines,this.margin,this.y,{lineHeightFactor:1.2});this.font(9,true,MUTED);this.doc.text(n+'/'+max,this.width-this.margin,this.y,{align:'right'});
  this.y+=lines.length*4.3;this.doc.setFillColor(LINE);this.doc.roundedRect(this.margin,this.y,this.content,2,1,1,'F');if(n>0){this.doc.setFillColor(shade);this.doc.roundedRect(this.margin,this.y,this.content*Math.min(1,n/max),2,1,1,'F')}this.y+=5;if(detail)this.text(detail,8,false,MUTED);this.y+=3
 }
 question(title:string,q:string,a:string,tip:string,meta:string){
  const w=this.content;const count=this.lines(title,w,10,true).length*4.3+this.lines(q,w,11,true).length*4.73+this.lines('Réponse : '+a,w,10).length*4.3+(tip?this.lines('Astuce : '+tip,w,9).length*3.87:0)+this.lines(meta,w,8.5).length*3.655+18;
  this.ensure(count);this.text(title,10,true,CORAL);this.text(q,11,true);this.text('Réponse : '+a,10,false,GREEN);if(tip)this.text('Astuce : '+tip,9,false,MUTED);this.text(meta,8.5,false,MUTED);this.doc.setDrawColor(LINE);this.doc.line(this.margin,this.y+1,this.width-this.margin,this.y+1);this.y+=6;
 }
 finish(){const count=this.doc.getNumberOfPages();for(let i=1;i<=count;i++){this.doc.setPage(i);this.font(8,false,MUTED);this.doc.setDrawColor(LINE);this.doc.line(this.margin,this.height-10,this.width-this.margin,this.height-10);this.doc.text('Maths Challenge',this.margin,this.height-5);this.doc.text(i+' / '+count,this.width-this.margin,this.height-5,{align:'right'})}return this.doc}
}

export function studentReport(fonts:FontData,profile:ProfileId,p:ProfileData,now=Date.now()){
 const r=new Report(fonts,'Bilan de progression');
 const math=mastered(p,profile),cg=mastered(p,'cg'),seen=Object.keys(p.progress).length,need=needsReview(p,profile).length;
 r.h1('Mon bilan de progression');r.text(PROFILES[profile].label+'  ·  '+date(now),10,false,MUTED);
 r.stat('Questions maîtrisées',math+cg+' / 600',percent(math+cg,600)+' % de la banque');
 r.bar('Mathématiques',math,300);r.bar('Culture générale',cg,300,undefined,GREEN);
 r.section('Mon activité');
 r.text('Questions déjà travaillées : '+seen+' / 600');r.text('À revoir : '+need+'  ·  Série : '+streak(p)+' jour(s)');
 r.text('Objectif quotidien : '+(p.days[dayKey(now)]?.length||0)+' / '+p.goal+' questions');r.text('Points d’activité : '+p.xp+' XP');
 r.section('Évolution des challenges');
 const challenges=p.history.filter(h=>h.mode==='challenge'),last=challenges.slice(0,8).reverse();
 if(!last.length)r.text('Pas encore de challenge terminé.',10,false,MUTED);
 else{
  r.text('Meilleur score : '+Math.max(...challenges.map(h=>totals(h).total))+' / 500',11,true);
  for(const h of last)r.bar(date(h.date),totals(h).total,500);
 }
 for(const bank of [profile,'cg'] as const){
  r.section(bank===profile?'Progression en mathématiques':'Progression en culture générale');
  for(const c of CHAPTERS.filter(c=>c.bank===bank)){
   const qs=QUESTIONS.filter(q=>q.chapter===c.id),m=qs.filter(q=>p.progress[q.id]?.rating==='mastered').length,worked=qs.filter(q=>p.progress[q.id]).length,weak=qs.filter(q=>p.progress[q.id]&&p.progress[q.id].rating!=='mastered').length;
   r.bar(c.title,m,qs.length,worked+' travaillées · '+weak+' à renforcer',bank==='cg'?GREEN:CORAL);
  }
 }
 r.section('Mes priorités de révision');
 const weak=QUESTIONS.filter(q=>(q.bank===profile||q.bank==='cg')&&p.progress[q.id]&&p.progress[q.id].rating!=='mastered').slice(0,8);
 if(!weak.length)r.text('Continue les révisions pour découvrir tes points à renforcer.',10,false,MUTED);
 else for(const q of weak){r.text(q.question,10,true);r.text('Réponse : '+q.answer,9.5,false,GREEN)}
 r.section('Mes dernières parties');
 if(!p.history.length)r.text('Aucun résultat enregistré.',10,false,MUTED);
 else{
  r.text(p.history.length+' partie(s) au total. Les 12 dernières :',9,false,MUTED);
  for(const h of p.history.slice(0,12)){const max=h.attempts.reduce((s,a)=>s+a.max,0);r.bar((h.mode==='challenge'?'Challenge':'Quiz')+' · '+date(h.date),totals(h).total,max)}
 }
 r.text('Ce bilan est un aperçu des progrès enregistrés sur cet appareil. La maîtrise est notamment fondée sur l’auto-évaluation.',8,false,MUTED);
 return r.finish();
}

export function matchSheet(fonts:FontData,m:Match){
 const r=new Report(fonts,'Fiche organisateur','a4');r.h1(m.name);r.text('Questions et corrigés · '+date(m.createdAt),11,false,MUTED);
 r.text(m.players['4e']+' (4e)  /  '+m.players['2c']+' (Seconde C)',12,true);
 r.text(m.turns.length===66?'Ancien format : 33 questions par élève.':'23 questions de maths par élève et 10 questions communes au buzzer. Mauvaise réponse : droit de réponse, sans pénalité.',10,false,MUTED);
 r.section('Barème');
 for(const rubric of RUBRICS){const info=RUBRIC_INFO[rubric];r.text(info.label+' : '+info.count+' × '+info.points+' pts = '+info.max+' pts · '+info.time+' s',10)}
 let lastRubric='';
 m.turns.forEach((t,i)=>{
  const rubric=turnRubric(t),q=turnQuestion(t);
  if(rubric!==lastRubric){r.section(RUBRIC_INFO[rubric].label);lastRubric=rubric}
  r.question('Tour '+(i+1)+' · '+(t.shared?'Buzzer collectif':m.players[t.player]+' ('+PROFILES[t.player].label+')'),q.question,q.answer,q.tip,'Livret : '+q.number+' · '+LEVELS[q.level]+' · '+turnMax(t)+' pts · '+turnTime(t)+' s  |  Points obtenus : ______');
 });
 return r.finish();
}
export function matchResultsReport(fonts:FontData,m:Match){
 const r=new Report(fonts,'Résultats du match');r.h1(m.name);r.text(date(m.finishedAt??m.createdAt),10,false,MUTED);
 const w=winner(m);r.text(w==='tie'?'Égalité !':w?m.players[w]+' remporte le match.':'Match non terminé · '+gradedCount(m)+' / '+m.turns.length+' tours notés',12,true,w?CORAL:MUTED);
 for(const p of PLAYERS){
  const s=playerScore(m,p);
  r.ensure(47);r.section(m.players[p]+' · '+PROFILES[p].label);r.stat('Score total',s.total+' / 500',m.turns.length===66?s.answered+' / 33 questions notées':'Maths et buzzer collectif');
  r.bar('Mathématiques',s.scores.F+s.scores.M+s.scores.D,400);r.bar('Culture générale',s.scores.cg,100,undefined,GREEN);
  for(const k of ['F','M','D'] as const)r.bar(RUBRIC_INFO[k].label,s.scores[k],RUBRIC_INFO[k].max);
 }
 r.next();r.section('Détail des points');
 m.turns.forEach((t,i)=>{const q=turnQuestion(t);r.ensure(20);r.text((i+1)+'. '+(t.shared?(t.points===10?m.players[t.player]:'Buzzer collectif'):m.players[t.player])+' · '+(t.points===null?'Non notée':t.points+' / '+turnMax(t)+' pts'),10,true);r.text(q.question,9.5,false,MUTED)});
 return r.finish();
}

let fontPromise:Promise<FontData>|null=null;
function base64(buffer:ArrayBuffer){const b=new Uint8Array(buffer);let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)}
async function fonts(){if(!fontPromise)fontPromise=Promise.all(['/fonts/DejaVuSans.ttf','/fonts/DejaVuSans-Bold.ttf'].map(async u=>{const r=await fetch(u);if(!r.ok)throw new Error('Police PDF indisponible');return base64(await r.arrayBuffer())})).then(([regular,bold])=>({regular,bold})).catch(e=>{fontPromise=null;throw e});return fontPromise}
function download(doc:jsPDF,name:string){const blob=doc.output('blob');const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
export async function downloadStudentReport(profile:ProfileId,p:ProfileData){download(studentReport(await fonts(),profile,p),'Maths-Challenge-Bilan-'+profile+'-'+dayKey()+'.pdf')}
export async function downloadMatchSheet(m:Match){download(matchSheet(await fonts(),m),filename(m.name)+'-Questions-'+dayKey(m.createdAt)+'.pdf')}
export async function downloadMatchResults(m:Match){download(matchResultsReport(await fonts(),m),filename(m.name)+'-Resultats-'+dayKey(m.finishedAt??m.createdAt)+'.pdf')}
