const $=id=>document.getElementById(id);
$('list').innerHTML=Object.entries(COURSES).map(([k,[n,s]])=>`<a class="card" href="${k}.html"><h3>${n}</h3><p class="mute">${s.join(', ')}</p></a>`).join('');
function show(){
 const h=location.hash.slice(1)||'home', c=COURSES[h];
 $('home').hidden=h!=='home';
 $('courses').hidden=!['home','courses'].includes(h);
 for(const id of ['about','contact']) $(id).hidden=h!==id;
 $('course').hidden=!c && ['home','courses','about','contact'].includes(h);
 if(c) $('course').innerHTML=`<h2>${c[0]}</h2><div class="grid">${c[1].map(s=>{
   const l=LESSONS.filter(x=>x.course===h&&x.subject===s);
   return `<div class="card"><h3>${s}</h3>${l.length?l.map(x=>`<p><a href="${esc(x.url)}">${esc(x.title)}</a></p>`).join(''):'<p class="mute">No lessons published yet.</p>'}</div>`}).join('')}</div><a class="btn" href="#courses">All classes</a>`;
 else $('course').innerHTML='<h2>Page not found</h2><a href="#home">Go to home</a>';
 scrollTo(0,0);
}
addEventListener('hashchange',show);show();
