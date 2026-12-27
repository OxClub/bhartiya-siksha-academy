const app=document.getElementById('app'), say=t=>document.getElementById('msg').textContent=t;
const F=(id,title,body,btn)=>`<section><h2>${title}</h2><form id="${id}">${body}<button class="btn main">${btn}</button></form></section>`;
const I=(n,label,type='text',extra='required')=>`<label>${label}<input name="${n}" type="${type}" ${extra}></label>`;
const on=(id,fn)=>document.getElementById(id).onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;
 const {error}=await fn(Object.fromEntries(new FormData(e.target)))||{};b.disabled=false;say(error?error.message:'Done.');};
const opts=Object.keys(COURSES).map(k=>`<option>${k}</option>`).join('');
function auth(){
 app.innerHTML=F('in','Login',I('email','Email','email')+I('password','Password','password'),'Login')
 +F('up','New student',I('name','Name')+I('email','Email','email')+`<label>Class / exam<select name="class">${opts}</select></label>`+I('password','Password (8+)','password','required minlength="8"'),'Register')
 +F('re','Forgot password',I('email','Email','email'),'Send reset link');
 on('in',async d=>{const r=await db.auth.signInWithPassword(d);if(!r.error)render();return r});
 on('up',d=>db.auth.signUp({email:d.email,password:d.password,options:{data:{name:d.name,class:d.class},emailRedirectTo:location.href}}));
 on('re',d=>db.auth.resetPasswordForEmail(d.email,{redirectTo:location.href}));
}
async function render(){
 const {data:{user}}=await db.auth.getUser(); if(!user) return auth();
 const {data:me,error}=await db.from('profiles').select('*').eq('id',user.id).single(); if(error) return say(error.message);
 const admin=me.role==='admin', staff=me.role!=='student';
 const [L,P,T,U]=await Promise.all([db.from('lessons').select('*').order('id',{ascending:false}).limit(200),db.from('progress').select('lesson_id'),db.from('tickets').select('*').order('id',{ascending:false}),db.from('profiles').select('*')]);
 const done=new Set((P.data||[]).map(x=>x.lesson_id));
 app.innerHTML=`<section><h2>${esc(me.name)} (${me.role})</h2><button class="btn" id="out">Sign out</button></section>
 <section><h2>Lessons</h2><div class="grid">${(L.data||[]).map(l=>`<div class="card"><h3>${esc(l.title)}</h3><p class="mute">${esc(l.course)}, ${esc(l.subject)}${l.published?'':' (draft)'}</p><a href="${esc(l.url)}" target="_blank" rel="noopener">Open</a><br>${done.has(l.id)?'Completed':`<button class="btn" data-done="${l.id}">Mark complete</button>`}${admin&&!l.published?`<button class="btn" data-pub="${l.id}">Publish</button>`:''}</div>`).join('')||'<p>No lessons yet.</p>'}</div></section>`
 +(staff?F('les','Add lesson',`<label>Course<select name="course">${opts}</select></label>`+I('subject','Subject')+I('title','Title')+I('url','Link (https)','url'),'Save'):'')
 +(admin?F('rol','Set role',`<label>User<select name="id">${(U.data||[]).map(u=>`<option value="${u.id}">${esc(u.name)} (${u.role})</option>`).join('')}</select></label><label>Role<select name="role"><option>student</option><option>teacher</option><option>admin</option></select></label>`+I('courses','Teacher courses, e.g. class-6,jee','text',''),'Update')+F('ann','Announcement',I('body','Message'),'Publish'):F('tic','Support',I('message','Your problem','text','required maxlength="2000"'),'Send'))
 +`<section><h2>Support tickets</h2>${(T.data||[]).map(t=>`<p class="card">${esc(t.message)}</p>`).join('')||'<p>None.</p>'}</section>`;
 const after=async q=>{const r=await q;if(!r.error)await render();return r};
 document.getElementById('out').onclick=async()=>{await db.auth.signOut();auth()};
 if(!staff&&!me.class){app.insertAdjacentHTML('afterbegin',F('cls','Choose your class',`<label>Class<select name="class">${opts}</select></label>`,'Save'));on('cls',d=>after(db.rpc('set_class',{c:d.class})))}
 app.onclick=async e=>{const {done:d,pub}=e.target.dataset;if(!d&&!pub)return;
  const r=await after(d?db.from('progress').insert({lesson_id:+d}):db.from('lessons').update({published:true}).eq('id',+pub));if(r.error)say(r.error.message)};
 if(staff)on('les',d=>after(db.from('lessons').insert({...d,published:admin})));
 if(admin){on('rol',d=>after(db.from('profiles').update({role:d.role,courses:d.courses.split(',').map(s=>s.trim()).filter(Boolean)}).eq('id',d.id)));on('ann',d=>after(db.from('announcements').insert(d)))}
 else on('tic',d=>after(db.from('tickets').insert(d)));
}
if(!db) say('Login is not set up yet. See README.');
else{db.auth.onAuthStateChange(e=>{if(e==='PASSWORD_RECOVERY')setTimeout(()=>{app.innerHTML=F('np','New password',I('password','Password','password','required minlength="8"'),'Save');on('np',d=>db.auth.updateUser(d))},500)});render();}
