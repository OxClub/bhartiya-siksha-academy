function draw(saved){
 document.querySelectorAll('[data-subject]').forEach(el=>{
  const s=el.dataset.subject.toLowerCase(), same=x=>x.course===PAGE&&x.subject.toLowerCase()===s;
  const h=FULL.filter(same).map(x=>`<p><a href="lesson.html?id=${x.id}">${x.title}</a>${x.status==='review'?' (sample, review pending)':''}</p>`)
   .concat(saved.filter(same).map(x=>`<p><a href="${esc(x.url)}">${esc(x.title)}</a></p>`));
  if(h.length) el.innerHTML=h.join('');
 });
}
draw([]);
if(db) db.from('lessons').select('*').eq('published',true).eq('course',PAGE).then(({data})=>draw(data||[]));
