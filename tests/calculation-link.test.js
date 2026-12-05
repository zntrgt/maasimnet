import test from 'node:test';
import assert from 'node:assert/strict';
import { readCalculationLink,calculationShareUrl } from '../src/calculation-link.js';
import { calculatePayrollYear,solveMonthlyGrossForFixedNet } from '../src/payroll-engine.js';
import { compareRaises,estimateParameters,rowsFor } from '../src/estimate-2027.js';
import { ESTIMATE_PRESETS_2027 } from '../src/data-2027.js';
import { scenarioCta,captureScript,scenarios } from '../scripts/apply-calculation-links.js';
import { runInNewContext } from 'node:vm';
const decode=(url,year)=>{const u=new URL(url);return readCalculationLink(u.search,u.hash,year).state;};
test('strict URL parser: valid gross and net; malformed, duplicate, conflicting and out-of-range inputs stay empty',()=>{
 assert.equal(readCalculationLink().requested,false);
 for(const [q,mode,salary] of [['?brut=100000','gross',100000],['?net=75000','net',75000],['?brut=100000.25','gross',100000.25]]){const s=readCalculationLink(q).state;assert.equal(s.mode,mode);assert.equal(s.salary,salary);}
 for(const q of ['?brut=','?brut=-100','?net=0','?brut=Infinity','?brut=1e5','?brut=100abc','?brut=10000001','?brut=1&net=2','?brut=1&brut=2','?brut=1.234','?brut=1&engel=9','?net=5&ek=0','?brut=1&aylar=1,2'])assert.deepEqual(readCalculationLink(q),{requested:true,state:null},q);
 for(const q of ['?brut=100000&zam=-1','?brut=100000&zam=301','?brut=100000&zam=30&zam=35','?brut=100000&asgari=50000','?brut=10000000&zam=300'])assert.equal(readCalculationLink(q,'',2027).state,null,q);
 assert.equal(readCalculationLink('?brut=100000&zam=30','',2027).state.raise,30);
});
const rows=s=>{const o={retired:s.retired,disabilityDegree:s.disabilityDegree,employerScheme:s.employerScheme};return calculatePayrollYear({...o,baseGrossKurusByMonth:s.mode==='gross'?(s.base||Array(12).fill(s.salary)).map(n=>Math.round(n*100)):solveMonthlyGrossForFixedNet({...o,targetNetKurus:Math.round(s.salary*100)}),extraGrossKurusByMonth:(s.extra||Array(12).fill(0)).map(n=>Math.round(n*100))});};
test('2026 round trip reproduces all twelve rows, options and monthly overrides',()=>{
 for(const state of [{mode:'gross',salary:100000,retired:true,disabilityDegree:2,employerScheme:'manufacturing',base:[...Array(6).fill(100000),...Array(6).fill(150000)],extra:[0,0,0,0,0,50000,0,0,0,0,0,0]},{mode:'net',salary:75000,retired:false,disabilityDegree:1,employerScheme:'none'}]){
  const url=calculationShareUrl(state),u=new URL(url);assert.equal(u.search,'');assert.ok(u.hash.startsWith('#hesap='));assert.deepEqual(rows(decode(url,2026)),rows(state));
 }
 for(const [slug,params] of Object.entries(scenarios))assert.equal(rows(decode('https://maasim.net/?'+params,2026)).length,12,slug);
});
test('2027 raise and direct links reproduce monthly payroll using selected assumptions',()=>{
 const middle=ESTIMATE_PRESETS_2027.middle;
 for(const raise of [30,32.5,null]){
 const state={mode:raise===null?'net':'gross',salary:75000,raise,minimum:middle.minimum,ceiling:middle.ceiling,brackets:middle.brackets,manual:true};
 const got=decode(calculationShareUrl(state,2027),2027);
 const compute=s=>{const p=estimateParameters(s.minimum,s.ceiling,s.brackets);return s.raise===null?rowsFor(p,s.salary,s.mode):compareRaises({salaryTl:s.salary,mode:s.mode,parameters:p,rates:[Math.round(s.raise*100)]}).scenarios[0].rows;};
 assert.deepEqual(compute(got),compute(state));
 }
});
test('capture clears salary URL before analytics; CTA does not rewrite header',()=>{
 for(const url of ['https://maasim.net/?brut=100000&zam=30#hesaplayici','https://maasim.net/#hesap=net=75000']){
  let replacement;const window={};const location={href:url};
  runInNewContext(captureScript.replace(/^<script[^>]*>|<\/script>$/g,''),{URL,window,location,history:{replaceState:(_a,_b,u)=>replacement=u}});
  assert.equal(window.__maasimSharedVisit,true);assert.ok(window.__maasimCalculationLocation);assert.equal(window.__maasimCalculationLocation.pageLocation,'https://maasim.net/');assert.doesNotMatch(replacement,/brut|net=|zam|75000|100000/);
 }
 const html='<a class="site-header__cta" href="/#hesaplayici">Maaş</a><a href="/#hesaplayici">Hesaplayıcıya Git</a>';
 const result=scenarioCta(html,'brut=100000');assert.ok(result.includes('class="site-header__cta" href="/#hesaplayici"'));assert.ok(result.includes('href="/?brut=100000#hesaplayici" data-calculation-cta="v1"'));
});
