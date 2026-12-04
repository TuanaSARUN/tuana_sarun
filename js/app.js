/* ============ Ritim — yapılacaklar + alışkanlık takibi ============ */
'use strict';

/* ---------- Yardımcılar ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const vibrate = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (_) {} };
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
  del(k) { try { localStorage.removeItem(k); } catch (_) {} },
};

const fmtDay = new Intl.DateTimeFormat('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
const fmtMonth = new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric' });
const fmtShort = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' });

/* ---------- Sabitler ---------- */
const STATUS = [
  { id: 'todo', label: 'Yapılacak' },
  { id: 'doing', label: 'Yapılıyor' },
  { id: 'done', label: 'Bitti' },
];
const PRI = {
  low: { label: 'Düşük', every: 0, desc: 'Sadece alarm saatinde hatırlatılır' },
  med: { label: 'Orta', every: 180, desc: 'Bitene kadar 3 saatte bir hatırlatılır' },
  high: { label: 'Yüksek', every: 60, desc: 'Bitene kadar saatte bir hatırlatılır' },
};
const THEMES = [
  { id: 'lavanta', name: 'Lavanta', bg: '#f4f1ff', a: '#7c5cff', b: '#ff7ac6', t: '#1d1640' },
  { id: 'okyanus', name: 'Okyanus', bg: '#eef6fb', a: '#1683c9', b: '#1fc2b3', t: '#0d2635' },
  { id: 'seftali', name: 'Şeftali', bg: '#fff4ee', a: '#f0603f', b: '#ffb547', t: '#3a1d14' },
  { id: 'orman', name: 'Orman', bg: '#f0f6ef', a: '#2b8f52', b: '#b5cc3a', t: '#15281a' },
  { id: 'gece', name: 'Gece', bg: '#0f1020', a: '#8b7bff', b: '#ff7ac6', t: '#eceaff' },
  { id: 'neon', name: 'Neon', bg: '#0b0f14', a: '#19d9b9', b: '#ff4fa3', t: '#e7f6ff' },
];
const KUTLAMA = { id: 'kutlama', name: 'Kutlama', bg: '#fff5e8', a: '#ff4f8b', b: '#ffb800', t: '#3a1430' };
const AVATARS = ['', '😊', '😎', '🦊', '🐱', '🐼', '🌸', '⭐', '🚀', '🎧', '🌈', '🍀'];
const ZODIAC = [[1, 20, '♑ Oğlak'], [2, 19, '♒ Kova'], [3, 21, '♓ Balık'], [4, 20, '♈ Koç'], [5, 21, '♉ Boğa'], [6, 21, '♊ İkizler'],
  [7, 23, '♋ Yengeç'], [8, 23, '♌ Aslan'], [9, 23, '♍ Başak'], [10, 23, '♎ Terazi'], [11, 22, '♏ Akrep'], [12, 22, '♐ Yay'], [13, 0, '♑ Oğlak']];
const EMOJIS = ['💧', '📚', '🏃', '🧘', '🥗', '💊', '😴', '✍️', '🎯', '🧹', '🎸', '🌱', '☀️', '📵', '🙏', '💪', '🚶', '🍎', '🧠', '💻'];
const QUIET = { from: 22, to: 8 }; // 22:00–08:00 arası tekrar hatırlatma yok

const I = {
  today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  board: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="18" rx="2"/><rect x="14" y="3" width="7" height="11" rx="2"/></svg>',
  habit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5z"/></svg>',
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
  logo: '<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 26h7l4-11 7 22 5-15 3 4h10"/></svg>',
};

/* ---------- Durum ---------- */
let user = null;   // kullanıcı adı
let data = null;   // kullanıcının verisi
const ui = { tab: 'today', boardCol: 'todo', month: new Date(new Date().getFullYear(), new Date().getMonth(), 1), prevTabIdx: 0 };

const blank = name => ({
  name,
  tasks: [],
  habits: [],
  log: {},
  settings: { theme: 'lavanta', notify: false },
  seenTips: false,
});

/* Doğum günü: { today, days (kalan gün), age, sign } */
function bdayInfo() {
  if (!data || !data.birthday) return null;
  const [y, m, d] = data.birthday.split('-').map(Number);
  const now = new Date(); now.setHours(0, 0, 0, 0);
  let next = new Date(now.getFullYear(), m - 1, d);
  if (next < now) next = new Date(now.getFullYear() + 1, m - 1, d);
  const days = Math.round((next - now) / 864e5);
  const age = y > 1900 ? next.getFullYear() - y : null;
  const sign = ZODIAC.find(z => m < z[0] || (m === z[0] && d < z[1]))[2];
  return { today: days === 0, days, age, sign, next };
}
const effectiveTheme = () => { const b = bdayInfo(); return b && b.today && data.settings.bdayTheme !== false ? 'kutlama' : data.settings.theme; };

function save() { if (user && data) store.set('ritim_data_' + user, data); }
function applyTheme(t) {
  document.body.dataset.theme = t;
  const th = THEMES.concat(KUTLAMA).find(x => x.id === t);
  if (th) $('meta[name="theme-color"]').setAttribute('content', th.bg);
}

/* ---------- Kimlik doğrulama (cihazda) ---------- */
async function hashPw(pw, salt) {
  const txt = salt + '::' + pw;
  if (crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 2166136261; // yedek: FNV-1a
  for (let i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 16777619); }
  return 'f' + (h >>> 0).toString(16);
}

function login(name) {
  user = name;
  data = store.get('ritim_data_' + name, null) || blank(name);
  data.settings = Object.assign({ theme: 'lavanta', notify: false }, data.settings);
  store.set('ritim_session', name);
  store.set('ritim_last_theme', data.settings.theme);
  applyTheme(effectiveTheme());
  const h = location.hash.slice(1);
  ui.tab = TABS.some(t => t.id === h) ? h : 'today';
  renderShell();
  tickReminders();
}
function logout() {
  save();
  store.del('ritim_session');
  user = null; data = null;
  renderAuth();
}

function renderAuth(mode = 'login') {
  applyTheme(store.get('ritim_last_theme', 'lavanta'));
  const users = store.get('ritim_users', {});
  if (!Object.keys(users).length) mode = 'register';
  $('#app').innerHTML = `
    <div class="blobs"><i></i><i></i></div>
    <main class="auth">
      <form class="auth-box" novalidate>
        <div class="logo">${I.logo}</div>
        <h1>Ritim</h1>
        <p class="tag">İşlerin ve alışkanlıkların tek yerde.</p>
        <div class="switcher">
          <span class="ind" style="transform:translateX(${mode === 'login' ? 0 : 100}%)"></span>
          <button type="button" data-m="login" class="${mode === 'login' ? 'on' : ''}">Giriş yap</button>
          <button type="button" data-m="register" class="${mode === 'register' ? 'on' : ''}">Hesap oluştur</button>
        </div>
        <div class="field"><label for="au">Kullanıcı adı</label>
          <input id="au" class="input" autocomplete="username" autocapitalize="off" placeholder="örn. tuana" required></div>
        <div class="field"><label for="ap">Şifre</label>
          <input id="ap" class="input" type="password" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" placeholder="En az 4 karakter" required></div>
        <p class="err" role="alert"></p>
        <button class="btn block" type="submit">${mode === 'login' ? 'Giriş yap' : 'Başla'}</button>
        <p class="note">🔒 Verilerin bu cihazda saklanır. Çıkış yapsan da her şey yerinde kalır.</p>
      </form>
    </main>`;
  const form = $('.auth-box');
  $$('.switcher button').forEach(b => b.onclick = () => renderAuth(b.dataset.m));
  form.onsubmit = async e => {
    e.preventDefault();
    const name = $('#au').value.trim().toLowerCase();
    const pw = $('#ap').value;
    const err = $('.err');
    const fail = msg => { err.textContent = msg; form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake'); vibrate(40); };
    if (name.length < 2) return fail('Kullanıcı adı en az 2 karakter olmalı.');
    if (pw.length < 4) return fail('Şifre en az 4 karakter olmalı.');
    const all = store.get('ritim_users', {});
    if (mode === 'register') {
      if (all[name]) return fail('Bu kullanıcı adı zaten var — giriş yapmayı dene.');
      const salt = uid();
      all[name] = { salt, hash: await hashPw(pw, salt) };
      store.set('ritim_users', all);
      const d = blank(name.charAt(0).toUpperCase() + name.slice(1));
      store.set('ritim_data_' + name, d);
    } else {
      const u = all[name];
      if (!u || u.hash !== await hashPw(pw, u.salt)) return fail('Kullanıcı adı veya şifre hatalı.');
    }
    login(name);
  };
  setTimeout(() => $('#au') && $('#au').focus(), 300);
}

/* ---------- Kabuk + navigasyon ---------- */
const TABS = [
  { id: 'today', label: 'Bugün', icon: I.today },
  { id: 'tasks', label: 'Görevler', icon: I.board },
  { id: 'habits', label: 'Alışkanlık', icon: I.habit },
  { id: 'settings', label: 'Ayarlar', icon: I.gear },
];

function renderShell() {
  const btn = t => `<button class="nav-btn" data-tab="${t.id}" aria-label="${t.label}">${t.icon}<span>${t.label}</span><i class="dot"></i></button>`;
  $('#app').innerHTML = `
    <div class="blobs"><i></i><i></i></div>
    <div class="shell"><div id="view"></div></div>
    <nav class="nav" aria-label="Ana menü">
      ${btn(TABS[0])}${btn(TABS[1])}
      <button class="fab" aria-label="Yeni ekle">${I.plus}</button>
      ${btn(TABS[2])}${btn(TABS[3])}
    </nav>`;
  $$('.nav-btn').forEach(b => b.onclick = () => go(b.dataset.tab));
  $('.fab').onclick = () => {
    vibrate(10);
    if (ui.tab === 'habits') habitSheet();
    else if (ui.tab === 'today') taskSheet(null, { today: true });
    else taskSheet(null, { status: ui.tab === 'tasks' ? ui.boardCol : 'todo' });
  };
  render();
}

function go(tab) {
  if (tab === ui.tab) return;
  ui.tab = tab;
  try { history.replaceState(null, '', '#' + tab); } catch (_) {}
  vibrate(8);
  render();
  window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
}

function render() {
  if (!data) return;
  const idx = TABS.findIndex(t => t.id === ui.tab);
  const back = idx < ui.prevTabIdx;
  ui.prevTabIdx = idx;
  $$('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === ui.tab));
  const v = $('#view');
  const views = { today: viewToday, tasks: viewTasks, habits: viewHabits, settings: viewSettings };
  v.innerHTML = `<section class="view ${back ? 'back' : ''}">${views[ui.tab]()}</section>`;
  const after = { today: bindToday, tasks: bindTasks, habits: bindHabits, settings: bindSettings };
  after[ui.tab]();
}
/* Görünümü animasyonsuz yeniden çiz (aynı sekmede güncelleme) */
function refresh() {
  const y = window.scrollY;
  render();
  $('#view .view').classList.add('still');
  window.scrollTo(0, y);
}

/* ---------- Veri yardımcıları ---------- */
const isHabitDone = (hid, key) => !!(data.log[key] && data.log[key][hid]);
function toggleHabit(hid, key = dkey()) {
  data.log[key] = data.log[key] || {};
  if (data.log[key][hid]) delete data.log[key][hid];
  else data.log[key][hid] = true;
  save();
  return !!data.log[key][hid];
}
const habitActive = (h, key) => (h.created || '0000') <= key;
function streak(h) {
  let n = 0;
  const d = new Date();
  if (!isHabitDone(h.id, dkey(d))) d.setDate(d.getDate() - 1); // bugün henüz yapılmadıysa seri bozulmaz
  while (isHabitDone(h.id, dkey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function dayRate(key) {
  const hs = data.habits.filter(h => habitActive(h, key));
  if (!hs.length) return null;
  const done = hs.filter(h => isHabitDone(h.id, key)).length;
  return { done, total: hs.length, pct: done / hs.length };
}
const sameDay = (iso, key) => iso && dkey(new Date(iso)) === key;
/* Alarmı ileri bir güne kurulmuş görev o gün gelene kadar "kilitli": bitirilemez, bugün listesinde görünmez */
const dueDay = t => t.due ? dkey(new Date(t.due)) : null;
const lockDay = t => { const d = dueDay(t); return d && d > dkey() ? d : null; };
function lockLabel(t) {
  const d = lockDay(t); if (!d) return '';
  const tmr = new Date(); tmr.setDate(tmr.getDate() + 1);
  return d === dkey(tmr) ? 'yarın' : fmtShort.format(new Date(t.due));
}
/* Bitirmeye izin var mı? Yoksa uyarı verir. */
function canFinish(t, el) {
  if (!lockDay(t)) return true;
  vibrate([30, 40, 30]);
  if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
  toast(`🔒 Bu görev ${lockLabel(t)} için planlı — o gün tamamlayabilirsin`);
  return false;
}
function tomorrowTasks() {
  const tmr = new Date(); tmr.setDate(tmr.getDate() + 1);
  const k = dkey(tmr);
  return data.tasks.filter(t => t.status !== 'done' && dueDay(t) === k).sort((a, b) => a.due.localeCompare(b.due));
}
function todayTasks() {
  const k = dkey();
  return data.tasks.filter(t => {
    if (lockDay(t)) return false;
    if (t.status === 'done') return sameDay(t.doneAt, k) && (t.today === k || (t.due && dkey(new Date(t.due)) <= k) || t.priority === 'high');
    return t.today === k || (t.due && dkey(new Date(t.due)) <= k) || t.priority === 'high';
  }).sort((a, b) => (a.status === 'done') - (b.status === 'done') || priRank(b) - priRank(a) || (a.due || '9').localeCompare(b.due || '9'));
}
const priRank = t => ({ low: 0, med: 1, high: 2 }[t.priority] || 0);

function dueBadge(t) {
  if (!t.due) return '';
  const d = new Date(t.due);
  const k = dkey(d), today = dkey();
  const tmr = new Date(); tmr.setDate(tmr.getDate() + 1);
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const day = k === today ? 'Bugün' : k === dkey(tmr) ? 'Yarın' : fmtShort.format(d);
  const late = t.status !== 'done' && d.getTime() < Date.now();
  return `<span class="badge ${late ? 'late' : ''}">⏰ ${day} ${time}</span>`;
}
const priBadge = t => `<span class="badge pri" data-pri="${t.priority}">${PRI[t.priority].label}</span>`;

/* ---------- BUGÜN ---------- */
function viewToday() {
  const k = dkey();
  const hour = new Date().getHours();
  const hello = hour < 6 ? 'İyi geceler' : hour < 12 ? 'Günaydın' : hour < 18 ? 'İyi günler' : 'İyi akşamlar';
  const habits = data.habits;
  const tasks = todayTasks();
  const tmr = tomorrowTasks();
  const hDone = habits.filter(h => isHabitDone(h.id, k)).length;
  const tDone = tasks.filter(t => t.status === 'done').length;
  const total = habits.length + tasks.length;
  const pct = total ? Math.round(((hDone + tDone) / total) * 100) : 0;
  const C = 2 * Math.PI * 40;
  const bd = bdayInfo();
  const msg = !total ? 'Hadi güne bir plan yaparak başla.' : pct === 100 ? 'Bugünü tamamladın! 🎉' : pct >= 50 ? 'Yarıyı geçtin, harika gidiyorsun.' : `${tasks.length - tDone ? `${tasks.length - tDone} görev` : `${habits.length - hDone} rutin`} seni bekliyor.`;

  return `
    <div class="hero ${bd && bd.today ? 'bday' : ''}">
      <div>
        <p class="eyebrow">${fmtDay.format(new Date())}</p>
        ${bd && bd.today
          ? `<h1>İyi ki doğdun,<br>${esc(data.name)}! 🎂</h1><p class="sub">${bd.age ? `${bd.age} yaşın kutlu olsun! ` : 'Bugün senin günün! '}Kendine iyi davran 💝</p>`
          : `<h1>${hello},<br>${esc(data.name)} ${data.avatar || '👋'}</h1><p class="sub" id="hero-msg">${msg}</p>`}
        ${bd && !bd.today && bd.days <= 7 ? `<span class="bday-chip">🎂 Doğum gününe ${bd.days} gün</span>` : ''}
      </div>
      <div class="ring" role="img" aria-label="Bugün yüzde ${pct} tamamlandı">
        <svg viewBox="0 0 100 100"><circle class="track" cx="50" cy="50" r="40"/>
        <circle class="bar" cx="50" cy="50" r="40" stroke-dasharray="${C}" stroke-dashoffset="${ui.ringOff ?? C}" data-target="${C * (1 - pct / 100)}"/></svg>
        <b>${pct}%</b>
      </div>
    </div>

    ${data.seenTips ? '' : `
    <div class="panel tips">
      <button class="close" data-act="tips" aria-label="Kapat">✕</button>
      <h3>3 adımda başla</h3>
      <ol>
        <li><span>🔁</span><div><b>Günlük rutinini ekle</b> — her gün yapacağın sabit şeyler.</div></li>
        <li><span>📋</span><div><b>Görev ekle</b> — Yapılacak → Yapılıyor → Bitti.</div></li>
        <li><span>👆</span><div>Kartı <b>sağa kaydır</b> ya da ▶ butonuna dokun, tek hamlede taşınsın.</div></li>
      </ol>
    </div>`}

    <div class="section-head"><h2>Günlük rutin</h2>${habits.length ? `<span class="pill-count">${hDone}/${habits.length}</span>` : ''}</div>
    ${habits.length ? `<div class="habit-grid">${habits.map((h, i) => habitPill(h, k, i)).join('')}</div>` : `
      <div class="empty"><span class="art">🌱</span><h3>Henüz rutinin yok</h3>
      <p>Su içmek, kitap okumak, yürüyüş… Her gün tekrar edeceğin şeyleri ekle, ayın sonunda grafiğini gör.</p>
      <button class="btn" data-act="new-habit">${I.plus} Rutin ekle</button></div>`}

    <div class="section-head"><h2>Bugün yapılacaklar</h2>${tasks.length ? `<span class="pill-count">${tDone}/${tasks.length}</span>` : ''}</div>
    ${tasks.length ? `<div class="task-list">${tasks.map((t, i) => taskRow(t, i)).join('')}</div>` : `
      <div class="empty"><span class="art">☀️</span><h3>Bugün için görev yok</h3>
      <p>Bugüne özel bir iş ya da saatli hatırlatıcı ekleyebilirsin.</p></div>`}
    <button class="add-today" data-act="add-today">${I.plus.replace('<svg', '<svg width="20" height="20"')} Bugüne özel görev / alarm ekle</button>
    ${tmr.length ? `<div class="section-head"><h2>Yarın için planlı</h2><span class="pill-count">${tmr.length}</span></div>
      <div class="task-list later">${tmr.map((t, i) => taskRow(t, i)).join('')}</div>` : ''}`;
}
function habitPill(h, k, i) {
  const done = isHabitDone(h.id, k);
  const s = streak(h);
  return `<button class="habit-pill ${done ? 'done' : ''}" data-habit="${h.id}" style="--i:${i}" aria-pressed="${done}">
    <span class="emo">${h.emoji}</span>
    <span class="txt"><span class="nm">${esc(h.name)}</span><span class="st">${s ? `🔥 ${s} gün seri` : 'Bugün başla'}</span></span>
    <span class="chk">${I.check}</span></button>`;
}
function taskRow(t, i) {
  const lock = lockDay(t);
  return `<div class="trow ${t.status === 'done' ? 'done' : ''} ${lock ? 'locked' : ''}" data-pri="${t.priority}" style="--i:${i}">
    <button class="tick" data-tick="${t.id}" aria-label="${lock ? `Kilitli: ${lockLabel(t)} açılır` : t.status === 'done' ? 'Geri al' : 'Tamamla'}">${lock ? '🔒' : I.check}</button>
    <button class="body" data-edit="${t.id}"><div class="tt">${esc(t.title)}</div>
      <div class="meta">${priBadge(t)}${dueBadge(t)}${t.status === 'doing' ? '<span class="badge">◐ Yapılıyor</span>' : ''}</div></button>
  </div>`;
}
function bindToday() {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const bar = $('.ring .bar'); if (bar) { bar.style.strokeDashoffset = bar.dataset.target; ui.ringOff = bar.dataset.target; }
  }));
  const bd = bdayInfo();
  if (bd && bd.today && data.bdayCelebrated !== dkey()) {
    data.bdayCelebrated = dkey(); save();
    setTimeout(() => { confetti(180); chime(); toast(`İyi ki doğdun ${data.name}! 🎉🎂`); }, 600);
  }
  const v = $('#view');
  v.onclick = e => {
    const a = e.target.closest('[data-act],[data-habit],[data-tick],[data-edit]');
    if (!a) return;
    if (a.dataset.habit) {
      const on = toggleHabit(a.dataset.habit);
      vibrate(on ? 15 : 5);
      a.classList.toggle('done', on);
      a.classList.remove('bump'); void a.offsetWidth; a.classList.add('bump');
      if (on) burst(a, 18);
      setTimeout(() => { refresh(); celebrateIfAll(); }, 380);
    } else if (a.dataset.tick) {
      const t = data.tasks.find(x => x.id === a.dataset.tick);
      const to = t.status === 'done' ? 'todo' : 'done';
      if (to === 'done' && !canFinish(t, a.closest('.trow'))) return;
      a.closest('.trow').classList.toggle('done', to === 'done');
      if (to === 'done') burst(a, 22);
      setStatus(t, to);
      vibrate(12);
      setTimeout(() => { refresh(); celebrateIfAll(); }, 420);
    } else if (a.dataset.edit) taskSheet(data.tasks.find(x => x.id === a.dataset.edit));
    else if (a.dataset.act === 'tips') { data.seenTips = true; save(); a.closest('.tips').animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.95)' }], 220).onfinish = refresh; }
    else if (a.dataset.act === 'new-habit') habitSheet();
    else if (a.dataset.act === 'add-today') taskSheet(null, { today: true });
  };
}
function celebrateIfAll() {
  const k = dkey();
  const t = todayTasks();
  const all = data.habits.length + t.length;
  const done = data.habits.filter(h => isHabitDone(h.id, k)).length + t.filter(x => x.status === 'done').length;
  if (all && done === all && data.celebrated !== k) {
    data.celebrated = k; save();
    confetti(140);
    toast('Bugünün hepsi tamam! Muhteşemsin 🎉');
  }
}

/* ---------- GÖREVLER (pano) ---------- */
function viewTasks() {
  const by = s => data.tasks.filter(t => t.status === s.id).sort((a, b) => priRank(b) - priRank(a) || (b.updated || '').localeCompare(a.updated || ''));
  const idx = STATUS.findIndex(s => s.id === ui.boardCol);
  return `
    <div class="page-head"><div><h1>Görevler</h1><p>Planla, başla, bitir.</p></div></div>
    <div class="seg" role="tablist">
      <span class="seg-ind" style="transform:translateX(${idx * 100}%)"></span>
      ${STATUS.map(s => `<button class="seg-btn ${s.id === ui.boardCol ? 'active' : ''}" role="tab" data-col="${s.id}" data-drop="${s.id}">${s.label}<span class="n">${by(s).length}</span></button>`).join('')}
    </div>
    <p class="hint"><kbd>→</kbd> sağa kaydır: ilerlet · <kbd>←</kbd> sola: geri al · basılı tut: sürükle</p>
    <div class="board" data-active="${ui.boardCol}">
      ${STATUS.map(s => {
        const list = by(s);
        return `<div class="col" data-drop="${s.id}">
          <div class="col-head"><span>${s.label}</span><span class="pill-count">${list.length}</span></div>
          <div class="cards">${list.length ? list.map((t, i) => card(t, i)).join('') : emptyCol(s.id)}</div>
        </div>`;
      }).join('')}
    </div>`;
}
function emptyCol(s) {
  const m = {
    todo: ['📝', 'Yapılacak bir şey yok', 'Sağ alttaki + ile yeni görev ekle.'],
    doing: ['🚀', 'Şu an üzerinde çalıştığın iş yok', 'Bir kartı sağa kaydırarak başlat.'],
    done: ['🏆', 'Henüz biten iş yok', 'Bitirdiklerin burada birikecek.'],
  }[s];
  return `<div class="empty"><span class="art">${m[0]}</span><h3>${m[1]}</h3><p>${m[2]}</p>${s === 'todo' ? `<button class="btn" data-act="new-task">${I.plus} Görev ekle</button>` : ''}</div>`;
}
function card(t, i) {
  const next = { todo: ['Başlat', I.play], doing: ['Bitir', I.check], done: ['Geri al', I.undo] }[t.status];
  return `<article class="card" data-id="${t.id}" data-pri="${t.priority}" data-status="${t.status}" style="--i:${i}">
    <div class="body">
      <h3>${esc(t.title)}</h3>
      ${t.note ? `<p class="note">${esc(t.note)}</p>` : ''}
      <div class="meta">${priBadge(t)}${dueBadge(t)}${lockDay(t) && t.status === 'doing' ? `<span class="badge">🔒 ${lockLabel(t)} bitirilebilir</span>` : ''}</div>
    </div>
    <button class="move" data-move="${t.id}" aria-label="${next[0]}" title="${next[0]}">${next[1]}</button>
  </article>`;
}
function setStatus(t, to) {
  t.status = to;
  t.updated = new Date().toISOString();
  t.doneAt = to === 'done' ? t.updated : null;
  save();
}
function moveTask(id, to, opts = {}) {
  const t = data.tasks.find(x => x.id === id);
  if (!t || t.status === to) return;
  const from = t.status;
  const el = $(`.card[data-id="${id}"]`);
  if (to === 'done' && !canFinish(t, el)) {
    if (el) { el.classList.remove('swiping'); el.classList.add('snap'); el.style.transform = ''; el.style.opacity = ''; setTimeout(() => el.classList.remove('snap'), 360); }
    return;
  }
  const fromI = STATUS.findIndex(s => s.id === from), toI = STATUS.findIndex(s => s.id === to);
  if (to === 'done' && el) burst(el, 30);
  setStatus(t, to);
  vibrate(14);
  const finish = () => {
    refresh();
    const chip = $(`.seg-btn[data-col="${to}"]`);
    if (chip) { chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump'); }
    const label = STATUS[toI].label;
    toast(`“${t.title.slice(0, 28)}” → ${label}`, 'Geri al', () => { setStatus(t, from); if (from === 'done') t.doneAt = null; refresh(); });
  };
  if (el && !opts.noAnim) {
    el.classList.remove('snap', 'swiping');
    el.style.transform = opts.fromX != null ? `translateX(${opts.fromX}px)` : '';
    el.classList.add(toI > fromI ? 'go-right' : 'go-left');
    setTimeout(finish, 260);
  } else finish();
}
const nextStatus = s => ({ todo: 'doing', doing: 'done', done: 'todo' }[s]);
const prevStatus = s => ({ todo: null, doing: 'todo', done: 'doing' }[s]);

function setBoardCol(c) {
  ui.boardCol = c;
  const idx = STATUS.findIndex(s => s.id === c);
  $('.seg-ind').style.transform = `translateX(${idx * 100}%)`;
  $$('.seg-btn').forEach(b => b.classList.toggle('active', b.dataset.col === c));
  const board = $('.board');
  board.dataset.active = c;
  $$(`.col[data-drop="${c}"] .card, .col[data-drop="${c}"] .empty`).forEach(x => { x.style.animation = 'none'; void x.offsetWidth; x.style.animation = ''; });
}

function bindTasks() {
  const v = $('#view');
  v.onclick = e => {
    const seg = e.target.closest('.seg-btn');
    if (seg) { vibrate(6); setBoardCol(seg.dataset.col); return; }
    const mv = e.target.closest('[data-move]');
    if (mv) { const t = data.tasks.find(x => x.id === mv.dataset.move); moveTask(t.id, nextStatus(t.status)); return; }
    if (e.target.closest('[data-act="new-task"]')) taskSheet(null, { status: ui.boardCol });
  };
  bindCardGestures($('.board'));
}

/* Kaydırma (swipe) + basılı tutup sürükleme */
function bindCardGestures(board) {
  let st = null;
  const HOLD = 360, SWIPE = 90;

  const onDown = e => {
    if (e.button > 0) return;
    const c = e.target.closest('.card');
    if (!c || e.target.closest('button')) return;
    st = { card: c, id: c.dataset.id, x: e.clientX, y: e.clientY, dx: 0, mode: null, pid: e.pointerId, t0: Date.now() };
    st.timer = setTimeout(startDrag, HOLD);
  };
  const startDrag = () => {
    if (!st || st.mode) return;
    st.mode = 'drag';
    vibrate(20);
    const r = st.card.getBoundingClientRect();
    const g = st.card.cloneNode(true);
    g.classList.add('ghost-card');
    Object.assign(g.style, { width: r.width + 'px', left: r.left + 'px', top: r.top + 'px' });
    document.body.appendChild(g);
    st.ghost = g; st.offX = st.x - r.left; st.offY = st.y - r.top;
    st.card.classList.add('lifting');
    document.body.classList.add('dragging');
    toastQuick('Bir sekmenin ya da sütunun üstüne bırak');
  };
  const onMove = e => {
    if (!st || e.pointerId !== st.pid) return;
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (!st.mode) {
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        clearTimeout(st.timer); st.mode = 'swipe'; st.card.classList.add('swiping');
        try { st.card.setPointerCapture(e.pointerId); } catch (_) {}
      } else if (Math.abs(dy) > 10) { clearTimeout(st.timer); st = null; return; }
      else return;
    }
    if (st.mode === 'swipe') {
      const canBack = !!prevStatus(st.card.dataset.status);
      st.dx = dx < 0 && !canBack ? dx / 4 : dx;
      st.card.style.transform = `translateX(${st.dx}px) rotate(${st.dx / 45}deg)`;
      st.card.style.opacity = 1 - Math.min(Math.abs(st.dx) / 400, .4);
    } else if (st.mode === 'drag') {
      e.preventDefault();
      st.ghost.style.left = (e.clientX - st.offX) + 'px';
      st.ghost.style.top = (e.clientY - st.offY) + 'px';
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      const drop = hit && hit.closest('[data-drop]');
      $$('.drop-hot').forEach(x => x !== drop && x.classList.remove('drop-hot'));
      if (drop) drop.classList.add('drop-hot');
      st.drop = drop ? drop.dataset.drop : null;
    }
  };
  const onUp = e => {
    if (!st || e.pointerId !== st.pid) return;
    clearTimeout(st.timer);
    const s = st; st = null;
    const status = s.card.dataset.status;
    if (s.mode === 'swipe') {
      s.card.classList.remove('swiping');
      if (s.dx > SWIPE) return moveTask(s.id, nextStatus(status), { fromX: s.dx });
      if (s.dx < -SWIPE && prevStatus(status)) return moveTask(s.id, prevStatus(status), { fromX: s.dx });
      s.card.classList.add('snap');
      s.card.style.transform = ''; s.card.style.opacity = '';
      setTimeout(() => s.card.classList.remove('snap'), 360);
    } else if (s.mode === 'drag') {
      s.ghost.remove();
      s.card.classList.remove('lifting');
      document.body.classList.remove('dragging');
      $$('.drop-hot').forEach(x => x.classList.remove('drop-hot'));
      if (s.drop && s.drop !== status) moveTask(s.id, s.drop, { noAnim: true });
    } else if (e.type === 'pointerup' && Date.now() - s.t0 < HOLD) {
      taskSheet(data.tasks.find(x => x.id === s.id));
    }
  };
  board.addEventListener('pointerdown', onDown);
  board.addEventListener('contextmenu', e => e.target.closest('.card') && e.preventDefault());
  // Sekmeler board dışında; global dinleyiciler bir kez bağlanır
  if (!bindCardGestures.bound) {
    bindCardGestures.bound = true;
    window.addEventListener('pointermove', e => bindCardGestures.move && bindCardGestures.move(e), { passive: false });
    window.addEventListener('pointerup', e => bindCardGestures.up && bindCardGestures.up(e));
    window.addEventListener('pointercancel', e => bindCardGestures.up && bindCardGestures.up(e));
    document.addEventListener('touchmove', e => { if (bindCardGestures.dragging && bindCardGestures.dragging()) e.preventDefault(); }, { passive: false });
  }
  bindCardGestures.move = onMove;
  bindCardGestures.up = onUp;
  bindCardGestures.dragging = () => st && st.mode === 'drag';
}

/* ---------- Görev formu ---------- */
function toLocalInput(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; }

function taskSheet(task, preset = {}) {
  const isNew = !task;
  const t = task ? { ...task } : {
    title: '', note: '', priority: 'med', status: preset.status || 'todo', due: null,
    today: preset.today ? dkey() : null,
  };
  if (isNew && preset.today) { const d = new Date(Date.now() + 3600e3); d.setMinutes(0, 0, 0); t.due = d.toISOString(); }
  const quick = () => {
    const now = new Date();
    const inHour = new Date(Date.now() + 3600e3);
    const eve = new Date(); eve.setHours(20, 0, 0, 0);
    const tmr = new Date(); tmr.setDate(tmr.getDate() + 1); tmr.setHours(9, 0, 0, 0);
    const arr = [['1 saat sonra', inHour]];
    if (eve > now) arr.push(['Bu akşam 20:00', eve]);
    arr.push(['Yarın 09:00', tmr]);
    return arr;
  };
  const sheet = openSheet(`
    <h2>${isNew ? (preset.today ? 'Bugün şunu yap…' : 'Yeni görev') : 'Görevi düzenle'}</h2>
    <form id="tf" novalidate>
      <div class="field"><label for="tt">Ne yapılacak?</label>
        <input id="tt" class="input big" maxlength="120" placeholder="${preset.today ? 'örn. Faturayı öde' : 'örn. Matematik ödevi'}" value="${esc(t.title)}"></div>
      <div class="field"><span class="lbl">Önem derecesi</span>
        <div class="choice" id="pri">${['low', 'med', 'high'].map(p => `<button type="button" data-p="${p}" data-pri="${p}" class="${t.priority === p ? 'on' : ''}"><i class="d"></i>${PRI[p].label}</button>`).join('')}</div>
        <p class="help" id="pri-help">🔔 ${PRI[t.priority].desc}</p></div>
      <div class="field"><span class="lbl">Durum</span>
        <div class="choice" id="stt">${STATUS.map(s => `<button type="button" data-s="${s.id}" class="${t.status === s.id ? 'on' : ''}">${s.label}</button>`).join('')}</div></div>
      <div class="field"><label for="td">Alarm / son tarih</label>
        <div class="chips" id="qk">${quick().map(([l, d], i) => `<button type="button" class="chip" data-q="${i}">${l}</button>`).join('')}<button type="button" class="chip" data-q="none">Alarm yok</button></div>
        <input id="td" class="input" type="datetime-local" value="${t.due ? toLocalInput(new Date(t.due)) : ''}"></div>
      <div class="field"><label for="tn">Not (isteğe bağlı)</label>
        <textarea id="tn" class="input" maxlength="400" placeholder="Detay, link, alt adımlar…">${esc(t.note)}</textarea></div>
      <div class="row-actions">
        ${isNew ? '' : '<button type="button" class="btn danger" id="del">Sil</button>'}
        <button class="btn" type="submit">${isNew ? 'Ekle' : 'Kaydet'}</button>
      </div>
    </form>`);
  const q = quick();
  $('#pri', sheet).onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    t.priority = b.dataset.p; vibrate(6);
    $$('#pri button', sheet).forEach(x => x.classList.toggle('on', x === b));
    const h = $('#pri-help', sheet); h.textContent = '🔔 ' + PRI[t.priority].desc;
    h.animate([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], 250);
  };
  $('#stt', sheet).onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    t.status = b.dataset.s; vibrate(6);
    $$('#stt button', sheet).forEach(x => x.classList.toggle('on', x === b));
  };
  $('#qk', sheet).onclick = e => {
    const b = e.target.closest('.chip'); if (!b) return;
    $('#td', sheet).value = b.dataset.q === 'none' ? '' : toLocalInput(q[+b.dataset.q][1]);
    $$('#qk .chip', sheet).forEach(x => x.classList.toggle('on', x === b));
  };
  if (!isNew) $('#del', sheet).onclick = () => {
    const i = data.tasks.findIndex(x => x.id === task.id);
    const [removed] = data.tasks.splice(i, 1); save();
    closeSheet(); refresh();
    toast('Görev silindi', 'Geri al', () => { data.tasks.splice(i, 0, removed); save(); refresh(); });
  };
  $('#tf', sheet).onsubmit = e => {
    e.preventDefault();
    const title = $('#tt', sheet).value.trim();
    if (!title) { const f = $('#tt', sheet); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); f.focus(); return; }
    const dv = $('#td', sheet).value;
    const due = dv ? new Date(dv).toISOString() : null;
    if (t.status === 'done' && (!task || task.status !== 'done') && !canFinish({ due }, $('#stt', sheet))) return;
    const now = new Date().toISOString();
    if (isNew) {
      data.tasks.push({ id: uid(), title, note: $('#tn', sheet).value.trim(), priority: t.priority, status: t.status, due, today: t.today, created: now, updated: now, doneAt: t.status === 'done' ? now : null, alarmFired: false, lastNudge: Date.now() });
      if (t.status !== 'todo' && ui.tab === 'tasks') ui.boardCol = t.status;
    } else {
      const o = data.tasks.find(x => x.id === task.id);
      if (o.due !== due) o.alarmFired = false;
      if (o.status !== t.status) o.doneAt = t.status === 'done' ? now : null;
      Object.assign(o, { title, note: $('#tn', sheet).value.trim(), priority: t.priority, status: t.status, due, updated: now });
    }
    save(); closeSheet(); refresh(); vibrate(12);
    toast(isNew ? (due ? `Eklendi · ⏰ ${dueBadge({ due, status: 'todo' }).replace(/<[^>]+>/g, '').replace('⏰ ', '')}` : 'Görev eklendi ✨') : 'Kaydedildi');
    if (due && data.settings.notify === false && isNew) setTimeout(() => toast('Alarmlar için Ayarlar’dan bildirimleri aç', 'Aç', () => go('settings')), 1800);
  };
  if (isNew) setTimeout(() => $('#tt', sheet).focus(), 350);
}

/* ---------- ALIŞKANLIKLAR ---------- */
function monthDays(m) { return new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(); }
function monthStats(m) {
  const days = monthDays(m), today = dkey();
  const rows = [];
  for (let d = 1; d <= days; d++) {
    const key = dkey(new Date(m.getFullYear(), m.getMonth(), d));
    rows.push({ d, key, future: key > today, r: key > today ? null : dayRate(key) });
  }
  return rows;
}
function viewHabits() {
  const m = ui.month;
  const rows = monthStats(m);
  const past = rows.filter(r => r.r);
  const avg = past.length ? Math.round(past.reduce((a, r) => a + r.r.pct, 0) / past.length * 100) : 0;
  const perfect = past.filter(r => r.r.pct === 1).length;
  const best = data.habits.reduce((a, h) => Math.max(a, streak(h)), 0);
  const now = new Date();
  const isCurrent = m.getFullYear() === now.getFullYear() && m.getMonth() === now.getMonth();
  const days = rows.length;

  return `
    <div class="page-head"><div><h1>Alışkanlıklar</h1><p>Aylık takip ve ilerleme grafiğin.</p></div></div>
    <div class="month-nav">
      <button class="icon-btn" data-mn="-1" aria-label="Önceki ay">${I.left}</button>
      <h2>${fmtMonth.format(m)}</h2>
      <button class="icon-btn" data-mn="1" aria-label="Sonraki ay" ${isCurrent ? 'disabled' : ''}>${I.right}</button>
    </div>
    ${data.habits.length ? `
    <div class="stats">
      <div class="stat" style="--i:0"><b>%${avg}</b><span>Ortalama</span></div>
      <div class="stat" style="--i:1"><b>${perfect}</b><span>Tam gün</span></div>
      <div class="stat" style="--i:2"><b>🔥${best}</b><span>En iyi seri</span></div>
    </div>
    <div class="panel chart-card">
      <h3>Günlük tamamlanma oranı</h3>
      <p class="sub">Her çubuk bir gün: o gün rutinlerinin yüzde kaçını yaptın.</p>
      <div class="chart" id="chart"></div>
    </div>
    <div class="section-head"><h2>Rutinlerin</h2><button class="link" data-act="new-habit">+ Ekle</button></div>
    <div class="habit-rows">${data.habits.map((h, i) => {
      const act = rows.filter(r => !r.future && habitActive(h, r.key));
      const done = act.filter(r => isHabitDone(h.id, r.key)).length;
      const p = act.length ? Math.round(done / act.length * 100) : 0;
      const s = streak(h);
      return `<button class="hrow" data-hid="${h.id}" style="--i:${i}" aria-label="${esc(h.name)}: bu ay ${done}/${act.length} gün">
        <div class="top"><span class="emo">${h.emoji}</span>
          <span class="nm">${esc(h.name)}<br><span class="streak">${done}/${act.length} gün${s ? ` · 🔥 ${s} seri` : ''}</span></span>
          <span class="pct">%${p}</span></div>
        <div class="strip" style="grid-template-columns:repeat(${days},1fr)">${rows.map(r => {
          const cls = r.future ? '' : !habitActive(h, r.key) ? 'na' : isHabitDone(h.id, r.key) ? 'on' : '';
          return `<i class="${cls} ${r.key === dkey() ? 'today' : ''}"></i>`;
        }).join('')}</div>
      </button>`;
    }).join('')}</div>` : `
    <div class="empty"><span class="art">📈</span><h3>Takip edecek rutin yok</h3>
      <p>Günlük sabit işlerini ekle; her gün işaretle, ay sonunda grafiğini burada gör.</p>
      <button class="btn" data-act="new-habit">${I.plus} İlk rutinini ekle</button></div>`}`;
}
function bindHabits() {
  const v = $('#view');
  v.onclick = e => {
    const mn = e.target.closest('[data-mn]');
    if (mn) { ui.month = new Date(ui.month.getFullYear(), ui.month.getMonth() + +mn.dataset.mn, 1); vibrate(6); render(); return; }
    if (e.target.closest('[data-act="new-habit"]')) return habitSheet();
    const h = e.target.closest('[data-hid]');
    if (h) habitDetail(data.habits.find(x => x.id === h.dataset.hid));
  };
  drawChart();
}

/* Çubuk grafik — tek seri, tema vurgu rengi, her çubukta ipucu */
function drawChart() {
  const box = $('#chart'); if (!box) return;
  const rows = monthStats(ui.month);
  const W = box.clientWidth || 320, H = 170;
  const padL = 30, padR = 4, padT = 10, padB = 24;
  const iw = W - padL - padR, ih = H - padT - padB;
  const band = iw / rows.length;
  const bw = Math.max(2, band - 2); // 2px boşluk
  const y = p => padT + ih * (1 - p);
  const today = dkey();
  const r = Math.min(4, bw / 2);
  const barPath = (x, top, w, base) => {
    const h = base - top; if (h <= 0) return '';
    const rr = Math.min(r, h);
    return `M${x},${base}V${top + rr}Q${x},${top} ${x + rr},${top}H${x + w - rr}Q${x + w},${top} ${x + w},${top + rr}V${base}Z`;
  };
  let bars = '', hits = '', labels = '';
  rows.forEach((row, i) => {
    const x = padL + i * band + (band - bw) / 2;
    if (row.r && row.r.pct > 0) bars += `<path class="bar grow" style="animation-delay:${i * 18}ms" d="${barPath(x, y(row.r.pct), bw, y(0))}"/>`;
    else if (row.r) bars += `<rect x="${x}" y="${y(0) - 2}" width="${bw}" height="2" rx="1" fill="var(--muted)" opacity=".35"/>`;
    hits += `<rect data-i="${i}" x="${padL + i * band}" y="${padT}" width="${band}" height="${ih}" fill="transparent"/>`;
    const show = row.d === 1 || row.d % 7 === 1 || row.key === today;
    if (show && !(row.key !== today && rows.some(o => o.key === today && Math.abs(o.d - row.d) < 3))) {
      labels += `<text x="${padL + i * band + band / 2}" y="${H - 6}" text-anchor="middle" class="${row.key === today ? 'today-mark' : ''}">${row.key === today ? 'Bugün' : row.d}</text>`;
    }
  });
  const grid = [0, .5, 1].map(p => `<line x1="${padL}" x2="${W - padR}" y1="${y(p)}" y2="${y(p)}"/>`).join('');
  const yl = [0, .5, 1].map(p => `<text x="${padL - 6}" y="${y(p) + 3.5}" text-anchor="end">%${p * 100}</text>`).join('');
  box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${fmtMonth.format(ui.month)} günlük tamamlanma grafiği">
      <g class="grid">${grid}</g><g class="axis">${yl}${labels}</g><g>${bars}</g><g class="hits">${hits}</g></svg>
    <div class="tooltip"></div>`;
  const tip = $('.tooltip', box);
  const show = el => {
    const row = rows[+el.dataset.i];
    const date = fmtShort.format(new Date(ui.month.getFullYear(), ui.month.getMonth(), row.d));
    tip.textContent = row.future ? `${date} · henüz gelmedi` : row.r ? `${date} · ${row.r.done}/${row.r.total} (%${Math.round(row.r.pct * 100)})` : `${date} · rutin yok`;
    const top = row.r ? y(row.r.pct) : y(0);
    tip.style.left = Math.min(Math.max(+el.getAttribute('x') + band / 2, 70), W - 70) + 'px';
    tip.style.top = Math.max(top - 4, 24) + 'px';
    tip.classList.add('show');
    $$('.bar', box).forEach(b => b.classList.remove('grow'));
  };
  $('.hits', box).addEventListener('pointerover', e => e.target.dataset.i && show(e.target));
  $('.hits', box).addEventListener('pointerdown', e => e.target.dataset.i && show(e.target));
  box.addEventListener('pointerleave', () => tip.classList.remove('show'));
}
let rzT; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => ui.tab === 'habits' && drawChart(), 150); });

function habitSheet(habit) {
  const isNew = !habit;
  const h = habit ? { ...habit } : { name: '', emoji: EMOJIS[0] };
  const sheet = openSheet(`
    <h2>${isNew ? 'Yeni rutin' : 'Rutini düzenle'}</h2>
    <form id="hf" novalidate>
      <div class="field"><label for="hn">Her gün ne yapacaksın?</label>
        <input id="hn" class="input big" maxlength="40" placeholder="örn. 2 litre su iç" value="${esc(h.name)}"></div>
      <div class="field"><span class="lbl">Simge</span>
        <div class="emoji-grid" id="eg">${EMOJIS.map(e => `<button type="button" class="${e === h.emoji ? 'on' : ''}">${e}</button>`).join('')}</div></div>
      <div class="row-actions">
        ${isNew ? '' : '<button type="button" class="btn danger" id="hdel">Sil</button>'}
        <button class="btn" type="submit">${isNew ? 'Ekle' : 'Kaydet'}</button>
      </div>
    </form>`);
  $('#eg', sheet).onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    h.emoji = b.textContent; vibrate(6);
    $$('#eg button', sheet).forEach(x => x.classList.toggle('on', x === b));
  };
  if (!isNew) $('#hdel', sheet).onclick = () => {
    const i = data.habits.findIndex(x => x.id === habit.id);
    const [removed] = data.habits.splice(i, 1); save();
    closeSheet(); refresh();
    toast('Rutin silindi', 'Geri al', () => { data.habits.splice(i, 0, removed); save(); refresh(); });
  };
  $('#hf', sheet).onsubmit = e => {
    e.preventDefault();
    const name = $('#hn', sheet).value.trim();
    if (!name) { const f = $('#hn', sheet); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); f.focus(); return; }
    if (isNew) data.habits.push({ id: uid(), name, emoji: h.emoji, created: dkey() });
    else Object.assign(data.habits.find(x => x.id === habit.id), { name, emoji: h.emoji });
    save(); closeSheet(); refresh(); vibrate(12);
    toast(isNew ? `${h.emoji} Rutin eklendi — her gün işaretle!` : 'Kaydedildi');
  };
  if (isNew) setTimeout(() => $('#hn', sheet).focus(), 350);
}

function habitDetail(h) {
  const m = ui.month;
  const first = new Date(m.getFullYear(), m.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7; // Pazartesi başlangıç
  const days = monthDays(m), today = dkey();
  const cells = () => {
    let s = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map(d => `<span class="wd">${d}</span>`).join('');
    s += '<span></span>'.repeat(offset);
    for (let d = 1; d <= days; d++) {
      const key = dkey(new Date(m.getFullYear(), m.getMonth(), d));
      const on = isHabitDone(h.id, key);
      s += `<button data-k="${key}" class="${on ? 'on' : ''} ${key === today ? 'today' : ''}" ${key > today ? 'disabled' : ''} aria-pressed="${on}" aria-label="${d}">${d}</button>`;
    }
    return s;
  };
  const sheet = openSheet(`
    <h2>${h.emoji} ${esc(h.name)}</h2>
    <p class="help">Geçmiş günleri işaretleyip düzeltebilirsin · 🔥 ${streak(h)} gün seri</p>
    <div class="cal" id="cal">${cells()}</div>
    <div class="row-actions" style="margin-top:20px">
      <button class="btn ghost" id="hedit">Düzenle</button>
      <button class="btn" id="hok">Tamam</button>
    </div>`, () => refresh());
  $('#cal', sheet).onclick = e => {
    const b = e.target.closest('button[data-k]'); if (!b) return;
    if (b.dataset.k < (h.created || '')) h.created = b.dataset.k; // geçmişe dönük kayıt
    const on = toggleHabit(h.id, b.dataset.k);
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    b.animate([{ transform: 'scale(.8)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
    vibrate(8);
  };
  $('#hok', sheet).onclick = () => closeSheet();
  $('#hedit', sheet).onclick = () => { closeSheet(true); setTimeout(() => habitSheet(h), 280); };
}

/* ---------- AYARLAR ---------- */
function viewSettings() {
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  const nOn = data.settings.notify && perm === 'granted';
  const bd = bdayInfo();
  return `
    <div class="page-head"><div><h1>Ayarlar</h1><p>Uygulamayı kendine göre ayarla.</p></div></div>
    <button class="panel profile" id="prof" aria-label="Profili düzenle">
      <div class="avatar">${avatarHtml()}</div>
      <div style="flex:1;min-width:0"><b>${esc(data.name)}</b><span>@${esc(user)} · ${data.tasks.length} görev · ${data.habits.length} rutin</span>
        ${bd ? `<span class="bday-line">${bd.today ? '🎂 Bugün doğum günün!' : `🎂 Doğum gününe ${bd.days} gün`} · ${bd.sign}</span>` : '<span class="bday-line muted">🎂 Doğum gününü ekle</span>'}</div>
      <span class="edit-pill">Düzenle</span>
    </button>

    <div class="section-head"><h2>Tema</h2></div>
    <div class="themes">${THEMES.map(t => `
      <button class="theme-card ${data.settings.theme === t.id ? 'active' : ''}" data-theme-id="${t.id}" style="--tbg:${t.bg};--ta:${t.a};--tb:${t.b};--tt:${t.t}">
        <div class="sw"></div><span>${t.name}</span></button>`).join('')}</div>

    <div class="section-head"><h2>Hatırlatıcılar</h2></div>
    <div class="panel">
      <div class="setting">
        <div><b>Bildirimler</b><small>${perm === 'unsupported' ? 'Bu tarayıcı bildirimleri desteklemiyor; uygulama açıkken ekranda uyarı gösterilir.' : perm === 'denied' ? 'Tarayıcı ayarlarından izin vermelisin.' : 'Alarmlar ve önem derecesine göre hatırlatmalar'}</small></div>
        <label class="switch"><input type="checkbox" id="notif" ${nOn ? 'checked' : ''} ${perm === 'unsupported' || perm === 'denied' ? 'disabled' : ''} aria-label="Bildirimler"><span></span></label>
      </div>
      <div class="setting" style="display:block">
        <b>Önem derecesine göre sıklık</b>
        <div class="rules" style="margin-top:10px">
          ${['high', 'med', 'low'].map(p => `<div class="rule"><span class="badge pri" data-pri="${p}">${PRI[p].label}</span><span>${PRI[p].desc}</span></div>`).join('')}
        </div>
        <small style="display:block;margin-top:10px">🌙 ${QUIET.from}:00–0${QUIET.to}:00 arası tekrar eden hatırlatma gönderilmez; alarmlar her zaman çalar.</small>
      </div>
      <div class="setting"><div><b>Test et</b><small>Bir örnek hatırlatma gönder</small></div><button class="btn ghost" id="ntest">Gönder</button></div>
    </div>

    <div class="section-head"><h2>Arkadaşlar & Yarış</h2>${(data.friends || []).length ? '<button class="link" data-act="add-friend">+ Arkadaş ekle</button>' : ''}</div>
    ${raceHtml()}

    <div class="section-head"><h2>Veriler</h2></div>
    <div class="panel">
      <div class="setting"><div><b>Yedek al</b><small>Tüm verilerini dosya olarak indir</small></div><button class="btn ghost" id="exp">İndir</button></div>
      <div class="setting"><div><b>Yedekten yükle</b><small>Başka cihazdan aldığın yedeği aç</small></div>
        <label class="btn ghost" style="cursor:pointer">Seç<input type="file" id="imp" accept="application/json" hidden></label></div>
      <div class="setting"><div><b>Çıkış yap</b><small>Verilerin bu cihazda kalır</small></div><button class="btn danger" id="out">Çıkış</button></div>
    </div>`;
}
function bindSettings() {
  $('#race').onclick = e => {
    const a = e.target.closest('[data-act],[data-friend]'); if (!a) return;
    if (a.dataset.friend) return friendSheet(a.dataset.friend);
    if (a.dataset.act === 'add-friend') return addFriendSheet();
    if (a.dataset.act === 'share-code') return shareCode();
    if (a.dataset.act === 'pts-info') return pointsSheet();
  };
  const addTop = $('.section-head [data-act="add-friend"]'); if (addTop) addTop.onclick = () => addFriendSheet();
  $('#prof').onclick = profileSheet;
  $$('[data-theme-id]').forEach(b => b.onclick = () => {
    data.settings.theme = b.dataset.themeId; save();
    store.set('ritim_last_theme', data.settings.theme);
    applyTheme(data.settings.theme); vibrate(10);
    $$('[data-theme-id]').forEach(x => x.classList.toggle('active', x === b));
    b.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 400, easing: 'ease-out' });
  });
  const n = $('#notif');
  n.onchange = async () => {
    if (n.checked) {
      const p = await Notification.requestPermission();
      data.settings.notify = p === 'granted';
      if (p !== 'granted') { n.checked = false; toast('Bildirim izni verilmedi'); }
      else toast('Bildirimler açık 🔔');
    } else data.settings.notify = false;
    save();
  };
  $('#ntest').onclick = () => { notify('Ritim hatırlatıcı', 'Hatırlatmalar böyle görünecek 👋'); chime(); toast('🔔 Örnek hatırlatma gönderildi'); };
  $('#exp').onclick = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `ritim-yedek-${dkey()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#imp').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!Array.isArray(d.tasks) || !Array.isArray(d.habits)) throw 0;
      data = Object.assign(blank(data.name), d); save();
      applyTheme(effectiveTheme()); refresh(); toast('Yedek yüklendi ✅');
    } catch (_) { toast('Bu dosya geçerli bir Ritim yedeği değil'); }
  };
  $('#out').onclick = logout;
}

const avatarHtml = () => data.avatar ? data.avatar : esc(data.name.charAt(0).toLocaleUpperCase('tr-TR'));

function profileSheet() {
  let av = data.avatar || '';
  const sheet = openSheet(`
    <h2>Profilin</h2>
    <form id="pf" novalidate>
      <div class="field"><span class="lbl">Profil simgesi</span>
        <div class="emoji-grid" id="avg">${AVATARS.map(a => `<button type="button" data-a="${a}" class="${a === av ? 'on' : ''}">${a || esc(data.name.charAt(0).toLocaleUpperCase('tr-TR'))}</button>`).join('')}</div></div>
      <div class="field"><label for="pn">Adın</label>
        <input id="pn" class="input big" maxlength="30" value="${esc(data.name)}" placeholder="Sana nasıl hitap edelim?"></div>
      <div class="field"><label for="pb">Doğum günün</label>
        <input id="pb" class="input" type="date" max="${dkey()}" value="${data.birthday || ''}">
        <p class="help" id="pbh"></p></div>
      <div class="setting" style="border:0;padding-top:0">
        <div><b>Doğum günü kutlaması</b><small>O gün özel tema, konfeti ve karşılama mesajı</small></div>
        <label class="switch"><input type="checkbox" id="pbt" ${data.settings.bdayTheme !== false ? 'checked' : ''} aria-label="Doğum günü kutlaması"><span></span></label>
      </div>
      <div class="row-actions"><button class="btn" type="submit">Kaydet</button></div>
    </form>`);
  const help = () => {
    const v = $('#pb', sheet).value;
    if (!v) { $('#pbh', sheet).textContent = 'Doğum gününde seni küçük bir sürpriz bekliyor 🎁'; return; }
    const old = data.birthday; data.birthday = v; const b = bdayInfo(); data.birthday = old;
    $('#pbh', sheet).textContent = `${b.sign} · ${b.today ? 'Bugün doğum günün! 🎉' : `Doğum gününe ${b.days} gün var`}`;
  };
  help();
  $('#pb', sheet).oninput = help;
  $('#avg', sheet).onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    av = b.dataset.a; vibrate(6);
    $$('#avg button', sheet).forEach(x => x.classList.toggle('on', x === b));
  };
  $('#pf', sheet).onsubmit = e => {
    e.preventDefault();
    const name = $('#pn', sheet).value.trim();
    if (!name) { const f = $('#pn', sheet); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); f.focus(); return; }
    const wasBday = (bdayInfo() || {}).today;
    data.name = name; data.avatar = av;
    data.birthday = $('#pb', sheet).value || null;
    data.settings.bdayTheme = $('#pbt', sheet).checked;
    save(); applyTheme(effectiveTheme()); closeSheet(); refresh(); vibrate(12);
    const b = bdayInfo();
    if (b && b.today && !wasBday) { confetti(160); toast(`İyi ki doğdun ${name}! 🎂`); }
    else toast('Profil güncellendi ✨');
  };
}

/* ---------- Arkadaşlar & haftalık yarış ----------
   Sunucu olmadan çalışır: herkes haftalık skorunu bir "kod" olarak paylaşır,
   arkadaşı kodu yapıştırınca sıralamada görünür. Yeni kod = güncel skor. */
const PTS = { habit: 10, perfect: 20, task: { low: 10, med: 15, high: 25 } };
function weekStart(d = new Date()) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; }
function myWeek() {
  const ws = weekStart(), today = dkey();
  let h = 0, f = 0, t = 0, p = 0;
  for (const d = new Date(ws); dkey(d) <= today; d.setDate(d.getDate() + 1)) {
    const k = dkey(d), lg = data.log[k] || {};
    const n = data.habits.filter(x => lg[x.id]).length; h += n; p += n * PTS.habit;
    const r = dayRate(k); if (r && r.pct === 1) { f++; p += PTS.perfect; }
  }
  for (const x of data.tasks) if (x.status === 'done' && x.doneAt && new Date(x.doneAt) >= ws) { t++; p += PTS.task[x.priority] || 10; }
  return { w: dkey(ws), p, h, t, f, s: data.habits.reduce((a, x) => Math.max(a, streak(x)), 0) };
}
const b64e = str => btoa(String.fromCharCode(...new TextEncoder().encode(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = str => new TextDecoder().decode(Uint8Array.from(atob(str.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
const csum = str => { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h % 1296).toString(36).padStart(2, '0'); };
function myCode() {
  const body = b64e(JSON.stringify({ v: 1, u: user, n: data.name, a: data.avatar || '', ...myWeek(), ts: Date.now() }));
  return `RITIM-${body}-${csum(body)}`;
}
function parseCode(raw) {
  const m = String(raw).match(/RITIM-([A-Za-z0-9_-]+)-([a-z0-9]{2})/);
  if (!m || csum(m[1]) !== m[2]) return null;
  try { const o = JSON.parse(b64d(m[1])); return o && o.u && o.n && typeof o.p === 'number' ? o : null; } catch (_) { return null; }
}
const friendAvatar = f => f.a ? esc(f.a) : esc(String(f.n).charAt(0).toLocaleUpperCase('tr-TR'));
function ago(ts) {
  const m = Math.round((Date.now() - ts) / 60e3);
  return m < 60 ? `${Math.max(m, 1)} dk önce` : m < 1440 ? `${Math.round(m / 60)} sa önce` : `${Math.round(m / 1440)} gün önce`;
}
function leaderboard() {
  const wk = dkey(weekStart());
  const me = { ...myWeek(), u: user, n: data.name, a: data.avatar || '', me: true };
  const fr = (data.friends || []).map(f => f.w === wk ? f : { ...f, p: 0, h: 0, t: 0, f: 0, stale: true });
  return [me, ...fr].sort((a, b) => b.p - a.p || (a.me ? -1 : 1));
}
function raceHtml() {
  const friends = data.friends || [];
  const left = 6 - (new Date().getDay() + 6) % 7;
  const head = `<div class="race-head">
      <div><b>Haftalık yarış</b><small>${left ? `Bitmesine ${left} gün · Pazartesi sıfırlanır` : 'Son gün! 🏁'}</small></div>
      <button class="chip" data-act="pts-info">Puanlar?</button></div>`;
  if (!friends.length) {
    const w = myWeek();
    return `<div class="panel race" id="race">${head}
      <div class="race-me"><span class="avatar sm">${avatarHtml()}</span><div><b>${w.p} puan</b><small>Bu haftaki skorun</small></div></div>
      <ol class="race-steps">
        <li><span>1</span>Kodunu paylaş, arkadaşın da sana kendi kodunu göndersin.</li>
        <li><span>2</span>Gelen kodu <b>Arkadaş ekle</b>'ye yapıştır.</li>
        <li><span>3</span>Rutin ve görevlerini tamamla, haftanın birincisi ol 🏆</li>
      </ol>
      <div class="row-actions"><button class="btn ghost" data-act="share-code">Kodumu paylaş</button><button class="btn" data-act="add-friend">Arkadaş ekle</button></div>
    </div>`;
  }
  const lb = leaderboard();
  const max = Math.max(...lb.map(x => x.p), 1);
  const myI = lb.findIndex(x => x.me);
  const tip = myI === 0 ? (lb[1] && lb[1].p === lb[0].p ? 'Berabere! Bir rutin farkı yaratır 💪' : 'Liderliktesin 👑 Böyle devam!')
    : `Önündeki ${esc(lb[myI - 1].n)} ile aranda ${lb[myI - 1].p - lb[myI].p} puan var — yetiş! 🏃`;
  return `<div class="panel race" id="race">${head}
    <p class="race-tip">${tip}</p>
    <ol class="lb">${lb.map((x, i) => `
      <li><button class="lb-row ${x.me ? 'me' : ''}" ${x.me ? '' : `data-friend="${esc(x.u)}"`} style="--i:${i}">
        <span class="rank">${['🥇', '🥈', '🥉'][i] || i + 1}</span>
        <span class="avatar sm">${x.me ? avatarHtml() : friendAvatar(x)}</span>
        <span class="who"><b>${esc(x.n)}${x.me ? ' (sen)' : ''}</b>
          <small>${x.stale ? 'Bu hafta kod göndermedi' : `${x.h} rutin · ${x.t} görev${x.s ? ` · 🔥${x.s}` : ''}${x.me ? '' : ` · ${ago(x.ts)}`}`}</small>
          <span class="lb-bar"><i style="width:${Math.round(x.p / max * 100)}%"></i></span></span>
        <span class="pts">${x.p}</span>
      </button></li>`).join('')}</ol>
    <div class="row-actions"><button class="btn ghost" data-act="share-code">Skorumu paylaş</button><button class="btn" data-act="add-friend">Kod ekle</button></div>
  </div>`;
}
async function shareCode() {
  const code = myCode();
  const text = `Ritim'de haftalık yarışa katıl! 🏁 Bu hafta ${myWeek().p} puandayım.\nKodum: ${code}`;
  if (navigator.share) { try { await navigator.share({ title: 'Ritim yarış kodum', text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text); toast('Kodun kopyalandı — arkadaşına gönder 📋'); return; } catch (_) {}
  const sheet = openSheet(`<h2>Kodun</h2><p class="help">Bu metni kopyalayıp arkadaşına gönder.</p>
    <textarea class="input code-box" readonly>${esc(text)}</textarea>
    <div class="row-actions"><button class="btn" id="cok">Tamam</button></div>`);
  const ta = $('textarea', sheet); ta.focus(); ta.select();
  $('#cok', sheet).onclick = () => closeSheet();
}
function addFriendSheet(prefill = '') {
  const sheet = openSheet(`
    <h2>Arkadaş ekle</h2>
    <p class="help">Arkadaşının gönderdiği mesajı ya da kodu buraya yapıştır. Yeni kod gelince aynı yere yapıştırman skorunu günceller.</p>
    <form id="ff" novalidate>
      <div class="field" style="margin-top:12px"><textarea id="fc" class="input code-box" placeholder="RITIM-…">${esc(prefill)}</textarea>
        <p class="err" id="fe"></p></div>
      <div class="row-actions">
        <button type="button" class="btn ghost" id="fp">Panodan yapıştır</button>
        <button class="btn" type="submit">Ekle</button>
      </div>
    </form>`);
  const box = $('#fc', sheet);
  if (!navigator.clipboard || !navigator.clipboard.readText) $('#fp', sheet).remove();
  else $('#fp', sheet).onclick = async () => { try { box.value = await navigator.clipboard.readText(); } catch (_) { toast('Panoya erişilemedi, elle yapıştır'); } };
  $('#ff', sheet).onsubmit = e => {
    e.preventDefault();
    const f = parseCode(box.value);
    const fail = m => { $('#fe', sheet).textContent = m; box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); vibrate(40); };
    if (!f) return fail('Bu geçerli bir Ritim kodu değil. Mesajın tamamını yapıştırmayı dene.');
    if (f.u === user) return fail('Bu senin kendi kodun 🙂 Arkadaşının kodunu yapıştır.');
    data.friends = data.friends || [];
    const old = data.friends.find(x => x.u === f.u);
    if (old && old.ts > f.ts) return fail('Bu kod elindekinden daha eski.');
    const rec = { u: f.u, n: f.n, a: f.a, w: f.w, p: f.p, h: f.h, t: f.t, f: f.f, s: f.s, ts: f.ts };
    if (old) Object.assign(old, rec); else data.friends.push(rec);
    save(); closeSheet(); refresh(); vibrate(15);
    if (!old) confetti(70);
    toast(old ? `${f.n} güncellendi · ${f.p} puan` : `${f.n} yarışa katıldı! 🏁`);
  };
  setTimeout(() => box.focus(), 350);
}
function friendSheet(u) {
  const f = (data.friends || []).find(x => x.u === u); if (!f) return;
  const fresh = f.w === dkey(weekStart());
  const sheet = openSheet(`
    <div class="friend-top"><span class="avatar">${friendAvatar(f)}</span><div><h2 style="margin:0">${esc(f.n)}</h2><p class="help">@${esc(f.u)} · son kod ${ago(f.ts)}</p></div></div>
    <div class="stats" style="margin:18px 0">
      <div class="stat" style="--i:0"><b>${fresh ? f.p : 0}</b><span>Puan</span></div>
      <div class="stat" style="--i:1"><b>${fresh ? f.h : 0}</b><span>Rutin</span></div>
      <div class="stat" style="--i:2"><b>🔥${f.s || 0}</b><span>Seri</span></div>
    </div>
    ${fresh ? '' : '<p class="help" style="margin-bottom:14px">Bu hafta henüz yeni kod göndermedi — ondan güncel kodunu iste.</p>'}
    <div class="row-actions"><button class="btn danger" id="frm">Çıkar</button><button class="btn" id="fup">Kodu güncelle</button></div>`);
  $('#fup', sheet).onclick = () => { closeSheet(true); setTimeout(() => addFriendSheet(), 280); };
  $('#frm', sheet).onclick = () => {
    const i = data.friends.indexOf(f); data.friends.splice(i, 1); save(); closeSheet(); refresh();
    toast(`${f.n} çıkarıldı`, 'Geri al', () => { data.friends.splice(i, 0, f); save(); refresh(); });
  };
}
function pointsSheet() {
  const sheet = openSheet(`<h2>Puanlar nasıl kazanılır?</h2>
    <div class="rules">
      <div class="rule"><span class="badge">+${PTS.habit}</span><span>Tamamlanan her rutin</span></div>
      <div class="rule"><span class="badge">+${PTS.perfect}</span><span>Tüm rutinleri bitirdiğin gün bonusu</span></div>
      <div class="rule"><span class="badge pri" data-pri="high">+${PTS.task.high}</span><span>Yüksek önemli görev bitirme</span></div>
      <div class="rule"><span class="badge pri" data-pri="med">+${PTS.task.med}</span><span>Orta önemli görev bitirme</span></div>
      <div class="rule"><span class="badge pri" data-pri="low">+${PTS.task.low}</span><span>Düşük önemli görev bitirme</span></div>
    </div>
    <p class="help" style="margin-top:14px">Yarış her pazartesi sıfırlanır. Skorlar, arkadaşların kodlarını yeniden paylaştıkça güncellenir.</p>
    <div class="row-actions" style="margin-top:14px"><button class="btn" id="pok">Anladım</button></div>`);
  $('#pok', sheet).onclick = () => closeSheet();
}

/* ---------- Bottom sheet ---------- */
let sheetClose = null;
function openSheet(html, onClose) {
  closeSheet(true);
  const s = document.createElement('div');
  s.className = 'scrim';
  s.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  document.body.appendChild(s);
  s.addEventListener('pointerdown', e => { if (e.target === s) closeSheet(); });
  const sheet = $('.sheet', s);
  // aşağı çekerek kapat
  let sy = null;
  $('.grab', s).parentElement.addEventListener('touchstart', e => { if (sheet.scrollTop <= 0 && e.target.closest('.grab, h2')) sy = e.touches[0].clientY; }, { passive: true });
  sheet.addEventListener('touchmove', e => { if (sy == null) return; const d = Math.max(0, e.touches[0].clientY - sy); sheet.style.transform = `translateY(${d}px)`; }, { passive: true });
  sheet.addEventListener('touchend', e => {
    if (sy == null) return;
    const d = e.changedTouches[0].clientY - sy; sy = null;
    if (d > 110) closeSheet(); else { sheet.style.transition = 'transform .3s'; sheet.style.transform = ''; setTimeout(() => sheet.style.transition = '', 300); }
  });
  sheetClose = { el: s, onClose };
  return sheet;
}
function closeSheet(silent) {
  if (!sheetClose) return;
  const { el, onClose } = sheetClose; sheetClose = null;
  el.classList.add('closing');
  setTimeout(() => el.remove(), 280);
  if (!silent && onClose) onClose();
}
addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

/* ---------- Toast ---------- */
function toast(msg, action, fn) {
  const root = $('#toast-root');
  while (root.children.length > 1) root.firstChild.remove();
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button>${esc(action)}</button>` : ''}`;
  root.appendChild(t);
  const kill = () => { t.classList.add('out'); setTimeout(() => t.remove(), 250); };
  if (action) $('button', t).onclick = () => { fn(); kill(); vibrate(8); };
  setTimeout(kill, action ? 4500 : 2600);
}
const toastQuick = msg => toast(msg);

/* ---------- Konfeti ---------- */
const cv = $('#confetti'), cx = cv.getContext('2d');
let parts = [], raf = 0;
function confettiColors() {
  const cs = getComputedStyle(document.body);
  return [cs.getPropertyValue('--accent').trim(), cs.getPropertyValue('--accent-2').trim(), '#ffd166', '#06d6a0'];
}
function spawn(x, y, n, spread) {
  if (reduceMotion) return;
  const cols = confettiColors();
  for (let i = 0; i < n; i++) {
    const a = spread ? Math.random() * Math.PI * 2 : -Math.PI / 2 + (Math.random() - .5) * 1.6;
    const sp = spread ? 2 + Math.random() * 5 : 7 + Math.random() * 9;
    parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 3 + Math.random() * 4, c: cols[i % cols.length], rot: Math.random() * 6, vr: (Math.random() - .5) * .4, life: 1, sq: Math.random() > .5 });
  }
  if (!raf) loop();
}
function loop() {
  const dpr = devicePixelRatio || 1;
  if (cv.width !== innerWidth * dpr) { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 20);
  for (const p of parts) {
    p.vy += .25; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= .009;
    cx.save(); cx.globalAlpha = Math.max(p.life, 0); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillStyle = p.c;
    if (p.sq) cx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); else { cx.beginPath(); cx.arc(0, 0, p.r / 1.4, 0, 7); cx.fill(); }
    cx.restore();
  }
  raf = parts.length ? requestAnimationFrame(loop) : 0;
  if (!raf) cx.clearRect(0, 0, innerWidth, innerHeight);
}
function burst(el, n = 20) { const r = el.getBoundingClientRect(); spawn(r.left + r.width / 2, r.top + r.height / 2, n, true); }
function confetti(n = 120) { spawn(innerWidth * .25, innerHeight, n / 2); spawn(innerWidth * .75, innerHeight, n / 2); }

/* ---------- Ses ---------- */
let actx;
function chime() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    [659, 880, 1175].forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      const t = actx.currentTime + i * .16;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.18, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .5);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + .55);
    });
  } catch (_) {}
}

/* ---------- Bildirim + hatırlatma motoru ---------- */
let swReg = null;
function notify(title, body, tag) {
  if (!data || !data.settings.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
  const opts = { body, tag: tag || 'ritim', icon: 'icon.svg', badge: 'icon.svg', vibrate: [120, 60, 120], renotify: true };
  try { if (swReg) swReg.showNotification(title, opts); else new Notification(title, opts); } catch (_) {}
}

function tickReminders() {
  if (!data) return;
  const now = Date.now();
  const hour = new Date().getHours();
  const quiet = hour >= QUIET.from || hour < QUIET.to;
  let changed = false;
  const nudges = [];
  for (const t of data.tasks) {
    if (t.status === 'done') continue;
    // 1) Alarm saati geldi
    if (t.due && !t.alarmFired) {
      const due = new Date(t.due).getTime();
      if (due <= now) {
        t.alarmFired = true; t.lastNudge = now; changed = true;
        if (now - due < 6 * 3600e3) fireAlarm(t);
        continue;
      }
    }
    // 2) Önem derecesine göre tekrar eden hatırlatma
    if (lockDay(t)) continue; // yarına planlı: bugün rahatsız etme
    const every = PRI[t.priority].every;
    if (!every || quiet) continue;
    if (now - (t.lastNudge || 0) >= every * 60e3) { t.lastNudge = now; changed = true; nudges.push(t); }
  }
  if (changed) save();
  if (nudges.length) {
    nudges.sort((a, b) => priRank(b) - priRank(a));
    const names = nudges.slice(0, 3).map(t => t.title).join(', ');
    const title = nudges.length === 1 ? `${nudges[0].priority === 'high' ? '❗ Önemli' : '🔔 Hatırlatma'}: ${nudges[0].title}` : `🔔 ${nudges.length} görev seni bekliyor`;
    notify(title, nudges.length === 1 ? 'Hâlâ bitmedi — küçük bir adım at!' : names, 'ritim-nudge');
    if (document.visibilityState === 'visible') toast(nudges.length === 1 ? `🔔 Unutma: ${nudges[0].title}` : `🔔 ${nudges.length} önemli görev bekliyor`, 'Göster', () => go('today'));
  }
}
function fireAlarm(t) {
  chime(); vibrate([200, 100, 200]);
  notify(`⏰ ${t.title}`, 'Alarm zamanı geldi!', 'ritim-alarm-' + t.id);
  if (document.visibilityState !== 'visible') return showAlarmLater.push(t.id);
  showAlarm(t);
}
const showAlarmLater = [];
function showAlarm(t) {
  const sheet = openSheet(`
    <div class="alarm">
      <span class="bell">⏰</span>
      <h2>${esc(t.title)}</h2>
      <p>${t.note ? esc(t.note) : 'Bunu yapma zamanı geldi!'}</p>
      <div class="row-actions">
        <button class="btn ghost" id="snz">10 dk ertele</button>
        <button class="btn" id="dn">${I.check.replace('<svg', '<svg width="18" height="18"')} Yaptım</button>
      </div>
    </div>`);
  $('#snz', sheet).onclick = () => { t.due = new Date(Date.now() + 10 * 60e3).toISOString(); t.alarmFired = false; save(); closeSheet(); refresh(); toast('10 dakika sonra tekrar hatırlatacağım'); };
  $('#dn', sheet).onclick = () => { setStatus(t, 'done'); closeSheet(); refresh(); confetti(80); toast('Harika! Bitti olarak işaretlendi 🎉'); };
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !data) return;
  if (document.body.dataset.theme !== effectiveTheme() && (bdayInfo() || {}).today) applyTheme(effectiveTheme());
  tickReminders();
  const id = showAlarmLater.shift();
  const t = id && data.tasks.find(x => x.id === id && x.status !== 'done');
  if (t) setTimeout(() => showAlarm(t), 400);
  if (ui.tab === 'today') refresh(); // gün değişmiş olabilir
});
setInterval(tickReminders, 30e3);

/* ---------- Başlat ---------- */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then(r => { swReg = r; }).catch(() => {});
}
(function init() {
  const s = store.get('ritim_session', null);
  if (s && store.get('ritim_users', {})[s]) login(s);
  else renderAuth();
})();
