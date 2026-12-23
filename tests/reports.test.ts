import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';
import {studentReport,matchSheet,matchResultsReport} from '../lib/reports.ts';
import {emptyProfile,updateRating} from '../lib/model.ts';
import {createMatch,buzz,answerBuzz,startMatch,gradeTurn,finishMatch,turnMax} from '../lib/admin-model.ts';
const fonts={regular:fs.readFileSync('public/fonts/DejaVuSans.ttf').toString('base64'),bold:fs.readFileSync('public/fonts/DejaVuSans-Bold.ttf').toString('base64')};
test('Génère les trois PDF avec police Unicode et plusieurs pages',()=>{
 const p=updateRating(emptyProfile(),'4e-001','mastered');
 const report=studentReport(fonts,'4e',p);
 let m=startMatch(createMatch('Match de vérification',{'4e':'Élève A','2c':'Élève B'},[]));
 for(const t of m.turns)m=t.shared?answerBuzz(buzz(m,t.id,'4e'),t.id,true):gradeTurn(m,t.id,t.player==='4e'?turnMax(t):0);
 m=finishMatch(m);
 const docs=[report,matchSheet(fonts,m),matchResultsReport(fonts,m)];
 for(const pdf of docs){assert.ok(pdf.getNumberOfPages()>1);const bytes=Buffer.from(pdf.output('arraybuffer'));assert.equal(bytes.subarray(0,4).toString(),'%PDF');assert.ok(bytes.length>12000)}
 if(process.env.PDF_TEST_DIR){fs.mkdirSync(process.env.PDF_TEST_DIR,{recursive:true});for(const [i,pdf] of docs.entries())fs.writeFileSync(process.env.PDF_TEST_DIR+'/'+['progression','questions','resultats'][i]+'.pdf',Buffer.from(pdf.output('arraybuffer')))}
});
