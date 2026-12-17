// Persist the list in a single issue, including after editorial closure.
module.exports = async function review({github,context,core,candidates=process.env.CANDIDATES}){
  const raw=candidates;
  if(!/^\d+(,\d+)*$/.test(raw))throw new Error('Geçersiz teklif numarası');
  const repo=context.repo;
  const api=github.rest.issues;
  const marker='<!-- maasim-retirement-watch-v1 -->';
  let tracker;
  for await (const {data} of github.paginate.iterator(api.listForRepo,{...repo,state:'all',per_page:100})){
    tracker=data.find(i=>!i.pull_request && i.user.login==='github-actions[bot]' && i.body?.includes(marker));
    if(tracker)break;
  }
  const {KADEMELI_EMEKLILIK}=await import('../content/kademeli-emeklilik.js');
  const body=tracker?.body ?? marker+'\n[TBMM Plan ve Bütçe Komisyonu]('+KADEMELI_EMEKLILIK.sources.proposal4068Withdrawn+') listesinden kapsamı ve durumu kontrol edin. Teklifler hesaplamalara otomatik uygulanmaz.';
  const fresh=raw.split(',').filter(id=>!body.includes('<!-- proposal:'+id+' -->'));
  if(!fresh.length)return core.info('Teklifler daha önce kaydedildi.');
  const rows=fresh.map(id=>'- [ ] TBMM 2/'+id+' <!-- proposal:'+id+' -->');
  const next=body+'\n\n'+rows.join('\n');
  if(tracker)await api.update({...repo,issue_number:tracker.number,body:next,state:'open'});
  else await api.create({...repo,title:'Emeklilik gündemi • TBMM tekliflerinin kapsam kontrolü',body:next});
};
