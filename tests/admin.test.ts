import test from 'node:test';import assert from 'node:assert/strict';
import {createMatch,deleteMatches,buzz,answerBuzz,validMatch,isAdminData,emptyAdmin,canReplaceQuestion,replaceQuestion,replacementPool,usedQuestions,startMatch,gradeTurn,turnMax,turnTime,turnQuestion,turnRubric,playerScore,finishMatch,reopenMatch,winner,gradedCount,PLAYERS} from '../lib/admin-model.ts';
import {RUBRICS,RUBRIC_INFO,emptyData,isBackup} from '../lib/model.ts';
const players={'4e':'A','2c':'B'};
test('Match équilibré : 56 tours, deux participants, 500 points et aucune répétition interne',()=>{
 const m=createMatch('Test',players,[]);assert.ok(validMatch(m));assert.equal(m.turns.length,56);assert.equal(new Set(m.turns.map(t=>t.questionId)).size,56);
 for(const p of PLAYERS){const turns=m.turns.filter(t=>t.player===p&&!t.shared);assert.equal(turns.length,23);assert.equal(turns.reduce((n,t)=>n+turnMax(t),0),400);for(const r of RUBRICS.filter(r=>r!=='cg'))assert.equal(turns.filter(t=>turnRubric(t)===r).length,RUBRIC_INFO[r].count)}
 assert.ok(isAdminData({...emptyAdmin(),matches:[m]}));
});
test('Évite les matchs précédents et remplace uniquement une question équivalente',()=>{
 const m=createMatch('1',players,[]),other=createMatch('2',players,[m]),used=usedQuestions([m]);assert.ok(other.turns.every(t=>!used.has(t.questionId)));
 const t=m.turns[0],newq=replacementPool(m,t,[other])[0],replaced=replaceQuestion(m,t.id,newq.id);assert.ok(validMatch(replaced));assert.equal(replaced.turns[0].questionId,newq.id);assert.equal(replaceQuestion(m,t.id,m.turns[1].questionId),m);assert.equal(replaceQuestion(startMatch(m),t.id,newq.id).turns[0].questionId,newq.id);
});
test('Notation sans double comptage, score partiel, fin et correction',()=>{
 let m=startMatch(createMatch('1',players,[],true,'4e'));const t=m.turns[0];assert.equal(gradeTurn(m,t.id,21),m);assert.equal(gradeTurn(m,t.id,-1),m);assert.equal(finishMatch(m).status,'running');
 m=gradeTurn(m,t.id,5);m=gradeTurn(m,t.id,10);assert.equal(playerScore(m,'4e').total,10);assert.equal(gradedCount(m),1);
 for(const t of m.turns)m=t.shared?answerBuzz(buzz(m,t.id,'4e'),t.id,true):gradeTurn(m,t.id,t.player==='4e'?turnMax(t):0);
 m=finishMatch(m);assert.equal(winner(m),'4e');assert.equal(playerScore(m,'4e').total,500);assert.ok(validMatch(m));assert.equal(gradeTurn(m,t.id,0),m);
 m=gradeTurn(reopenMatch(m),t.id,0);assert.equal(playerScore(m,'4e').total,490);assert.equal(finishMatch(m).status,'completed');
});
test('Compatibilité V1 et rejet de sauvegarde organisateur invalide',()=>{assert.ok(isBackup(emptyData()));const m=createMatch('X',players,[]);assert.ok(!validMatch({...m,turns:m.turns.slice(1)}));assert.ok(!isAdminData({...emptyAdmin(),matches:[m,m]}))});

test('Alternance et droit de réponse collectif',()=>{for(const p of PLAYERS){let m=startMatch(createMatch('X',players,[],true,p));assert.equal(m.turns[0].player,p);assert.notEqual(m.turns[20].player,p);assert.equal(m.turns[38].player,p);const t=m.turns[46];m=buzz(m,t.id,'4e');m=answerBuzz(m,t.id,false);assert.equal(m.turns[46].buzzer,'2c');assert.ok(validMatch(m));m=answerBuzz(m,t.id,true);assert.equal(playerScore(m,'2c').total,10);assert.equal(playerScore(m,'4e').total,0);assert.ok(validMatch(m));m=answerBuzz(m,t.id,true);assert.equal(playerScore(m,'2c').total,10);m=gradeTurn(m,t.id,null);assert.equal(playerScore(m,'2c').total,0);m=answerBuzz(answerBuzz(buzz(m,t.id,'2c'),t.id,false),t.id,false);assert.equal(m.turns[46].points,0);assert.ok(validMatch(m));}});

test("Suppression individuelle, groupée et totale sans toucher au PIN",()=>{const a=createMatch("A",players,[]),b=createMatch("B",players,[]),c=createMatch("C",players,[]);const pin={salt:"salt",hash:"hash"};const state={...emptyAdmin(),pin,matches:[a,b,c]};assert.deepEqual(deleteMatches(state,[b.id]).matches,[a,c]);assert.deepEqual(deleteMatches(state,[a.id,c.id]).matches,[b]);assert.deepEqual(deleteMatches(state,[a.id,b.id,c.id]),{...state,matches:[]});assert.equal(state.matches.length,3);assert.equal(deleteMatches(state,["unknown"]).pin,pin);});

test('Remplacement en direct : même tour, élève, barème et scores ; les anciennes questions restent exclues après sauvegarde',()=>{
 let m=startMatch(createMatch('Direct',players,[],true,'4e'));
 m=gradeTurn(m,m.turns[0].id,10);
 for(const i of [1,20,38]){
  const t=m.turns[i],pool=replacementPool(m,t,[]),q=pool[0],scores=PLAYERS.map(p=>playerScore(m,p));
  assert.ok(pool.length);assert.equal(q.bank,turnQuestion(t).bank);assert.equal(q.level,turnQuestion(t).level);
  if(pool.some(q=>q.chapter===turnQuestion(t).chapter))assert.equal(q.chapter,turnQuestion(t).chapter);
  assert.equal(replaceQuestion(m,t.id,m.turns[0].questionId),m);
  const incompatible=replacementPool(m,m.turns[i===1?2:1],[]).find(q=>q.bank!==turnQuestion(t).bank||q.level!==turnQuestion(t).level);
  if(incompatible)assert.equal(replaceQuestion(m,t.id,incompatible.id),m);
  const oldMatch=m;m=replaceQuestion(m,t.id,q.id);const next=m.turns[i];
  assert.equal(next.id,t.id);assert.equal(next.player,t.player);assert.equal(turnRubric(next),turnRubric(t));assert.equal(turnMax(next),turnMax(t));assert.equal(turnTime(next),turnTime(t));assert.equal(next.points,null);
  assert.equal(m.turns.length,56);assert.ok(m.turns.every((v,j)=>j===i||v===oldMatch.turns[j]));assert.deepEqual(PLAYERS.map(p=>playerScore(m,p)),scores);assert.equal(gradedCount(m),1);
  m=JSON.parse(JSON.stringify(m));assert.ok(validMatch(m));assert.ok(isAdminData({...emptyAdmin(),matches:[m]}));
  assert.ok(m.discardedQuestionIds?.includes(t.questionId));assert.ok(!replacementPool(m,next,[]).some(q=>q.id===t.questionId));assert.equal(replaceQuestion(m,t.id,t.questionId),m);
  const second=replacementPool(m,next,[])[0];m=replaceQuestion(m,t.id,second.id);assert.ok(m.discardedQuestionIds?.includes(q.id));assert.ok(validMatch(m));
 }
});
test('Remplacement au buzzer après un échec : nouveau droit de réponse et attribution unique',()=>{
 let m=startMatch(createMatch('Buzzer',players,[],true,'2c'));
 const t=m.turns[46];m=buzz(m,t.id,'4e');m=answerBuzz(m,t.id,false);
 assert.equal(m.turns[46].failed,'4e');assert.equal(m.turns[46].buzzer,'2c');
 const q=replacementPool(m,m.turns[46],[])[0];m=replaceQuestion(m,t.id,q.id);
 const next=m.turns[46];assert.equal(next.shared,true);assert.equal(next.player,t.player);assert.equal(next.buzzer,undefined);assert.equal(next.failed,undefined);assert.equal(next.points,null);
 assert.equal(turnQuestion(next).level,turnQuestion(t).level);assert.equal(turnMax(next),10);assert.equal(turnTime(next),15);
 assert.equal(playerScore(m,'4e').total,0);assert.equal(playerScore(m,'2c').total,0);assert.ok(validMatch(m));
 m=buzz(m,t.id,'2c');m=answerBuzz(m,t.id,false);m=answerBuzz(m,t.id,true);assert.equal(playerScore(m,'4e').total,10);assert.equal(playerScore(m,'2c').total,0);assert.ok(validMatch(m));
 assert.equal(canReplaceQuestion(m,m.turns[46]),false);assert.equal(replacementPool(m,m.turns[46],[]).length,0);
});
test('Tours notés et matchs terminés protégés ; sauvegardes V2.5 toujours acceptées',()=>{
 let m=startMatch(createMatch('Protection',players,[],true,'4e'));const t=m.turns[0],q=replacementPool(m,t,[])[0];
 m=gradeTurn(m,t.id,0);assert.equal(canReplaceQuestion(m,m.turns[0]),false);assert.equal(replaceQuestion(m,t.id,q.id),m);
 m=gradeTurn(m,t.id,5);assert.equal(replaceQuestion(m,t.id,q.id),m);assert.equal(playerScore(m,'4e').total,5);
 for(const t of m.turns)if(t.points===null)m=gradeTurn(m,t.id,0);
 m=finishMatch(m);assert.ok(validMatch(m));assert.equal(replaceQuestion(m,t.id,q.id),m);assert.equal(m.discardedQuestionIds,undefined);
 assert.ok(isAdminData({...emptyAdmin(),matches:[JSON.parse(JSON.stringify(m))]}));
 assert.ok(!validMatch({...m,discardedQuestionIds:[m.turns[0].questionId]}));
 assert.ok(!validMatch({...m,discardedQuestionIds:['absent']}));
});
