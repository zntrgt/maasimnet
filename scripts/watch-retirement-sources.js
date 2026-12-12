import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {KADEMELI_EMEKLILIK as data} from '../content/kademeli-emeklilik.js';

// This is an editorial alert only. Never modify eligibility or mark sources reviewed automatically.
const checked = {3988:'komisyonda',4068:'geri alındı',2959:'komisyonda',2755:'komisyonda'};
const normalize = html=>html.replace(/<[^>]+>/g,' ').replace(/&#(x[0-9a-f]+|\d+);/gi,(_,v)=>String.fromCodePoint(parseInt(v.replace(/^x/i,''),/^x/i.test(v)?16:10))).replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim().toLocaleLowerCase('tr-TR');
function load(key,index){
  if(process.argv[index])return readFileSync(process.argv[index],'utf8');
  return execFileSync('curl',['-fsSL','--max-time','45','--retry','2','--proto','=https',data.sources[key]],{encoding:'utf8',maxBuffer:10000000});
}
const issues=[];
try{
  const rows=Array.from(load('proposal4068Withdrawn',2).matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi),m=>normalize(m[1]));
  for(const [id,status] of Object.entries(checked)){
    const row=rows.find(r=>r.startsWith('28 / ')&&r.includes('2 / '+id+' '));
    if(!row?.includes(status))issues.push('TBMM 2/'+id+' durumu değişti veya kayıt bulunamadı.');
  }
  for(const row of rows){
    const id=row.match(/^28 \/ \d+ 2 \/ (\d+) /)?.[1];
    if(Number(id)>4133 && /emekli|sosyal sigorta|5510|yaşlılık/.test(row))
      issues.push('Yeni aday teklif 2/'+id+' — kapsamını doğrulayın.');
  }
}catch{issues.push('TBMM listesi okunamadı.');}
try{
  const sgk=normalize(load('sgk4a',3));
  if(!/kadın için 58, erkek için 60 yaşını doldurmak ve 7000 gün/.test(sgk) ||
     !/kadın için 58, erkek için 60 yaşını doldurmak ve 25 yıldan beri sigortalı bulunmak ve en az 4500 gün/.test(sgk))
    issues.push('SGK 4/a geçiş koşullarında veya sayfa biçiminde değişiklik var.');
}catch{issues.push('SGK sayfası okunamadı.');}
if(issues.length){
  for(const message of issues)console.error('::error::'+message);
  console.error(data.sources.proposal4068Withdrawn,data.sources.sgk4a);
  process.exitCode=1;
}else console.log('TBMM 2/2755, 2/2959, 2/3988, 2/4068 ve SGK 4/a kontrolü geçti.');
