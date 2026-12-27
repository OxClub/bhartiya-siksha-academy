const CATS = ['Class 6','Class 7','Class 8','Class 9','Class 10','Class 11','Class 12','JEE Main','JEE Advanced','NEET'];
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const money = (n) => (n > 0 ? '₹' + Number(n).toLocaleString('en-IN') : 'FREE');
const st = (s) => `<span class="st ${esc(s)}">${esc(s)}</span>`;
let me = null, settings = {}, hasAdmin = true, blobUrl = null;

async function api(path, body, raw) {
  const opt = body === undefined ? {} : { method: 'POST', headers: { 'x-bsa': '1', 'content-type': raw ? 'application/octet-stream' : 'application/json' }, body: raw ? body : JSON.stringify(body) };
  const r = await fetch('/api/' + path, opt);
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'No response from server (' + r.status + ')');
  return d;
}
async function refresh() {
  const d = await api('me');
  me = d.user; settings = d.settings; hasAdmin = d.hasAdmin;
  const panel = me && { admin: ['#/admin', 'Admin Panel'], teacher: ['#/teacher', 'Teacher Panel'], student: ['#/my', 'My Courses'] }[me.role];
  $('#auth').innerHTML = me ? `<a href="${panel[0]}">${panel[1]}</a><a href="#/account">Account</a><a href="#/logout">Logout</a>` : '<a href="#/login">Login</a><a href="#/register">Register</a>';
}
function toast(msg, bad) {
  const t = $('#toast'); t.textContent = msg; t.className = bad ? 'bad show' : 'show';
  clearTimeout(t.timer); t.timer = setTimeout(() => (t.className = ''), 6000);
}
const field = (name, label, type = 'text', value = '', extra = 'required') => `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
const select = (name, label, list, value) => `<label>${label}<select name="${name}" required>${list.map(([v, t]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const catOptions = CATS.map((c) => [c, c]);
const page = (html, narrow) => { $('#app').innerHTML = `<div class="w ${narrow ? 'narrow' : ''}">${html}</div>`; };
function onForm(id, fn) {
  const f = $(id);
  if (f) f.onsubmit = async (e) => {
    e.preventDefault();
    const btn = f.querySelector('button'); btn.disabled = true;
    try { await fn(Object.fromEntries(new FormData(f)), f); } catch (x) { toast(x.message, true); }
    btn.disabled = false;
  };
}
const go = (h) => { if (location.hash === h) route(); else location.hash = h; };
const panelOf = () => ({ admin: '#/admin', teacher: '#/teacher', student: '#/my' })[me.role];

const cards = (list) => list.length ? `<div class="grid">${list.map((c) => `<a class="card" href="#/course/${c.id}"><small>${esc(c.category)} • ${esc(c.subject)}</small><h3>${esc(c.title)}</h3><p>👨‍🏫 ${esc(c.teacherName)}</p><b>${money(c.price)}</b></a>`).join('')}</div>`
  : '<div class="box"><h3>Courses coming soon 📚</h3></div>';

const views = {
  async courses(cat) {
    cat = decodeURIComponent(cat || '');
    const { courses } = await api('courses');
    page(`<h2>${esc(cat || 'All')} Courses</h2><div class="tabs"><a href="#/courses" class="${cat ? '' : 'on'}">All</a>${CATS.map((c) => `<a href="#/courses/${encodeURIComponent(c)}" class="${c === cat ? 'on' : ''}">${c}</a>`).join('')}</div>${cards(courses.filter((c) => !cat || c.category === cat))}`);
  },
  async register(role) {
    if (me) return go(panelOf());
    const t = role === 'teacher';
    page(`<div class="tabs"><a href="#/register" class="${t ? '' : 'on'}">Student</a><a href="#/register/teacher" class="${t ? 'on' : ''}">Teacher</a></div>
    <form class="box form" id="f"><h2>${t ? 'Teacher' : 'Student'} Registration</h2>${field('name', 'Full name')}${field('email', 'Email', 'email')}${field('phone', 'Mobile number', 'tel', '', 'required pattern="[6-9][0-9]{9}" maxlength="10"')}
    ${t ? field('subject', 'Subject') + field('qualification', 'Qualification') : select('cls', 'Class / Exam', [['', 'Select'], ...catOptions])}
    ${field('password', 'Password (8+ characters)', 'password', '', 'required minlength="8"')}${t ? '' : '<p class="note">If you are under 18, register with your parent’s permission.</p>'}<button class="btn">Register</button></form>`, true);
    onForm('#f', async (d) => { await api('register', { ...d, role: t ? 'teacher' : 'student' }); await refresh(); toast('Account created.'); go(panelOf()); });
  },
  async login() {
    if (me) return go(panelOf());
    page(`<form class="box form" id="f"><h2>Login</h2>${field('email', 'Email', 'email')}${field('password', 'Password', 'password')}<button class="btn">Login</button><p class="note">New here? <a href="#/register">Create an account</a>. Forgot your password? Contact the Academy.</p></form>`, true);
    onForm('#f', async (d) => { await api('login', d); await refresh(); go(panelOf()); });
  },
  async setup() {
    if (hasAdmin) return page('<div class="box">Setup is already complete.</div>', true);
    page(`<form class="box form" id="f"><h2>Admin Setup</h2>${field('key', 'Setup key', 'password')}${field('name', 'Your name')}${field('email', 'Admin email', 'email')}${field('password', 'Admin password', 'password', '', 'required minlength="8"')}<button class="btn">Create admin</button></form>`, true);
    onForm('#f', async (d) => { await api('setup', d); await refresh(); toast('Admin created. Now add your UPI ID in Settings.'); go('#/admin/settings'); });
  },
  async logout() { await api('logout', {}); await refresh(); go('#/login'); },
  async account() {
    if (!me) return go('#/login');
    page(`<h2>My Account</h2><p>${esc(me.email)} • ${esc(me.role)}</p><form class="box form" id="f">${field('name', 'Name', 'text', me.name)}${field('phone', 'Mobile', 'tel', me.phone)}<button class="btn">Save</button></form>
    <form class="box form" id="p"><h3>Change password</h3>${field('old', 'Current password', 'password')}${field('password', 'New password', 'password', '', 'required minlength="8"')}<button class="btn">Change</button></form>`, true);
    onForm('#f', async (d) => { await api('profile', d); await refresh(); toast('Profile updated.'); });
    onForm('#p', async (d, f) => { await api('password', d); f.reset(); toast('Password changed.'); });
  },
  async my() {
    if (me?.role !== 'student') return go('#/login');
    const { orders } = await api('mine');
    const have = orders.filter((o) => o.status === 'approved');
    page(`<h2>Welcome, ${esc(me.name)} 👋</h2><div class="tabs"><a class="on" href="#/my">My Courses</a><a href="#/courses">Buy Courses</a><a href="#/account">Profile</a></div>
    ${have.length ? `<div class="grid">${have.map((o) => `<a class="card" href="#/course/${o.cid}"><h3>📚 ${esc(o.title)}</h3><p>Start learning →</p></a>`).join('')}</div>` : '<div class="box">You have no courses yet.</div>'}
    <h3>Purchase History</h3><div class="scroll"><table><tr><th>Course</th><th>Amount</th><th>UTR</th><th>Status</th></tr>${orders.map((o) => `<tr><td>${esc(o.title)}</td><td>${money(o.amount)}</td><td>${esc(o.utr || '-')}</td><td>${st(o.status)}</td></tr>`).join('')}</table></div>`);
  },
  async course(id) {
    const { course: c, lessons, access, order } = await api('course?id=' + encodeURIComponent(id));
    let buy = '';
    if (access) buy = '<p>✅ You have access.</p>';
    else if (order === 'pending') buy = '<p>⏳ Payment verification is pending.</p>';
    else if (!me) buy = '<p><a class="btn" href="#/login">Log in to buy</a></p>';
    else if (me.role !== 'student') buy = '<p>A student account is required to buy.</p>';
    else if (c.price === 0) buy = '<form id="buy"><button class="btn">Join for free</button></form>';
    else if (!settings.upi) buy = '<p>Online payment is not set up yet.</p>';
    else {
      const link = 'upi://pay?pa=' + encodeURIComponent(settings.upi) + '&pn=Bhartiya%20Siksha%20Academy&cu=INR&am=' + c.price;
      buy = `<form id="buy" class="form"><p>1. Send <b>${money(c.price)}</b> to <code>${esc(settings.upi)}</code> (<a href="${esc(link)}">open UPI app</a>).<br>2. Enter the 12-digit UTR of your payment below.</p>${field('utr', 'UTR / Transaction ID', 'text', '', 'required inputmode="numeric" pattern="[0-9]{12}" maxlength="12"')}<button class="btn">Submit</button></form>`;
    }
    page(`<small>${esc(c.category)} • ${esc(c.subject)}</small><h2 class="left">${esc(c.title)}</h2><p>👨‍🏫 ${esc(c.teacherName)}</p><p class="pre">${esc(c.description)}</p>
    <div class="box"><h3>${money(c.price)}</h3>${buy}</div><h3>Lessons (${lessons.length})</h3>${lessons.map((l) => `<div class="lesson"><span>${l.type === 'pdf' ? '📄' : '▶️'} ${esc(l.title)} ${l.free ? '<span class="st">Free</span>' : ''}</span>${l.open ? `<a class="btn small" href="#/view/${c.id}/${l.id}">Open</a>` : '🔒'}</div>`).join('')}`);
    onForm('#buy', async (d) => { const r = await api('buy', { ...d, course: c.id }); toast(r.status === 'approved' ? 'Course added.' : 'Details received. The course opens once verified.'); route(); });
  },
  async view(cid, lid) {
    const q = `course=${encodeURIComponent(cid)}&lesson=${encodeURIComponent(lid)}`;
    const { lesson: l } = await api('lesson?' + q);
    let body;
    if (l.type === 'youtube') body = `<iframe class="player" src="https://www.youtube-nocookie.com/embed/${esc(l.youtube)}" allow="fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    else if (l.type === 'video') body = `<video class="player" controls playsinline controlslist="nodownload" src="/api/file?${q}"></video>`;
    else body = '<p id="pdf">Loading PDF…</p>';
    page(`<p><a href="#/course/${esc(cid)}">← Back to course</a></p><h2 class="left">${esc(l.title)}</h2>${body}`);
    if (l.type === 'pdf') {
      const parts = [];
      for (let i = 0; i < l.parts; i++) {
        const r = await fetch(`/api/part?${q}&part=${i}`);
        if (!r.ok) throw new Error('Could not load the PDF.');
        parts.push(await r.arrayBuffer());
      }
      blobUrl = URL.createObjectURL(new Blob(parts, { type: 'application/pdf' }));
      if ($('#pdf')) $('#pdf').innerHTML = `<a class="btn" href="${blobUrl}" target="_blank">📄 Open PDF</a>`;
    }
  },
  async teacher(id) {
    if (!me || me.role === 'student') return go('#/login');
    if (me.role === 'teacher' && me.status !== 'active') return page('<div class="box"><h3>⏳ Approval pending</h3><p>You can create courses once the admin approves your account.</p></div>', true);
    const data = id ? await api('course?id=' + encodeURIComponent(id)) : await api('mine');
    const c = data.course || {};
    const form = `<form class="box form" id="c"><h3>${id ? 'Edit course' : 'Create a new course'}</h3>${field('title', 'Course title', 'text', c.title)}${select('category', 'Class / Exam', catOptions, c.category)}${field('subject', 'Subject', 'text', c.subject)}
      <label>Description<textarea name="description" rows="3" required>${esc(c.description)}</textarea></label>${field('price', 'Price ₹ (0 = free)', 'number', c.price ?? 0, 'required min="0" max="999999"')}<button class="btn">Save course</button></form>`;
    if (!id) {
      page(`<h2>Teacher Panel</h2>${(data.courses || []).map((x) => `<div class="lesson"><span><b>${esc(x.title)}</b><br><small>${money(x.price)} • ${x.students} students • ${st(x.status)}</small></span><a class="btn small" href="#/teacher/${x.id}">Manage</a></div>`).join('')}${form}`, true);
    } else {
      page(`<p><a href="#/teacher">← All courses</a> • <a href="#/course/${c.id}">Preview</a> • ${st(c.status)}</p>${form}
      <form class="box form" id="l"><h3>Add a lesson</h3>${field('title', 'Title')}${select('type', 'Type', [['youtube', 'YouTube link'], ['pdf', 'PDF notes'], ['video', 'Video upload (MP4/WebM)']])}${field('youtube', 'YouTube link', 'url', '', '')}
      <label>File (PDF / video, max 200 MB)<input type="file" name="file" accept=".pdf,.mp4,.webm"></label><label class="check"><input type="checkbox" name="free"> Free preview</label><button class="btn">Add lesson</button><p class="note" id="prog">For large videos, a YouTube link works better.</p></form>
      ${data.lessons.map((l) => `<div class="lesson"><span>${esc(l.title)}</span><button class="btn small danger" data-del="${l.id}">Delete</button></div>`).join('')}`, true);
    }
    onForm('#c', async (d) => { const r = await api('course', { ...d, price: Number(d.price), id: id || undefined }); toast('Course saved.'); go('#/teacher/' + r.id); });
    onForm('#l', async (d, f) => {
      const file = f.file.files[0];
      if (d.type !== 'youtube' && !file) throw new Error('Choose a file.');
      const r = await api('lesson', { course: id, title: d.title, type: d.type, youtube: d.youtube, free: !!d.free, size: file?.size });
      if (r.parts) {
        try {
          for (let i = 0; i < r.parts; i++) {
            $('#prog').textContent = `Uploading: ${Math.round((i / r.parts) * 100)}% (do not close this page)`;
            await api(`upload?course=${id}&lesson=${r.id}&part=${i}`, file.slice(i * r.chunk, (i + 1) * r.chunk), true);
          }
          await api('finish', { course: id, lesson: r.id });
        } catch (x) { await api('delete-lesson', { course: id, lesson: r.id }).catch(() => {}); throw x; }
      }
      toast('Lesson added.'); route();
    });
    document.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => {
      if (!confirm('Delete this lesson?')) return;
      try { await api('delete-lesson', { course: id, lesson: b.dataset.del }); route(); } catch (x) { toast(x.message, true); }
    }));
  },
  async admin(tab = 'payments') {
    if (me?.role !== 'admin') return go('#/login');
    const d = await api('admin');
    const btn = (o, label, cls = '') => `<button class="btn small ${cls}" data-act='${esc(JSON.stringify(o))}'>${label}</button> `;
    const table = (head, rows) => `<div class="scroll"><table><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.join('')}</table></div>`;
    let body = '';
    if (tab === 'payments') body = '<p class="note">Before approving, match the UTR and amount in your bank / UPI app.</p>' + table(['Student', 'Course', 'UTR', 'Status', 'Action'], d.orders.map((o) => `<tr><td>${esc(o.name)}<br>${esc(o.phone)}</td><td>${esc(o.title)}<br>${money(o.amount)}</td><td>${esc(o.utr)}</td><td>${st(o.status)}</td><td>${o.status !== 'approved' ? btn({ action: 'order', uid: o.uid, cid: o.cid, status: 'approved' }, 'Approve') : ''}${o.status !== 'rejected' ? btn({ action: 'order', uid: o.uid, cid: o.cid, status: 'rejected' }, 'Reject', 'danger') : ''}</td></tr>`));
    else if (tab === 'courses') body = '<p><a class="btn" href="#/teacher">+ New course</a></p>' + table(['Course', 'Teacher', 'Status', 'Action'], d.courses.map((c) => `<tr><td><a href="#/teacher/${c.id}">${esc(c.title)}</a><br>${money(c.price)}</td><td>${esc(c.teacherName)}</td><td>${st(c.status)}</td><td>${c.status !== 'published' ? btn({ action: 'course', id: c.id, status: 'published' }, 'Publish') : btn({ action: 'course', id: c.id, status: 'hidden' }, 'Hide', 'danger')}</td></tr>`));
    else if (tab === 'settings') body = `<form class="box form" id="s">${field('upi', 'UPI ID (payments go here)', 'text', settings.upi, '')}${field('phone', 'Contact number', 'text', settings.phone, '')}${field('email', 'Contact email', 'email', settings.email, '')}<button class="btn">Save</button></form>`;
    else body = table(['Name', 'Detail', 'Status', 'Action'], d.users.filter((x) => x.role === (tab === 'teachers' ? 'teacher' : 'student')).map((x) => `<tr><td>${esc(x.name)}<br>${esc(x.email)}<br>${esc(x.phone)}</td><td>${esc(x.role === 'teacher' ? x.subject + ' / ' + x.qualification : x.cls)}</td><td>${st(x.status)}</td><td>${x.status !== 'active' ? btn({ action: 'status', id: x.id, status: 'active' }, 'Approve') : ''}${x.status !== 'blocked' ? btn({ action: 'status', id: x.id, status: 'blocked' }, 'Block', 'danger') : ''}${btn({ action: 'reset', id: x.id }, 'Reset password')}</td></tr>`));
    page(`<h2>Admin Panel</h2><div class="tabs">${['payments', 'teachers', 'courses', 'students', 'settings'].map((t) => `<a class="${t === tab ? 'on' : ''}" href="#/admin/${t}">${t}</a>`).join('')}</div>${body}`);
    document.querySelectorAll('[data-act]').forEach((b) => (b.onclick = async () => {
      try {
        const r = await api('admin', JSON.parse(b.dataset.act));
        if (r.password) alert('New temporary password: ' + r.password); else toast('Done.');
        route();
      } catch (x) { toast(x.message, true); }
    }));
    onForm('#s', async (v) => { await api('admin', { ...v, action: 'settings' }); await refresh(); toast('Settings saved.'); });
  },
};

async function route() {
  if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
  $('#t').checked = false;
  const h = location.hash;
  const isApp = h.startsWith('#/');
  $('#home').hidden = isApp; $('#app').hidden = !isApp;
  if (!isApp) { if (h) $(h)?.scrollIntoView(); return; }
  const [name, ...args] = h.slice(2).split('/');
  page('<p>Loading…</p>'); window.scrollTo(0, 0);
  try { await (views[name] || views.courses)(...args); }
  catch (x) { page(`<div class="box"><h3>${esc(x.message)}</h3><p><a href="#/courses">View courses</a></p></div>`, true); }
}
window.addEventListener('hashchange', route);
refresh().catch(() => toast('Could not connect to the server.', true)).finally(route);
