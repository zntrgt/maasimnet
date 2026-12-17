import {execFileSync} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {appendFileSync,readFileSync} from 'node:fs';
import {KADEMELI_EMEKLILIK as data} from '../content/kademeli-emeklilik.js';

// This is an editorial alert only. Never modify eligibility or mark sources reviewed automatically.
const checked = {3988:'komisyonda',4068:'geri alındı',
  // 17.12.2026 TBMM summaries reviewed. Neither changes the post-1999 scenario.
  4140:'komisyonda', // Pre-8 September 1999 insured workers and partial pensions
  4144:'komisyonda', // Minimum pension and net minimum wage
  2959:'komisyonda',2755:'komisyonda'};
const normalize = html=>html.replace(/<[^>]+>/g,' ').replace(/&#(x[0-9a-f]+|\d+);/gi,(_,v)=>String.fromCodePoint(parseInt(v.replace(/^x/i,''),/^x/i.test(v)?16:10))).replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim().toLocaleLowerCase('tr-TR');
async function load(key,index){
  if(process.argv[index])return readFileSync(process.argv[index],'utf8');
  for(let attempt=0;attempt<3;attempt++){
    const url=new URL(data.sources[key]);
    if(attempt===1 && url.hostname==='www.tbmm.gov.tr')url.hostname='tbmm.gov.tr';
    try{
      return execFileSync('curl',['-fsSL','--connect-timeout','15','--max-time','75',
        '--proto','=https',url.href],{encoding:'utf8',maxBuffer:10000000});
    }catch(error){
      console.warn(url.hostname+' deneme '+(attempt+1)+'/3, curl kodu '+error.status);
      if(attempt===2)throw error;
      await delay(5000*(attempt+1));
    }
  }
}
const candidates=new Set();
const issues=[];
try{
  const rows=Array.from((await load('proposal4068Withdrawn',2)).matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi),m=>normalize(m[1]));
  for(const [id,status] of Object.entries(checked)){
    const row=rows.find(r=>r.startsWith('28 / ')&&r.includes('2 / '+id+' '));
    if(!row?.includes(status))issues.push('TBMM 2/'+id+' durumu değişti veya kayıt bulunamadı.');
  }
  for(const row of rows){
    const id=row.match(/^28 \/ \d+ 2 \/ (\d+) /)?.[1];
    if(Number(id)>4133 && !Object.hasOwn(checked,id) && /emekli|sosyal sigorta|5510|yaşlılık/.test(row))
      candidates.add(id);
  }
}catch{issues.push('TBMM listesi okunamadı.');}
try{
  const sgk=normalize(await load('sgk4a',3));
  if(!/kadın için 58, erkek için 60 yaşını doldurmak ve 7000 gün/.test(sgk) ||
     !/kadın için 58, erkek için 60 yaşını doldurmak ve 25 yıldan beri sigortalı bulunmak ve en az 4500 gün/.test(sgk))
    issues.push('SGK 4/a geçiş koşullarında veya sayfa biçiminde değişiklik var.');
}catch{issues.push('SGK sayfası okunamadı.');}
if(candidates.size){
  const ids=[...candidates].sort((a,b)=>a-b);
  console.warn('::warning::Kapsam kontrolü bekleyen TBMM teklifleri: '+ids.map(id=>'2/'+id).join(', '));
  if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,'candidates='+ids.join(',')+'\n');
}
if(issues.length){
  for(const message of issues)console.error('::error::'+message);
  console.error(data.sources.proposal4068Withdrawn,data.sources.sgk4a);
  process.exitCode=1;
}else console.log('TBMM kayıtlı teklif durumları ve SGK 4/a kontrolü geçti.');
