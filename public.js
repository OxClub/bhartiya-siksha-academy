if(db){
 db.from('lessons').select('*').eq('published',true).limit(1000).then(({data})=>{LESSONS.push(...(data||[]));show()});
 db.from('announcements').select('body').order('id',{ascending:false}).limit(1).then(({data})=>{
  if(data?.[0]) document.querySelector('header').insertAdjacentHTML('beforebegin',`<p class="wrap motto">${esc(data[0].body)}</p>`)});
}
