const more=document.getElementById('more');
const rows=r=>r.data||[];
const card=h=>`<div class="card">${h}</div>`;
const list=(title,items)=>`<section><h2>${title}</h2><div class="grid">${items.join('')||'<p>None yet.</p>'}</div></section>`;
const course=`<label>Course<select name="course">${opts}</select></label>`;
async function extra(){
 const {data:{user}}=await db.auth.getUser(); if(!user){more.innerHTML='';return}
 const me=(await db.from('profiles').select('*').eq('id',user.id).single()).data; if(!me)return;
 const staff=me.role!=='student';
 const [A,S,T,R,B,O]=(await Promise.all(['assignments','submissions','tests','attempts','bookmarks','orders'].map(t=>db.from(t).select(t==='bookmarks'?'*,lessons(title,url)':'*').limit(200)))).map(rows);
 more.innerHTML=list('Assignments',A.map(a=>{const s=S.find(x=>x.assignment_id===a.id&&x.user_id===user.id);
  return card(`<h3>${esc(a.title)}</h3><p>${esc(a.instructions)}</p><p class="mute">${esc(a.course)} ${esc(a.due)}</p>${staff?'':s?`<p>Submitted. Marks: ${s.marks??'pending'} ${esc(s.feedback)}</p>`:`<button class="btn" data-sub="${a.id}">Submit answer</button>`}`)}))
 +(staff?list('Submissions',S.map(s=>card(`<p><b>${esc(s.student)}</b>: ${esc(s.answer)}</p><p class="mute">Marks: ${s.marks??'-'}</p><button class="btn" data-grade="${s.assignment_id}" data-user="${s.user_id}">Give marks</button>`))):'')
 +list('Tests',T.map(t=>{const r=R.find(x=>x.test_id===t.id&&x.user_id===user.id);
  return card(`<h3>${esc(t.title)}</h3><p class="mute">${esc(t.course)}${t.published?'':' (draft)'}</p>${r?`Score: ${r.score}/${r.total}`:t.published&&!staff?`<button class="btn" data-test="${t.id}">Start</button>`:''}${me.role==='admin'&&!t.published?`<button class="btn" data-publish="${t.id}">Publish</button>`:''}`)}))
 +(staff?list('Results',R.map(r=>card(`${esc(r.student)}: ${r.score}/${r.total}`))):'')
 +'<div id="work"></div>'
 +list('Bookmarks',B.map(b=>card(`<a href="${esc(b.lessons?.url)}">${esc(b.lessons?.title)}</a>`)))
 +F('find','Search lessons',I('text','Title'),'Search')+'<div id="found" class="grid"></div>'
 +list('Payments',O.map(o=>card(`${esc(o.course)}: ${o.currency} ${o.amount}, ${o.status}`)))
 +(staff?F('na','New assignment',course+I('title','Title')+I('instructions','Instructions')+I('due','Due date','date',''),'Create')
  +F('nt','New test',course+I('title','Title'),'Create draft')
  +F('nq','Add question',`<label>Test<select name="test_id">${T.map(t=>`<option value="${t.id}">${esc(t.title)}</option>`).join('')}</select></label>`+I('q','Question')+[1,2,3,4].map(i=>I('o'+i,'Option '+i)).join('')+I('correct','Correct option (1-4)','number','required min="1" max="4"'),'Add'):'');
 const after=async q=>{const r=await q;if(r.error)say(r.error.message);else await extra();return r};
 on('find',async d=>{const r=await db.from('lessons').select('*').ilike('title',`%${d.text}%`).limit(20);
  document.getElementById('found').innerHTML=rows(r).map(l=>card(`<a href="${esc(l.url)}">${esc(l.title)}</a><br><button class="btn" data-mark="${l.id}">Bookmark</button>`)).join('')||'<p>No results.</p>';return r});
 if(staff){
  on('na',d=>after(db.from('assignments').insert({...d,due:d.due||null})));
  on('nt',d=>after(db.from('tests').insert(d)));
  on('nq',d=>after(db.from('questions').insert({test_id:d.test_id,q:d.q,options:[d.o1,d.o2,d.o3,d.o4],correct:d.correct})));
 }
 more.onclick=async e=>{const d=e.target.dataset,w=document.getElementById('work');
  if(d.mark)await after(db.from('bookmarks').insert({lesson_id:+d.mark}));
  if(d.publish)await after(db.from('tests').update({published:true}).eq('id',+d.publish));
  if(d.sub){w.innerHTML=F('ans','Your answer',I('answer','Answer'),'Submit');on('ans',v=>after(db.from('submissions').insert({assignment_id:+d.sub,student:me.name||'',answer:v.answer})))}
  if(d.grade){w.innerHTML=F('gr','Marks',I('marks','Marks','number')+I('feedback','Feedback'),'Save');on('gr',v=>after(db.from('submissions').update(v).eq('assignment_id',+d.grade).eq('user_id',d.user)))}
  if(d.test){const q=rows(await db.rpc('get_test',{tid:+d.test}));
   w.innerHTML=F('quiz','Test',q.map(x=>`<fieldset><legend>${esc(x.q)}</legend>${x.options.map((o,i)=>`<label><input style="width:auto" type="radio" name="${x.id}" value="${i+1}"> ${esc(o)}</label><br>`).join('')}</fieldset>`).join(''),'Submit test');
   on('quiz',v=>after(db.rpc('submit_test',{tid:+d.test,ans:v})))}
  if(d.sub||d.grade||d.test)w.scrollIntoView();
 };
}
if(db)db.auth.onAuthStateChange(()=>setTimeout(extra,0));
