const l=FULL.find(x=>x.id===new URLSearchParams(location.search).get('id'));
const ul=a=>'<ul>'+a.map(x=>`<li>${x}</li>`).join('')+'</ul>';
document.getElementById('lesson').innerHTML=l?`<section><p><a href="index.html">Home</a> / <a href="${l.course}.html">${l.course.replace('class-','Class ')}</a> / ${l.subject}</p><h1>${l.title}</h1>${l.status==='review'?'<p class="motto">Sample lesson: teacher review pending.</p>':''}</section>
<section><h2>What you will learn</h2><p>${l.goal}</p><p class="mute">Before you start: ${l.before}</p></section>
<section><h2>Explanation</h2>${l.explain.map(p=>`<p>${p}</p>`).join('')}</section>
<section><h2>Worked examples</h2>${ul(l.examples)}</section><section><h2>Common mistake</h2><p>${l.mistake}</p></section>
<section><h2>Practice</h2>${l.practice.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}<a class="btn" href="mailto:bhartiyasikshaacademy@gmail.com?subject=Correction: ${l.id}">Report an error</a></section>`:'<section><h1>Lesson not found</h1><a href="index.html">Go to home</a></section>';
if(l) document.title=l.title+' | Bhartiya Siksha Academy';
