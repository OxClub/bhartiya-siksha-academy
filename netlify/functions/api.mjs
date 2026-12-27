import { getStore } from '@netlify/blobs';
import { randomBytes, scrypt as _scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
const scrypt = promisify(_scrypt);

export const config = { path: '/api/*' };

const CATS = ['Class 6','Class 7','Class 8','Class 9','Class 10','Class 11','Class 12','JEE Main','JEE Advanced','NEET'];
const CHUNK = 3 * 1024 * 1024;               // stays within Netlify’s request limit
const MAX_FILE = 200 * 1024 * 1024;

const db = () => getStore({ name: 'bsa-data', consistency: 'strong' });
const files = () => getStore({ name: 'bsa-files', consistency: 'strong' });
const get = (k) => db().get(k, { type: 'json' });
const put = (k, v) => db().setJSON(k, v);
const create = async (k, v) => (await db().setJSON(k, v, { onlyIfNew: true })).modified;
const del = (k) => db().delete(k);
const all = async (prefix) => {
  const { blobs } = await db().list({ prefix });
  return (await Promise.all(blobs.map((b) => get(b.key)))).filter(Boolean);
};

class Err extends Error { constructor(msg, code = 400) { super(msg); this.code = code; } }
const need = (cond, msg, code) => { if (!cond) throw new Err(msg, code); };
const newId = () => Date.now().toString(36) + randomBytes(6).toString('hex');
const sha = (s) => createHash('sha256').update(s).digest('hex');
const str = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const isId = (v) => typeof v === 'string' && /^[a-z0-9]{8,40}$/.test(v);

async function hash(pass, salt = randomBytes(16).toString('hex')) {
  return salt + ':' + (await scrypt(pass, salt, 32)).toString('hex');
}
async function verify(pass, stored) {
  return timingSafeEqual(Buffer.from(await hash(pass, stored.split(':')[0])), Buffer.from(stored));
}
const pub = (u) => u && ({ id: u.id, role: u.role, name: u.name, email: u.email, phone: u.phone, cls: u.cls, subject: u.subject, qualification: u.qualification, status: u.status });

function cookie(token, age) {
  return `bsa=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
}
async function startSession(u) {
  const token = randomBytes(32).toString('hex');
  await put('session/' + sha(token), { uid: u.id, pwv: u.pwv, exp: Date.now() + 14 * 864e5 });
  return cookie(token, 14 * 86400);
}
const tokenOf = (req) => /(?:^|;\s*)bsa=([a-f0-9]{64})/.exec(req.headers.get('cookie') || '')?.[1];
async function current(req) {
  const t = tokenOf(req);
  if (!t) return null;
  const s = await get('session/' + sha(t));
  if (!s || s.exp < Date.now()) return null;
  const u = await get('user/' + s.uid);
  return u && u.status !== 'blocked' && u.pwv === s.pwv ? u : null;
}

async function makeUser(b, role) {
  const email = str(b.email).toLowerCase();
  need(str(b.name) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Enter your name and a valid email.');
  need(typeof b.password === 'string' && b.password.length >= 8, 'Password must be at least 8 characters.');
  if (role !== 'admin') need(/^[6-9]\d{9}$/.test(str(b.phone)), 'Enter a valid 10-digit mobile number.');
  if (role === 'student') need(CATS.includes(b.cls), 'Select a class or exam.');
  if (role === 'teacher') need(str(b.subject) && str(b.qualification), 'Enter your subject and qualification.');
  const u = { id: newId(), role, name: str(b.name, 80), email, phone: str(b.phone, 10), cls: str(b.cls, 20), subject: str(b.subject, 80),
    qualification: str(b.qualification, 120), status: role === 'teacher' ? 'pending' : 'active', pass: await hash(b.password), pwv: newId() };
  need(await create('email/' + sha(email), u.id), 'An account with this email already exists.');
  await put('user/' + u.id, u);
  return u;
}

const orderKey = (uid, cid) => `order/${uid}_${cid}`;
async function hasAccess(u, c) {
  if (!u) return false;
  if (u.role === 'admin' || c.teacher === u.id) return true;
  return c.status === 'published' && (await get(orderKey(u.id, c.id)))?.status === 'approved';
}
async function courseOf(id) {
  need(isId(id), 'Course not found.', 404);
  const c = await get('course/' + id);
  need(c, 'Course not found.', 404);
  return c;
}
async function ownCourse(u, id) {
  const c = await courseOf(id);
  need(u.role === 'admin' || (u.role === 'teacher' && u.status === 'active' && c.teacher === u.id), 'You do not have permission.', 403);
  return c;
}
async function lessonFor(u, cid, lid) {
  const c = await courseOf(cid);
  need(isId(lid), 'Lesson not found.', 404);
  const l = await get(`lesson/${cid}/${lid}`);
  need(l && l.ready, 'Lesson not found.', 404);
  need((await hasAccess(u, c)) || (l.free && c.status === 'published'), 'Buy the course to view this lesson.', 403);
  return l;
}
async function removeFile(l) {
  for (let i = 0; i < (l.parts || 0); i++) await files().delete(`${l.id}/${i}`);
}

// ---------- routes ----------
const routes = {
  async 'GET me'({ u }) {
    return { user: pub(u), settings: (await get('settings')) || {}, hasAdmin: !!(await get('admin')) };
  },
  async 'POST setup'({ b }) {
    // only the hash of the one-time setup key is stored here; useless once the admin exists
    const keyHash = process.env.SETUP_KEY ? sha(process.env.SETUP_KEY) : '93cb26f64e316339d9e502d41ad5ff86a6e0139c289655787a32aeea0be5e415';
    need(!(await get('admin')), 'Setup is already complete.', 403);
    need(timingSafeEqual(Buffer.from(sha(String(b.key))), Buffer.from(keyHash)), 'Incorrect setup key.', 403);
    const u = await makeUser(b, 'admin');
    await put('admin', { id: u.id });
    return { user: pub(u), _cookie: await startSession(u) };
  },
  async 'POST register'({ b }) {
    const u = await makeUser(b, b.role === 'teacher' ? 'teacher' : 'student');
    return { user: pub(u), _cookie: await startSession(u) };
  },
  async 'POST login'({ b }) {
    const email = str(b.email).toLowerCase();
    const k = 'attempt/' + sha(email);
    let a = await get(k);
    if (!a || a.until < Date.now()) a = { n: 0, until: Date.now() + 9e5 };
    need(a.n < 8, 'Too many failed attempts. Try again after 15 minutes.', 429);
    const id = await get('email/' + sha(email));
    const u = id && (await get('user/' + id));
    if (!u || u.status === 'blocked' || !(await verify(String(b.password || ''), u.pass))) {
      await put(k, { n: a.n + 1, until: a.until });
      throw new Err('Wrong email or password (or the account is blocked).', 401);
    }
    await del(k);
    return { user: pub(u), _cookie: await startSession(u) };
  },
  async 'POST logout'({ req }) {
    const t = tokenOf(req);
    if (t) await del('session/' + sha(t));
    return { _cookie: cookie('', 0) };
  },
  async 'POST profile'({ b, u }) {
    need(u, 'Please log in first.', 401);
    need(str(b.name) && /^[6-9]\d{9}$/.test(str(b.phone)), 'Enter your name and a valid mobile number.');
    await put('user/' + u.id, { ...u, name: str(b.name, 80), phone: str(b.phone) });
    return {};
  },
  async 'POST password'({ b, u }) {
    need(u, 'Please log in first.', 401);
    need(await verify(String(b.old || ''), u.pass), 'Current password is incorrect.');
    need(String(b.password || '').length >= 8, 'New password must be 8 or more characters.');
    const next = { ...u, pass: await hash(b.password), pwv: newId() };
    await put('user/' + u.id, next);
    return { _cookie: await startSession(next) };
  },

  async 'GET courses'() {
    return { courses: (await all('course/')).filter((c) => c.status === 'published').sort((a, b) => b.id.localeCompare(a.id)) };
  },
  async 'GET course'({ q, u }) {
    const c = await courseOf(q.get('id'));
    const access = await hasAccess(u, c);
    need(c.status === 'published' || access, 'Course not found.', 404);
    const lessons = (await all(`lesson/${c.id}/`)).filter((l) => l.ready).sort((a, b) => a.id.localeCompare(b.id))
      .map((l) => ({ id: l.id, title: l.title, type: l.type, free: l.free, open: access || (l.free && c.status === 'published') }));
    const order = u ? await get(orderKey(u.id, c.id)) : null;
    return { course: c, lessons, access, order: order?.status || null };
  },
  async 'POST course'({ b, u }) {
    need(u && (u.role === 'admin' || (u.role === 'teacher' && u.status === 'active')), 'You do not have permission.', 403);
    const price = Number(b.price);
    need(str(b.title) && str(b.subject) && str(b.description) && CATS.includes(b.category) && Number.isInteger(price) && price >= 0 && price < 1e6, 'Fill in all details correctly.');
    const old = b.id ? await ownCourse(u, b.id) : null;
    const c = { ...(old || { id: newId(), teacher: u.id, teacherName: u.name, status: u.role === 'admin' ? 'published' : 'pending' }),
      title: str(b.title, 120), subject: str(b.subject, 60), category: b.category, description: str(b.description, 3000), price };
    await put('course/' + c.id, c);
    return { id: c.id };
  },
  async 'GET mine'({ u }) {
    need(u, 'Please log in first.', 401);
    const orders = await all('order/');
    if (u.role === 'student') return { orders: orders.filter((o) => o.uid === u.id).sort((a, b) => b.date - a.date) };
    const courses = (await all('course/')).filter((c) => c.teacher === u.id)
      .map((c) => ({ ...c, students: orders.filter((o) => o.cid === c.id && o.status === 'approved').length }));
    return { courses };
  },

  async 'POST lesson'({ b, u }) {
    need(u, 'Please log in first.', 401);
    const c = await ownCourse(u, b.course);
    need(str(b.title) && ['pdf', 'video', 'youtube'].includes(b.type), 'Enter a title and type.');
    const l = { id: newId(), title: str(b.title, 120), type: b.type, free: !!b.free, ready: false };
    if (b.type === 'youtube') {
      const m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/.exec(str(b.youtube, 300));
      need(m, 'Enter a valid YouTube link.');
      Object.assign(l, { youtube: m[1], ready: true });
    } else {
      need(Number.isInteger(b.size) && b.size > 0 && b.size <= MAX_FILE, 'File must be 200 MB or smaller.');
      Object.assign(l, { size: b.size, parts: Math.ceil(b.size / CHUNK) });
    }
    await put(`lesson/${c.id}/${l.id}`, l);
    return { id: l.id, chunk: CHUNK, parts: l.parts || 0 };
  },
  async 'POST upload'({ q, u, raw }) {
    need(u, 'Please log in first.', 401);
    const c = await ownCourse(u, q.get('course'));
    const lid = q.get('lesson'), i = Number(q.get('part'));
    need(isId(lid), 'Lesson not found.', 404);
    const l = await get(`lesson/${c.id}/${lid}`);
    need(l && !l.ready && Number.isInteger(i) && i >= 0 && i < l.parts, 'Invalid upload.');
    const data = await raw();
    need(data.byteLength === (i === l.parts - 1 ? l.size - i * CHUNK : CHUNK), 'Part of the file is incomplete.');
    if (i === 0) {
      const h = Buffer.from(data.slice(0, 12));
      const mime = h.subarray(0, 5).toString() === '%PDF-' ? 'application/pdf' : h.subarray(4, 8).toString() === 'ftyp' ? 'video/mp4'
        : h.readUInt32BE(0) === 0x1a45dfa3 ? 'video/webm' : '';
      need(l.type === 'pdf' ? mime === 'application/pdf' : mime.startsWith('video/'), l.type === 'pdf' ? 'Only PDF files are allowed.' : 'Only MP4 or WebM videos are allowed.');
      await put('mime/' + l.id, mime);
    }
    await files().set(`${l.id}/${i}`, data);
    return {};
  },
  async 'POST finish'({ b, u }) {
    need(u, 'Please log in first.', 401);
    const c = await ownCourse(u, b.course);
    need(isId(b.lesson), 'Lesson not found.', 404);
    const k = `lesson/${c.id}/${b.lesson}`;
    const l = await get(k);
    need(l, 'Lesson not found.', 404);
    const have = (await files().list({ prefix: l.id + '/' })).blobs.length;
    need(have === l.parts, 'Upload did not finish. Please try again.');
    await put(k, { ...l, mime: await get('mime/' + l.id), ready: true });
    return {};
  },
  async 'POST delete-lesson'({ b, u }) {
    need(u, 'Please log in first.', 401);
    const c = await ownCourse(u, b.course);
    need(isId(b.lesson), 'Lesson not found.', 404);
    const l = await get(`lesson/${c.id}/${b.lesson}`);
    if (l) { await removeFile(l); await del(`lesson/${c.id}/${l.id}`); }
    return {};
  },
  async 'GET lesson'({ q, u }) {
    const l = await lessonFor(u, q.get('course'), q.get('lesson'));
    return { lesson: { id: l.id, title: l.title, type: l.type, youtube: l.youtube, parts: l.parts, mime: l.mime } };
  },
  // video player: one chunk per Range request
  async 'GET file'({ q, u, req }) {
    const l = await lessonFor(u, q.get('course'), q.get('lesson'));
    need(l.parts, 'File not found.', 404);
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
    let start = 0, end = l.size - 1;
    if (m && m[1]) { start = Number(m[1]); if (m[2]) end = Math.min(end, Number(m[2])); }
    else if (m && m[2]) start = Math.max(0, l.size - Number(m[2]));
    need(start <= end, 'Invalid range.', 416);
    const i = Math.floor(start / CHUNK);
    end = Math.min(end, (i + 1) * CHUNK - 1);
    const part = await files().get(`${l.id}/${i}`, { type: 'arrayBuffer' });
    need(part, 'File not found.', 404);
    return new Response(part.slice(start - i * CHUNK, end - i * CHUNK + 1), { status: 206, headers: {
      'content-type': l.mime, 'accept-ranges': 'bytes', 'content-range': `bytes ${start}-${end}/${l.size}`, 'cache-control': 'private, no-store' } });
  },
  // PDF: chunks are joined in the browser
  async 'GET part'({ q, u }) {
    const l = await lessonFor(u, q.get('course'), q.get('lesson'));
    const i = Number(q.get('part'));
    need(Number.isInteger(i) && i >= 0 && i < l.parts, 'File not found.', 404);
    return new Response(await files().get(`${l.id}/${i}`, { type: 'arrayBuffer' }), { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'private, no-store' } });
  },

  async 'POST buy'({ b, u }) {
    need(u && u.role === 'student', 'Log in with a student account.', 403);
    const c = await courseOf(b.course);
    need(c.status === 'published', 'Course not found.', 404);
    const k = orderKey(u.id, c.id);
    const old = await get(k);
    need(!old || old.status === 'rejected', 'You already have an order for this course.');
    const free = c.price === 0, utr = free ? '' : str(b.utr, 12);
    if (!free) {
      need((await get('settings'))?.upi, 'Online payment is not set up yet.');
      need(/^\d{12}$/.test(utr), 'Enter the correct 12-digit UTR / Transaction ID.');
      need(await create('utr/' + utr, k), 'This Transaction ID has already been used.');
    }
    await put(k, { uid: u.id, cid: c.id, title: c.title, amount: c.price, utr, status: free ? 'approved' : 'pending', date: Date.now() });
    return { status: free ? 'approved' : 'pending' };
  },

  async 'GET admin'({ u }) {
    need(u?.role === 'admin', 'You do not have permission.', 403);
    const users = await all('user/');
    const byId = Object.fromEntries(users.map((x) => [x.id, x]));
    return {
      users: users.filter((x) => x.role !== 'admin').map(pub),
      courses: await all('course/'),
      orders: (await all('order/')).map((o) => ({ ...o, name: byId[o.uid]?.name, phone: byId[o.uid]?.phone })).sort((a, b) => b.date - a.date),
    };
  },
  async 'POST admin'({ b, u }) {
    need(u?.role === 'admin', 'You do not have permission.', 403);
    if (b.action === 'settings') await put('settings', { upi: str(b.upi, 100), phone: str(b.phone, 20), email: str(b.email, 100) });
    else if (b.action === 'course') {
      need(['published', 'hidden'].includes(b.status), 'Invalid status.');
      await put('course/' + b.id, { ...(await courseOf(b.id)), status: b.status });
    } else if (b.action === 'order') {
      need(isId(b.uid) && isId(b.cid) && ['approved', 'rejected'].includes(b.status), 'Invalid request.');
      const k = orderKey(b.uid, b.cid), o = await get(k);
      need(o, 'Order not found.', 404);
      if (o.utr && b.status === 'rejected') await del('utr/' + o.utr);
      if (o.utr && b.status === 'approved' && o.status === 'rejected') need(await create('utr/' + o.utr, k), 'This UTR is used in another order.');
      await put(k, { ...o, status: b.status });
    } else {
      need(isId(b.id), 'User not found.', 404);
      const x = await get('user/' + b.id);
      need(x && x.role !== 'admin', 'User not found.', 404);
      if (b.action === 'status') { need(['active', 'blocked'].includes(b.status), 'Invalid status.'); await put('user/' + x.id, { ...x, status: b.status }); }
      else if (b.action === 'reset') {
        const password = randomBytes(6).toString('hex');
        await put('user/' + x.id, { ...x, pass: await hash(password), pwv: newId() });
        return { password };
      } else throw new Err('Invalid request.');
    }
    return {};
  },
};

export default async (req) => {
  const url = new URL(req.url);
  const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });
  try {
    const name = url.pathname.replace(/^\/api\//, '');
    const route = routes[`${req.method} ${name}`];
    need(route, 'Not found', 404);
    let b = {};
    if (req.method === 'POST') {
      need(req.headers.get('x-bsa') === '1', 'Request not allowed.', 403); // CSRF protection
      if (name !== 'upload') b = (await req.json().catch(() => null)) || {};
    }
    const out = await route({ req, b, q: url.searchParams, u: await current(req), raw: () => req.arrayBuffer() });
    if (out instanceof Response) return out;
    const { _cookie, ...data } = out;
    return json(data, 200, _cookie ? { 'set-cookie': _cookie } : {});
  } catch (e) {
    if (e instanceof Err) return json({ error: e.message }, e.code);
    console.error(e);
    return json({ error: 'Server error. Please try again later.' }, 500);
  }
};
