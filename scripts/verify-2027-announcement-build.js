import assert from 'node:assert/strict';
import { mkdtemp, cp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { DATA_2026 } from '../src/data-2026.js';
import { PARAMETERS_2027, parameterStatus2027, minimumWageRecord2027, officialValue, publishedValue } from '../src/data-2027.js';
import { calculateMinimumWage2027 } from '../src/minimum-wage-engine.js';

// Isolated full builds; no fixture is ever written into the actual checkout or dist.
const root=process.cwd();
const dir=await mkdtemp(join(tmpdir(),'maasim-2027-fixture-'));
const gross=DATA_2026.payroll.minimumGrossKurus+100000;
const net=DATA_2026.payroll.referenceMinimumNetKurus+85000;
const wageKeys=['asgari_ucret_brut','asgari_ucret_net'];
const records=status=>PARAMETERS_2027.map(p=>wageKeys.includes(p.key)?{
  ...p,status,value:p.key===wageKeys[0]?gross:net,effective_from:'2027-01-01',
  source_name:'TEST FIXTURE ONLY',source_url:status==='duyuruldu'?'https://www.csgb.gov.tr/':'https://www.resmigazete.gov.tr/',
  source_date:'2026-12-05',last_checked:'2026-12-05'
}:p);
const fmt=n=>(n/100).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+' TL';
const announced=records('duyuruldu'),official=records('aciklandi');
assert.equal(officialValue(wageKeys[0],announced),null);
assert.equal(publishedValue(wageKeys[0],announced),gross);
assert.equal(parameterStatus2027(announced).announced,0);
assert.equal(parameterStatus2027(announced).provisional,2);
assert.match(parameterStatus2027(announced).text,/^Duyuru aşaması/);
assert.match(parameterStatus2027(official).text,/^Kısmen resmî/);
assert.equal(calculateMinimumWage2027(minimumWageRecord2027(announced),{months:12}).periodNetKurus,net*12);
assert.throws(()=>minimumWageRecord2027(announced.map(p=>p.key===wageKeys[0]?{...p,source_url:'https://csgb.gov.tr.example.com/'}:p)));
try {
  await cp(root,dir,{recursive:true,filter:source=>!['.git','dist'].includes(source.slice(root.length+1).split(/[\\/]/)[0])});
  const sourcePath=join(dir,'src/data-2027.js');
  const original=await readFile(sourcePath,'utf8');
  for(const [mode,fixture] of [['pending',null],['announced',announced],['official',official]]) {
    // Replace only the central array in the temporary checkout.
    const start=original.indexOf('export const PARAMETERS_2027 = Object.freeze([');
    const end=original.indexOf('\nconst wageKeys',start);
    assert.ok(start>=0&&end>start);
    await writeFile(sourcePath,fixture?original.slice(0,start)+'export const PARAMETERS_2027 = Object.freeze('+JSON.stringify(fixture)+');\n'+original.slice(end):original);
    const build=spawnSync('npm',['run','build'],{cwd:dir,encoding:'utf8',maxBuffer:32*1024*1024});
    assert.equal(build.status,0,build.error?.message||build.stderr||build.stdout);
    const read=route=>readFile(join(dir,'dist',route,'index.html'),'utf8');
    const [data,wage,estimate]=await Promise.all([read('veriler/2027'),read('asgari-ucret-hesaplama'),read('2027-maas-hesaplama')]);
    const csv=await readFile(join(dir,'dist/veriler/2027/parametreler.csv'));
    assert.equal(csv.subarray(0,3).toString('hex'),'efbbbf');
    assert.ok(csv.toString('utf8').includes('Brüt asgari ücret'));
    if(mode==='pending'){
      assert.ok(wage.includes('<h1>Asgari Ücret Hesaplama 2026</h1>'));
      assert.ok(data.includes('Resmî olarak açıklanan: 0/16 parametre'));
      assert.ok(estimate.includes('0/16 bordro parametresi açıklandı'));
    }else{
      assert.ok(wage.includes('<h1>Asgari Ücret Hesaplama 2027</h1>'));
      assert.match(wage,/<title>Asgari Ücret Hesaplama 2027/);
      assert.ok(wage.includes('data-wage-year="2027"'));
      assert.ok(wage.includes('Geçerlilik başlangıcı: 2027-01-01'));
      assert.ok(!wage.includes('Geçerlilik: 01.01.2026–31.12.2026'));
      assert.ok(wage.includes('data-minimum-wage-2027="'+mode+'"'));
      assert.ok(wage.includes(fmt(gross))&&wage.includes(fmt(net)));
      assert.ok(data.includes(fmt(gross))&&data.includes(fmt(net)));
      assert.match(estimate,new RegExp('id="estimate-minimum-gross"[^>]*value="'+gross/100+'"'));
      assert.ok(estimate.includes(mode==='announced'?'Duyuru aşaması':'Kısmen resmî'));
      assert.ok(estimate.includes('2027 parametreleri kısmen açıklandı'));
      if(mode==='announced'){
        assert.ok(wage.includes('Açıklandı, Resmî Gazete bekleniyor'));
        assert.ok(wage.includes('data-minimum-wage-announced-source'));
        assert.ok(data.includes('Açıklandı, Resmî Gazete bekleniyor'));
        assert.ok(!wage.includes('data-minimum-wage-official-source'));
      }else assert.ok(wage.includes('data-minimum-wage-official-source'));
    }
    console.log('Full build fixture verified:',mode);
  }
}finally{await rm(dir,{recursive:true,force:true});}
