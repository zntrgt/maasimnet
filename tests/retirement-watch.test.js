import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import review from '../scripts/retirement-review.cjs';

const row=(id,status='Komisyonda')=>'<tr><td>28 / 5</td><td>2 / '+id+'</td><td>5510</td><td>'+status+'</td></tr>';
const base=[3988,2959,2755,4140,4144].map(id=>row(id)).join('')+row(4068,'Geri Alındı');
const sgk='kadın için 58, erkek için 60 yaşını doldurmak ve 7000 gün kadın için 58, erkek için 60 yaşını doldurmak ve 25 yıldan beri sigortalı bulunmak ve en az 4500 gün';
function run(tbmm,source=sgk){
  const dir=mkdtempSync(join(tmpdir(),'source-watch-'));
  try{
    const a=join(dir,'tbmm'),b=join(dir,'sgk'),out=join(dir,'output');
    writeFileSync(a,tbmm);writeFileSync(b,source);writeFileSync(out,'');
    const r=spawnSync(process.execPath,['scripts/watch-retirement-sources.js',a,b],
      {encoding:'utf8',env:{...process.env,GITHUB_OUTPUT:out}});
    return {...r,out:readFileSync(out,'utf8')};
  }finally{rmSync(dir,{recursive:true,force:true});}
}
test('Reviewed TBMM proposals pass, unreviewed IDs including gaps only warn once per run',()=>{
  const known=run(base);
  assert.equal(known.status,0);assert.equal(known.out,'');
  const next=run(base+row(4142)+row(4145)+row(4142));
  assert.equal(next.status,0);
  assert.match(next.stderr,/::warning::/);
  assert.equal(next.out,'candidates=4142,4145\n');
});
test('Broken sources and status changes still fail',()=>{
  assert.equal(run('').status,1);
  assert.equal(run(base,'').status,1);
  assert.equal(run(base.replace(row(4144),row(4144,'Geri Alındı'))).status,1);
});
test('A closed editorial issue stays closed for repeats and reopens for a new candidate',async()=>{
  let issue,writes=0;
  const issues={
    async create(params){writes++;issue={...params,number:8,user:{login:'github-actions[bot]'}};},
    async update(params){writes++;Object.assign(issue,params);}
  };
  const github={rest:{issues},paginate:{async *iterator(){yield {data:issue?[issue]:[]};}}};
  const check=candidates=>review({github,context:{repo:{}},core:{info(){}},candidates});
  await check('4145');issue.state='closed';
  await check('4145');assert.equal(writes,1);assert.equal(issue.state,'closed');
  await check('4145,4147');assert.equal(writes,2);assert.equal(issue.state,'open');
  assert.equal(issue.body.match(/proposal:4145/g).length,1);
  assert.match(issue.body,/proposal:4147/);
});
