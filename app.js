'use strict';
// แจ้งเตือนบริการรายเดือน (PWA) — ส่วนติดต่อผู้ใช้
// ตรรกะทั้งหมดอยู่ใน logic.js (SWLogic) ไฟล์นี้ทำแค่แสดงผลและเชื่อมปุ่ม
// ข้อมูลจากไฟล์นำเข้าไม่น่าเชื่อถือ: ทุกค่าที่ใส่ลง innerHTML ต้องผ่าน esc() เสมอ
(function () {
  const L = window.SWLogic;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = () => L.todayBangkok();
  const FEEDBACK_NOTE = ''; // ใส่ช่องทางรับความเห็น (เช่น ลิงก์กลุ่มไลน์) เมื่อเลือกแล้ว; ว่าง = แสดงข้อความกลางๆ
  const APP_VERSION = 'pwa-1';

  const MONTHS_FULL = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  const MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const STATUS_SHORT = { keep: 'ใช้อยู่', review: 'ควรทบทวน', cancel: 'จะยกเลิก' };
  const UNIT = { week: 'สัปดาห์', month: 'เดือน', quarter: '3 เดือน', year: 'ปี' };
  const money = (n, max) => '฿' + Number(n).toLocaleString('th-TH', { maximumFractionDigits: max == null ? 2 : max });
  const shortDate = iso => { const p = L.parseISO(iso); return p.d + ' ' + MONTHS_SHORT[p.m - 1]; };
  // แสดงชื่อโดเมนบนปุ่มลิงก์ยกเลิก: ไฟล์สำรองที่ได้มาจากคนอื่นอาจใส่ลิงก์หลอกลวง ผู้ใช้จะได้เห็นปลายทางก่อนกด
  const hostOf = u => { try { return new URL(u).hostname; } catch (e) { return ''; } };
  const safeUrl = u => { const s = String(u || '').trim(); return /^https?:\/\/\S+$/i.test(s) ? s : null; };

  // ---------- ไอคอน (เส้นล้วน ไม่ใช้ emoji) ----------
  const P = {
    plus: 'M12 5v14M5 12h14', sort: 'M4 6h16M7 12h10M10 18h4', back: 'M15 5l-7 7 7 7', right: 'M9 6l6 6-6 6', left: 'M15 6l-6 6 6 6',
    list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01', cal: 'M3 7a2 2 0 012-2h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2zM3 10h18M8 3v4M16 3v4',
    sliders: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM8 14.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z',
    trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', down: 'M12 4v12M7 11l5 5 5-5M5 20h14', up: 'M12 20V8M7 13l5-5 5 5M5 4h14',
    chevD: 'M6 9l6 6 6-6', chevU: 'M6 15l6-6 6 6', x: 'M6 6l12 12M18 6L6 18', ext: 'M14 4h6v6M20 4L10 14M18 14v6H4V6h6',
    shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5', calx: 'M3 7a2 2 0 012-2h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2zM3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5L12 18l2.5-2.5',
    check: 'M5 12.5l4.5 4.5L19 7'
  };
  const icon = (k, cls) => '<svg class="i ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + P[k] + '"/></svg>';
  const SHAPE = { keep: 'M4 0a4 4 0 100 8 4 4 0 000-8z', review: 'M4 .5L8 7.5H0z', cancel: 'M.5 .5h7v7h-7z' };
  const SHAPE_FILL = { keep: '#0E8A57', review: '#B45309', cancel: '#D61F4B' };
  const shape = (s, fill) => '<svg viewBox="0 0 8 8" aria-hidden="true"><path d="' + SHAPE[s] + '" fill="' + (fill || SHAPE_FILL[s]) + '"/></svg>';

  // ---------- storage ----------
  let storage = null;
  try { storage = window.localStorage; storage.getItem(L.KEY_V2); } catch (e) { storage = null; }
  const memStore = { getItem: () => null, setItem: () => { throw new Error('storage unavailable'); } };

  let state, notices = [], undoSnapshot = null, lastToday = today();
  (function init() {
    const r = L.loadState(storage || memStore, lastToday);
    state = r.state;
    r.notices.forEach(n => notices.push(Object.assign({ id: 'n' + notices.length }, n)));
    if (!storage) notices.push({ id: 'nostorage', type: 'no-storage' });
  })();
  function persist() {
    const r = L.saveState(storage || memStore, state);
    if (!r.ok && r.error !== 'readOnly' && !notices.some(n => n.type === 'save-failed')) notices.push({ id: 'savefail', type: 'save-failed', msg: r.error });
    return r.ok;
  }
  function clearUndo() { undoSnapshot = null; notices = notices.filter(n => n.type !== 'import-done'); }

  // ---------- สถานะหน้าจอ ----------
  const ui = { filter: 'all', sort: 'date', arch: false, calMonth: null, calSel: undefined, rq: null, draft: null, more: false, installTab: 'android', prev: '' };
  let deferredPrompt = null;

  function enrich(items) {
    const t = today();
    return items.map(it => {
      const nxt = L.nextCharge(it.date, it.cycle, t);
      return Object.assign({}, it, { nxt, days: nxt ? L.daysUntil(nxt, t) : 9999, mcost: L.monthlyCost(it.amount, it.cycle) });
    });
  }
  const activeItems = () => enrich(state.items.filter(i => !i.cancelledAt));
  const archivedItems = () => enrich(state.items.filter(i => i.cancelledAt));
  const findItem = id => state.items.find(i => i.id === id);
  const whenText = d => d === 0 ? 'วันนี้' : d > 0 ? 'อีก ' + d + ' วัน' : 'ผ่านมา ' + (-d) + ' วัน';

  // ---------- toast / overlay ----------
  let toastTimer = null;
  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
  }
  let overlayActs = {}, lastFocus = null;
  function openOverlay(html, acts, center) {
    lastFocus = document.activeElement;
    overlayActs = acts || {};
    $('overlay').innerHTML = '<div class="scrim' + (center ? ' center' : '') + '" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="dlgT">' + html + '</div></div>';
    const f = $('overlay').querySelector('input,button.primary,button.danger,button'); if (f) f.focus();
  }
  function closeOverlay() { $('overlay').innerHTML = ''; overlayActs = {}; if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) { /* ignore */ } } }
  function confirmDialog(o) { // {title, body, ok, okClass, fn}
    openOverlay('<h2 id="dlgT">' + esc(o.title) + '</h2><p class="sm mute">' + esc(o.body) + '</p><div class="grid2" style="margin-top:6px"><button class="btn" data-act="close">ยกเลิก</button><button class="btn ' + (o.okClass || 'primary') + '" data-act="ok">' + esc(o.ok) + '</button></div>',
      { ok: () => { closeOverlay(); o.fn(); } }, true);
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('overlay').firstChild) closeOverlay(); });

  // ---------- แจ้งเตือนบนหน้าแรก ----------
  function noticeHtml(n) {
    const dis = '<button class="btn" data-act="dismiss" data-id="' + esc(n.id) + '">ปิด</button>';
    if (n.type === 'migrated') return '<div class="notice info" role="status"><div class="tx">ย้ายข้อมูลเดิม ' + n.count + ' รายการไปรูปแบบใหม่แล้ว (ข้อมูลเดิมยังอยู่ ไม่ถูกลบ)</div>' + dis + '</div>';
    if (n.type === 'corrupt') return '<div class="notice error" role="alert"><div class="tx"><b>ข้อมูลที่เก็บไว้เสียหาย</b>อ่านไม่ได้ ระบบเก็บสำเนาที่เสียไว้แล้ว. ' +
      (n.recoveredFromV1 != null ? 'รายการที่เห็นตอนนี้ (' + n.recoveredFromV1 + ' รายการ) เป็นสำเนาเก่าจากก่อนอัปเกรด สิ่งที่เพิ่มหรือแก้หลังจากนั้นอาจหายไป ควรกู้จากไฟล์สำรองถ้ามี' : 'เริ่มจากรายการว่าง ถ้ามีไฟล์สำรองให้นำเข้า') + '</div>' + dis + '</div>';
    if (n.type === 'newer-version') return '<div class="notice error" role="alert"><div class="tx"><b>ข้อมูลมาจากเวอร์ชันที่ใหม่กว่า (schemaVersion ' + esc(n.version) + ')</b>จึงเป็นโหมดอ่านอย่างเดียวและจะไม่เขียนทับข้อมูล</div></div>';
    if (n.type === 'no-storage') return '<div class="notice error" role="alert"><div class="tx"><b>เบราว์เซอร์นี้เก็บข้อมูลถาวรไม่ได้</b>อาจเป็นโหมดส่วนตัว ข้อมูลจะหายเมื่อปิดหน้านี้ ให้สำรองข้อมูลก่อนปิด</div></div>';
    if (n.type === 'save-failed') return '<div class="notice error" role="alert"><div class="tx"><b>บันทึกลงเครื่องไม่สำเร็จ</b>(' + esc(n.msg) + ') ให้สำรองข้อมูลเก็บไว้ก่อน</div>' + dis + '</div>';
    if (n.type === 'import-done') return '<div class="notice info" role="status"><div class="tx">' + esc(n.msg) + '</div><div class="stack">' + (undoSnapshot ? '<button class="btn" data-act="undoImport">เลิกทำ</button>' : '') + dis + '</div></div>';
    return '';
  }
  function noticesHtml() {
    const out = notices.map(noticeHtml);
    if (state.quarantine.length) out.unshift('<div class="notice error" role="alert"><div class="tx"><b>มี ' + state.quarantine.length + ' รายการอ่านไม่ได้</b>จึงไม่ถูกแสดง แต่ยังเก็บไว้ ไม่ได้ลบ</div><div class="stack"><button class="btn" data-act="dlQuarantine">ดาวน์โหลด</button><button class="btn" data-act="clearQuarantine">ลบทิ้ง</button></div></div>');
    const b = L.backupStatus(state, today());
    if (b.due) out.push('<div class="notice" role="status"><div class="tx"><b>' + (b.never ? 'ยังไม่เคยสำรองข้อมูล' : 'ไม่ได้สำรองมา ' + b.days + ' วัน') + '</b>ข้อมูลอยู่ในเครื่องนี้เท่านั้น ถ้าเบราว์เซอร์ล้างข้อมูลจะหาย</div><button class="btn" data-act="backup">สำรองเลย</button></div>');
    return out.join('');
  }

  // ---------- โครงหน้า ----------
  const pill = (cls, txt) => '<span class="pill ' + cls + '">' + esc(txt) + '</span>';
  function itemPills(x, noDays) {
    const p = [];
    if (!noDays) { if (x.days === 0) p.push(pill('cancel', 'วันนี้')); else if (x.days > 0 && x.days <= 7) p.push(pill('review', 'อีก ' + x.days + ' วัน')); }
    if (x.trial) p.push(pill('trial', 'ทดลองฟรี'));
    if (x.status !== 'keep') p.push(pill(x.status, STATUS_SHORT[x.status]));
    return p.join('');
  }
  function itemRow(x, dim) {
    const whenCls = x.days === 0 ? 'today' : x.days <= 7 ? 'soon' : '';
    return '<a class="item' + (dim ? ' dim' : '') + '" href="#/item/' + esc(x.id) + '"><div class="main"><span class="name">' + esc(x.name) + '</span>' +
      (dim ? '<span class="when">ยกเลิกแล้ว ' + esc(L.fmtThai(x.cancelledAt)) + '</span>' : '<div class="pills" style="align-items:center"><span class="when ' + whenCls + '">หัก ' + esc(shortDate(x.nxt)) + ' · ' + whenText(x.days) + '</span>' + itemPills(x, true) + '</div>') +
      '</div><div class="amt"><span class="num">' + money(x.amount) + '</span><span class="xs mute">/' + UNIT[x.cycle] + '</span></div></a>';
  }
  function navHtml(cur) {
    const due = L.backupStatus(state, today()).due;
    const a = (href, key, label, ic, extra) => '<a href="' + href + '"' + (cur === key ? ' aria-current="page"' : '') + (extra || '') + '>' + icon(ic) + '<span>' + label + '</span>' + (key === 'settings' && due ? '<span class="dot" aria-hidden="true"></span>' : '') + '</a>';
    return a('#/', 'home', 'รายการ', 'list') + a('#/calendar', 'calendar', 'ปฏิทิน', 'cal') + a('#/settings', 'settings', 'ตั้งค่า', 'sliders', due ? ' aria-label="ตั้งค่าและสำรองข้อมูล (ยังไม่ได้สำรองเกิน 30 วัน)"' : '');
  }
  const headBack = (href, title, sub, right) => '<header class="head"><div class="l"><a class="icon-btn" href="' + href + '" aria-label="กลับ">' + icon('back') + '</a><div class="t"><h1>' + esc(title) + '</h1>' + (sub ? '<p class="sm mute">' + esc(sub) + '</p>' : '') + '</div></div>' + (right || '') + '</header>';

  // ---------- หน้าแรก ----------
  function viewHome() {
    const act = activeItems(), arch = archivedItems();
    if (!state.items.length && !state.quarantine.length) return viewWelcome();
    const total = act.reduce((s, x) => s + x.mcost, 0);
    const soon = act.filter(x => x.days <= 7);
    const soonSum = soon.reduce((s, x) => s + x.amount, 0);
    const toRev = act.filter(x => x.status !== 'keep');
    const revCost = toRev.reduce((s, x) => s + x.mcost, 0);
    const cnt = { all: act.length, keep: act.filter(x => x.status === 'keep').length, review: act.filter(x => x.status === 'review').length, cancel: act.filter(x => x.status === 'cancel').length };
    let list = act.filter(x => ui.filter === 'all' || x.status === ui.filter);
    const order = { cancel: 0, review: 1, keep: 2 };
    list.sort((a, b) => ui.sort === 'cost' ? b.mcost - a.mcost : ui.sort === 'status' ? (order[a.status] - order[b.status]) || (a.days - b.days) : a.days - b.days);
    const chips = [['all', 'ทั้งหมด'], ['keep', 'ใช้อยู่'], ['review', 'ทบทวน'], ['cancel', 'ยกเลิก']].map(([k, l]) =>
      '<button type="button" class="chip" data-act="filter" data-v="' + k + '" aria-pressed="' + (ui.filter === k) + '">' + l + ' <span class="n">' + cnt[k] + '</span></button>').join('');
    const hero = '<section class="hero" aria-label="สรุปค่าใช้จ่าย"><div><div class="lab">ต่อเดือน (เฉลี่ย)</div><div class="big">' + money(total, 0) + '</div><div class="sub">' + money(total * 12, 0) + ' ต่อปี · ' + act.length + ' บริการ</div></div>' +
      (soon.length ? '<div class="box warnbox"><b>หักภายใน 7 วัน ' + soon.length + ' รายการ</b><span class="num">' + money(soonSum, 0) + '</span></div>'
        : '<div class="box"><b>ไม่มีรายการหักใน 7 วันนี้</b></div>') +
      (toRev.length ? '<a class="box link" href="#/review"><div><b>ลังเล/จะยกเลิก ' + toRev.length + ' รายการ</b><div class="xs">≈ ' + money(revCost, 0) + '/เดือน · ทบทวนทีละรายการ</div></div>' + icon('right', 's') + '</a>' : '') + '</section>';
    const arc = arch.length ? '<button type="button" class="disc" data-act="arch" aria-expanded="' + ui.arch + '"><span>ยกเลิกแล้ว (' + arch.length + ')</span>' + icon(ui.arch ? 'chevU' : 'chevD', 's') + '</button>' +
      (ui.arch ? '<div class="list">' + arch.map(x => itemRow(x, true)).join('') + '</div>' : '') : '';
    return '<header class="head"><div class="t"><h1>บริการของฉัน</h1><p class="sm mute">ข้อมูลอยู่ในเครื่องนี้เท่านั้น</p></div><a class="btn add" href="#/add">' + icon('plus', 's') + ' เพิ่ม</a></header>' +
      noticesHtml() + hero +
      '<div class="row"><div class="chips" style="flex:1;min-width:0" role="group" aria-label="กรองตามสถานะ">' + chips + '</div><button type="button" class="icon-btn" data-act="openSort" aria-label="เรียงลำดับ">' + icon('sort') + '</button></div>' +
      (list.length ? '<div class="list">' + list.map(x => itemRow(x)).join('') + '</div>' : '<div class="list"><div class="empty">ไม่มีรายการในหมวดนี้</div></div>') + arc;
  }
  function viewWelcome() {
    return noticesHtml() + '<div class="center-col" style="padding-top:24px"><img class="logo" src="icons/icon-192.png" alt="" width="88" height="88"><div><h1>แจ้งเตือนบริการรายเดือน</h1><p class="mute" style="margin-top:4px">จดบริการที่ถูกหักเงินประจำ จะได้รู้ว่าเดือนนี้เสียเท่าไร อะไรจะหักเร็วๆ นี้ และอันไหนควรยกเลิก</p></div>' +
      '<div class="steps card" style="padding:16px"><div class="step"><span class="n">1</span><span>จดบริการที่นึกออก (ชื่อ ราคา วันหัก)</span></div><div class="step"><span class="n">2</span><span>เช็กบิลบัตรหรือมือถือย้อนหลัง 2 เดือน เพื่อหาบริการที่ลืม</span></div><div class="step"><span class="n">3</span><span>ตั้งสถานะ ใช้อยู่ / ควรทบทวน / จะยกเลิก</span></div></div>' +
      '<a class="btn primary block" href="#/add">เพิ่มบริการแรก</a><button type="button" class="btn tint block" data-act="importPick">นำเข้าไฟล์สำรอง</button>' +
      '<p class="xs mute" style="display:flex;gap:6px;align-items:flex-start;text-align:left">' + icon('shield', 's') + '<span>ไม่มีบัญชี ไม่มีเซิร์ฟเวอร์ ไม่เก็บสถิติการใช้งาน ข้อมูลอยู่ในเครื่องนี้เท่านั้น</span></p></div>';
  }

  // ---------- ปฏิทิน ----------
  function monthEvents(ym) {
    const [y, m] = ym.split('-').map(Number);
    const first = L.toISO(y, m, 1), last = L.toISO(y, m, L.daysInMonth(y, m));
    const ev = {};
    activeItems().forEach(x => L.occurrencesInRange(x.date, x.cycle, first, last).forEach(d => { (ev[d] = ev[d] || []).push(x); }));
    return { y, m, first, last, ev };
  }
  function viewCalendar() {
    const t = today(), tm = t.slice(0, 7);
    if (!ui.calMonth) ui.calMonth = tm;
    const { y, m, first, last, ev } = monthEvents(ui.calMonth);
    const inThis = ui.calMonth === tm;
    if (ui.calSel === undefined) ui.calSel = inThis ? t : null;
    const sel = ui.calSel;
    const off = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), dim = L.daysInMonth(y, m), rows = Math.ceil((off + dim) / 7);
    const rank = { keep: 1, review: 2, cancel: 3 };
    let cells = '';
    for (let i = 0; i < rows * 7; i++) {
      const dnum = i - off + 1, out = dnum < 1 || dnum > dim;
      const n = dnum < 1 ? L.daysInMonth(m === 1 ? y - 1 : y, m === 1 ? 12 : m - 1) + dnum : dnum > dim ? dnum - dim : dnum;
      if (out) { cells += '<button type="button" class="day out" tabindex="-1" aria-hidden="true">' + n + '</button>'; continue; }
      const iso = L.toISO(y, m, dnum), es = ev[iso] || [];
      let worst = null; es.forEach(x => { if (!worst || rank[x.status] > rank[worst]) worst = x.status; });
      const isToday = iso === t;
      const cls = 'day' + (worst ? ' ' + worst : '') + (isToday ? ' today' : '') + (iso === sel ? ' sel' : '');
      const label = dnum + ' ' + MONTHS_FULL[m - 1] + (isToday ? ' วันนี้' : '') + (es.length ? ' หักเงิน ' + es.map(x => x.name + ' ' + money(x.amount)).join(', ') : '');
      cells += '<button type="button" class="' + cls + '" data-act="calPick" data-d="' + iso + '" aria-label="' + esc(label) + '" aria-pressed="' + (iso === sel) + '"><span>' + dnum + '</span>' + (worst ? shape(worst, isToday ? '#fff' : null) : '') + '</button>';
    }
    let all = []; Object.keys(ev).sort().forEach(d => ev[d].forEach(x => all.push({ d, x })));
    const monthSum = all.reduce((s, e) => s + e.x.amount, 0);
    const shown = sel ? all.filter(e => e.d === sel) : all;
    const heading = sel ? (sel === t ? 'วันนี้ ' : 'วันที่ ') + shortDate(sel) : 'ทั้งเดือน' + MONTHS_FULL[m - 1];
    const rowsHtml = shown.map(e => {
      const p = L.parseISO(e.d), dd = L.daysUntil(e.d, t);
      return '<a class="item" href="#/item/' + esc(e.x.id) + '"><div class="row" style="min-width:0"><div class="dtile ' + e.x.status + '"><b>' + p.d + '</b><i>' + MONTHS_SHORT[p.m - 1] + '</i></div><div class="main"><span class="name">' + esc(e.x.name) + '</span><span class="when">' + whenText(dd) + ' · ' + STATUS_SHORT[e.x.status] + (e.x.trial ? ' · ทดลองฟรี' : '') + '</span></div></div><span class="num">' + money(e.x.amount) + '</span></a>';
    }).join('');
    const legend = '<div class="legend"><span><i style="width:12px;height:12px;border-radius:4px;background:var(--accent);display:inline-block"></i>วันนี้</span><span>' + shape('keep') + 'ใช้อยู่</span><span>' + shape('review') + 'ควรทบทวน</span><span>' + shape('cancel') + 'จะยกเลิก</span></div>';
    return '<header class="head"><div class="t"><h1>ปฏิทินวันหักเงิน</h1><p class="sm mute">เขตเวลา Asia/Bangkok</p></div><button type="button" class="icon-btn" data-act="ics" aria-label="ส่งออกปฏิทิน ICS">' + icon('calx') + '</button></header>' +
      '<section class="card cal" aria-label="ปฏิทินเดือน' + MONTHS_FULL[m - 1] + '"><div class="hd"><button type="button" class="icon-btn soft" data-act="calPrev" aria-label="เดือนก่อนหน้า">' + icon('left', 's') + '</button><div class="mt"><span style="font-weight:600;font-size:18px;line-height:26px">' + MONTHS_FULL[m - 1] + ' ' + (y + 543) + '</span><span class="sm num" style="color:var(--accent)">หักเดือนนี้ ' + money(monthSum, 0) + ' (' + all.length + ' ครั้ง)</span></div><button type="button" class="icon-btn soft" data-act="calNext" aria-label="เดือนถัดไป">' + icon('right', 's') + '</button></div>' +
      '<div class="dow" aria-hidden="true"><span>อา.</span><span>จ.</span><span>อ.</span><span>พ.</span><span>พฤ.</span><span>ศ.</span><span>ส.</span></div><div class="days">' + cells + '</div>' + legend + '</section>' +
      '<section aria-label="กำหนดหักเงิน"><div class="row" style="justify-content:space-between"><h2>' + esc(heading) + ' (' + shown.length + ')</h2>' + (sel ? '<button type="button" class="btn ghost" style="color:var(--accent)" data-act="calToggle">ดูทั้งเดือน</button>' : (inThis ? '<button type="button" class="btn ghost" style="color:var(--accent)" data-act="calToggle">ดูเฉพาะวันนี้</button>' : '')) + '</div>' +
      '<div class="list" style="margin-top:8px">' + (rowsHtml || '<div class="empty sm">ไม่มีรายการหักเงิน' + (sel ? 'ในวันที่เลือก' : 'ในเดือนนี้') + '</div>') + '</div></section>';
  }

  // ---------- รายละเอียด ----------
  function viewItem(id) {
    const raw = findItem(id);
    if (!raw) return headBack('#/', 'ไม่พบรายการ', '') + '<div class="card empty">รายการนี้ถูกลบไปแล้ว</div>';
    const x = enrich([raw])[0];
    const cancelled = !!x.cancelledAt;
    const url = safeUrl(x.cancelUrl);
    const remind = (x.remindDaysBefore || []).map(n => n === 0 ? 'วันหัก' : n + ' วัน').join(' · ') || 'ไม่ตั้ง';
    const stat = (k, v) => '<div class="stat"><dt>' + k + '</dt><dd>' + v + '</dd></div>';
    const pills = (cancelled ? pill('cancel', 'ยกเลิกแล้ว') : itemPills(x));
    const hero = '<section class="hero" aria-label="การหักครั้งถัดไป">' + (pills ? '<div class="pills">' + pills + '</div>' : '') +
      '<div class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="lab">' + (cancelled ? 'ยกเลิกเมื่อ' : 'หักครั้งถัดไป') + '</div><div style="font-size:22px;line-height:30px;font-weight:600">' + esc(L.fmtThai(cancelled ? x.cancelledAt : x.nxt)) + '</div></div>' +
      '<div style="text-align:right"><div class="lab">ทุก ' + UNIT[x.cycle] + '</div><div class="num" style="font-size:26px;line-height:30px">' + money(x.amount) + '</div></div></div></section>';
    const ask = cancelled
      ? '<button type="button" class="btn tint block" data-act="reopen">เปิดใช้งานรายการนี้อีกครั้ง</button>'
      : '<section class="card ask" aria-labelledby="askT" style="border-radius:24px;padding:16px;display:flex;flex-direction:column;gap:12px"><div><h2 id="askT">ยังใช้ ' + esc(x.name) + ' อยู่ไหม?</h2><p class="sm mute">' + (x.lastReviewedAt ? 'ทบทวนล่าสุด ' + esc(L.fmtThai(x.lastReviewedAt)) : 'ยังไม่เคยทบทวน') + ' ตอบแล้วแอปจะจำไว้ให้</p></div>' +
        '<div class="grid2"><button type="button" class="opt" data-act="itemKeep"><span style="font-weight:600;font-size:15px">ใช้ต่อ</span><small>บันทึกว่าตรวจแล้ววันนี้</small></button><button type="button" class="opt no" data-act="itemCancelMark"><span style="font-weight:600;font-size:15px">จะยกเลิก</span><small>ทำเครื่องหมายไว้ก่อน</small></button></div>' +
        '<p class="xs mute">“จะยกเลิก” เป็นแค่เครื่องหมายเตือน ยังต้องกดยกเลิกกับบริการเอง เมื่อยกเลิกจริงแล้วให้กด “ยกเลิกบริการแล้ว” ด้านล่าง</p></section>';
    return '<header class="head"><div class="l"><a class="icon-btn" href="#/" aria-label="กลับไปรายการ">' + icon('back') + '</a><h1 style="overflow-wrap:anywhere">' + esc(x.name) + '</h1></div><a class="btn tint" style="min-height:44px" href="#/edit/' + esc(x.id) + '">แก้ไข</a></header>' + hero +
      '<dl class="stats">' + stat('ต่อปี', money(x.mcost * 12, 0)) + stat('ช่องทางจ่าย', x.channel ? esc(x.channel) : '—') + stat('เตือนล่วงหน้า', esc(remind)) +
      stat('เริ่มใช้', x.startedAt ? esc(shortDate(x.startedAt) + ' ' + (L.parseISO(x.startedAt).y + 543)) : '—') + '</dl>' +
      (x.note ? '<section class="card" aria-labelledby="ntT"><h2 id="ntT" class="xs mute" style="font-size:12px;line-height:16px">บันทึก</h2><p style="white-space:pre-wrap;overflow-wrap:anywhere">' + esc(x.note) + '</p></section>' : '') +
      (url ? '<a class="btn tint block" style="justify-content:space-between;min-height:48px;border-radius:16px" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer"><span>เปิดหน้ายกเลิก · ' + esc(hostOf(url)) + '</span>' + icon('ext', 's') + '</a>'
        : x.cancelUrl ? '<div class="card sm" style="overflow-wrap:anywhere"><span class="xs mute">ลิงก์ยกเลิก (ไม่ใช่ลิงก์เว็บ จึงไม่ทำเป็นปุ่ม)</span><br>' + esc(x.cancelUrl) + '</div>' : '') +
      ask + (cancelled ? '' : '<button type="button" class="btn bad block" data-act="itemDone">ยกเลิกบริการแล้ว (ย้ายออกจากยอดรวม)</button>') +
      '<button type="button" class="btn ghost block" data-act="itemDelete">ลบรายการนี้</button>';
  }

  // ---------- ฟอร์ม เพิ่ม/แก้ไข ----------
  const defRemind = trial => trial ? [3, 1, 0] : [1];
  const sameArr = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  function newDraft(id) {
    const it = id ? findItem(id) : null;
    if (id && !it) return null;
    if (!it) return { id: null, name: '', amount: '', cycle: 'month', date: today(), status: 'keep', trial: false, remind: [1], remindTouched: false, channel: '', cancelUrl: '', startedAt: '', note: '', error: '' };
    return { id: it.id, name: it.name, amount: String(it.amount), cycle: it.cycle, date: it.date, status: it.status, trial: it.trial, remind: (it.remindDaysBefore || [1]).slice(), remindTouched: !sameArr((it.remindDaysBefore || [1]), defRemind(it.trial)),
      channel: it.channel || '', cancelUrl: it.cancelUrl || '', startedAt: it.startedAt || '', note: it.note || '', error: '' };
  }
  function viewForm(id) {
    if (!ui.draft || ui.draft.id !== (id || null)) { ui.draft = newDraft(id); ui.more = false; }
    const d = ui.draft;
    if (!d) return headBack('#/', 'ไม่พบรายการ', '') + '<div class="card empty">รายการนี้ถูกลบไปแล้ว</div>';
    const seg = ['keep', 'review', 'cancel'].map(k => '<button type="button" class="' + k + '" data-act="formStatus" data-v="' + k + '" aria-pressed="' + (d.status === k) + '">' + STATUS_SHORT[k] + '</button>').join('');
    const tags = d.remind.map(n => '<button type="button" class="tagbtn on" data-act="remRemove" data-v="' + n + '" aria-label="ลบเตือน ' + (n === 0 ? 'วันที่หัก' : n + ' วันก่อน') + '">' + (n === 0 ? 'วันหัก' : n + ' วัน') + ' ' + icon('x', 's') + '</button>').join('');
    const f = (name, label, input, hint) => '<div class="field"><label for="f-' + name + '">' + label + (hint ? ' <span class="hint">' + hint + '</span>' : '') + '</label>' + input + '</div>';
    const val = v => esc(v);
    const more = '<button type="button" class="btn tint block" style="justify-content:space-between;text-align:left;border-radius:16px" data-act="formMore" aria-expanded="' + ui.more + '"><span>ตัวเลือกเพิ่มเติม · เตือนล่วงหน้า ช่องทางจ่าย ลิงก์ยกเลิก บันทึก</span>' + icon(ui.more ? 'chevU' : 'chevD', 's') + '</button>' +
      (ui.more ? '<div class="card" style="border-radius:20px;padding:16px;display:flex;flex-direction:column;gap:14px">' +
        '<div class="field"><div class="row" style="justify-content:space-between"><span class="lbl">เตือนล่วงหน้า (สูงสุด 5 ค่า)</span><span class="xs mute num">' + d.remind.length + ' / 5</span></div><div class="tags">' + tags + (d.remind.length < 5 ? '<button type="button" class="tagbtn" data-act="remAdd">' + icon('plus', 's') + 'เพิ่มวัน</button>' : '') + '</div></div>' +
        f('channel', 'ช่องทางจ่าย', '<input id="f-channel" data-f="channel" type="text" maxlength="200" autocomplete="off" value="' + val(d.channel) + '">', '· พิมพ์ชื่อเท่านั้น ไม่ใส่เลขบัตร') +
        f('cancelUrl', 'ลิงก์หน้ายกเลิก', '<input id="f-cancelUrl" data-f="cancelUrl" type="url" inputmode="url" maxlength="2000" autocomplete="off" value="' + val(d.cancelUrl) + '">', '· ต้องขึ้นต้น https://') +
        f('startedAt', 'เริ่มใช้เมื่อ', '<input id="f-startedAt" data-f="startedAt" type="date" value="' + val(d.startedAt) + '">') +
        f('note', 'บันทึกเพิ่มเติม', '<textarea id="f-note" data-f="note" rows="3" maxlength="2000">' + esc(d.note) + '</textarea>') + '</div>' : '');
    return headBack(d.id ? '#/item/' + d.id : '#/', d.id ? 'แก้ไขบริการ' : 'เพิ่มบริการ', d.id ? d.name : 'จดบริการที่ถูกหักเงินประจำ') +
      '<div style="display:flex;flex-direction:column;gap:14px" id="formBody">' +
      f('name', 'ชื่อบริการ <span style="color:var(--bad)">*</span>', '<input id="f-name" data-f="name" type="text" maxlength="200" autocomplete="off" list="presets" placeholder="เช่น Netflix, FlowAccount" value="' + val(d.name) + '"><datalist id="presets"><option>Netflix</option><option>YouTube Premium</option><option>Spotify</option><option>Disney+ Hotstar</option><option>iCloud+</option><option>Google One</option><option>ChatGPT</option><option>Claude</option><option>Canva</option><option>FlowAccount</option><option>ค่าอินเทอร์เน็ตมือถือ</option></datalist>') +
      '<div class="grid2" style="gap:12px">' + f('amount', 'ราคา (บาท) <span style="color:var(--bad)">*</span>', '<input id="f-amount" class="mono" data-f="amount" type="text" inputmode="decimal" placeholder="199" value="' + val(d.amount) + '">') +
      f('cycle', 'รอบการหัก <span style="color:var(--bad)">*</span>', '<select id="f-cycle" data-f="cycle">' + L.CYCLES.map(c => '<option value="' + c + '"' + (d.cycle === c ? ' selected' : '') + '>' + ({ week: 'รายสัปดาห์', month: 'รายเดือน', quarter: 'ราย 3 เดือน', year: 'รายปี' })[c] + '</option>').join('') + '</select>') + '</div>' +
      f('date', 'วันหักตั้งต้น <span style="color:var(--bad)">*</span>', '<input id="f-date" data-f="date" type="date" value="' + val(d.date) + '">', '· ใส่ครั้งถัดไปหรือครั้งล่าสุดก็ได้ วัน 29–31 ระบบจัดการสิ้นเดือนให้') +
      '<div role="group" aria-labelledby="stl" class="field"><span id="stl" class="lbl">สถานะ</span><div class="seg">' + seg + '</div></div>' +
      '<div class="switchrow"><div style="display:flex;flex-direction:column"><span id="trl" class="lbl">ช่วงทดลองฟรี</span><span class="xs mute">' + (d.trial ? 'วันหักตั้งต้นคือวันที่เริ่มหักจริง · เตือน 3 วัน 1 วัน และวันหัก' : 'ปิดอยู่ ใช้ค่าเตือนปกติ 1 วัน') + '</span></div><button type="button" class="sw" role="switch" aria-checked="' + d.trial + '" aria-labelledby="trl" data-act="formTrial"><span></span></button></div>' +
      more + (d.error ? '<div class="err" role="alert" id="formErr">' + esc(d.error) + '</div>' : '') + '</div>';
  }
  function saveDraft() {
    const d = ui.draft; if (!d) return;
    if (state.readOnly) { d.error = 'อยู่ในโหมดอ่านอย่างเดียว บันทึกไม่ได้'; render(); return; }
    const prev = d.id ? findItem(d.id) : null;
    // แก้ไข = เริ่มจากรายการเดิม แล้วทับเฉพาะช่องที่อยู่ในฟอร์ม (กัน lastReviewedAt / cancelledAt หาย)
    const raw = Object.assign({}, prev || {}, {
      name: d.name, amount: String(d.amount).replace(/[,\s฿]/g, ''), cycle: d.cycle, date: d.date, status: d.status, trial: d.trial, remindDaysBefore: d.remind.slice(),
      channel: d.channel.trim(), cancelUrl: d.cancelUrl.trim(), startedAt: d.startedAt || null, note: d.note.trim()
    });
    if (!prev) delete raw.id;
    const r = L.validateItem(raw);
    if (!r.item) {
      const label = { name: 'ชื่อบริการ', amount: 'ราคา', date: 'วันหัก', cycle: 'รอบ', status: 'สถานะ', channel: 'ช่องทางจ่าย', cancelUrl: 'ลิงก์ยกเลิก', note: 'บันทึก', startedAt: 'วันเริ่มใช้', remindDaysBefore: 'เตือนล่วงหน้า' };
      d.error = 'กรอกไม่ครบหรือไม่ถูกต้อง: ' + r.errors.map(x => (label[x.field] || x.field) + ' ' + x.msg).join(' · ');
      if (r.errors.some(x => ['channel', 'cancelUrl', 'note', 'startedAt', 'remindDaysBefore'].indexOf(x.field) >= 0)) ui.more = true;
      render(); const el = $('f-' + r.errors[0].field); if (el) el.focus(); else { const er = $('formErr'); if (er) er.scrollIntoView({ block: 'center' }); }
      return;
    }
    clearUndo();
    if (prev) state.items = state.items.map(i => i.id === d.id ? r.item : i); else state.items.push(r.item);
    persist(); ui.draft = null;
    toast((prev ? 'แก้ไข ' : 'เพิ่ม ') + r.item.name + ' แล้ว');
    location.hash = prev ? '#/item/' + r.item.id : '#/';
  }

  // ---------- ทบทวนทีละรายการ ----------
  function viewReview() {
    const act = activeItems();
    if (!ui.rq) ui.rq = { ids: act.filter(x => x.status !== 'keep').sort((a, b) => b.mcost - a.mcost).map(x => x.id), i: 0, keep: 0, cancel: 0, skip: 0 };
    const q = ui.rq, byId = {}; act.forEach(x => { byId[x.id] = x; });
    const ids = q.ids.filter(id => byId[id] || false);
    const cur = ids[q.i] ? byId[ids[q.i]] : null;
    if (!cur) {
      const mark = act.filter(x => x.status === 'cancel'), save = mark.reduce((s, x) => s + x.mcost * 12, 0);
      return headBack('#/', 'ทบทวนครบแล้ว', '') + '<div class="center-col" style="padding-top:12px"><div style="width:72px;height:72px;border-radius:36px;background:var(--ok-bg);color:var(--ok-fg);display:flex;align-items:center;justify-content:center"><svg class="i" style="width:36px;height:36px" viewBox="0 0 24 24" aria-hidden="true"><path d="' + P.check + '"/></svg></div>' +
        '<h2>' + (ids.length ? 'ทบทวนครบ ' + ids.length + ' รายการ' : 'ไม่มีรายการที่ต้องทบทวน') + '</h2><p class="mute">ใช้ต่อ ' + q.keep + ' · จะยกเลิก ' + q.cancel + ' · ข้าม ' + q.skip + '</p>' +
        (mark.length ? '<div class="card" style="width:100%"><div class="sm mute">ถ้ายกเลิก ' + mark.length + ' รายการที่ตั้งว่า “จะยกเลิก” จะประหยัดได้</div><div class="num" style="font-size:26px;line-height:34px;color:var(--accent)">' + money(save, 0) + ' /ปี</div><p class="xs mute">ยังต้องไปกดยกเลิกกับบริการเอง แล้วกด “ยกเลิกบริการแล้ว” ในหน้ารายละเอียด</p></div>' : '') +
        '<a class="btn primary block" href="#/">กลับไปรายการ</a></div>';
    }
    const url = safeUrl(cur.cancelUrl);
    return headBack('#/', 'ทบทวนทีละรายการ', (q.i + 1) + ' จาก ' + ids.length) + '<div class="prog" aria-hidden="true"><i style="width:' + Math.round((q.i / ids.length) * 100) + '%"></i></div>' +
      '<section class="card" style="border-radius:24px;padding:20px;display:flex;flex-direction:column;gap:10px"><div class="pills">' + itemPills(cur) + '</div><h2 style="font-size:20px;line-height:28px;overflow-wrap:anywhere">' + esc(cur.name) + '</h2>' +
      '<div class="row" style="justify-content:space-between;align-items:flex-end"><div class="sm mute">หักครั้งถัดไป<br><b style="color:var(--ink)">' + esc(L.fmtThai(cur.nxt)) + '</b> · ' + whenText(cur.days) + '</div><div style="text-align:right"><div class="num" style="font-size:24px;line-height:30px">' + money(cur.amount) + '</div><div class="xs mute">/' + UNIT[cur.cycle] + '</div></div></div>' +
      '<div class="card" style="background:var(--soft);border:none;padding:10px 14px"><span class="sm mute">คิดเป็น</span> <span class="num">' + money(cur.mcost * 12, 0) + '/ปี</span> <span class="sm mute">· ' + (cur.lastReviewedAt ? 'ทบทวนล่าสุด ' + esc(L.fmtThai(cur.lastReviewedAt)) : 'ยังไม่เคยทบทวน') + '</span></div>' +
      (cur.note ? '<p class="sm" style="white-space:pre-wrap;overflow-wrap:anywhere">' + esc(cur.note) + '</p>' : '') + (url ? '<a class="btn tint" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">เปิดหน้ายกเลิก · ' + esc(hostOf(url)) + ' ' + icon('ext', 's') + '</a>' : '') + '</section>' +
      '<h2 style="text-align:center">ยังใช้ ' + esc(cur.name) + ' อยู่ไหม?</h2><div class="grid2 ask"><button type="button" class="opt" data-act="rvKeep"><span style="font-weight:600;font-size:15px">ใช้ต่อ</span><small>บันทึกว่าตรวจแล้ววันนี้</small></button><button type="button" class="opt no" data-act="rvCancel"><span style="font-weight:600;font-size:15px">จะยกเลิก</span><small>ทำเครื่องหมายไว้ก่อน</small></button></div>' +
      '<button type="button" class="btn ghost block" data-act="rvSkip">ข้ามไปก่อน</button>';
  }

  // ---------- ตั้งค่า / ติดตั้ง ----------
  function viewSettings() {
    const b = L.backupStatus(state, today());
    const row = (t, s, act, label) => '<div class="row" style="justify-content:space-between;min-height:60px"><div style="display:flex;flex-direction:column"><span style="font-weight:600">' + t + '</span><span class="xs mute">' + s + '</span></div><button type="button" class="btn tint" style="min-height:44px;padding:0 16px;font-size:13px" data-act="' + act + '">' + label + '</button></div>';
    return '<header class="head"><div class="t"><h1>ตั้งค่าและสำรองข้อมูล</h1><p class="sm mute">ข้อมูลเก็บในเครื่องนี้เท่านั้น · schema v' + L.SCHEMA_VERSION + '</p></div></header>' + noticesHtml() +
      '<section class="card" style="border-radius:20px;padding:16px;display:flex;flex-direction:column;gap:12px" aria-labelledby="bkT"><div><h2 id="bkT">สำรองและย้ายเครื่อง (JSON)</h2><p class="sm mute">สำรองล่าสุด: ' + (state.lastBackupAt ? esc(L.fmtThai(state.lastBackupAt)) : 'ยังไม่เคย') + (b.due && state.items.length ? ' · ควรสำรองได้แล้ว' : '') + '</p></div>' +
      '<div class="grid2"><button type="button" class="btn primary" style="font-size:14px" data-act="backup">' + icon('down', 's') + 'สำรอง</button><button type="button" class="btn" data-act="importPick">' + icon('up', 's') + 'นำเข้า</button></div></section>' +
      '<section class="card" style="border-radius:20px;padding:4px 16px 8px" aria-labelledby="exT"><h2 id="exT" style="padding-top:12px">ส่งออกใช้งานภายนอก</h2>' + row('ตาราง CSV', 'เปิดใน Excel ภาษาไทยไม่เพี้ยน', 'csv', 'ส่งออก') + '<div style="border-top:1px solid var(--line)"></div>' + row('ปฏิทิน ICS', 'เตือน 09:00 น. ซ้ำตามรอบ', 'ics', 'ส่งออก') +
      '<p class="xs mute">ปฏิทินที่ส่งออกไว้ไม่อัปเดตตามเมื่อแก้รายการ ต้องส่งออกใหม่ · ยังไม่ได้ทดสอบนำเข้ากับ Google/Apple Calendar จริง</p></section>' +
      '<a class="card" href="#/install" style="display:flex;align-items:center;justify-content:space-between;min-height:60px;border-radius:20px"><span style="display:flex;flex-direction:column"><span style="font-weight:600">ติดตั้งแอปและส่งความเห็น</span><span class="xs mute">เวอร์ชันทดสอบ ' + APP_VERSION + '</span></span>' + icon('right', 's') + '</a>' +
      '<p class="xs mute" style="display:flex;gap:8px;align-items:flex-start;padding:0 8px">' + icon('shield', 's') + '<span>ไม่มีเซิร์ฟเวอร์ ไม่มีบัญชี ไม่เก็บสถิติการใช้งาน · วันที่คำนวณตามเขตเวลา Asia/Bangkok</span></p>';
  }
  function viewInstall() {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    const offline = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
    const steps = ui.installTab === 'android'
      ? ['เปิดหน้านี้ด้วย Chrome', 'แตะเมนู ⋮ แล้วเลือก “ติดตั้งแอป” หรือ “เพิ่มลงในหน้าจอหลัก”', 'เปิดจากไอคอนบนหน้าจอหลักได้เลย']
      : ['เปิดหน้านี้ด้วย Safari', 'แตะปุ่มแชร์ แล้วเลือก “เพิ่มลงในหน้าจอโฮม”', 'เปิดจากไอคอนบนหน้าจอโฮม'];
    return headBack('#/settings', 'ติดตั้งแอป', 'ใช้ได้เหมือนแอปทั่วไป') +
      '<div class="notice ' + (standalone ? 'info' : '') + '" role="status"><div class="tx"><b>' + (standalone ? 'ติดตั้งแล้ว' : 'ยังไม่ได้ติดตั้ง') + '</b>' + (offline ? 'พร้อมใช้งานออฟไลน์' : 'ยังไม่พร้อมออฟไลน์ (เปิดหน้านี้ตอนมีอินเทอร์เน็ตอีกครั้ง)') + '</div>' + (deferredPrompt && !standalone ? '<button class="btn" data-act="install">ติดตั้งเลย</button>' : '') + '</div>' +
      '<div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr))" role="group" aria-label="ระบบของมือถือ"><button type="button" class="keep" data-act="installTab" data-v="android" aria-pressed="' + (ui.installTab === 'android') + '">Android</button><button type="button" class="keep" data-act="installTab" data-v="ios" aria-pressed="' + (ui.installTab === 'ios') + '">iPhone</button></div>' +
      '<div class="steps card" style="padding:16px">' + steps.map((s, i) => '<div class="step"><span class="n">' + (i + 1) + '</span><span>' + esc(s) + '</span></div>').join('') + '</div>' +
      '<div class="notice"><div class="tx"><b>ข้อมูลอยู่ในเครื่องนี้เท่านั้น</b>เบราว์เซอร์อาจล้างข้อมูลที่ไม่ได้เปิดนาน โดยเฉพาะบน iPhone กดสำรองไฟล์ JSON เป็นระยะ</div></div>' +
      '<section class="card" style="border-radius:20px;padding:16px;display:flex;flex-direction:column;gap:6px"><h2>ส่งความเห็นให้ผู้พัฒนา</h2><p class="sm mute">แอปไม่เก็บสถิติ จึงรู้ปัญหาก็ต่อเมื่อคุณบอก</p><p class="sm">' + (FEEDBACK_NOTE ? esc(FEEDBACK_NOTE) : 'บอกคนที่ส่งแอปนี้ให้คุณได้เลย') + '</p></section>';
  }

  // ---------- เส้นทาง ----------
  function parseRoute() {
    const h = (location.hash || '#/').replace(/^#/, '');
    const p = h.split('/').filter(Boolean);
    const seg = p[0] || 'home';
    let id = null;
    if (p[1]) { try { id = decodeURIComponent(p[1]); } catch (e) { id = ''; } } // ลิงก์เพี้ยน (% ผิดรูป) ต้องไม่ทำให้แอปพัง
    return { name: seg === 'item' || seg === 'edit' || seg === 'add' || seg === 'review' || seg === 'calendar' || seg === 'settings' || seg === 'install' ? seg : 'home', id };
  }
  let curRoute = parseRoute();
  function render() {
    const r = curRoute = parseRoute();
    let html, nav = null, bar = '';
    switch (r.name) {
      case 'calendar': html = viewCalendar(); nav = 'calendar'; break;
      case 'settings': html = viewSettings(); nav = 'settings'; break;
      case 'install': html = viewInstall(); break;
      case 'item': html = viewItem(r.id); break;
      case 'review': html = viewReview(); break;
      case 'add': case 'edit': html = viewForm(r.name === 'edit' ? r.id : null); bar = '<div class="savebar"><a class="btn" href="' + (r.name === 'edit' ? '#/item/' + esc(r.id) : '#/') + '" data-act="formCancel">ยกเลิก</a><button type="button" class="btn primary" data-act="formSave">บันทึกบริการ</button></div>'; break;
      default: html = viewHome(); nav = 'home';
    }
    const view = $('view');
    const keepScroll = view.dataset.route === r.name + (r.id || '') ? view.scrollTop : 0;
    const ae = document.activeElement, keepId = ae && ae.id && view.contains(ae) ? ae.id : null;
    view.innerHTML = html;
    view.dataset.route = r.name + (r.id || '');
    view.scrollTop = keepScroll;
    const navEl = $('nav');
    navEl.removeAttribute('style');
    if (bar) { navEl.className = 'barwrap'; navEl.innerHTML = bar; navEl.setAttribute('aria-label', 'บันทึกหรือยกเลิก'); }
    else if (nav) { navEl.className = 'nav'; navEl.innerHTML = navHtml(nav); navEl.setAttribute('aria-label', 'เมนูหลัก'); }
    else { navEl.className = 'barwrap'; navEl.innerHTML = ''; }
    if (keepId && $(keepId)) { try { $(keepId).focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    lastToday = today();
  }
  window.addEventListener('hashchange', () => {
    const prev = curRoute, next = parseRoute();
    if (next.name === 'review' && prev.name !== 'review') ui.rq = null;
    if (next.name !== 'add' && next.name !== 'edit') { ui.draft = null; }
    if (next.name === 'calendar' && prev.name !== 'calendar') { ui.calMonth = null; ui.calSel = undefined; }
    closeOverlay(); render(); $('view').scrollTop = 0; $('view').focus({ preventScroll: true });
  });

  // ---------- ส่งออก / นำเข้า ----------
  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  // มือถือ: ใช้แผ่นแชร์ของระบบ (บน iPhone แบบติดตั้งแล้ว การดาวน์โหลดตรงๆ ไม่เสถียร) ; คอมพิวเตอร์/ไม่รองรับ: ดาวน์โหลดปกติ
  // คืน true ถ้าส่งออกสำเร็จ, false ถ้าผู้ใช้ปิดแผ่นแชร์ (ไม่ถือว่าสำรองแล้ว)
  async function saveFile(name, text, type) {
    const base = type.split(';')[0];
    if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.share) {
      try {
        const file = new File([text], name, { type: base });
        if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return true; }
      } catch (e) { if (e && e.name === 'AbortError') return false; }
    }
    download(name, text, type); return true;
  }
  async function doBackup() {
    if (await saveFile('subscriptions-backup-' + today() + '.json', L.buildBackup(state), 'application/json')) {
      state.lastBackupAt = today(); persist(); render(); toast('สำรองข้อมูลแล้ว เก็บไฟล์ไว้ในที่ปลอดภัย');
    }
  }
  let importPending = null;
  function handleImportText(text) {
    const r = L.parseBackup(text);
    if (!r.ok) { openOverlay('<h2 id="dlgT">นำเข้าไม่ได้</h2><p class="sm mute">ข้อมูลเดิมไม่ถูกแตะต้อง</p><ul class="sm" style="margin:0;padding-left:18px">' + r.errors.map(e => '<li>' + esc(e) + '</li>').join('') + '</ul><button class="btn primary block" data-act="close">ปิด</button>', {}, true); return; }
    if (state.readOnly) { toast('อยู่ในโหมดอ่านอย่างเดียว นำเข้าไม่ได้'); return; }
    importPending = r.items;
    openOverlay('<h2 id="dlgT">นำเข้าข้อมูลสำรอง</h2><p class="sm mute">ไฟล์ถูกต้อง มี ' + r.items.length + ' รายการ ตอนนี้ในเครื่องมี ' + state.items.length + ' รายการ</p><p class="sm mute">“รวม” เพิ่มต่อจากของเดิมโดยไม่ทับ · “แทนที่” แทนรายการเดิมทั้งหมด (เลิกทำได้ทันทีหลังนำเข้า)</p>' +
      '<button class="btn primary block" data-act="impMerge">รวมเข้ากับรายการเดิม</button><button class="btn bad block" data-act="impReplace">แทนที่ทั้งหมด</button><button class="btn ghost block" data-act="close">ยกเลิก</button>', {
      impMerge: () => doImport('merge'), impReplace: () => doImport('replace')
    }, true);
  }
  function doImport(choice) {
    const items = importPending; importPending = null; closeOverlay(); if (!items) return;
    undoSnapshot = state.items.slice(); let msg;
    if (choice === 'replace') { state.items = items; msg = 'แทนที่ด้วย ' + items.length + ' รายการจากไฟล์แล้ว'; }
    else { const m = L.mergeItems(state.items, items); state.items = m.items; msg = 'รวมแล้ว: เพิ่ม ' + m.added + ' รายการ, ข้าม ' + m.skipped + ' รายการที่มีอยู่แล้ว'; }
    persist(); notices = notices.filter(n => n.type !== 'import-done'); notices.push({ id: 'imp', type: 'import-done', msg });
    if (location.hash !== '#/' && location.hash !== '') location.hash = '#/'; else render();
  }
  window.__swImportText = handleImportText; // ใช้ทดสอบ
  $('file').onchange = e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    if (f.size > 5 * 1024 * 1024) { toast('ไฟล์ใหญ่เกิน 5 MB'); return; }
    const r = new FileReader(); r.onload = () => handleImportText(String(r.result)); r.onerror = () => toast('อ่านไฟล์ไม่ได้'); r.readAsText(f);
  };

  // ---------- การกระทำทั้งหมด (event delegation) ----------
  function review(status, id) { // ใช้ร่วมกันระหว่างหน้ารายละเอียดและหน้าทบทวน
    const it = findItem(id); if (!it || state.readOnly) return false;
    clearUndo(); it.status = status; it.lastReviewedAt = today(); persist(); return true;
  }
  const A = {
    close: () => closeOverlay(),
    scrim: (el, ev) => { if (ev.target === el) closeOverlay(); },
    ok: () => { if (overlayActs.ok) overlayActs.ok(); },
    impMerge: () => overlayActs.impMerge && overlayActs.impMerge(),
    impReplace: () => overlayActs.impReplace && overlayActs.impReplace(),
    filter: el => { ui.filter = el.dataset.v; render(); },
    arch: () => { ui.arch = !ui.arch; render(); },
    openSort: () => {
      const o = [['date', 'วันหักใกล้สุดก่อน'], ['cost', 'ค่าใช้จ่ายต่อเดือนมากสุดก่อน'], ['status', 'สถานะ (ที่ควรทบทวนก่อน)']];
      openOverlay('<h2 id="dlgT">เรียงลำดับ</h2><div role="radiogroup" aria-labelledby="dlgT" style="display:flex;flex-direction:column;gap:8px">' + o.map(([k, l]) => '<button type="button" class="opt-row" role="radio" aria-checked="' + (ui.sort === k) + '" data-act="setSort" data-v="' + k + '"><span>' + l + '</span>' + (ui.sort === k ? icon('check', 's') : '') + '</button>').join('') + '</div><button class="btn ghost block" data-act="close">ปิด</button>');
    },
    setSort: el => { ui.sort = el.dataset.v; closeOverlay(); render(); },
    calPrev: () => calMove(-1), calNext: () => calMove(1),
    calPick: el => { ui.calSel = el.dataset.d; render(); },
    calToggle: () => { ui.calSel = ui.calSel ? null : today(); render(); },
    formStatus: el => { ui.draft.status = el.dataset.v; render(); },
    formTrial: () => { const d = ui.draft; d.trial = !d.trial; if (!d.remindTouched) d.remind = defRemind(d.trial); render(); },
    formMore: () => { ui.more = !ui.more; render(); },
    remRemove: el => { const d = ui.draft; d.remind = d.remind.filter(n => n !== Number(el.dataset.v)); d.remindTouched = true; render(); },
    remAdd: () => {
      openOverlay('<h2 id="dlgT">เพิ่มวันเตือนล่วงหน้า</h2><div class="field"><label for="remN">กี่วันก่อนวันหัก (0 = วันที่หัก)</label><input id="remN" type="number" inputmode="numeric" min="0" max="60" step="1" value="7"></div><div id="remErr" class="err" role="alert" hidden></div><div class="grid2"><button class="btn" data-act="close">ยกเลิก</button><button class="btn primary" data-act="remAddOk">เพิ่ม</button></div>', {}, true);
    },
    remAddOk: () => {
      const v = $('remN').value.trim(), n = Number(v), d = ui.draft, err = $('remErr');
      const bad = !/^\d+$/.test(v) || n < 0 || n > 60 ? 'ใส่จำนวนเต็ม 0 ถึง 60' : d.remind.indexOf(n) >= 0 ? 'มีค่านี้อยู่แล้ว' : d.remind.length >= 5 ? 'เตือนได้สูงสุด 5 ค่า' : '';
      if (bad) { err.textContent = bad; err.hidden = false; return; }
      d.remind = d.remind.concat(n).sort((a, b) => b - a); d.remindTouched = true; closeOverlay(); render();
    },
    formSave: saveDraft,
    formCancel: () => { ui.draft = null; },
    itemKeep: () => { const id = curRoute.id; if (review('keep', id)) { toast('บันทึกแล้วว่ายังใช้อยู่'); render(); } },
    itemCancelMark: () => { const id = curRoute.id; if (review('cancel', id)) { toast('ทำเครื่องหมายว่าจะยกเลิกแล้ว'); render(); } },
    itemDone: () => { const it = findItem(curRoute.id); if (!it) return; confirmDialog({ title: 'ยกเลิก ' + it.name + ' แล้วใช่ไหม?', body: 'จะย้ายออกจากยอดรวม ปฏิทิน และรายการทบทวน เก็บไว้ในหมวด “ยกเลิกแล้ว” และเปิดกลับมาได้ภายหลัง', ok: 'ใช่ ยกเลิกแล้ว', fn: () => { if (state.readOnly) return; clearUndo(); it.cancelledAt = today(); persist(); toast('ย้ายไปหมวดยกเลิกแล้ว'); location.hash = '#/'; } }); },
    reopen: () => { const it = findItem(curRoute.id); if (!it || state.readOnly) return; clearUndo(); it.cancelledAt = null; persist(); toast('เปิดใช้งานอีกครั้งแล้ว'); render(); },
    itemDelete: () => { const it = findItem(curRoute.id); if (!it) return; confirmDialog({ title: 'ลบ ' + it.name + ' ถาวร?', body: 'ลบแล้วกู้คืนไม่ได้ ถ้าไม่มีไฟล์สำรอง ถ้าแค่ยกเลิกบริการแล้ว ใช้ “ยกเลิกบริการแล้ว” แทนจะเก็บประวัติไว้', ok: 'ลบถาวร', okClass: 'danger', fn: () => { if (state.readOnly) return; clearUndo(); state.items = state.items.filter(i => i.id !== it.id); persist(); toast('ลบ ' + it.name + ' แล้ว'); location.hash = '#/'; } }); },
    rvKeep: () => rvAnswer('keep'), rvCancel: () => rvAnswer('cancel'), rvSkip: () => { ui.rq.skip++; ui.rq.i++; render(); },
    dismiss: el => { notices = notices.filter(n => n.id !== el.dataset.id); render(); },
    undoImport: () => { if (undoSnapshot) { state.items = undoSnapshot; undoSnapshot = null; persist(); notices = notices.filter(n => n.type !== 'import-done'); toast('เลิกทำการนำเข้าแล้ว'); render(); } },
    dlQuarantine: () => download('subscriptions-unreadable-' + today() + '.json', JSON.stringify(state.quarantine, null, 2), 'application/json'),
    clearQuarantine: () => confirmDialog({ title: 'ลบรายการที่อ่านไม่ได้ถาวร?', body: 'แนะนำให้ดาวน์โหลดเก็บไว้ก่อน', ok: 'ลบทิ้ง', okClass: 'danger', fn: () => { clearUndo(); state.quarantine = []; persist(); render(); } }),
    backup: doBackup,
    importPick: () => $('file').click(),
    csv: () => { saveFile('subscriptions.csv', L.buildCSV(state.items, today()), 'text/csv;charset=utf-8').then(ok => ok && toast('ส่งออก CSV แล้ว')); },
    ics: () => { saveFile('subscriptions.ics', L.buildICS(state.items, today()), 'text/calendar;charset=utf-8').then(ok => ok && toast('ส่งออกปฏิทินแล้ว เปิดไฟล์เพื่อเพิ่มลงปฏิทิน')); },
    installTab: el => { ui.installTab = el.dataset.v; render(); },
    install: () => { if (!deferredPrompt) return; deferredPrompt.prompt(); deferredPrompt.userChoice.finally(() => { deferredPrompt = null; render(); }); }
  };
  function rvAnswer(status) { const q = ui.rq, id = q.ids.filter(i => findItem(i) && !findItem(i).cancelledAt)[q.i]; if (id && review(status, id)) { q[status]++; q.i++; render(); } }
  function calMove(delta) {
    const [y, m] = (ui.calMonth || today().slice(0, 7)).split('-').map(Number);
    const t = y * 12 + (m - 1) + delta; ui.calMonth = Math.floor(t / 12) + '-' + String((t % 12) + 1).padStart(2, '0');
    ui.calSel = ui.calMonth === today().slice(0, 7) ? today() : null; render();
  }
  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]'); if (!el) return;
    const fn = A[el.dataset.act]; if (!fn) return;
    if (el.tagName === 'A' && el.dataset.act !== 'formCancel') ev.preventDefault();
    fn(el, ev);
  });
  document.addEventListener('input', ev => { // เก็บค่าที่พิมพ์ลง draft โดยไม่ render ใหม่ (เคอร์เซอร์ไม่กระโดด)
    const t = ev.target; if (!ui.draft || !t.dataset || !t.dataset.f) return;
    ui.draft[t.dataset.f] = t.value;
  });
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; if (curRoute.name === 'install') render(); });
  window.addEventListener('appinstalled', () => { deferredPrompt = null; });

  // วันเปลี่ยนตอนเปิดแอปค้างไว้ => คำนวณใหม่ (ไม่รีเรนเดอร์หน้าฟอร์ม กันค่าที่กำลังพิมพ์หาย)
  function refreshIfNewDay() { if (today() !== lastToday && curRoute.name !== 'add' && curRoute.name !== 'edit') render(); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshIfNewDay(); });
  setInterval(refreshIfNewDay, 60000);

  // ---------- service worker ----------
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').then(() => { if (curRoute.name === 'install') render(); }).catch(() => { /* ไม่รองรับ = ใช้แบบเว็บปกติ */ }); });
  }

  // กัน clickjacking (GitHub Pages ตั้ง header X-Frame-Options เองไม่ได้): ถ้าถูกฝังในเฟรมของเว็บอื่น ให้ไม่แสดงแอป
  let framed = false; try { framed = window.top !== window.self; } catch (e) { framed = true; }
  if (framed) { document.body.innerHTML = '<p style="padding:24px;font-family:sans-serif">แอปนี้ไม่เปิดในเฟรมของเว็บอื่น เปิดจากลิงก์โดยตรงแทน</p>'; return; }

  render();
})();
