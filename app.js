'use strict';
// عادة: عادة واحدة في كل مرة، 21 تكراراً في ثلاث محطات.
// كل البيانات على هذا الجهاز، في مفتاح واحد.

const VERSION = '1.0';
const KEY = 'aada-v1';
const GOAL = 21;
const HOLD = 900;        // مدة الضغط المطوّل بالمللي ثانية
const DAY_START = 3;     // اليوم الجديد يبدأ الثالثة فجراً
const REVIEW_AFTER = 30; // المراجعة الشهرية بالأيام
const STATIONS = ['انطلاقة', 'ثبات', 'إنجاز'];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const WEEK = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const WEEK_SHORT = ['أحد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];

/* ───────── التواريخ ───────── */
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => { const d = new Date(); d.setHours(d.getHours() - DAY_START); return iso(d); };
const shift = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const gap = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const longDate = (s) => { const d = parse(s); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); };
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && iso(parse(s)) === s;

/* ───────── العدد والمعدود ───────── */
function counted(n, one, two, few, many, hundred) {
  if (n === 1) return one;
  if (n === 2) return two;
  const r = n % 100;
  if (r >= 3 && r <= 10) return n + ' ' + few;
  if (r >= 11) return n + ' ' + many;
  return n + ' ' + hundred;
}
const dayWord = (n) => { const r = n % 100; return r >= 3 && r <= 10 ? 'أيام' : r >= 11 ? 'يوماً' : 'يوم'; };

/* ───────── البيانات ───────── */
const blank = () => ({ v: 1, habits: [], active: null, next: null, theme: 'auto' });
const str = (x, max) => (typeof x === 'string' ? x.trim().slice(0, max) : '');
const dates = (x) => (Array.isArray(x) ? [...new Set(x.filter(isDate))].sort() : []);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function cleanHabit(h) {
  if (!h || typeof h !== 'object' || !str(h.name, 60)) return null;
  const kind = ['get', 'quit', 'less'].includes(h.kind) ? h.kind : 'get';
  const days = Array.isArray(h.days) ? [...new Set(h.days.filter((d) => Number.isInteger(d) && d >= 0 && d < 7))].sort() : [];
  return {
    id: str(h.id, 40).replace(/[^\w-]/g, '') || newId(), name: str(h.name, 60), kind,
    when: str(h.when, 60), act: str(h.act, 80), limit: str(h.limit, 40),
    days: kind === 'get' && days.length && days.length < 7 ? days : null,
    week: kind === 'get' && Number.isInteger(h.week) && h.week > 0 && h.week < 7 ? h.week : null,
    urge: h.urge !== false,
    logs: dates(h.logs).slice(0, GOAL),
    old: dates(h.old), // أيام دورة سابقة أُعيدت بعدها العادة إلى القائمة
    past: Array.isArray(h.past) ? h.past.map(dates).filter((p) => p.length) : [],
    began: isDate(h.began) ? h.began : null,
    done: isDate(h.done) ? h.done : null,
    review: isDate(h.review) ? h.review : null,
    urges: Array.isArray(h.urges) ? h.urges.filter((u) => u && isDate(u.d)).map((u) => ({ d: u.d, ok: !!u.ok })).slice(-500) : []
  };
}
function clean(o) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.habits)) return null;
  const s = blank(), seen = new Set();
  for (const h of o.habits.map(cleanHabit)) if (h && !seen.has(h.id)) { seen.add(h.id); s.habits.push(h); }
  const open = (id) => s.habits.some((h) => h.id === id && !h.done);
  s.active = open(o.active) ? o.active : null;
  s.next = open(o.next) && o.next !== s.active ? o.next : null;
  s.theme = ['auto', 'light', 'dark'].includes(o.theme) ? o.theme : 'auto';
  return s;
}
function load() {
  try { return clean(JSON.parse(localStorage.getItem(KEY))) || blank(); } catch (e) { return blank(); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('تعذّر الحفظ على هذا الجهاز'); }
}

let S = load();
const get = (id) => S.habits.find((h) => h.id === id);
const active = () => get(S.active);
const queue = () => S.habits.filter((h) => !h.done && h.id !== S.active);
const medals = () => S.habits.filter((h) => h.done).sort((a, b) => b.done.localeCompare(a.done));
const upNext = () => { const h = get(S.next); return h && !h.done && h.id !== S.active ? h : queue()[0]; };
const loggedOn = (h, d) => h.logs.includes(d) || h.past.some((p) => p.includes(d)) || h.old.includes(d);
const stage = (n) => Math.min(2, Math.floor(n / 7));

function sentence(h) {
  const first = h.kind === 'less' ? 'إذا بلغت حدّي (' + h.limit + ')' : 'إذا ' + h.when;
  return [first + '،', 'فسوف ' + h.act];
}
function start(id) {
  const h = get(id);
  if (!h) return;
  S.active = id;
  h.began = h.began || today();
  if (S.next === id) S.next = null;
}

/* ───────── الرسم ───────── */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
function arc(i, part = 1) {
  const small = 4, big = 11, seg = (360 - 3 * big - 18 * small) / GOAL, k = Math.floor(i / 7);
  const a0 = big / 2 + i * seg + (i - k) * small + k * big, a1 = a0 + Math.max(.05, seg * part);
  const pt = (r, a) => { const q = (a - 90) * Math.PI / 180; return (r * Math.cos(q)).toFixed(2) + ' ' + (r * Math.sin(q)).toFixed(2); };
  return 'M' + pt(158, a0) + 'A158 158 0 0 1 ' + pt(158, a1) + 'L' + pt(128, a1) + 'A128 128 0 0 0 ' + pt(128, a0) + 'Z';
}
function ring(n, { inner = '', off = 'var(--track)', fresh = -1, label = '' } = {}) {
  let p = '';
  for (let i = 0; i < GOAL; i++) {
    const f = i < n ? 'var(--h' + Math.floor(i / 7) + ')' : off;
    p += `<path d="${arc(i)}" style="fill:${f};stroke:${f}"${i === fresh ? ' class="fresh"' : ''}/>`;
  }
  return `<svg viewBox="-164 -164 328 328" stroke-width="5" stroke-linejoin="round" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${p}${inner}</svg>`;
}
const icon = (d, w = 2) => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const BOOK = icon('M12 6.5C10 5 7 4.500 3.500 4.800v13.400c3.500-.3 6.500.2 8.500 1.800 2-1.600 5-2.100 8.500-1.800V4.800C17 4.500 14 5 12 6.500zM12 6.500V20', 1.8);
const PLUS = icon('M12 4v16M4 12h16', 2.6);
const BACK = icon('M9 5l7 7-7 7', 2.2);
const CLOSE = icon('M6 6l12 12M18 6L6 18', 2.2);

/* ───────── حالة الواجهة ───────── */
const ui = { tab: 'today', open: null, fresh: -1, layer: null, draft: null, medal: null };
const $ = (q) => document.querySelector(q);

function render() {
  const root = document.documentElement;
  if (S.theme === 'auto') delete root.dataset.theme; else root.dataset.theme = S.theme;
  const dark = S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches);
  $('meta[name=theme-color]').content = dark ? '#15100f' : '#ffffff';
  const el = document.activeElement, keep = el && el.dataset && el.dataset.a ? `[data-a="${el.dataset.a}"][data-v="${el.dataset.v || ''}"]` : '';
  $('#view').innerHTML = { today: viewToday, habits: viewHabits, medals: viewMedals }[ui.tab]();
  const L = { flow: layerFlow, guide: layerGuide, urge: layerUrge, medal: layerMedal }[ui.layer];
  $('#over').innerHTML = L ? L() : '';
  $('#view').inert = $('nav').inert = !!L;
  document.querySelectorAll('nav button').forEach((b) => b.dataset.v === ui.tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (keep) { try { const k = $(keep); if (k) k.focus({ preventScroll: true }); } catch (e) {} }
  bindHold();
  ui.fresh = -1;
}
const act = (a, v, text, cls = 'btn sm') => `<button type="button" class="${cls}" data-a="${a}" data-v="${esc(v || '')}">${text}</button>`;

/* ───────── اليوم ───────── */
function viewToday() {
  const t = today(), d = parse(t);
  const top = `<header class="top"><p class="date">${WEEK[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}</p><button class="ico end" data-a="guide" data-v="" aria-label="الدليل والإعدادات">${BOOK}</button></header>`;
  const h = active();
  if (!h) {
    const n = upNext();
    if (n) return top + `<section class="mid"><div class="big">${ring(n.logs.length)}</div><p class="soft">العادة التالية</p><h2>${esc(n.name)}</h2>${act('start', n.id, 'ابدأها الآن', 'btn')}${act('tab', 'habits', 'أختار غيرها', 'link')}</section>`;
    const plus = '<path d="M0-36V36M-36 0H36" fill="none" stroke="var(--ink)" stroke-width="11" stroke-linecap="round"/>';
    return top + `<section class="mid"><button class="big" data-a="add" data-v="" aria-label="أضف عادة">${ring(0, { inner: plus })}</button><h2>${medals().length ? 'جاهز لعادة جديدة؟' : 'ابدأ بعادة واحدة'}</h2><p class="soft">تكتسبها أو تتخلص منها،<br>خطوة صغيرة كل مرة.</p></section>`;
  }
  const n = h.logs.length, full = n >= GOAL, done = loggedOn(h, t), k = stage(h.logs.includes(t) && n ? n - 1 : n);
  let hint = 'اضغط مطولاً';
  if (done) hint = 'سُجّل اليوم';
  else if (h.kind === 'quit') hint = 'مرّ اليوم بدونها؟<br>اضغط مطولاً';
  else if (h.kind === 'less') hint = 'بقيت تحت الحد؟<br>اضغط مطولاً';
  else if (h.days && !h.days.includes(d.getDay())) hint = 'اليوم راحة';
  else if (h.week && weekCount(h, t) >= h.week) hint = 'اكتمل أسبوعك';
  const disc = full
    ? `<div class="disc full"><svg width="48" height="48" viewBox="0 0 52 52" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 28l11 11 21-25"/></svg><b>إنجاز</b><span>21 من 21</span></div>`
    : `<button class="disc" id="hold" aria-label="${done ? 'سُجّل اليوم' : 'اضغط مطولاً لتسجيل اليوم'}، ${n} من 21"><b>${n}</b><span class="of">من 21</span><span class="hint">${hint}</span></button>`;
  const list = STATIONS.map((s, i) => {
    const hit = n >= (i + 1) * 7, on = hit || (!full && i === k);
    return `<li${on ? ' class="on"' : ''}><i style="${on ? 'border-color:var(--h' + i + ');' : ''}${hit ? 'background:var(--h' + i + ')' : ''}"></i>${s}</li>`;
  }).join('');
  const y = shift(t, -1), late = !done && !loggedOn(h, y) && h.began && h.began <= y;
  const canUndo = h.logs.includes(t);
  const foot = full
    ? `<h2 style="font-size:21px">هل صارت سهلة وتلقائية؟</h2><div class="two">${act('yes', '', 'نعم', 'btn')}${act('again', '', 'ليس بعد', 'btn alt')}</div>${canUndo ? act('undo', '', 'تراجع عن التسجيل', 'link') : ''}`
    : `<p class="plan">${sentence(h).map(esc).join('<br>')}</p>` +
      '<div class="side">' + (canUndo ? act('undo', '', 'تراجع عن التسجيل', 'link')
        : (h.kind !== 'get' && h.urge ? act('urge', '', 'جاءتني الرغبة', 'btn sm alt') : '') + (late ? act('late', '', 'نسيت تسجيل أمس؟', 'link') : '')) + '</div>';
  return top + `<section class="today" style="--tint:var(--t${k});--hue:var(--h${k})"><h1>${esc(h.name)}</h1><div class="ring">${ring(n, { fresh: ui.fresh, inner: '<path id="live" d="" stroke="none" fill="none" style="transition:none"/>', label: 'أُنجز ' + n + ' من 21' })}${disc}</div><ul class="stations">${list}</ul><div class="foot">${foot}</div></section>`;
}
function weekCount(h, t) {
  const from = shift(t, -parse(t).getDay());
  return [...h.logs, ...h.past.flat()].filter((d) => d >= from && d <= t).length;
}

let raf = 0;
function bindHold() {
  cancelAnimationFrame(raf); raf = 0;
  const b = $('#hold');
  if (!b) return;
  const h = active(), n = h.logs.length;
  let began = 0;
  const reset = () => { cancelAnimationFrame(raf); raf = 0; b.style.transform = ''; const l = $('#live'); if (l) { l.setAttribute('d', ''); l.style.cssText = 'transition:none'; } };
  const go = () => {
    if (raf || loggedOn(h, today())) return;
    began = performance.now();
    const color = 'var(--h' + stage(n) + ')';
    const tick = (now) => {
      const p = Math.min(1, Math.max(0, (now - began) / HOLD));
      if (p >= 1) { reset(); log(today()); return; }
      const l = $('#live');
      if (l) { l.setAttribute('d', arc(n, p)); l.style.cssText = `transition:none;fill:${color};stroke:${color}`; }
      b.style.transform = 'scale(' + (1 - .05 * p) + ')';
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };
  const stop = () => {
    if (!raf) return;
    const short = performance.now() - began < 350;
    reset();
    if (short) toast('أبقِ إصبعك حتى يمتلئ الجزء');
  };
  b.onpointerdown = (e) => { if (e.button) return; try { b.setPointerCapture(e.pointerId); } catch (x) {} go(); };
  b.onpointerup = stop;
  b.onpointercancel = reset;
  b.onblur = reset;
  b.oncontextmenu = (e) => e.preventDefault();
  b.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) go(); } };
  b.onkeyup = stop;
}
function log(d) {
  const h = active();
  if (!h || loggedOn(h, d) || h.logs.length >= GOAL) return;
  h.logs.push(d); h.logs.sort();
  save();
  ui.fresh = h.logs.length - 1;
  try { navigator.vibrate && navigator.vibrate(h.logs.length % 7 ? 35 : [40, 60, 90]); } catch (e) {}
  render();
  const n = h.logs.length;
  if (n === 7 || n === 14) toast('بلغت محطة «' + STATIONS[n / 7 - 1] + '»');
  else if (d !== today()) toast('سُجّل أمس');
}

/* ───────── عاداتي ───────── */
function viewHabits() {
  const h = active(), q = queue(), nx = upNext();
  const top = `<header class="top"><h1>عاداتي</h1><button class="ico solid" data-a="add" data-v="" aria-label="إضافة عادة">${PLUS}</button></header>`;
  if (!h && !q.length) return top + `<section class="mid"><div class="big">${ring(0)}</div><h2>قائمتك فارغة</h2><p class="soft">أضف ما تريد اكتسابه أو التخلص منه،<br>وكل عادة تنتظر دورها.</p>${act('add', '', 'أضف عادة', 'btn')}</section>`;
  let out = '';
  if (h) {
    const n = h.logs.length, k = stage(Math.min(n, 20)), open = ui.open === h.id;
    out += `<button class="now" style="--tint:var(--t${k})" data-a="open" data-v="${h.id}" aria-expanded="${open}">${ring(n, { off: 'var(--off)', inner: `<text y="36" font-size="104" font-weight="700">${n}</text>` })}<span><strong>${esc(h.name)}</strong><span>${n >= GOAL ? 'اكتملت الحلقة' : 'الآن في ' + STATIONS[k]}</span></span></button>`;
    if (open) out += `<div class="more"><p>${sentence(h).map(esc).join(' ')}</p><div class="acts">${act('edit', h.id, 'تعديل')}${act('park', h.id, 'أعدها إلى القائمة', 'btn sm alt')}${act('del', h.id, 'حذف', 'btn sm alt')}</div></div>`;
  }
  const group = (title, items) => `<section class="group"><h2>${title}</h2>${items.length ? '<ul>' + items.map((x) => {
    const open = ui.open === x.id, isNext = nx && nx.id === x.id;
    const tag = isNext ? '<span class="tag">التالية</span>' : x.logs.length ? `<span class="soft">${x.logs.length} من 21</span>` : '';
    return `<li><button class="row" data-a="open" data-v="${x.id}" aria-expanded="${open}"><span>${esc(x.name)}</span>${tag}</button>` +
      (open ? `<div class="more"><p>${sentence(x).map(esc).join(' ')}</p><div class="acts">${!h ? act('start', x.id, 'ابدأها الآن') : isNext ? '' : act('next', x.id, 'اجعلها التالية')}${act('edit', x.id, 'تعديل', 'btn sm alt')}${act('del', x.id, 'حذف', 'btn sm alt')}</div></div>` : '') + '</li>';
  }).join('') + '</ul>' : '<p class="soft" style="padding:12px 0">لا شيء ينتظر هنا</p>'}</section>`;
  return top + `<div class="page">${out}${group('أكتسبها', q.filter((x) => x.kind === 'get'))}${group('أتخلص منها', q.filter((x) => x.kind !== 'get'))}</div>`;
}

/* ───────── إنجازاتي ───────── */
const span = (h) => gap((h.past[0] || h.logs)[0] || h.done, h.done) + 1;
const due = (h) => gap(h.review || h.done, today()) >= REVIEW_AFTER;
function viewMedals() {
  const m = medals(), h = active(), n = h ? h.logs.length : 0;
  if (!m.length) return `<header class="top"><h1>إنجازاتي</h1></header><section class="mid"><div class="big">${ring(n, { inner: `<text y="32" font-size="92" font-weight="700">${n}</text>` })}</div><h2>${n ? 'أول إنجاز في الطريق' : 'هنا تُحفظ إنجازاتك'}</h2><p class="soft">حين تكتمل حلقتك،<br>تجدها في هذه الصفحة.</p></section>`;
  const items = m.map((x) => {
    const days = span(x);
    return `<li><button data-a="medal" data-v="${x.id}">${ring(GOAL, { inner: `<text y="16" font-size="${days > 99 ? 80 : 96}" font-weight="700">${days}</text><text y="64" font-size="36" style="fill:var(--soft)">${dayWord(days)}</text>` })}<span><strong>${esc(x.name)}</strong><br><small${due(x) ? ' class="due">حان وقت المراجعة' : '>' + longDate(x.done)}</small></span></button></li>`;
  }).join('');
  const way = h ? `<li><div>${ring(n, { inner: `<text y="16" font-size="96" font-weight="700" style="fill:var(--soft)">${n}</text><text y="64" font-size="36" style="fill:var(--soft)">من 21</text>` })}<span><strong style="font-weight:500">${esc(h.name)}</strong><br><small>في الطريق</small></span></div></li>` : '';
  return `<header class="top"><div><h1>إنجازاتي</h1><p class="soft">${counted(m.length, 'عادة واحدة اكتملت', 'عادتان اكتملتا', 'عادات اكتملت', 'عادة اكتملت', 'عادة اكتملت')}</p></div></header><div class="page"><ul class="medals">${items}${way}</ul></div>`;
}
function layerMedal() {
  const h = get(ui.medal);
  if (!h) return '';
  const r = h.past.length + 1, days = span(h);
  const rounds = r > 1 ? ' وفي ' + counted(r, '', 'جولتين', 'جولات', 'جولة', 'جولة') : '';
  return `<div class="veil" data-a="close" data-v=""><section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(h.name)}"><h2>${esc(h.name)}</h2><p class="soft">اكتملت في ${longDate(h.done)}،<br>خلال ${days} ${dayWord(days)}${rounds}.</p><p style="font-size:20px;font-weight:700;margin:10px 0 6px">هل ما زالت ثابتة؟</p>${act('steady', h.id, 'نعم، ما زالت', 'btn')}${act('return', h.id, 'أعدها إلى قائمتي', 'btn alt')}${act('close', 'x', 'إغلاق', 'link')}</section></div>`;
}

/* ───────── إضافة عادة ───────── */
const KINDS = [['get', 'أكتسبها'], ['quit', 'أتركها'], ['less', 'أقلّلها']];
const IDEAS = {
  name: { get: ['القراءة', 'المشي', 'شرب الماء', 'النوم المبكر', 'ترتيب المكان'], quit: ['السهر', 'تأجيل المهام', 'الجوال على السرير'], less: ['تصفح الجوال', 'الجلوس المتواصل', 'القهوة'] },
  when: { get: ['شربت قهوتي', 'صليت الفجر', 'صليت العصر', 'صليت العشاء', 'انتهيت من الغداء', 'وصلت إلى البيت'], quit: ['شعرت بالملل', 'شعرت بالتوتر', 'دخلت السرير', 'جلست وحدي'] },
  limit: ['نصف ساعة', 'ساعة واحدة', 'ساعتان', 'مرة واحدة', 'مرتان'],
  act: { quit: ['أشرب كأس ماء', 'أمشي خمس دقائق', 'أفتح كتاباً', 'أتنفّس ببطء'], less: ['أقوم من مكاني', 'أغلق الشاشة', 'أمشي خمس دقائق', 'أنتقل إلى عمل آخر'] },
  first: { 'القراءة': ['أقرأ صفحة واحدة', 'أقرأ عشر دقائق'], 'المشي': ['أمشي خمس دقائق', 'أمشي عشر دقائق'], 'شرب الماء': ['أشرب كأس ماء'], 'النوم المبكر': ['أطفئ الأنوار', 'أدخل السرير'], 'ترتيب المكان': ['أرتّب شيئاً واحداً', 'أرتّب خمس دقائق'] }
};
const trimLead = (s, re) => s.trim().replace(re, '').trim();
const fresh = () => ({ step: 1, id: null, name: '', kind: 'get', when: '', act: '', limit: '', days: null, week: null, urge: true, more: false });

function field(d) { return d.step === 1 ? 'name' : d.step === 2 ? (d.kind === 'less' ? 'limit' : 'when') : 'act'; }
function layerFlow() {
  const d = ui.draft, f = field(d);
  const dots = [1, 2, 3].map((i) => `<i style="${i <= d.step ? 'background:var(--h' + (i - 1) + ')' : ''}"></i>`).join('');
  const input = (ph, label, max) => `<input class="field" id="field" type="text" autocomplete="off" enterkeyhint="${d.step < 3 ? 'next' : 'done'}" maxlength="${max}" value="${esc(d[f])}" placeholder="${ph}" aria-label="${label}">`;
  const chips = (list) => `<div class="chips">${list.map((c) => act('chip', c, esc(c), 'chip')).join('')}</div>`;
  let body;
  if (d.step === 1) {
    body = `<h1>ما العادة؟</h1><div class="kinds">${KINDS.map(([k, t]) => `<button type="button" class="pick" data-a="kind" data-v="${k}" aria-pressed="${d.kind === k}">${t}</button>`).join('')}</div>${input('اكتبها بكلماتك', 'اسم العادة', 60)}${chips(IDEAS.name[d.kind])}${d.kind === 'get' ? '' : '<p class="note">إن كانت إدماناً، كالتدخين، فاستعن بمختص، والتطبيق معك مساعد لا علاج.</p>'}`;
  } else if (d.step === 2) {
    body = d.kind === 'less'
      ? `<h1>ما حدّك في اليوم؟</h1><p class="soft">اختر حداً تقدر عليه، وتستطيع خفضه لاحقاً.</p><div><p class="say">حدّي</p>${input('ساعة واحدة', 'الحد اليومي', 40)}</div>${chips(IDEAS.limit)}`
      : `<h1>${d.kind === 'get' ? 'بعد ماذا؟' : 'متى تأتيك؟'}</h1><p class="soft">${d.kind === 'get' ? 'اربطها بشيء تفعله كل يوم، فهو أثبت من الساعة.' : 'ما الذي يسبقها عادةً؟'}</p><div><p class="say">إذا</p>${input(d.kind === 'get' ? 'شربت قهوتي' : 'شعرت بالملل', 'الحدث الذي يسبق العادة', 60)}</div>${chips(IDEAS.when[d.kind])}`;
  } else {
    const list = d.kind === 'get' ? IDEAS.first[d.name.trim()] || ['أبدأ بخمس دقائق', 'أبدأ بخطوة واحدة'] : IDEAS.act[d.kind];
    body = `<h1>${d.kind === 'get' ? 'ما أصغر خطوة؟' : 'ماذا ستفعل بدلاً منها؟'}</h1><p class="soft">${d.kind === 'get' ? 'اجعلها سهلة حتى في أصعب أيامك.' : 'شيء قريب وسهل، يحلّ محلها فوراً.'}</p><div><p class="say dim">${esc(sentence({ ...d, act: '' })[0])}</p><p class="say">فسوف</p>${input(d.kind === 'get' ? 'أقرأ عشر دقائق' : 'أشرب كأس ماء', 'ما ستفعله', 80)}</div>${chips(list)}${options(d)}`;
  }
  const last = d.id ? 'حفظ' : active() ? 'أضفها إلى قائمتي' : 'ابدأها الآن';
  return `<form class="layer" id="flow" role="dialog" aria-modal="true" aria-label="${d.id ? 'تعديل العادة' : 'إضافة عادة'}"><header class="top"><button type="button" class="ico start" data-a="back" data-v="" aria-label="${d.step > 1 ? 'السابق' : 'إغلاق'}">${d.step > 1 ? BACK : CLOSE}</button><div class="dots" role="img" aria-label="الخطوة ${d.step} من 3">${dots}</div><span style="width:36px"></span></header><div class="flow">${body}</div><div class="end"><button class="btn" id="go"${d[f].trim() ? '' : ' disabled'}>${d.step < 3 ? 'التالي' : last}</button></div></form>`;
}
function options(d) {
  if (!d.more) return `<div>${act('more', '', 'خيارات أكثر', 'link flat')}</div>`;
  if (d.kind !== 'get') return `<div class="opts"><strong>زر «جاءتني الرغبة»</strong><p class="note">يفتح لك تنفّساً قصيراً ثم البديل. أخفه إن كان الجوال نفسه هو المشكلة.</p><div class="two">${[[true, 'أظهره'], [false, 'أخفه']].map(([v, t]) => `<button type="button" class="pick" data-a="urgeOn" data-v="${v}" aria-pressed="${d.urge === v}">${t}</button>`).join('')}</div></div>`;
  const mode = d.days ? 'days' : d.week ? 'week' : 'all';
  return `<div class="opts"><strong>كم مرة؟</strong><div class="kinds">${[['all', 'كل يوم'], ['days', 'أيام محددة'], ['week', 'في الأسبوع']].map(([v, t]) => `<button type="button" class="pick" data-a="mode" data-v="${v}" aria-pressed="${mode === v}">${t}</button>`).join('')}</div>` +
    (mode === 'days' ? `<div class="days">${WEEK_SHORT.map((t, i) => `<button type="button" class="pick" style="font-size:14px" data-a="day" data-v="${i}" aria-label="${WEEK[i]}" aria-pressed="${d.days.includes(i)}">${t}</button>`).join('')}</div>` : '') +
    (mode === 'week' ? `<div class="step"><button type="button" data-a="week" data-v="-1" aria-label="أقل">−</button><strong>${counted(d.week, 'مرة واحدة', 'مرتان', 'مرات', 'مرة', 'مرة')} في الأسبوع</strong><button type="button" data-a="week" data-v="1" aria-label="أكثر">+</button></div>` : '') + '</div>';
}
function flowNext() {
  const d = ui.draft, f = field(d);
  d[f] = trimLead(d[f], f === 'when' ? /^إذا\s+/ : f === 'act' ? /^(فسوف|سوف)\s+/ : /^\s+/);
  if (!d[f]) return render();
  if (d.step < 3) { d.step++; history.pushState({ aada: 1 }, ''); render(); const o = $('.flow'); if (o) o.scrollTop = 0; return; }
  const days = d.days && d.days.length && d.days.length < 7 ? d.days : null;
  const plan = { name: d.name, kind: d.kind, when: d.when, act: d.act, limit: d.limit, days, week: days ? null : d.week, urge: d.urge };
  let msg = 'حُفظ التعديل';
  if (d.id && get(d.id)) Object.assign(get(d.id), cleanHabit({ ...get(d.id), ...plan }));
  else {
    const h = cleanHabit({ ...plan, id: newId() });
    S.habits.push(h);
    if (!active()) { start(h.id); ui.tab = 'today'; msg = 'على بركة الله'; } else { ui.tab = 'habits'; msg = 'أُضيفت إلى قائمتك'; }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }
  save();
  ui.layer = null; ui.draft = null; ui.open = null;
  history.go(-3);
  render(); toast(msg);
}

/* ───────── لحظة الرغبة ───────── */
let breath = 0;
function layerUrge() {
  const h = active();
  if (!h) return '';
  return `<section class="layer urge" role="dialog" aria-modal="true" aria-label="لحظة الرغبة"><header class="top"><button class="ico start" data-a="close" data-v="x" aria-label="إغلاق">${CLOSE}</button></header><div class="today" style="--tint:var(--t1)"><h1>الرغبة تمرّ</h1><div class="ring">${ring(0)}<div class="disc"><span id="word">شهيق</span></div></div><div><p class="soft">وبديلك:</p><p class="plan" style="font-weight:700;font-size:23px">${esc(h.act)}</p></div><div class="foot">${act('passed', '', 'تجاوزتها', 'btn')}${act('slipped', '', 'غلبتني هذه المرة', 'link')}</div></div></section>`;
}
function breathe() {
  clearInterval(breath);
  const t0 = Date.now();
  breath = setInterval(() => {
    const s = (Date.now() - t0) / 1000, w = $('#word');
    if (ui.layer !== 'urge' || !w) return clearInterval(breath);
    w.textContent = s >= 30 ? 'أحسنت' : s % 10 < 4 ? 'شهيق' : 'زفير';
    const n = Math.min(GOAL, Math.floor(s / 30 * GOAL));
    document.querySelectorAll('.urge .ring path').forEach((p, i) => { if (i < n) p.style.fill = p.style.stroke = 'var(--h' + Math.floor(i / 7) + ')'; });
  }, 200);
}

/* ───────── الدليل والإعدادات ───────── */
function layerGuide() {
  const src = [['دراسة لالي وزملائها عن مدة تكوين العادة، 2010', 'https://core.ac.uk/download/70653523.pdf'], ['مراجعة سينغ وزملائه للدراسات، 2024', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11641623/'], ['تجربة إدغرين وزملائه عن إضعاف العادة، 2026', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13076195/'], ['دراسة ستاورز وزميلتيها عن التذكيرات والربط، 2015', 'https://discovery.ucl.ac.uk/id/eprint/1468224/']];
  return `<section class="layer" role="dialog" aria-modal="true" aria-label="الدليل والإعدادات"><header class="top"><button class="ico start" data-a="close" data-v="x" aria-label="رجوع">${BACK}</button></header><div class="guide">
<h2 style="font-size:32px">الدليل</h2>
<h2>كيف يعمل؟</h2><p>عادة واحدة في كل مرة. كلما أنجزتها، اضغط مطولاً على وسط الحلقة فيمتلئ جزء منها. الحلقة 21 تكراراً في ثلاث محطات: انطلاقة، ثم ثبات، ثم إنجاز.</p>
<h2>إن فاتك يوم</h2><p>لا ينقص رصيدك ولا يعود إلى الصفر. عُد في اليوم التالي وأكمل. وفي الدراسات، تفويت مرة واحدة لم يؤثر تأثيراً يُذكر.</p>
<h2>هل تكفي 21 مرة؟</h2><p>هي محطة تحفيز لا ضمان. في الدراسات احتاجت العادة نحو شهرين في الوسط، مع تفاوت كبير بين الناس. لذلك نسألك عند الاكتمال: هل صارت سهلة وتلقائية؟ وإن لم تصر بعد، فجولة ثانية.</p>
<h2>لماذا «إذا… فسوف…»؟</h2><p>ربط العادة بحدث ثابت في يومك يساعد على أن تصير تلقائية أكثر من الاعتماد على التنبيهات.</p>
<h2>العادات الصعبة</h2><p>الإدمان، كالتدخين والكحول، يحتاج إلى مختص. التطبيق مساعد لا علاج.</p>
<h2>المظهر</h2><div class="kinds">${[['auto', 'تلقائي'], ['light', 'فاتح'], ['dark', 'داكن']].map(([v, t]) => `<button class="pick" data-a="theme" data-v="${v}" aria-pressed="${S.theme === v}">${t}</button>`).join('')}</div>
<h2>بياناتك</h2><p>محفوظة على هذا الجهاز وحده. احفظ نسخة منها كل فترة، فمسح بيانات المتصفح يحذفها. والاستعادة تدمج ولا تحذف.</p><div class="acts">${act('backup', '', 'احفظ نسخة')}${act('restore', '', 'استعد نسخة', 'btn sm alt')}</div>
<h2>المصادر</h2><ul>${src.map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`).join('')}</ul>
<p class="note" style="margin-top:28px">اليوم الجديد يبدأ الثالثة فجراً، فما تسجّله بعد منتصف الليل يُحسب لليلته.<br>عادة، الإصدار ${VERSION}</p></div></section>`;
}
function backup() {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'aada', saved: new Date().toISOString(), ...S }, null, 1)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = 'aada-backup-' + iso(new Date()) + '.json';
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast('حُفظت النسخة في التنزيلات');
}
function merge(o) {
  const total = (h) => h.logs.length + h.past.flat().length + h.old.length;
  for (const h of o.habits) {
    const mine = get(h.id);
    if (!mine) S.habits.push(h);
    else if (total(h) > total(mine)) Object.assign(mine, h); // الأكثر إنجازاً يبقى
  }
  if (!active() || active().done) S.active = o.active && get(o.active) && !get(o.active).done ? o.active : null;
  S = clean(S) || S;
}

/* ───────── التنبيه القصير ───────── */
let timer = 0, undoFn = null;
function toast(text, label, fn) {
  const t = $('.toast');
  undoFn = fn || null;
  t.innerHTML = `<span>${esc(text)}</span>${label ? `<button data-a="toastDo" data-v="">${label}</button>` : ''}`;
  t.classList.add('on');
  clearTimeout(timer);
  timer = setTimeout(() => t.classList.remove('on'), label ? 6000 : 2600);
}

/* ───────── الأفعال ───────── */
function openLayer(name) { ui.layer = name; history.pushState({ aada: 1 }, ''); render(); }
function closeLayer() { if (ui.layer) history.back(); }
addEventListener('popstate', () => {
  if (ui.layer === 'flow' && ui.draft.step > 1) ui.draft.step--;
  else { ui.layer = null; ui.draft = null; }
  render();
});
const change = (fn) => { fn(); save(); render(); };

const actions = {
  tab(v) { ui.tab = v; ui.open = null; render(); $('#view').scrollTop = 0; },
  guide() { openLayer('guide'); },
  close() { closeLayer(); },
  back() { history.back(); },
  add() { ui.draft = fresh(); openLayer('flow'); },
  edit(id) { ui.draft = { ...fresh(), ...JSON.parse(JSON.stringify(get(id))), step: 1 }; ui.draft.more = !!(ui.draft.days || ui.draft.week || !ui.draft.urge); openLayer('flow'); },
  open(id) { ui.open = ui.open === id ? null : id; render(); },
  start(id) { change(() => { start(id); ui.tab = 'today'; ui.open = null; }); },
  next(id) { change(() => { S.next = id; ui.open = null; }); },
  park(id) { change(() => { S.active = null; if (!S.next) S.next = (queue().find((h) => h.id !== id) || {}).id || null; ui.open = null; }); toast('عادت إلى القائمة، ورصيدها محفوظ'); },
  del(id) {
    const before = JSON.stringify(S);
    change(() => { S.habits = S.habits.filter((h) => h.id !== id); if (S.active === id) S.active = null; if (S.next === id) S.next = null; ui.open = null; });
    toast('حُذفت العادة', 'تراجع', () => change(() => { S = clean(JSON.parse(before)); }));
  },
  toastDo() { const f = undoFn; undoFn = null; $('.toast').classList.remove('on'); if (f) f(); },
  undo() { change(() => { const h = active(); h.logs = h.logs.filter((d) => d !== today()); }); },
  late() { log(shift(today(), -1)); },
  yes() { change(() => { const h = active(); h.done = h.logs[h.logs.length - 1]; h.review = today(); S.active = null; ui.tab = 'medals'; }); toast('مبارك! حُفظت في إنجازاتك'); },
  again() { change(() => { const h = active(); h.past.push(h.logs); h.logs = []; }); toast('جولة جديدة، وأنت أقرب من قبل'); },
  medal(id) { ui.medal = id; openLayer('medal'); },
  steady(id) { get(id).review = today(); save(); closeLayer(); toast('جميل. نراجعها بعد شهر'); },
  return(id) {
    const h = get(id);
    h.old = dates([...h.old, ...h.past.flat(), ...h.logs]);
    h.past = []; h.logs = []; h.done = null; h.review = null; h.began = null;
    save(); ui.tab = 'habits'; closeLayer(); toast('عادت إلى قائمتك');
  },
  kind(v) { ui.draft.kind = v; render(); },
  chip(v) { ui.draft[field(ui.draft)] = v; render(); },
  more() { ui.draft.more = true; render(); const o = $('.flow'); o.scrollTop = o.scrollHeight; },
  mode(v) { const d = ui.draft; d.days = v === 'days' ? [0, 2, 4] : null; d.week = v === 'week' ? 3 : null; render(); const o = $('.flow'); o.scrollTop = o.scrollHeight; },
  day(v) { const d = ui.draft, i = +v; if (d.days.includes(i)) { if (d.days.length > 1) d.days = d.days.filter((x) => x !== i); } else d.days = [...d.days, i].sort(); keepScroll(); },
  week(v) { const d = ui.draft; d.week = Math.min(6, Math.max(1, d.week + +v)); keepScroll(); },
  urgeOn(v) { ui.draft.urge = v === 'true'; keepScroll(); },
  urge() { openLayer('urge'); breathe(); },
  passed() { active().urges.push({ d: today(), ok: true }); save(); closeLayer(); toast('أحسنت، تجاوزتها'); },
  slipped() { active().urges.push({ d: today(), ok: false }); save(); closeLayer(); toast('لا بأس، رصيدك كما هو'); },
  theme(v) { const g = $('.guide').scrollTop; change(() => { S.theme = v; }); $('.guide').scrollTop = g; },
  backup, restore() { $('#file').click(); }
};
function keepScroll() { const y = $('.flow').scrollTop; render(); $('.flow').scrollTop = y; }

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  if (b.classList.contains('veil') && e.target !== b) return;
  if (b.closest('form')) e.preventDefault();
  actions[b.dataset.a](b.dataset.v);
});
document.addEventListener('submit', (e) => { e.preventDefault(); flowNext(); });
document.addEventListener('input', (e) => {
  if (e.target.id !== 'field') return;
  ui.draft[field(ui.draft)] = e.target.value;
  $('#go').disabled = !e.target.value.trim();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLayer(); });
$('#file').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  let o = null;
  try { o = f.size < 5e6 ? JSON.parse(await f.text()) : null; } catch (x) {}
  o = o && o.app === 'aada' ? clean(o) : null;
  if (!o) return toast('هذا الملف ليس نسخة من التطبيق');
  merge(o); save(); render(); toast('استُعيدت النسخة');
});

// يوم جديد، أو تغيير من نافذة أخرى، أو تغيّر مظهر الجهاز
let shown = today();
const refresh = () => { if (today() !== shown && !raf) { shown = today(); if (!ui.layer) render(); } };
setInterval(refresh, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
addEventListener('storage', (e) => { if (e.key === KEY) { S = load(); if (ui.layer !== 'flow') render(); } });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { if (ui.layer !== 'flow') render(); });

render();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
