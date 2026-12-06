import assert from 'node:assert/strict';
import { mkdtemp, cp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { DATA_2026 } from '../src/data-2026.js';
import { PARAMETERS_2027, parameterStatus2027, minimumWageRecord2027, officialValue, publishedValue, officialPayrollValidation2027, payrollTaxRates2027 } from '../src/data-2027.js';
import { calculateMinimumWage2027 } from '../src/minimum-wage-engine.js';

// Isolated full builds; no fixture is ever written into the actual checkout or dist.
const root=process.cwd();
const dir=await mkdtemp(join(tmpdir(),'maasim-2027-fixture-'));
const gross=DATA_2026.payroll.minimumGrossKurus+100000;
const net=DATA_2026.payroll.referenceMinimumNetKurus+85000;
const wageKeys=['asgari_ucret_brut','asgari_ucret_net'];
const pendingRecords=PARAMETERS_2027.map(p=>p.key==='yeniden_degerleme'?p:{...p,status:'bekleniyor',value:null,effective_from:null,source_name:null,source_url:null,source_date:null,last_checked:'2026-11-25'});
const pendingReview={status:'bekleniyor',effective_from:null,source_date:null,last_checked:null,tax_rate_source_url:null,income_exemption_source_url:null,stamp_exemption_source_url:null,standard_full_month_source_url:null,tax_rates_ppm:null,model:null};
const records=status=>pendingRecords.map(p=>wageKeys.includes(p.key)?{
  ...p,status,value:p.key===wageKeys[0]?gross:net,effective_from:'2027-01-01',
  source_name:'TEST FIXTURE ONLY',source_url:status==='duyuruldu'?'https://www.csgb.gov.tr/':'https://www.resmigazete.gov.tr/',
  source_date:'2026-12-05',last_checked:'2026-12-05'
}:p);
const fmt=n=>(n/100).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+' TL';
const announced=records('duyuruldu'),official=records('aciklandi');
const mixed=official.map(row=>row.key===wageKeys[1]?{...row,source_url:'https://www.csgb.gov.tr/',source_date:'2026-12-04',source_name:'TEST FIXTURE ONLY – net ÇSGB'}:row);
const p=DATA_2026.payroll;
const values={sgk_taban:gross,sgk_tavan:gross*9,damga_vergisi:p.stampTaxRatePpm,sgk_isci:p.employeeRatesPpm.sgk,issizlik_isci:p.employeeRatesPpm.unemployment,sgk_isveren_imalat:p.employerRatesPpm.manufacturing,sgk_isveren_diger:p.employerRatesPpm.other,sgk_isveren_indirimsiz:p.employerRatesPpm.none,issizlik_isveren:p.employerRatesPpm.unemployment,...Object.fromEntries(p.incomeTaxBrackets.filter(b=>Number.isFinite(b.upToKurus)).map((b,i)=>['gv_esik_'+(i+1),b.upToKurus]))};
const full=official.map(row=>Object.hasOwn(values,row.key)?{...row,status:'aciklandi',value:values[row.key],effective_from:'2027-01-01',source_name:'TEST FIXTURE ONLY',source_url:'https://www.resmigazete.gov.tr/',source_date:'2026-12-05',last_checked:'2026-12-05'}:row);
const review={status:'aciklandi',effective_from:'2027-01-01',source_date:'2026-12-05',last_checked:'2026-12-05',model:'standard-4a-cumulative-exemption-v1',tax_rates_ppm:p.incomeTaxBrackets.map(b=>b.ratePpm),...Object.fromEntries(['tax_rate_source_url','income_exemption_source_url','stamp_exemption_source_url','standard_full_month_source_url'].map(k=>[k,'https://www.resmigazete.gov.tr/']))};
assert.equal(parameterStatus2027(full,review).full,true);
assert.equal(parameterStatus2027(official,review).full,false);
assert.ok(officialPayrollValidation2027(official,review).error);
assert.ok(officialPayrollValidation2027(full,{...review,model:null}).error);
assert.deepEqual(payrollTaxRates2027(full,{...review,model:null}),p.incomeTaxBrackets.map(b=>b.ratePpm));
assert.equal(parameterStatus2027(full,{...review,model:null}).full,false);
assert.equal(officialValue(wageKeys[0],announced),null);
assert.equal(publishedValue(wageKeys[0],announced),gross);
assert.equal(parameterStatus2027(announced,pendingReview).announced,0);
assert.equal(parameterStatus2027(announced,pendingReview).provisional,2);
assert.match(parameterStatus2027(announced,pendingReview).text,/^Duyuru aşaması/);
assert.match(parameterStatus2027(official,pendingReview).text,/^Kısmen resmî/);
assert.equal(calculateMinimumWage2027(minimumWageRecord2027(announced),{months:12}).periodNetKurus,net*12);
assert.throws(()=>minimumWageRecord2027(announced.map(p=>p.key===wageKeys[0]?{...p,source_url:'https://csgb.gov.tr.example.com/'}:p)));
const mixedRecord=minimumWageRecord2027(mixed);
assert.equal(mixedRecord.status,'official');
assert.equal(mixedRecord.grossSourceUrl,'https://www.resmigazete.gov.tr/');
assert.equal(mixedRecord.netSourceUrl,'https://www.csgb.gov.tr/');
assert.notEqual(mixedRecord.grossSourceDate,mixedRecord.netSourceDate);
assert.equal(officialValue(wageKeys[1],mixed),net);
assert.throws(()=>minimumWageRecord2027(mixed.map(p=>p.key===wageKeys[1]?{...p,value:gross+1}:p)));
assert.throws(()=>minimumWageRecord2027(mixed.map(p=>p.key===wageKeys[1]?{...p,effective_from:'2027-02-01'}:p)));
assert.throws(()=>minimumWageRecord2027(mixed.map(p=>p.key===wageKeys[0]?{...p,source_url:'https://www.csgb.gov.tr/'}:p)));
assert.throws(()=>minimumWageRecord2027(mixed.map(p=>p.key===wageKeys[1]?{...p,source_url:'https://www.csgb.gov.tr.example.org/'}:p)));
assert.throws(()=>minimumWageRecord2027(mixed.map(p=>p.key===wageKeys[1]?{...p,source_date:'2026-02-30'}:p)));
try {
  await cp(root,dir,{recursive:true,filter:source=>!['.git','dist'].includes(source.slice(root.length+1).split(/[\\/]/)[0])});
  const sourcePath=join(dir,'src/data-2027.js');
  const original=await readFile(sourcePath,'utf8');
  for(const [mode,fixture] of [['pending',pendingRecords],['announced',announced],['official',official],['full',full],['mixed',mixed]]) {
    // Replace only the central array in the temporary checkout.
    const start=original.indexOf('export const PARAMETERS_2027 = Object.freeze([');
    const end=original.indexOf('\n// Review separately',start);
    assert.ok(start>=0&&end>start);
    let source=original.slice(0,start)+'export const PARAMETERS_2027 = Object.freeze('+JSON.stringify(fixture)+');\n'+original.slice(end);
    source=source.replace(/export const PAYROLL_RULE_REVIEW_2027 = Object.freeze\(\{[\s\S]*?\}\);/,'export const PAYROLL_RULE_REVIEW_2027 = Object.freeze('+JSON.stringify(mode==='full'?review:pendingReview)+');');
    await writeFile(sourcePath,source);
    for(const [cmd,args] of [['npm',['run','build']],['node',['--test','tests/estimate-2027-raises.test.js']],['npm',['run','verify']],['npm',['run','smoke']]]){
      const result=spawnSync(cmd,args,{cwd:dir,encoding:'utf8',maxBuffer:32*1024*1024});
      assert.equal(result.status,0,mode+' / '+cmd+' '+args.join(' ')+'\n'+(result.error?.message||'')+'\n'+result.stdout+'\n'+result.stderr);
      console.log('Fixture CI passed:',mode,cmd,args.join(' '));
    }
    const read=route=>readFile(join(dir,'dist',route,'index.html'),'utf8');
    const [data,wage,estimate]=await Promise.all([read('veriler/2027'),read('asgari-ucret-hesaplama'),read('2027-maas-hesaplama')]);
    const blog=await read('blog/2027-maas-zammi-beklentileri');
    const expectedBlogStatus=mode==='pending'?'pending':mode==='announced'?'announced':'official';
    assert.ok(blog.includes('data-blog-wage-status="'+expectedBlogStatus+'"'),mode+' blog state');
    if(mode!=='pending')assert.ok(blog.includes(fmt(gross))&&blog.includes(fmt(net)));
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
      assert.ok(wage.includes('data-minimum-wage-2027="'+(mode==='full'||mode==='mixed'?'official':mode)+'"'));
      assert.ok(wage.includes(fmt(gross))&&wage.includes(fmt(net)));
      assert.ok(data.includes(fmt(gross))&&data.includes(fmt(net)));
      assert.match(estimate,new RegExp('id="estimate-minimum-gross"[^>]*value="'+gross/100+'"'));
      assert.ok(estimate.includes(mode==='full'?'Tam resmî':mode==='announced'?'Duyuru aşaması':'Kısmen resmî'));
      assert.ok(estimate.includes(mode==='full'?'2027 standart bordro parametreleri doğrulandı':'2027 parametreleri kısmen açıklandı'));
      if(mode==='full'){
        assert.ok(estimate.includes('<title>Brütten Nete 2027 Maaş Hesaplama: Resmî Parametrelerle | Maaşım.net</title>'));
        assert.ok(estimate.includes('Resmî 2027 parametreleri'));
        const forbidden=['tahmini','tahmin aracı','resmî değil','temkinli','+%20','+%30','+%40','henüz bilinmeyen değişkenler'];
        const normalized=estimate.toLocaleLowerCase('tr-TR');
        for(const word of forbidden)assert.ok(!normalized.includes(word),'Tam resmî HTML eski ifade içeriyor: '+word);
        assert.ok(!estimate.includes('Son uyarı: Sonuçlar resmî değildir'));
        assert.ok(data.includes('Doğrulanmış bordro kuralları'));
      }else assert.ok(estimate.includes('asgari ücret '+(mode==='announced'?'duyurulan':'resmî')));
      assert.ok(wage.includes('2027 net ve brüt asgari ücret ne kadar?'));
      assert.ok(wage.includes('2026 soru arşivi'));
      assert.ok(wage.includes('2026 kaynak arşivi'));
      if(mode==='announced'){
        assert.ok(wage.includes('Açıklandı, Resmî Gazete bekleniyor'));
        assert.ok(wage.includes('data-minimum-wage-announced-source'));
        assert.ok(data.includes('Açıklandı, Resmî Gazete bekleniyor'));
        assert.ok(!wage.includes('data-minimum-wage-official-source'));
      }else assert.ok(wage.includes('data-minimum-wage-official-source'));
      if(mode==='mixed'){
        for(const [key,url,date] of [['gross',mixedRecord.grossSourceUrl,mixedRecord.grossSourceDate],['net',mixedRecord.netSourceUrl,mixedRecord.netSourceDate]]){
          const source=wage.match(new RegExp('<p data-minimum-wage-official-source="'+key+'"[^>]*>[\\s\\S]*?</p>'))?.[0]||'';
          assert.ok(source.includes(url)&&source.includes(date),key+' source and date');
        }
      }
    }
    console.log('Full build fixture verified:',mode);
  }
}finally{await rm(dir,{recursive:true,force:true});}
