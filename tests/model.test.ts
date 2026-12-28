import test from 'node:test';import assert from 'node:assert/strict';
import {QUESTIONS,CHAPTERS,challengeQuestions,questionPoints,emptyProfile,updateRating,isExact,emptyData,isBackup,studentChallengeTime,RUBRICS,rubric} from '../lib/model.ts';
import {createMatch,turnTime,turnRubric} from '../lib/admin-model.ts';
test('900 distinct questions, 300 par banque, chapitres cohérents',()=>{assert.equal(QUESTIONS.length,900);assert.equal(new Set(QUESTIONS.map(q=>q.id)).size,900);for(const b of ['4e','2c','cg'])assert.equal(QUESTIONS.filter(q=>q.bank===b).length,300);for(const c of CHAPTERS)assert.equal(QUESTIONS.filter(q=>q.chapter===c.id).length,c.count)});
test('challenge 33 questions, ratio et total 500',()=>{for(const p of ['4e','2c'] as const){const q=challengeQuestions(p);assert.equal(q.length,33);assert.equal(new Set(q.map(x=>x.id)).size,33);assert.equal(q.filter(x=>x.bank===p).length,23);assert.equal(q.filter(x=>x.bank==='cg').length,10);assert.equal(q.reduce((s,x)=>s+questionPoints(x),0),500)}});
test('répétition, XP sans double comptage, comparaison numérique',()=>{const p=emptyProfile(),now=Date.now(),r=updateRating(p,'4e-001','again',now),s=updateRating(r,'4e-001','mastered',now);assert.equal(s.progress['4e-001'].attempts,2);assert.equal(s.xp,10);assert.ok(s.progress['4e-001'].nextReview>now);assert.ok(isExact('0,5','1/2'));assert.ok(isExact('Porto Novo','Porto Novo.'));assert.ok(!isExact('0','1'));assert.ok(isBackup(emptyData()))});

test('Challenge individuel : 15 secondes supplémentaires par question, matchs organisateur inchangés',()=>{
 const matchTimes={F:10,M:20,D:30,cg:15};
 const studentTimes={F:25,M:35,D:45,cg:30};
 for(const r of RUBRICS)assert.equal(studentChallengeTime(r),studentTimes[r]);
 for(const p of ['4e','2c'] as const){
  for(const q of challengeQuestions(p))assert.equal(studentChallengeTime(rubric(q)),studentTimes[rubric(q)]);
 }
 const m=createMatch('Chronomètre',{'4e':'A','2c':'B'},[]);
 for(const t of m.turns)assert.equal(turnTime(t),matchTimes[turnRubric(t)]);
});
