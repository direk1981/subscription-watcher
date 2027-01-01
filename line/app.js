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
  const APP_VERSION = 'line-1';

  const MONTHS_FULL = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  const MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const STATUS_SHORT = { keep: 'ใช้อยู่', cancel: 'จะยกเลิก' };
  const UNIT = { day: 'วัน', week: 'สัปดาห์', month: 'เดือน', quarter: '3 เดือน', year: 'ปี' };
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
    bell: 'M6 16v-5a6 6 0 1112 0v5l1.5 2h-15zM10 20.5a2 2 0 004 0', check: 'M5 12.5l4.5 4.5L19 7', pie: 'M12 3a9 9 0 109 9h-9zM15 3.6A9 9 0 0120.4 9H15z',
    // ไอคอนหมวดหมู่ (เส้นล้วน เหมือนชุดอื่น)
    c_entertainment: 'M4 6h16v12H4zM10 9.5v5l4.5-2.5z', c_music: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zM19 16a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z',
    c_cloud: 'M7 18a4 4 0 01-.5-7.97A5.5 5.5 0 0117 9.5 4.25 4.25 0 0117.5 18z', c_work: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
    c_learn: 'M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5zM12 6v13.5',
    c_health: 'M12 20s-7-4.4-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.6-7 10-7 10z', c_telecom: 'M8 3h8a1 1 0 011 1v16a1 1 0 01-1 1H8a1 1 0 01-1-1V4a1 1 0 011-1zM11 18h2',
    c_loan: 'M3 10l9-6 9 6zM5.5 10v8M9.5 10v8M14.5 10v8M18.5 10v8M3 20.5h18',
    c_other: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z', c_none: 'M3 12V4h8l10 10-8 8zM7.5 8h.01'
  };
  // สีหมวดหมู่ = ชุดสี categorical ที่ผ่านตัวตรวจแล้ว (ลำดับตายตัว สีผูกกับหมวด ไม่ผูกกับอันดับ) ; ink = สีไอคอนบนพื้นสี
  const CAT_LIGHT = {
    entertainment: { c: '#257de0', ink: '#fff' }, music: { c: '#f47230', ink: '#fff' }, cloud: { c: '#00b894', ink: '#fff' },
    work: { c: '#f2a600', ink: '#0b0b0b' }, learn: { c: '#ee7fac', ink: '#fff' }, health: { c: '#008a17', ink: '#fff' },
    telecom: { c: '#6a4ce2', ink: '#fff' }, loan: { c: '#b5342c', ink: '#fff' }, other: { c: '#6F6B85', ink: '#fff' }, none: { c: '#B9B5CF', ink: '#2B2750' }
  };
  // ชุดสีมืด: ลำดับ/เฉดเดียวกับชุดสว่าง ปรับให้ผ่านตัวตรวจสีบนพื้นการ์ดมืด #1E1B2E (7 เฉดผ่านครบ; เทา 'อื่นๆ' ห่างจากม่วง ΔE 17.5)
  const CAT_DARK = {
    entertainment: { c: '#338ced', ink: '#fff' }, music: { c: '#e76624', ink: '#fff' }, cloud: { c: '#00a888', ink: '#fff' },
    work: { c: '#d28e05', ink: '#0b0b0b' }, learn: { c: '#e24d8b', ink: '#fff' }, health: { c: '#0aac23', ink: '#fff' },
    telecom: { c: '#9887ef', ink: '#fff' }, loan: { c: '#e0584d', ink: '#fff' }, other: { c: '#6E6A8A', ink: '#fff' }, none: { c: '#B7B3CE', ink: '#1E1B2E' }
  };
  // ไอคอนหมวดหมู่ (ธีม B): พื้นพาสเทลอ่อน + ไอคอนสีเข้มของหมวด ; สีเข้มชุด CAT ข้างบนยังใช้กับแท่งกราฟ (ผ่านตัวตรวจแล้ว)
  const TINT_LIGHT = {
    entertainment: { bg: '#E6F0FD', ink: '#1A5FB4' }, music: { bg: '#FFEDE3', ink: '#B4430B' }, cloud: { bg: '#DDF5EF', ink: '#0B7560' },
    work: { bg: '#FFF3D6', ink: '#8A5A00' }, learn: { bg: '#FDE8F1', ink: '#B0306A' }, health: { bg: '#E0F4E3', ink: '#17752A' },
    telecom: { bg: '#EEEAFD', ink: '#5536C8' }, loan: { bg: '#FCE8E5', ink: '#A32D22' }, other: { bg: '#EFEEF3', ink: '#55516A' }, none: { bg: '#F1F0F4', ink: '#6B6780' }
  };
  const TINT_DARK = {
    entertainment: { bg: '#1C2A42', ink: '#8DB8FF' }, music: { bg: '#3A2837', ink: '#FFB27A' }, cloud: { bg: '#12312B', ink: '#6FE0C4' },
    work: { bg: '#2F2C3A', ink: '#F5C451' }, learn: { bg: '#3A1C2B', ink: '#FF9CC8' }, health: { bg: '#15301B', ink: '#7EDB8E' },
    telecom: { bg: '#2A2346', ink: '#BBA8FF' }, loan: { bg: '#3C2230', ink: '#FF9A90' }, other: { bg: '#2C2A33', ink: '#C4C0CF' }, none: { bg: '#2C2A33', ink: '#A9A5B5' }
  };
  const isDark = () => !!(window.SWTheme && window.SWTheme.resolved() === 'dark');
  let CAT = isDark() ? CAT_DARK : CAT_LIGHT, TINT = isDark() ? TINT_DARK : TINT_LIGHT;
  const catKey = k => (k && CAT[k] && k !== 'none' ? k : 'none');
  const catName = k => L.CATEGORY_NAME[k] || 'ยังไม่ระบุหมวด';
  const catTile = (k, sm) => { const m = TINT[catKey(k)]; return '<span class="cat' + (sm ? ' sm' : '') + '" style="background:' + m.bg + ';color:' + m.ink + '">' + icon('c_' + catKey(k)) + '</span>'; };
  const icon = (k, cls) => '<svg class="i ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + P[k] + '"/></svg>';
  const SHAPE = { keep: 'M4 0a4 4 0 100 8 4 4 0 000-8z', cancel: 'M.5 .5h7v7h-7z' };
  const shape = (s, fill) => '<svg viewBox="0 0 8 8" aria-hidden="true"><path d="' + SHAPE[s] + '" ' + (fill ? 'fill="' + fill + '"' : 'class="sk-' + s + '"') + '/></svg>';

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
  let wipeSnapshot = null; // สำเนาข้อความดิบของข้อมูลที่เพิ่งล้าง (อยู่ในหน่วยความจำเท่านั้น) เพื่อให้กด "เลิกทำ" ได้จนกว่าจะทำอย่างอื่นหรือรีเฟรชหน้า
  function clearUndo() { undoSnapshot = null; wipeSnapshot = null; notices = notices.filter(n => n.type !== 'import-done' && n.type !== 'wipe-done'); }

  // ---------- สถานะหน้าจอ ----------
  const ui = { filter: 'all', sort: 'date', arch: false, calMonth: null, calSel: undefined, rep: { mode: 'month', ym: null, y: null }, homeOpen: {}, rq: null, draft: null, more: false, installTab: 'android', prev: '' };
  let deferredPrompt = null;

  function enrich(items) {
    const t = today();
    return items.map(it => {
      const nxt = L.nextCharge(it.date, it.cycle, t, it.endDate);
      return Object.assign({}, it, { nxt, ended: L.isEnded(it, t), days: nxt ? L.daysUntil(nxt, t) : 9999, mcost: L.monthlyCost(it.amount, it.cycle) });
    });
  }
  // ใช้อยู่ = ไม่ยกเลิก และยังมีวันหักเหลือ ; รายการที่ตั้งวันสิ้นสุดแล้วหมดวัน (ended) ย้ายไปหมวด "ยกเลิก/สิ้นสุดแล้ว" เหมือนรายการที่ยกเลิก
  const liveItems = () => enrich(state.items.filter(i => !i.cancelledAt)); // รวมที่สิ้นสุดแล้ว (ปฏิทิน/รายงานย้อนหลังยังต้องเห็นวันหักในอดีต)
  const activeItems = () => liveItems().filter(x => !x.ended);
  const archivedItems = () => enrich(state.items.filter(i => i.cancelledAt || L.isEnded(i, today())));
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
    if (n.type === 'wipe-done') return '<div class="notice info" role="status"><div class="tx"><b>ล้างข้อมูลทั้งหมดแล้ว</b>เครื่องนี้ไม่เหลือข้อมูลของแอปแล้ว</div><div class="stack">' + (wipeSnapshot ? '<button class="btn" data-act="undoWipe">เลิกทำ</button>' : '') + dis + '</div></div>';
    return '';
  }
  function noticesHtml() {
    const out = notices.map(noticeHtml);
    if (state.quarantine.length) out.unshift('<div class="notice error" role="alert"><div class="tx"><b>มี ' + state.quarantine.length + ' รายการอ่านไม่ได้</b>จึงไม่ถูกแสดง แต่ยังเก็บไว้ ไม่ได้ลบ</div><div class="stack"><button class="btn" data-act="dlQuarantine">ดาวน์โหลด</button><button class="btn" data-act="clearQuarantine">ลบทิ้ง</button></div></div>');
    const b = L.backupStatus(state, today());
    if (b.due) out.push('<div class="notice" role="status"><div class="tx"><b>' + (b.never ? 'ยังไม่เคยสำรองข้อมูล' : 'ไม่ได้สำรองมา ' + b.days + ' วัน') + '</b>ข้อมูลอยู่ในเครื่องนี้เท่านั้น ถ้าเบราว์เซอร์ล้างข้อมูลจะหาย</div><button class="btn" data-act="backup">สำรองเลย</button></div>');
    // ส่งออกปฏิทินไปแล้ว แต่หลังจากนั้นรายการเปลี่ยน (เพิ่ม/แก้/ยกเลิก) ปฏิทินในมือถือจึงยังเป็นข้อมูลเก่า
    if (state.icsSig && state.items.some(i => !i.cancelledAt) && state.icsSig !== L.icsSignature(state.items)) {
      out.push('<div class="notice" role="status"><div class="tx"><b>ปฏิทินมือถือยังเป็นข้อมูลเก่า</b>รายการเปลี่ยนไปหลังส่งออกครั้งล่าสุด ส่งออกใหม่แล้วเปิดไฟล์อีกครั้ง (นัดของรายการที่เลิกแล้วต้องลบในปฏิทินเอง)</div><button class="btn" data-act="ics">ส่งออกใหม่</button></div>');
    }
    if (window.SWLINE) out.push(window.SWLINE.notice());
    return out.join('');
  }

  // ---------- โครงหน้า ----------
  const pill = (cls, txt) => '<span class="pill ' + cls + '">' + esc(txt) + '</span>';
  function itemPills(x, noDays) {
    const p = [];
    if (!noDays) { if (x.days === 0) p.push(pill('cancel', 'วันนี้')); else if (x.days > 0 && x.days <= 7) p.push(pill('review', 'อีก ' + x.days + ' วัน')); }
    if (x.trial) p.push(pill('trial', 'ทดลองฟรี'));
    if (x.endDate && !x.ended && !x.cancelledAt) { const ip = L.installmentProgress(x, today()); p.push(pill('trial', ip ? 'งวด ' + ip.paid + '/' + ip.total : 'ถึง ' + shortDate(x.endDate))); }
    if (x.status !== 'keep') p.push(pill(x.status, STATUS_SHORT[x.status]));
    return p.join('');
  }
  function itemRow(x, dim) {
    const whenCls = x.days === 0 ? 'today' : x.days <= 7 ? 'soon' : '';
    return '<a class="item' + (dim ? ' dim' : '') + '" href="#/item/' + esc(x.id) + '"><div class="row" style="min-width:0;gap:12px">' + catTile(x.category) + '<div class="main"><span class="name">' + esc(x.name) + '</span>' +
      (dim ? '<span class="when">' + (x.cancelledAt ? 'ยกเลิกแล้ว ' + esc(L.fmtThai(x.cancelledAt)) : 'สิ้นสุดแล้ว ' + esc(L.fmtThai(x.endDate))) + '</span>' : '<div class="pills" style="align-items:center"><span class="when ' + whenCls + '">หัก ' + esc(shortDate(x.nxt)) + ' · ' + whenText(x.days) + '</span>' + itemPills(x, true) + (x.days <= 7 || L.payStatus(x, x.nxt, today()) === 'paid' ? payMini(x) : '') + '</div>') +
      '</div></div><div class="amt"><span class="num">' + money(x.amount) + '</span><span class="xs mute">/' + UNIT[x.cycle] + '</span></div></a>';
  }
  function navHtml(cur) {
    const due = L.backupStatus(state, today()).due;
    const a = (href, key, label, ic, extra) => '<a href="' + href + '" data-act="tab"' + (cur === key ? ' aria-current="page"' : '') + (extra || '') + '>' + icon(ic) + '<span>' + label + '</span>' + (key === 'settings' && due ? '<span class="dot" aria-hidden="true"></span>' : '') + '</a>';
    return a('#/', 'home', 'รายการ', 'list') + a('#/calendar', 'calendar', 'ปฏิทิน', 'cal') +
      '<a class="fab" href="#/add" aria-label="เพิ่มบริการ">' + icon('plus') + '</a>' +
      a('#/report', 'report', 'สรุป', 'pie') + a('#/settings', 'settings', 'ตั้งค่า', 'sliders', due ? ' aria-label="ตั้งค่าและสำรองข้อมูล (ยังไม่ได้สำรองเกิน 30 วัน)"' : '');
  }
  const headBack = (href, title, sub, right) => '<header class="head"><div class="l"><a class="icon-btn" href="' + href + '" data-act="back" aria-label="กลับ">' + icon('back') + '</a><div class="t"><h1>' + esc(title) + '</h1>' + (sub ? '<p class="sm mute">' + esc(sub) + '</p>' : '') + '</div></div>' + (right || '') + '</header>';

  // ---------- หน้าแรก ----------
  // ทดลองฟรีที่จะเริ่มหักจริงภายใน 7 วัน: การ์ดเดียว (สูงสุด 3 บรรทัด) แตะ "ดู" ไปหน้ารายการที่ใกล้สุด เพื่อกดยกเลิกก่อนโดนหัก
  function trialNotice(act, t) {
    const r = L.trialAlerts(act, t, 7); if (!r.length) return '';
    const lines = r.slice(0, 3).map(({ item, days }) => '<div><b>' + esc(item.name) + '</b> เริ่มหัก ' + money(item.amount, 0) + ' · ' + whenText(days) + '</div>').join('') + (r.length > 3 ? '<div>และอีก ' + (r.length - 3) + ' รายการ</div>' : '');
    return '<div class="notice" role="status"><div class="tx"><b>ทดลองฟรีใกล้หมด</b>' + lines + '</div><a class="btn" href="#/item/' + esc(r[0].item.id) + '">ดู</a></div>';
  }
  function viewHome() {
    const act = activeItems(), arch = archivedItems();
    if (!state.items.length && !state.quarantine.length) return viewWelcome();
    const total = act.reduce((s, x) => s + x.mcost, 0);
    const soon7 = act.filter(x => x.days <= 7);
    const soon = soon7.filter(x => L.payStatus(x, x.nxt, today()) !== 'paid'); // จ่ายแล้ว (รวมจ่ายล่วงหน้า) ไม่ต้องเตือนอีก
    const soonSum = soon.reduce((s, x) => s + x.amount, 0);
    const toRev = act.filter(x => x.status !== 'keep');
    const revCost = toRev.reduce((s, x) => s + x.mcost, 0);
    const cnt = { all: act.length, keep: act.filter(x => x.status === 'keep').length, cancel: act.filter(x => x.status === 'cancel').length };
    let list = act.filter(x => ui.filter === 'all' || x.status === ui.filter);
    const order = { cancel: 0, keep: 1 };
    list.sort((a, b) => ui.sort === 'cost' ? b.mcost - a.mcost : ui.sort === 'status' ? (order[a.status] - order[b.status]) || (a.days - b.days) : a.days - b.days);
    const chips = [['all', 'ทั้งหมด'], ['keep', 'ใช้อยู่'], ['cancel', 'จะยกเลิก']].map(([k, l]) =>
      '<button type="button" class="chip" data-act="filter" data-v="' + k + '" aria-pressed="' + (ui.filter === k) + '">' + l + ' <span class="n">' + cnt[k] + '</span></button>').join('');
    // ยอดที่ต้องจ่ายจริงของเดือนปัจจุบัน (เปลี่ยนเองเมื่อขึ้นเดือนใหม่ เพราะคำนวณจากวันนี้ทุกครั้งที่แสดง)
    const tNow = today(), [cy, cm] = tNow.split('-').map(Number), mFirst = L.toISO(cy, cm, 1), mLast = L.toISO(cy, cm, L.daysInMonth(cy, cm));
    const MS = L.sumByCategory(state.items, mFirst, mLast), monthAll = MS.total, PM = L.payMonth(state.items, mFirst, mLast, tNow);
    // สรุปตามสถานะการยืนยัน: จ่ายแล้ว (ยืนยันแล้ว/ก่อนเริ่มนับ/รายวัน) · ถึงกำหนดแต่ยังไม่ยืนยัน · ยังไม่ถึงกำหนด
    const payLine = '<b class="ok">จ่ายแล้ว ' + money(PM.paid, 0) + '</b>' + (PM.due > 0 ? ' · <b class="over">ยังไม่จ่าย ' + money(PM.due, 0) + '</b>' : '') + ' · ยังไม่ถึง ' + money(PM.upcoming, 0);
    const budLine = state.budget ? 'จากงบ ' + money(state.budget, 0) + ' · ' + (monthAll > state.budget ? '<b class="over">▲ เกินงบ ' + money(monthAll - state.budget, 0) + '</b>' : '<b class="ok">เหลือ ' + money(state.budget - monthAll, 0) + '</b>') : '';
    // แท่งสัดส่วนตามหมวดของเดือนนี้ (สีหมวดชุดเดียวกับหน้าสรุป) + คำอธิบายสีเป็นตัวหนังสือ ไม่ใช้สีอย่างเดียว
    const stack = MS.rows.length ? '<div class="stack" role="img" aria-label="' + esc('สัดส่วนตามหมวด: ' + MS.rows.map(r => catName(r.category) + ' ' + money(r.total, 0)).join(', ')) + '">' +
      MS.rows.map(r => '<i style="flex:' + r.total + ';background:' + CAT[catKey(r.category)].c + '"></i>').join('') + '</div>' +
      '<div class="leg" aria-hidden="true">' + MS.rows.map(r => '<span><i style="background:' + CAT[catKey(r.category)].c + '"></i>' + esc(r.category ? CAT_SHORT[r.category] : 'ไม่ระบุหมวด') + ' ' + money(r.total, 0) + '</span>').join('') + '</div>' : '';
    const hero = '<section class="hero" aria-label="สรุปค่าใช้จ่ายเดือนนี้"><div style="display:flex;flex-direction:column;gap:2px"><span class="lab">เดือนนี้ (' + MONTHS_FULL[cm - 1] + ') ต้องจ่าย</span><span class="big">' + money(monthAll, 0) + '</span>' +
      '<span class="sub">' + (budLine || payLine) + '</span></div>' + stack +
      '<div class="foot">' + (budLine ? payLine + ' · ' : '') + 'เฉลี่ย ' + money(total, 0) + '/เดือน · ' + money(total * 12, 0) + '/ปี</div></section>';
    // เงินเก็บเดือนนี้: รายการรอบ 3 เดือน/ปี ที่เปิดเก็บล่วงหน้า และเดือนนี้อยู่ในช่วงเก็บ (แยกจากยอดหักจริง ไม่นับรวมงบ)
    const plans = act.map(x => ({ x, p: L.savingPlan(x, tNow) })).filter(o => o.p && o.p.inWindow).sort((a, b) => a.p.due < b.p.due ? -1 : 1);
    const saveSec = plans.length ? (() => {
      const need = plans.reduce((s, o) => s + o.p.per, 0), done = plans.filter(o => o.p.curSaved).reduce((s, o) => s + o.p.per, 0);
      const row = ({ x, p }) => '<div class="srow">' + catTile(x.category, true) + '<a class="main" href="#/item/' + esc(x.id) + '"><span class="name">' + esc(x.name) + '</span><span class="xs mute">เก็บแล้ว ' + money(p.savedAmt, 0) + ' / ' + money(x.amount, 0) + ' · จ่าย ' + esc(shortDate(p.due)) + '</span>' +
        (p.missed.length ? '<span class="xs miss">ยังไม่ได้ติ๊ก ' + p.missed.length + ' เดือนก่อนหน้า</span>' : '') + '</a>' +
        '<button type="button" class="savebtn" data-act="saveTick" data-id="' + esc(x.id) + '" data-ym="' + p.cur + '" aria-pressed="' + p.curSaved + '" aria-label="' + esc((p.curSaved ? 'เก็บแล้ว ' : 'ติ๊กว่าเก็บแล้ว ') + x.name + ' ' + money(p.per, 0)) + '">' + (p.curSaved ? icon('check', 's') + 'เก็บแล้ว' : 'เก็บ ' + money(p.per, 0)) + '</button></div>';
      return '<section class="savecard" aria-labelledby="svT"><div class="sechd"><h2 id="svT">เงินเก็บเดือนนี้</h2><span class="sm mute num" style="font-weight:600">' + money(done, 0) + ' / ' + money(need, 0) + '</span></div>' +
        '<p class="xs mute">กันเงินไว้สำหรับค่าใช้จ่ายก้อนใหญ่ที่รู้ล่วงหน้า (ไม่นับรวมในยอดต้องจ่ายและงบ)</p>' + plans.map(row).join('') + '</section>';
    })() : '';
    const rev = toRev.length ? '<a class="revlink" href="#/review"><span class="tx"><b>จะยกเลิก ' + toRev.length + ' รายการ</b><span class="xs">≈ ' + money(revCost, 0) + '/เดือน · ทบทวนทีละรายการ</span></span>' + icon('right', 's') + '</a>' : '';
    // หักภายใน 7 วัน: การ์ดเลื่อนแนวนอน สีพื้นตามหมวด
    const upCard = x => { const m = TINT[catKey(x.category)]; return '<a class="up" href="#/item/' + esc(x.id) + '" style="background:' + m.bg + '" aria-label="' + esc(x.name + ' ' + money(x.amount) + ' หัก' + whenText(x.days)) + '"><span class="bd' + (x.days === 0 ? ' now' : '') + '">' + whenText(x.days) + '</span><span class="ic" style="color:' + m.ink + '">' + icon('c_' + catKey(x.category)) + '</span><span style="display:flex;flex-direction:column"><span class="nm">' + esc(x.name) + '</span><span class="am">' + money(x.amount) + '</span>' + (payMini(x) ? '<span class="pills" style="margin-top:4px">' + payMini(x) + '</span>' : '') + '</span></a>'; };
    const soonSorted = soon.slice().sort((a, b) => a.days - b.days || b.amount - a.amount);
    const upcoming = '<section aria-labelledby="upT" style="display:flex;flex-direction:column;gap:8px"><div class="sechd"><h2 id="upT">หักเร็วๆ นี้' + (soon.length ? ' <span class="sm mute" style="font-weight:500">· 7 วัน ' + money(soonSum, 0) + '</span>' : '') + '</h2><a class="lk" href="#/calendar">ดูปฏิทิน</a></div>' +
      (soon.length ? '<div class="ups">' + soonSorted.map(upCard).join('') + '</div>' : '<div class="upnone">' + (soon7.length ? 'จ่ายครบทุกรายการใน 7 วันนี้แล้ว' : 'ไม่มีรายการหักใน 7 วันนี้') + '</div>') + '<a class="xs lk" href="#/settings" style="align-self:flex-start">อยากให้เตือนตอนไม่ได้เปิดแอป? ส่งเข้าปฏิทินมือถือ</a></section>';
    const sv = L.savedSummary(state.items);
    const arc = arch.length ? '<button type="button" class="disc" data-act="arch" aria-expanded="' + ui.arch + '"><span style="display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left"><span>ยกเลิก/สิ้นสุดแล้ว (' + arch.length + ')</span>' + (sv.count ? '<span class="xs" style="color:var(--accent-t);font-weight:600">ประหยัดได้ ≈ ' + money(sv.perYear, 0) + '/ปี จากที่ยกเลิก</span>' : '') + '</span>' + icon(ui.arch ? 'chevU' : 'chevD', 's') + '</button>' +
      (ui.arch ? '<div class="list flat">' + arch.map(x => itemRow(x, true)).join('') + '</div>' : '') : '';
    const tp = L.parseISO(tNow), wd = new Date(Date.UTC(tp.y, tp.m - 1, tp.d)).getUTCDay();
    return '<header class="head home"><div class="t"><span class="sm mute">' + WEEKDAY_FULL[wd] + ' ' + tp.d + ' ' + MONTHS_FULL[tp.m - 1] + ' ' + (tp.y + 543) + '</span><h1>ค่าบริการของฉัน</h1></div><span class="cnt">' + act.length + ' บริการ</span></header>' +
      noticesHtml() + budgetNotice() + trialNotice(act, tNow) + payCard() + hero + rev + saveSec + upcoming +
      '<section aria-labelledby="allT" style="display:flex;flex-direction:column;gap:8px"><div class="sechd"><h2 id="allT">บริการทั้งหมด</h2><button type="button" class="icon-btn" data-act="openSort" aria-label="เรียงลำดับ">' + icon('sort') + '</button></div>' +
      '<div class="chips" role="group" aria-label="กรองตามสถานะ">' + chips + '</div>' +
      (list.length ? groupedList(list) : '<div class="upnone" style="text-align:center">ไม่มีรายการในหมวดนี้</div>') + '</section>' + arc;
  }
  // รายการบริการแยกตามหมวด: แต่ละหมวดเป็นหัวข้อพับได้ (พับไว้ก่อน เหมือนหน้าสรุป) ; หมวดเรียงตามค่าใช้จ่ายต่อเดือนมากไปน้อย ไม่ระบุหมวดอยู่ท้ายสุด ; การเรียงภายในหมวดตามปุ่มเรียงลำดับ
  function groupedList(list) {
    const g = new Map();
    list.forEach(x => { const k = x.category || 'none'; if (!g.has(k)) g.set(k, []); g.get(k).push(x); });
    const groups = [...g.entries()].map(([k, items]) => ({ k, items, cost: items.reduce((s, x) => s + x.mcost, 0) }))
      .sort((a, b) => (a.k === 'none') - (b.k === 'none') || b.cost - a.cost);
    return '<div class="groups">' + groups.map(({ k, items, cost }) => {
      const open = !!ui.homeOpen[k], id = 'hg-' + k;
      return '<div class="grp"><button type="button" class="drop" data-act="homeCat" data-v="' + k + '" aria-expanded="' + open + '" aria-controls="' + id + '"><span class="dl">' + catTile(k === 'none' ? null : k, true) + '<span style="display:flex;flex-direction:column;text-align:left;min-width:0"><b>' + esc(catName(k === 'none' ? null : k)) + '</b><span class="xs mute">' + items.length + ' รายการ · ' + money(cost, 0) + '/เดือน</span></span></span>' + icon(open ? 'chevU' : 'chevD', 's') + '</button>' +
        (open ? '<div class="list flat" id="' + id + '">' + items.map(x => itemRow(x)).join('') + '</div>' : '') + '</div>';
    }).join('') + '</div>';
  }
  function viewWelcome() {
    return noticesHtml() + '<div class="center-col" style="padding-top:24px"><img class="lung" src="icons/lung.svg" alt="ลุงเตือนกำลังชูกระดิ่ง" width="260" height="226"><div><h1>ลุงเตือน</h1><p class="mute" style="margin-top:4px">ถึงลุงจะอายุเยอะแล้ว แต่ความจำยังดีนะ จดบริการที่หักเงินประจำไว้ แล้วลุงจะคอยเตือนให้คุณใช้จ่ายอย่างมีระบบ</p></div>' +
      '<div class="steps card" style="padding:16px"><div class="step"><span class="n">1</span><span>จดบริการที่นึกออก (ชื่อ ราคา วันหัก)</span></div><div class="step"><span class="n">2</span><span>เช็กบิลบัตรหรือมือถือย้อนหลัง 2 เดือน เพื่อหาบริการที่ลืม</span></div><div class="step"><span class="n">3</span><span>ตั้งสถานะ ใช้อยู่ / จะยกเลิก</span></div></div>' +
      '<a class="btn primary block" href="#/add">เพิ่มบริการแรก</a><button type="button" class="btn tint block" data-act="importPick">นำเข้าไฟล์สำรอง</button>' +
      '<p class="xs mute" style="display:flex;gap:6px;align-items:flex-start;text-align:left">' + icon('shield', 's') + '<span>ไม่มีบัญชี ไม่มีเซิร์ฟเวอร์ ไม่เก็บสถิติการใช้งาน ข้อมูลอยู่ในเครื่องนี้เท่านั้น</span></p></div>';
  }

  // ---------- ปฏิทิน ----------
  function monthEvents(ym) {
    const [y, m] = ym.split('-').map(Number);
    const first = L.toISO(y, m, 1), last = L.toISO(y, m, L.daysInMonth(y, m));
    const ev = {};
    liveItems().forEach(x => L.occurrencesInRange(x.date, x.cycle, first, last, x.endDate).forEach(d => { (ev[d] = ev[d] || []).push(x); }));
    return { y, m, first, last, ev };
  }
  const compact = n => n >= 100000 ? Math.round(n / 1000) + 'k' : n >= 10000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : Number(n).toLocaleString('th-TH', { maximumFractionDigits: 0 });
  const WEEKDAY_FULL = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัส', 'ศุกร์', 'เสาร์'];
  function openMonthPicker(year) {
    ui.pickYear = year;
    const cur = ui.calMonth || today().slice(0, 7), todayM = today().slice(0, 7);
    const btn = (m) => { const ym = year + '-' + String(m).padStart(2, '0'); return '<button type="button" class="opt-row" style="justify-content:center;min-height:48px;padding:0" role="radio" aria-checked="' + (ym === cur) + '" data-act="calGoMonth" data-ym="' + ym + '">' + MONTHS_SHORT[m - 1] + (ym === todayM ? '<span class="sr"> (เดือนนี้)</span>' : '') + '</button>'; };
    let g = ''; for (let m = 1; m <= 12; m++) g += btn(m);
    openOverlay('<h2 id="dlgT" class="sr">เลือกเดือน</h2><div class="row" style="justify-content:space-between"><button type="button" class="icon-btn soft" data-act="pickYear" data-d="-1" aria-label="ปีก่อนหน้า">' + icon('left', 's') + '</button><b style="font-size:18px">' + (year + 543) + '</b><button type="button" class="icon-btn soft" data-act="pickYear" data-d="1" aria-label="ปีถัดไป">' + icon('right', 's') + '</button></div>' +
      '<div role="radiogroup" aria-label="เดือน" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">' + g + '</div><button type="button" class="btn tint block" data-act="calGoMonth" data-ym="' + todayM + '">กลับไปเดือนนี้</button><button type="button" class="btn ghost block" data-act="close">ปิด</button>');
  }
  function viewCalendar() {
    const t = today(), tm = t.slice(0, 7);
    if (!ui.calMonth) ui.calMonth = tm;
    const { y, m, first, last, ev } = monthEvents(ui.calMonth);
    const inThis = ui.calMonth === tm;
    if (ui.calSel === undefined) ui.calSel = inThis ? t : null;
    const sel = ui.calSel;
    const off = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), dim = L.daysInMonth(y, m), rows = Math.ceil((off + dim) / 7);
    const rank = { keep: 1, cancel: 2 };
    let cells = '';
    for (let i = 0; i < rows * 7; i++) {
      const dnum = i - off + 1, out = dnum < 1 || dnum > dim, col = i % 7;
      const n = dnum < 1 ? L.daysInMonth(m === 1 ? y - 1 : y, m === 1 ? 12 : m - 1) + dnum : dnum > dim ? dnum - dim : dnum;
      if (out) { cells += '<button type="button" class="day out" tabindex="-1" aria-hidden="true"><span class="dn">' + n + '</span></button>'; continue; }
      const iso = L.toISO(y, m, dnum), es = ev[iso] || [];
      let worst = null; es.forEach(x => { if (!worst || rank[x.status] > rank[worst]) worst = x.status; });
      const sum = es.reduce((s, x) => s + x.amount, 0);
      const isToday = iso === t;
      const cls = 'day' + (worst ? ' ' + worst : '') + (isToday ? ' today' : '') + (iso === sel ? ' sel' : '') + (col === 0 ? ' sun' : col === 6 ? ' sat' : '');
      const label = dnum + ' ' + MONTHS_FULL[m - 1] + ' วัน' + WEEKDAY_FULL[col] + (isToday ? ' วันนี้' : '') + (es.length ? ' หักเงิน ' + es.map(x => x.name + ' ' + money(x.amount)).join(', ') : '');
      cells += '<button type="button" class="' + cls + '" data-act="calPick" data-d="' + iso + '" aria-label="' + esc(label) + '" aria-pressed="' + (iso === sel) + '"><span class="dn">' + dnum + '</span>' + (worst ? '<span class="da">' + shape(worst, isToday ? 'currentColor' : null) + compact(sum) + '</span>' : '') + '</button>';
    }
    let all = []; Object.keys(ev).sort().forEach(d => ev[d].forEach(x => all.push({ d, x })));
    const sumOf = arr => arr.reduce((s, e) => s + e.x.amount, 0);
    all.forEach(e => { e.st = L.payStatus(e.x, e.d, t); });
    const grp = e => e.st === 'paid' || (e.st === 'na' && e.d <= t) ? 'paid' : e.st === 'due' ? 'due' : e.st === 'unrecorded' ? 'unrec' : 'up';
    const bySt = k => sumOf(all.filter(e => grp(e) === k));
    const paid = bySt('paid'), dueS = bySt('due'), upcoming = bySt('up'), unrec = bySt('unrec'), monthSum = paid + dueS + upcoming + unrec;
    const pf = ui.calPay || 'all';
    const passPay = e => pf === 'all' || (pf === 'paid' ? grp(e) === 'paid' : grp(e) === 'due' || grp(e) === 'up');
    const nPaid = all.filter(e => grp(e) === 'paid').length, nUnpaid = all.filter(e => grp(e) === 'due' || grp(e) === 'up').length;
    const shown = (sel ? all.filter(e => e.d === sel) : all).filter(passPay);
    const heading = sel ? (sel === t ? 'วันนี้ ' : 'วันที่ ') + shortDate(sel) : 'ทั้งเดือน' + MONTHS_FULL[m - 1];
    const row = e => '<div class="item prow"><a class="plink" href="#/item/' + esc(e.x.id) + '"><span class="sh">' + shape(e.x.status) + '</span><span class="main"><span class="name">' + esc(e.x.name) + '</span><span class="when">' + STATUS_SHORT[e.x.status] + (e.x.trial ? ' · ทดลองฟรี' : '') + '</span>' + payPill(e.st, e.d, t) + '</span><span class="num">' + money(e.x.amount) + '</span></a>' + payBtn(e.x, e.d, e.st) + '</div>';
    let rowsHtml = '';
    if (sel) rowsHtml = shown.map(row).join('');
    else {
      const byDay = {}; shown.forEach(e => { (byDay[e.d] = byDay[e.d] || []).push(e); });
      rowsHtml = Object.keys(byDay).sort().map(d => {
        const p = L.parseISO(d), wd = new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay();
        return '<div class="ghead"><span>' + p.d + ' ' + MONTHS_SHORT[p.m - 1] + ' (' + WEEKDAY_FULL[wd] + ')' + (d === t ? ' · วันนี้' : '') + '</span><span class="num">' + money(sumOf(byDay[d]), 0) + '</span></div>' + byDay[d].map(row).join('');
      }).join('');
    }
    const legend = '<div class="legend"><span><i class="tsw"></i>วันนี้</span><span>' + shape('keep') + 'ใช้อยู่</span><span>' + shape('cancel') + 'จะยกเลิก</span></div>';
    const sumcol = (lab, v, cls) => '<div class="sc"><span class="xs mute">' + lab + '</span><b class="num ' + (cls || '') + '">' + money(v, 0) + '</b></div>';
    return '<header class="head"><div class="t"><h1>ปฏิทินวันหักเงิน</h1><p class="sm mute">เขตเวลา Asia/Bangkok</p></div></header>' +
      '<section class="card cal" aria-label="ปฏิทินเดือน' + MONTHS_FULL[m - 1] + '"><div class="hd"><button type="button" class="icon-btn soft" data-act="calPrev" aria-label="เดือนก่อนหน้า">' + icon('left', 's') + '</button>' +
      '<button type="button" class="mt" data-act="calPicker" aria-label="เลือกเดือน (ตอนนี้ ' + MONTHS_FULL[m - 1] + ' ' + (y + 543) + ')"><span class="mtt">' + MONTHS_FULL[m - 1] + ' ' + (y + 543) + ' ' + icon('chevD', 's') + '</span><span class="xs mute num">01–' + dim + ' ' + MONTHS_SHORT[m - 1] + '</span></button>' +
      '<button type="button" class="icon-btn soft" data-act="calNext" aria-label="เดือนถัดไป">' + icon('right', 's') + '</button></div>' +
      '<div class="dow" aria-hidden="true"><span class="sun">อา.</span><span>จ.</span><span>อ.</span><span>พ.</span><span>พฤ.</span><span>ศ.</span><span class="sat">ส.</span></div><div class="days">' + cells + '</div>' + legend + '</section>' +
      '<section class="card sumbar" aria-label="สรุปยอดเดือน' + MONTHS_FULL[m - 1] + '">' + sumcol('จ่ายแล้ว', paid, 'okc') + sumcol('ยังไม่จ่าย', dueS, dueS > 0 ? 'overc' : '') + sumcol('ยังไม่ถึง', upcoming) + sumcol('รวมเดือนนี้', monthSum) + '</section>' +
      (unrec > 0 ? '<p class="xs mute">มี ' + money(unrec, 0) + ' เป็นรอบก่อนเริ่มบันทึกการจ่าย (ไม่รู้ว่าจ่ายหรือยัง) แตะ “จ่ายแล้ว” ที่รายการนั้นเพื่อย้อนบันทึกได้</p>' : '') +
      '<div class="chips payf" role="group" aria-label="กรองตามการจ่าย">' + [['all', 'ทั้งหมด', all.length], ['paid', 'จ่ายแล้ว', nPaid], ['unpaid', 'ยังไม่จ่าย', nUnpaid]].map(c => '<button type="button" class="chip" data-act="calPay" data-v="' + c[0] + '" aria-pressed="' + (pf === c[0]) + '">' + c[1] + ' <span class="n">' + c[2] + '</span></button>').join('') + '</div>' +
      '<section aria-label="กำหนดหักเงิน"><div class="row" style="justify-content:space-between"><h2>' + esc(heading) + ' (' + shown.length + ')</h2>' + (sel ? '<button type="button" class="btn ghost acc" data-act="calToggle">ดูทั้งเดือน</button>' : (inThis ? '<button type="button" class="btn ghost acc" data-act="calToggle">ดูเฉพาะวันนี้</button>' : '')) + '</div>' +
      '<div class="list" style="margin-top:8px">' + (rowsHtml || '<div class="empty sm">' + (pf === 'all' ? 'ไม่มีรายการหักเงิน' : pf === 'paid' ? 'ยังไม่มีรายการที่จ่ายแล้ว' : 'ไม่มีรายการที่ยังไม่จ่าย') + (sel ? 'ในวันที่เลือก' : 'ในเดือนนี้') + '</div>') + '</div></section>';
  }

  // ---------- รายละเอียด ----------
  function viewItem(id) {
    const raw = findItem(id);
    if (!raw) return headBack('#/', 'ไม่พบรายการ', '') + '<div class="card empty">รายการนี้ถูกลบไปแล้ว</div>';
    const x = enrich([raw])[0];
    const cancelled = !!x.cancelledAt, ended = !!x.ended;
    const url = safeUrl(x.cancelUrl);
    const stat = (k, v) => '<div class="stat"><dt>' + k + '</dt><dd>' + v + '</dd></div>';
    const pills = (cancelled ? pill('cancel', 'ยกเลิกแล้ว') : ended ? pill('cancel', 'สิ้นสุดแล้ว') : itemPills(x));
    const hero = '<section class="hero" aria-label="การหักครั้งถัดไป">' + (pills || payMini(x) ? '<div class="pills">' + pills + payMini(x) + '</div>' : '') +
      '<div class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="lab">' + (cancelled ? 'ยกเลิกเมื่อ' : ended ? 'สิ้นสุดเมื่อ' : 'หักครั้งถัดไป') + '</div><div style="font-size:22px;line-height:30px;font-weight:600">' + esc(L.fmtThai(cancelled ? x.cancelledAt : ended ? x.endDate : x.nxt)) + '</div></div>' +
      '<div style="text-align:right"><div class="lab">ทุก ' + UNIT[x.cycle] + '</div><div class="num" style="font-size:26px;line-height:30px">' + money(x.amount) + '</div></div></div></section>';
    const ip = L.installmentProgress(x, today());
    const instCard = ip ? '<section class="card" aria-labelledby="inT" style="display:flex;flex-direction:column;gap:8px"><div class="row" style="justify-content:space-between"><h2 id="inT">ผ่อนชำระ</h2><span class="sm" style="font-weight:600">จ่ายแล้ว ' + ip.paid + '/' + ip.total + ' งวด</span></div>' +
      '<div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(ip.paid / ip.total * 100) + '" aria-valuetext="จ่ายแล้ว ' + ip.paid + ' จาก ' + ip.total + ' งวด"><i style="width:' + (ip.paid / ip.total * 100).toFixed(1) + '%' + (ip.done ? ';background:var(--ok)' : '') + '"></i></div>' +
      '<p class="xs mute">' + (ip.done ? 'ผ่อนครบแล้ว' : 'เหลืออีก ' + ip.remaining + ' งวด · ' + money(ip.left, 0) + ' · งวดสุดท้าย ' + esc(L.fmtThai(x.endDate))) + '</p></section>' : '';
    const ask = ended ? '<p class="sm mute">รายการนี้ถึงวันสิ้นสุดที่ตั้งไว้แล้ว ไม่มีการหักอีก · ถ้าจะให้หักต่อ ให้กด “แก้ไข” แล้วเปลี่ยนหรือลบวันสิ้นสุด</p>' : cancelled
      ? '<button type="button" class="btn tint block" data-act="reopen">เปิดใช้งานรายการนี้อีกครั้ง</button>'
      : '<section class="card ask" aria-labelledby="askT" style="border-radius:24px;padding:16px;display:flex;flex-direction:column;gap:12px"><div><h2 id="askT">ยังใช้ ' + esc(x.name) + ' อยู่ไหม?</h2><p class="sm mute">' + (x.lastReviewedAt ? 'ทบทวนล่าสุด ' + esc(L.fmtThai(x.lastReviewedAt)) : 'ยังไม่เคยทบทวน') + ' ตอบแล้วแอปจะจำไว้ให้</p></div>' +
        '<div class="grid2"><button type="button" class="opt" data-act="itemKeep"><span style="font-weight:600;font-size:15px">ใช้ต่อ</span><small>บันทึกว่าตรวจแล้ววันนี้</small></button><button type="button" class="opt no" data-act="itemCancelMark"><span style="font-weight:600;font-size:15px">จะยกเลิก</span><small>ทำเครื่องหมายไว้ก่อน</small></button></div>' +
        '<p class="xs mute">“จะยกเลิก” เป็นแค่เครื่องหมายเตือน ยังต้องกดยกเลิกกับบริการเอง เมื่อยกเลิกจริงแล้วให้กด “ยกเลิกบริการแล้ว” ด้านล่าง</p></section>';
    return '<header class="head"><div class="l"><a class="icon-btn" href="#/" data-act="back" aria-label="กลับไปรายการ">' + icon('back') + '</a><h1 style="overflow-wrap:anywhere">' + esc(x.name) + '</h1></div><a class="btn tint" style="min-height:44px" href="#/edit/' + esc(x.id) + '">แก้ไข</a></header>' + hero +
      instCard + payItemCard(raw) + '<dl class="stats">' + stat('ต่อปี', money(x.mcost * 12, 0)) + stat('ช่องทางจ่าย', x.channel ? esc(x.channel) : '—') +
      stat('เริ่มใช้', x.startedAt ? esc(shortDate(x.startedAt) + ' ' + (L.parseISO(x.startedAt).y + 543)) : '—') +
      stat('หมวดหมู่', '<span class="row" style="gap:8px">' + catTile(x.category, true) + '<span' + (x.category ? '' : ' class="mute" style="font-weight:400"') + '>' + esc(catName(x.category)) + '</span></span>') + '</dl>' +
      (x.note ? '<section class="card" aria-labelledby="ntT"><h2 id="ntT" class="xs mute" style="font-size:12px;line-height:16px">บันทึก</h2><p style="white-space:pre-wrap;overflow-wrap:anywhere">' + esc(x.note) + '</p></section>' : '') +
      (url ? '<a class="btn tint block" style="justify-content:space-between;min-height:48px;border-radius:16px" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer"><span>เปิดหน้ายกเลิก · ' + esc(hostOf(url)) + '</span>' + icon('ext', 's') + '</a>'
        : x.cancelUrl ? '<div class="card sm" style="overflow-wrap:anywhere"><span class="xs mute">ลิงก์ยกเลิก (ไม่ใช่ลิงก์เว็บ จึงไม่ทำเป็นปุ่ม)</span><br>' + esc(x.cancelUrl) + '</div>' : '') +
      (ip ? '' : paidSoFar(x)) + priceHistoryCard(x) + saveDetail(x) + ask + (cancelled || ended ? '' : '<button type="button" class="btn bad block" data-act="itemDone">ยกเลิกบริการแล้ว (ย้ายออกจากยอดรวม)</button>') +
      '<button type="button" class="btn ghost block" data-act="itemDelete">ลบรายการนี้</button>';
  }

  // ยอดจ่ายรวมตั้งแต่เริ่มใช้ (ประมาณ): ต้องมีวัน "เริ่มใช้เมื่อ" ; ไม่มี → ชวนใส่ ไม่เดาเอง ; ใช้ราคาปัจจุบันทุกครั้ง
  function paidSoFar(x) {
    const r = L.lifetimeTotal(x, today());
    if (!r) return '<button type="button" class="linkcard" data-act="editStarted"><span style="display:flex;flex-direction:column;text-align:left"><b>ดูยอดจ่ายรวมตั้งแต่เริ่มใช้</b><span class="xs mute">ใส่วัน “เริ่มใช้เมื่อ” ของ ' + esc(x.name) + ' แอปจะรวมให้</span></span>' + icon('right', 's') + '</button>';
    const cancelled = !!x.cancelledAt || !!x.ended, y = d => L.parseISO(d).y + 543, sd = d => shortDate(d) + ' ' + y(d);
    if (r.notStarted) return '<section class="card" aria-labelledby="psT" style="display:flex;flex-direction:column;gap:4px"><h2 id="psT">จ่ายมาแล้วทั้งหมด</h2><p class="sm mute">ยังไม่ถึงวันเริ่มใช้ (' + esc(sd(x.startedAt)) + ')</p></section>';
    return '<section class="card" aria-labelledby="psT" style="display:flex;flex-direction:column;gap:6px"><div class="row" style="justify-content:space-between;align-items:flex-end;gap:12px"><div style="min-width:0"><h2 id="psT">จ่ายมาแล้วทั้งหมด</h2>' +
      '<p class="xs mute">' + r.count + ' ครั้ง · ' + esc(sd(r.from)) + ' – ' + (cancelled ? esc(sd(r.to)) : 'วันนี้') + '</p></div><span class="num" style="font-size:26px;line-height:30px;font-weight:700;white-space:nowrap">' + money(r.total, 0) + '</span></div>' +
      '<p class="xs mute">' + ((x.priceHistory || []).length ? 'คิดตามราคาที่บันทึกไว้ในแต่ละช่วง ถ้าเปลี่ยนแพ็กเกจโดยไม่ได้บันทึก ยอดจริงอาจต่างไป' : 'ประมาณจากราคาปัจจุบัน ' + money(x.amount, 0) + ' ต่อครั้ง ถ้าเคยเปลี่ยนราคาหรือแพ็กเกจ ยอดจริงอาจต่างไป') + '</p></section>';
  }
  // ประวัติราคา: แสดงเมื่อเคยบันทึกการขึ้น/ลดราคา (ล่าสุดก่อน สูงสุด 5 แถว) ; ขึ้นราคาเป็นสีเตือน ลดราคาเป็นสีเขียว มีเครื่องหมาย +/− กำกับ ไม่ใช้สีอย่างเดียว
  function priceHistoryCard(x) {
    const h = x.priceHistory || []; if (!h.length) return '';
    const rows = h.slice().reverse().slice(0, 5).map(e => { const df = e.amount - e.was;
      return '<div class="row" style="justify-content:space-between;gap:12px"><span class="sm mute">' + esc(L.fmtThai(e.date)) + '</span><span class="sm"><span class="num">' + money(e.was, 0) + ' → ' + money(e.amount, 0) + '</span> <b style="color:var(' + (df > 0 ? '--bad-fg' : '--ok-fg') + ')">' + (df > 0 ? '+' : '−') + money(Math.abs(df), 0) + '</b></span></div>'; }).join('');
    return '<section class="card" aria-labelledby="phT" style="display:flex;flex-direction:column;gap:8px"><h2 id="phT">ประวัติราคา</h2>' + rows + '</section>';
  }

  // หน้ารายละเอียด: ความคืบหน้าการเก็บเงิน + ปุ่มติ๊กทีละเดือน (เดือนที่ยังไม่ถึงติ๊กไม่ได้)
  function saveDetail(x) {
    const p = L.savingPlan(x, today()); if (!p) return '';
    const pct = x.amount > 0 ? Math.min(100, p.savedAmt / x.amount * 100) : 100;
    const chips = p.months.map(m => { const on = p.saved.indexOf(m) >= 0, fut = m > p.cur, miss = p.missed.indexOf(m) >= 0;
      return '<button type="button" class="mchip' + (miss ? ' miss' : '') + (m === p.cur ? ' now' : '') + '" data-act="saveTick" data-id="' + esc(x.id) + '" data-ym="' + m + '" aria-pressed="' + on + '"' + (fut ? ' disabled' : '') +
        ' aria-label="' + esc(MONTHS_FULL[+m.slice(5) - 1] + ' ' + (+m.slice(0, 4) + 543) + (on ? ' เก็บแล้ว' : fut ? ' ยังไม่ถึง' : ' ยังไม่ได้เก็บ')) + '">' + (on ? icon('check', 's') : '') + ymShort(m) + '</button>'; }).join('');
    return '<section class="card" aria-labelledby="sdT" style="display:flex;flex-direction:column;gap:10px"><div class="row" style="justify-content:space-between"><h2 id="sdT">เก็บเงินล่วงหน้า</h2><span class="sm mute">เดือนละ ' + money(p.per, 0) + '</span></div>' +
      '<div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(pct) + '" aria-valuetext="เก็บแล้ว ' + money(p.savedAmt, 0) + ' จาก ' + money(x.amount, 0) + '"><i style="width:' + pct.toFixed(1) + '%' + (p.done ? ';background:var(--ok)' : '') + '"></i></div>' +
      '<div class="row" style="justify-content:space-between"><span class="sm">เก็บแล้ว <b class="num">' + money(p.savedAmt, 0) + '</b> / ' + money(x.amount, 0) + '</span><span class="sm ' + (p.done ? 'mstate ok' : p.missed.length ? 'miss' : 'mute') + '" style="font-weight:600">' + (p.done ? 'เก็บครบแล้ว' : p.missed.length ? 'ขาด ' + p.missed.length + ' เดือน' : 'จ่าย ' + esc(L.fmtThai(p.due))) + '</span></div>' +
      '<div class="mchips" role="group" aria-label="ติ๊กเดือนที่เก็บเงินแล้ว">' + chips + '</div><p class="xs mute">แตะเดือนเพื่อติ๊กว่าเก็บแล้ว · เปลี่ยนจำนวนเดือนได้ที่ “แก้ไข”</p></section>';
  }

  // ---------- ฟอร์ม เพิ่ม/แก้ไข ----------
  const defRemind = (trial, cycle) => L.defaultReminders(trial, cycle);
  const REMIND_CHOICES = [0, 1, 2, 3, 7, 14];
  const remindLabel = n => n === 0 ? 'ตรงวันหัก' : n + ' วันก่อน';
  const remindSummary = r => r.slice().sort((a, b) => b - a).map(n => n === 0 ? 'ตรงวันหัก' : n + ' วัน').join(', ');
  const sameArr = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  function newDraft(id) {
    const it = id ? findItem(id) : null;
    if (id && !it) return null;
    if (!it) return { id: null, name: '', amount: '', cycle: 'month', date: L.anchorForDay(31, today()) || '', dateAuto: true, endDate: '', endMode: 'none', instTotal: '', instPaid: '0', priceRec: true, priceFrom: today(), status: 'keep', trial: false, remind: [1], remindTouched: false, channel: '', cancelUrl: '', startedAt: '', note: '', category: null, saveOn: false, saveMonths: null, error: '' };
    return { id: it.id, name: it.name, amount: String(it.amount), cycle: it.cycle, date: it.date, dateAuto: false, endDate: it.endDate || '', endMode: L.installmentProgress(it, today()) ? 'inst' : it.endDate ? 'date' : 'none', instTotal: it.installments ? String(it.installments) : '', instPaid: String((L.installmentProgress(it, today()) || { paid: 0 }).paid), priceRec: true, priceFrom: today(), status: it.status, trial: it.trial, remind: (it.remindDaysBefore || [1]).slice(), remindTouched: !sameArr((it.remindDaysBefore || [1]), defRemind(it.trial, it.cycle)),
      channel: it.channel || '', cancelUrl: it.cancelUrl || '', startedAt: it.startedAt || '', note: it.note || '', category: it.category || null, saveOn: !!it.saveMonths, saveMonths: it.saveMonths || null, error: '' };
  }
  function viewForm(id) {
    if (!ui.draft || ui.draft.id !== (id || null)) { ui.draft = newDraft(id); ui.more = false; }
    const d = ui.draft;
    if (!d) return headBack('#/', 'ไม่พบรายการ', '') + '<div class="card empty">รายการนี้ถูกลบไปแล้ว</div>';
    const seg = ['keep', 'cancel'].map(k => '<button type="button" class="' + k + '" data-act="formStatus" data-v="' + k + '" aria-pressed="' + (d.status === k) + '">' + STATUS_SHORT[k] + '</button>').join('');
    const f = (name, label, input, hint) => '<div class="field"><label for="f-' + name + '">' + label + (hint ? ' <span class="hint">' + hint + '</span>' : '') + '</label>' + input + '</div>';
    const val = v => esc(v);
    // หน้าเพิ่ม: สถานะเริ่มต้นคือ "ใช้อยู่" จึงย้ายปุ่มสถานะเข้าตัวเลือกเพิ่มเติม ; หน้าแก้ไขแสดงปุ่มสถานะตามเดิม
    const statusInMore = !d.id, daily = d.cycle === 'day'; // รายวัน: ไม่มีเตือนล่วงหน้า
    const statusField = '<div role="group" aria-labelledby="stl" class="field"><span id="stl" class="lbl">สถานะ</span><div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr))">' + seg + '</div></div>';
    const moreHint = (statusInMore && d.status !== 'keep' ? '<span class="xs" style="font-weight:600">ตั้งสถานะไว้: ' + STATUS_SHORT[d.status] + '</span>' : '') +
      (daily ? '' : '<span class="xs" style="font-weight:600">เตือนล่วงหน้า: ' + esc(remindSummary(d.remind)) + '</span>');
    const remindField = daily ? '' : '<div class="field" role="group" aria-labelledby="rml"><span id="rml" class="lbl">เตือนล่วงหน้า <span class="hint">· ใช้กับปฏิทินมือถือ เลือกได้ไม่เกิน 5</span></span><div class="tags">' +
      REMIND_CHOICES.map(n => '<button type="button" class="tagbtn' + (d.remind.indexOf(n) >= 0 ? ' on' : '') + '" data-act="remindTog" data-v="' + n + '" aria-pressed="' + (d.remind.indexOf(n) >= 0) + '">' + remindLabel(n) + '</button>').join('') + '</div></div>';
    const more = '<button type="button" class="btn tint block" style="justify-content:space-between;text-align:left;border-radius:16px" data-act="formMore" aria-expanded="' + ui.more + '"><span style="display:flex;flex-direction:column"><span>ตัวเลือกเพิ่มเติม · ' + (statusInMore ? 'สถานะ ' : '') + 'เตือนล่วงหน้า ลิงก์ยกเลิก เริ่มใช้ บันทึก</span>' + moreHint + '</span>' + icon(ui.more ? 'chevU' : 'chevD', 's') + '</button>' +
      (ui.more ? '<div class="card" style="border-radius:20px;padding:16px;display:flex;flex-direction:column;gap:14px">' + (statusInMore ? statusField : '') + remindField +
        f('cancelUrl', 'ลิงก์หน้ายกเลิก', '<input id="f-cancelUrl" data-f="cancelUrl" type="url" inputmode="url" maxlength="2000" autocomplete="off" value="' + val(d.cancelUrl) + '">', '· ต้องขึ้นต้น https://') +
        f('startedAt', 'เริ่มใช้เมื่อ', '<input id="f-startedAt" data-f="startedAt" type="date" value="' + val(d.startedAt) + '">') +
        f('note', 'บันทึกเพิ่มเติม', '<textarea id="f-note" data-f="note" rows="3" maxlength="2000">' + esc(d.note) + '</textarea>') + '</div>' : '');
    return headBack(d.id ? '#/item/' + d.id : '#/', d.id ? 'แก้ไขบริการ' : 'เพิ่มบริการ', d.id ? d.name : 'จดบริการที่ถูกหักเงินประจำ') +
      '<div style="display:flex;flex-direction:column;gap:14px" id="formBody">' +
      svcPicker(d) +
      f('name', 'ชื่อบริการ <span style="color:var(--bad)">*</span>', '<input id="f-name" data-f="name" type="text" maxlength="200" autocomplete="off" placeholder="แตะบริการด้านบน หรือพิมพ์ชื่อเอง" value="' + val(d.name) + '">') +
      '<div class="grid2" style="gap:12px">' + f('amount', 'ราคา (บาท) <span style="color:var(--bad)">*</span>', '<input id="f-amount" class="mono" data-f="amount" type="text" inputmode="decimal" placeholder="199" value="' + val(d.amount) + '">') +
      f('cycle', 'รอบการหัก <span style="color:var(--bad)">*</span>', '<select id="f-cycle" data-f="cycle">' + (L.CYCLES_UI.indexOf(d.cycle) < 0 ? L.CYCLES_UI.concat([d.cycle]) : L.CYCLES_UI).map(c => '<option value="' + c + '"' + (d.cycle === c ? ' selected' : '') + '>' + ({ day: 'รายวัน', week: 'รายสัปดาห์', month: 'รายเดือน', quarter: 'ราย 3 เดือน', year: 'รายปี' })[c] + '</option>').join('') + '</select>') + '</div>' +
      '<div id="priceNote" style="display:contents">' + priceNoteHtml(d) + '</div>' +
      dateField(d) + endField(d) +

      catPicker(d) + chanPicker(d) +
      (statusInMore ? '' : statusField) +
      '<div class="switchrow"><div style="display:flex;flex-direction:column"><span id="trl" class="lbl">ช่วงทดลองฟรี</span><span class="xs mute">' + (d.trial ? 'วันหักตั้งต้นคือวันที่เริ่มหักจริง (หลังหมดช่วงทดลอง)' : 'เปิดถ้าบริการนี้ให้ลองฟรีก่อนเริ่มหักเงิน') + '</span></div><button type="button" class="sw" role="switch" aria-checked="' + d.trial + '" aria-labelledby="trl" data-act="formTrial"><span></span></button></div>' +
      saveField(d) + more + (d.error ? '<div class="err" role="alert" id="formErr">' + esc(d.error) + '</div>' : '') + '</div>';
  }
  // ตัวเลือกหมวดหมู่แบบรูป: โชว์เฉพาะหมวดที่ใช้บ่อย + ช่อง "หมวดอื่น" เปิดรายการเต็ม ; หมวดที่เลือกไว้แต่ไม่อยู่ในชุดนี้จะมาแทนช่องสุดท้าย
  const CAT_QUICK = ['entertainment', 'music', 'cloud', 'telecom', 'learn'];
  const CAT_SHORT = { entertainment: 'บันเทิง', music: 'เพลง', cloud: 'คลาวด์/แอป', telecom: 'โทร/เน็ต', learn: 'เรียนรู้', work: 'งาน/ธุรกิจ', health: 'สุขภาพ', loan: 'เงินกู้', other: 'อื่นๆ' };
  function catPicker(d) {
    const tile = (k, on) => '<button type="button" class="ctile" role="radio" aria-checked="' + on + '" aria-label="' + esc(catName(k)) + '" data-act="catPick" data-v="' + (on ? '' : k) + '">' + catTile(k) + '<span class="cl">' + esc(CAT_SHORT[k]) + '</span></button>';
    const sel = d.category, extra = sel && CAT_QUICK.indexOf(sel) < 0 ? sel : null;
    const quick = extra ? CAT_QUICK.slice(0, 4) : CAT_QUICK; // มีหมวดนอกชุด → ให้มันแทนช่องสุดท้าย ไม่ให้แถวล้น
    return '<div class="field" role="radiogroup" aria-labelledby="catl"><span id="catl" class="lbl">หมวดหมู่ <span class="hint">· ไม่บังคับ ใช้แยกสีในหน้าสรุป</span></span><div class="ctiles">' +
      quick.map(k => tile(k, sel === k)).join('') + (extra ? tile(extra, true) : '') +
      '<button type="button" class="ctile" id="f-category" data-act="catOpen" aria-haspopup="dialog" aria-label="ดูหมวดหมู่ทั้งหมด"><span class="cat more">' + icon('c_other') + '</span><span class="cl">' + (extra ? 'หมวดอื่น' : 'ดูทั้งหมด') + '</span></button></div></div>';
  }
  // ช่องทางจ่าย: ปุ่มเลือกเร็ว (ใส่ชื่อลงช่องข้อความ) + พิมพ์เองต่อท้ายได้ เช่น "บัตรเครดิต KBank" ; เก็บเป็นข้อความเดียวในฟิลด์ channel (ไม่เปลี่ยน schema)
  const CHAN_QUICK = ['บัตรเครดิต', 'บัตรเดบิต', 'พร้อมเพย์/โอน', 'TrueMoney', 'หักผ่านค่าโทร', 'App Store/Google Play'];
  function chanPicker(d) {
    const cur = (d.channel || '').trim();
    const chips = CHAN_QUICK.map(c => '<button type="button" class="tagbtn' + (cur === c ? ' on' : '') + '" data-act="chanPick" data-v="' + esc(c) + '" aria-pressed="' + (cur === c) + '">' + esc(c) + '</button>').join('');
    return '<div class="field" role="group" aria-labelledby="chl"><span id="chl" class="lbl">ช่องทางจ่าย <span class="hint">· ไม่บังคับ</span></span><div class="tags">' + chips + '</div>' +
      '<input id="f-channel" data-f="channel" type="text" maxlength="200" autocomplete="off" placeholder="หรือพิมพ์เอง เช่น บัตรเครดิต KBank" value="' + esc(d.channel) + '" aria-label="ช่องทางจ่าย พิมพ์เอง">' +
      '<span class="hint">พิมพ์ชื่อเท่านั้น ไม่ใส่เลขบัตร/เลขบัญชี</span></div>';
  }
  // บริการยอดนิยม: แตะแล้วเติมชื่อ + หมวดให้ (ไม่เติมราคา เพราะแพ็กเกจและราคาเปลี่ยนบ่อย) แล้วโฟกัสช่องราคาทันที
  // เรียงตามหมวด (ดูหนัง → เพลง → คลาวด์ → งาน → เน็ต) แสดงเป็นตาราง 2 คอลัมน์ กว้างเท่ากัน พร้อมไอคอนหมวด
  const SVC = [['Netflix', 'entertainment'], ['YouTube Premium', 'entertainment'], ['Disney+ Hotstar', 'entertainment'], ['Spotify', 'music'], ['iCloud+', 'cloud'], ['Google One', 'cloud'], ['ChatGPT', 'work'], ['Claude', 'work'], ['Canva', 'work'], ['อินเทอร์เน็ตบ้าน', 'telecom']];
  function svcPicker(d) {
    if (d.id) return '';
    return '<div class="field" role="group" aria-labelledby="svl"><span id="svl" class="lbl">บริการยอดนิยม <span class="hint">· แตะเพื่อเติมชื่อและหมวด</span></span><div class="svcgrid">' +
      SVC.map(([n, c]) => '<button type="button" class="svc' + (d.name === n ? ' on' : '') + '" data-act="svcPick" data-v="' + esc(n) + '" data-c="' + c + '" aria-pressed="' + (d.name === n) + '">' + catTile(c, true) + '<span>' + esc(n) + '</span></button>').join('') + '</div></div>';
  }
  // ---------- เก็บเงินล่วงหน้า (รายการรอบ 3 เดือน/ปี) ----------
  const SAVE_MAX_UI = { quarter: 3, year: 12 };
  const ymShort = ym => MONTHS_SHORT[+ym.slice(5) - 1] + ' ' + String(+ym.slice(0, 4) + 543).slice(2);
  // ค่าเริ่มต้น: เริ่มเก็บตั้งแต่เดือนนี้จนถึงเดือนก่อนจ่าย (ไม่เกินเพดานของรอบ)
  function saveDefault(d) {
    const max = SAVE_MAX_UI[d.cycle], due = L.isValidISODate(d.date) ? L.nextCharge(d.date, d.cycle, today()) : null;
    if (!due) return max;
    const t = today(), diff = (+due.slice(0, 4) - +t.slice(0, 4)) * 12 + (+due.slice(5, 7) - +t.slice(5, 7));
    return Math.max(1, Math.min(max, diff));
  }
  function saveHintText(d) {
    const amt = Number(String(d.amount).replace(/[,\s฿]/g, ''));
    const p = L.savingPlan({ cycle: d.cycle, date: d.date, amount: isFinite(amt) ? amt : 0, saveMonths: Number(d.saveMonths), savedMonths: [] }, today());
    if (!p) return 'ใส่วันหักตั้งต้นก่อน แอปจะคำนวณยอดเก็บต่อเดือนให้';
    return 'เก็บ ' + ymShort(p.months[0]) + (p.n > 1 ? ' – ' + ymShort(p.months[p.n - 1]) : '') + (amt > 0 ? ' · เดือนละ ' + money(p.per, 0) : '') + ' · จ่าย ' + L.fmtThai(p.due);
  }
  function saveField(d) {
    const max = SAVE_MAX_UI[d.cycle]; if (!max) return '';
    if (d.saveOn && (!Number(d.saveMonths) || Number(d.saveMonths) > max)) d.saveMonths = Math.min(Number(d.saveMonths) || saveDefault(d), max);
    let opts = ''; for (let i = 1; i <= max; i++) opts += '<option value="' + i + '"' + (Number(d.saveMonths) === i ? ' selected' : '') + '>' + i + ' เดือน</option>';
    return '<div class="switchrow"><div style="display:flex;flex-direction:column"><span id="svOnL" class="lbl">เก็บเงินล่วงหน้า</span><span class="xs mute">แบ่งเก็บทุกเดือน ให้มีเงินพอตอนถึงวันจ่าย</span></div><button type="button" class="sw" role="switch" aria-checked="' + !!d.saveOn + '" aria-labelledby="svOnL" data-act="formSaveOn"><span></span></button></div>' +
      (d.saveOn ? '<div class="field"><label for="f-saveMonths">เก็บกี่เดือนก่อนถึงวันจ่าย</label><select id="f-saveMonths" data-f="saveMonths">' + opts + '</select><span class="dayhint" id="saveHint" aria-live="polite">' + esc(saveHintText(d)) + '</span></div>' : '');
  }
  function dayHintText(date) {
    if (!L.isValidISODate(date)) return 'เลือกวันที่ที่ถูกหักเงินในแต่ละเดือน';
    const n = L.nextCharge(date, 'month', today());
    return (L.parseISO(date).d === 31 ? 'หักทุกสิ้นเดือน · ' : '') + 'หักครั้งถัดไป ' + L.fmtThai(n) + ' · ' + whenText(L.daysUntil(n, today()));
  }
  // รายเดือน (ส่วนใหญ่) เลือกแค่ "วันที่ของเดือน" ; รอบอื่นยังใช้ปฏิทินเต็มเพราะต้องรู้เดือน/วันในสัปดาห์
  function dateField(d) {
    const req = ' <span style="color:var(--bad)">*</span>';
    if (d.cycle === 'day') return '<div class="field"><label for="f-date">เริ่มหักตั้งแต่วันที่' + req + ' <span class="hint">· หักทุกวันนับจากวันนี้</span></label><input id="f-date" data-f="date" type="date" value="' + esc(d.date) + '"></div>';
    if (d.cycle !== 'month') return '<div class="field"><label for="f-date">วันหักตั้งต้น' + req + ' <span class="hint">· ใส่ครั้งถัดไปหรือครั้งล่าสุดก็ได้</span></label><input id="f-date" data-f="date" type="date" value="' + esc(d.date) + '"></div>';
    const cur = L.isValidISODate(d.date) ? L.parseISO(d.date).d : 0;
    let opts = '<option value=""' + (cur ? '' : ' selected') + '>เลือกวัน</option>';
    opts += '<option value="31"' + (cur === 31 ? ' selected' : '') + '>สิ้นเดือน (ทุกเดือน)</option>'; // 31 = วันสุดท้ายของเดือนนั้นๆ (ก.พ. 28/29, เม.ย. 30) ตามตรรกะ clamp ของ addMonths
    for (let i = 1; i <= 30; i++) opts += '<option value="' + i + '"' + (cur === i ? ' selected' : '') + '>' + i + '</option>';
    return '<div class="field"><label for="f-day">หักทุกวันที่' + req + '</label><select id="f-day" data-f="day">' + opts + '</select><span class="dayhint" id="dayHint" aria-live="polite">' + esc(dayHintText(d.date)) + '</span></div>';
  }
  // สิ้นสุด (ไม่บังคับ): เลือกทีละแบบ — ไม่มีกำหนด (หักไปเรื่อยๆ) / ถึงวันที่ / ผ่อนเป็นงวด ; โชว์เฉพาะช่องของแบบที่เลือก ฟอร์มจึงไม่รก
  function instHintText(d) {
    const n = parseInt(d.instTotal, 10), p = parseInt(d.instPaid || '0', 10) || 0;
    if (!(n >= 1)) return 'ใส่จำนวนงวดทั้งหมด แอปจะนับงวดที่เหลือให้';
    if (p < 0 || p >= n) return 'จ่ายแล้วต้องน้อยกว่าจำนวนงวดทั้งหมด';
    const end = L.isValidISODate(d.date) ? L.endDateForRemaining(d.date, d.cycle, today(), n - p) : null;
    if (!end) return 'ใส่วันหักก่อน แอปจะคำนวณงวดสุดท้ายให้';
    const amt = Number(String(d.amount).replace(/[,\s฿]/g, ''));
    return 'เหลือ ' + (n - p) + ' งวด · งวดสุดท้าย ' + L.fmtThai(end) + (amt > 0 ? ' · อีก ' + money(amt * (n - p), 0) : '');
  }
  const endHintText = d => d.endDate ? 'หักครั้งสุดท้ายไม่เกินวันที่ ' + L.fmtThai(d.endDate) : 'เลือกวันที่หักครั้งสุดท้าย';
  function endField(d) {
    const seg = '<div class="segp" role="group" aria-label="การสิ้นสุด">' + [['none', 'ไม่มีกำหนด'], ['date', 'ถึงวันที่'], ['inst', 'ผ่อนเป็นงวด']].map(([k, l]) =>
      '<button type="button" data-act="endMode" data-v="' + k + '" aria-pressed="' + (d.endMode === k) + '">' + l + '</button>').join('') + '</div>';
    let body;
    if (d.endMode === 'date') body = '<input id="f-endDate" data-f="endDate" type="date" value="' + esc(d.endDate) + '"' + (L.isValidISODate(d.date) ? ' min="' + esc(d.date) + '"' : '') + ' aria-label="วันสิ้นสุด"><span class="dayhint" id="endHint" aria-live="polite">' + esc(endHintText(d)) + '</span>';
    else if (d.endMode === 'inst') body = '<div class="grid2" style="gap:12px"><div class="field"><label for="f-instTotal">ผ่อนทั้งหมด (งวด)</label><input id="f-instTotal" class="mono" data-f="instTotal" type="text" inputmode="numeric" maxlength="3" placeholder="12" value="' + esc(d.instTotal) + '"></div>' +
      '<div class="field"><label for="f-instPaid">จ่ายแล้ว (งวด)</label><input id="f-instPaid" class="mono" data-f="instPaid" type="text" inputmode="numeric" maxlength="3" placeholder="0" value="' + esc(d.instPaid) + '"></div></div><span class="dayhint" id="instHint" aria-live="polite">' + esc(instHintText(d)) + '</span>';
    else body = '<span class="dayhint" id="endHint">หักไปเรื่อยๆ ไม่มีวันหมดอายุ</span>';
    return '<div class="field" role="group" aria-labelledby="enl"><span id="enl" class="lbl">สิ้นสุด <span class="hint">· ไม่บังคับ</span></span>' + seg + body + '</div>';
  }
  // แก้ราคาตอนแก้ไขรายการ: ถามเฉพาะตอนราคาเปลี่ยนจริง ว่าเป็นการขึ้น/ลดราคา (บันทึกประวัติ) หรือแค่แก้คำผิด
  function priceNoteHtml(d) {
    const prev = d.id ? findItem(d.id) : null; if (!prev || String(d.amount).trim() === '') return '';
    const nv = Number(String(d.amount).replace(/[,\s฿]/g, '')); if (!isFinite(nv) || nv < 0 || nv === prev.amount) return '';
    return '<div class="switchrow"><div style="display:flex;flex-direction:column"><span id="prl" class="lbl">ราคาเปลี่ยนจริง ' + money(prev.amount, 0) + ' → ' + money(nv, 0) + '</span><span class="xs mute">' + (d.priceRec ? 'บันทึกเป็นประวัติราคา' : 'แก้คำผิดเฉยๆ ไม่บันทึกประวัติ') + '</span></div><button type="button" class="sw" role="switch" aria-checked="' + !!d.priceRec + '" aria-labelledby="prl" data-act="priceRec"><span></span></button></div>' +
      (d.priceRec ? '<div class="field"><label for="f-priceFrom">ราคาใหม่มีผลตั้งแต่</label><input id="f-priceFrom" data-f="priceFrom" type="date" value="' + esc(d.priceFrom) + '"></div>' : '');
  }
  function saveDraft() {
    const d = ui.draft; if (!d) return;
    if (state.readOnly) { d.error = 'อยู่ในโหมดอ่านอย่างเดียว บันทึกไม่ได้'; render(); return; }
    const prev = d.id ? findItem(d.id) : null;
    // แก้ไข = เริ่มจากรายการเดิม แล้วทับเฉพาะช่องที่อยู่ในฟอร์ม (กัน lastReviewedAt / cancelledAt หาย)
    const raw = Object.assign({}, prev || {}, {
      name: d.name, amount: String(d.amount).replace(/[,\s฿]/g, ''), cycle: d.cycle, date: d.date, status: d.status, trial: d.trial, remindDaysBefore: d.cycle === 'day' ? [] : d.remind.slice(), endDate: null, installments: null,
      channel: d.channel.trim(), cancelUrl: d.cancelUrl.trim(), startedAt: d.startedAt || null, note: d.note.trim(), category: d.category || null,
      saveMonths: d.saveOn && SAVE_MAX_UI[d.cycle] ? (Number(d.saveMonths) || null) : null
    });
    if (!prev) delete raw.id;
    // เริ่มนับการยืนยันการจ่ายจากวันนี้: รายการใหม่ หรือแก้วันหัก/รอบ (วันหักในอดีตที่คำนวณใหม่จะไม่ถูกมองว่าค้าง)
    raw.payFrom = !prev || prev.date !== raw.date || prev.cycle !== raw.cycle ? today() : (prev.payFrom || today());
    if (d.endMode === 'date') raw.endDate = d.endDate || null;
    else if (d.endMode === 'inst') {
      const n = parseInt(d.instTotal, 10), p = parseInt(d.instPaid || '0', 10);
      const msg = !(n >= 1 && n <= 600) ? 'ใส่จำนวนงวดทั้งหมด 1–600' : !(p >= 0 && p < n) ? 'จ่ายแล้วต้องน้อยกว่าจำนวนงวดทั้งหมด' : !L.isValidISODate(raw.date) ? 'ใส่วันหักก่อน แอปจะคำนวณงวดสุดท้ายให้' : '';
      if (msg) { d.error = msg; render(); const er = $('formErr'); if (er) er.scrollIntoView({ block: 'center' }); return; }
      raw.endDate = L.endDateForRemaining(raw.date, raw.cycle, today(), n - p); raw.installments = n;
    }
    if (prev) raw.priceHistory = d.priceRec ? L.withPriceChange(prev, Number(raw.amount), d.priceFrom) : (prev.priceHistory || []);
    if (raw.endDate && L.isValidISODate(raw.date) && L.isValidISODate(raw.endDate) && raw.endDate < raw.date) { d.error = 'วันสิ้นสุดต้องไม่ก่อนวันเริ่มหัก (' + L.fmtThai(raw.date) + ')'; render(); const el = $('f-endDate'); if (el) el.focus(); return; }
    const r = L.validateItem(raw);
    if (!r.item) {
      const label = { name: 'ชื่อบริการ', amount: 'ราคา', date: 'วันหัก', cycle: 'รอบ', status: 'สถานะ', channel: 'ช่องทางจ่าย', cancelUrl: 'ลิงก์ยกเลิก', note: 'บันทึก', startedAt: 'วันเริ่มใช้', remindDaysBefore: 'เตือนล่วงหน้า', endDate: 'วันสิ้นสุด' };
      d.error = 'กรอกไม่ครบหรือไม่ถูกต้อง: ' + r.errors.map(x => x.field === 'date' && !d.date ? 'ยังไม่ได้เลือกวันที่ถูกหักเงิน' : (label[x.field] || x.field) + ' ' + x.msg).join(' · ');
      if (r.errors.some(x => ['cancelUrl', 'note', 'startedAt', 'remindDaysBefore'].indexOf(x.field) >= 0)) ui.more = true;
      render(); const el = $('f-' + r.errors[0].field) || (r.errors[0].field === 'date' ? $('f-day') : null); if (el) el.focus(); else { const er = $('formErr'); if (er) er.scrollIntoView({ block: 'center' }); }
      return;
    }
    clearUndo();
    const beforeMonths = state.budget ? budgetMonths(state.items) : null;
    if (prev) state.items = state.items.map(i => i.id === d.id ? r.item : i); else state.items.push(r.item);
    if (beforeMonths) { // แจ้งเฉพาะเมื่อ "เดือนนี้" เกินงบมากขึ้นจากการบันทึกครั้งนี้ (แก้แค่บันทึกย่อ ไม่ต้องเด้งซ้ำ)
      const cur = budgetMonths(state.items)[0];
      if (cur && cur.excess > beforeMonths[0].excess + 0.004) ui.budgetAlert = { name: r.item.name, excess: cur.excess, ym: cur.ym };
    }
    persist(); ui.draft = null;
    toast((prev ? 'แก้ไข ' : 'เพิ่ม ') + r.item.name + ' แล้ว');
    goBackOr(prev ? '#/item/' + r.item.id : '#/');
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
        (mark.length ? '<div class="card" style="width:100%"><div class="sm mute">ถ้ายกเลิก ' + mark.length + ' รายการที่ตั้งว่า “จะยกเลิก” จะประหยัดได้</div><div class="num" style="font-size:26px;line-height:34px;color:var(--accent-t)">' + money(save, 0) + ' /ปี</div><p class="xs mute">ยังต้องไปกดยกเลิกกับบริการเอง แล้วกด “ยกเลิกบริการแล้ว” ในหน้ารายละเอียด</p></div>' : '') +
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

  // ---------- เตือนเมื่อเกินงบ ----------
  // ยอดหักจริงรายเดือน 12 เดือนนับจากเดือนนี้ เทียบกับงบรายเดือน (ไม่ตั้งงบ = ไม่มีอะไรเกิน) ; items = รายการที่จะนำมาคำนวณ
  function budgetMonths(items, startYm) {
    const [y0, m0] = (startYm || today().slice(0, 7)).split('-').map(Number), out = [];
    for (let k = 0; k < 12; k++) {
      const t = y0 * 12 + (m0 - 1) + k, y = Math.floor(t / 12), m = (t % 12) + 1;
      const total = Math.round(L.sumByCategory(items, L.toISO(y, m, 1), L.toISO(y, m, L.daysInMonth(y, m))).total * 100) / 100;
      out.push({ ym: y + '-' + String(m).padStart(2, '0'), y, m, total, excess: state.budget ? Math.max(0, Math.round((total - state.budget) * 100) / 100) : 0 });
    }
    return out;
  }
  // แจ้งเฉพาะ "เดือนนี้" เกินงบเท่าไร (สั้นๆ: งบที่ตั้ง + ส่วนที่เกิน) ; เดือนอื่นดูได้ในหน้าสรุป
  function budgetNotice() {
    if (!state.budget) return '';
    const cur = budgetMonths(state.items)[0];
    if (!cur || cur.excess <= 0) return '';
    return '<div class="notice error" role="status"><div class="tx"><b>▲ เดือนนี้เกินงบ ' + money(cur.excess, 0) + '</b>งบที่ตั้งไว้ ' + money(state.budget, 0) + ' ต่อเดือน</div><button class="btn" data-act="budgetView" data-ym="' + cur.ym + '">ดูสรุป</button></div>';
  }
  function showBudgetAlert() {
    const a = ui.budgetAlert; ui.budgetAlert = null; if (!a) return;
    openOverlay('<h2 id="dlgT">▲ เดือนนี้เกินงบ ' + money(a.excess, 0) + '</h2><p class="sm mute">บันทึก “' + esc(a.name) + '” แล้ว · งบที่ตั้งไว้ ' + money(state.budget, 0) + ' ต่อเดือน</p>' +
      '<button class="btn primary block" data-act="budgetView" data-ym="' + a.ym + '">ดูในหน้าสรุป</button><button class="btn ghost block" data-act="close">รับทราบ</button>', {}, true);
  }
  // ---------- สรุปค่าใช้จ่าย (ยอดรวม + งบ + รายการแถบตามหมวด) ----------
  // นับตามวันหักจริงของแต่ละเดือน/ปี (ชุดเดียวกับปฏิทิน: ยอดรวมเดือนนี้ต้องตรงกับแถบสรุปในหน้าปฏิทิน)
  function viewReport() {
    const t = today(), tm = t.slice(0, 7), Rp = ui.rep;
    const isYear = Rp.mode === 'year';
    if (!Rp.ym) Rp.ym = tm;
    // มุมมอง 12 เดือน = 12 เดือนนับจากเดือนที่เลือก (ไม่ใช่ปีปฏิทิน เพราะนับเฉพาะวันหักตั้งแต่วันตั้งต้น ปีปฏิทินจะขาดเดือนก่อนเริ่มใช้)
    const [y, m] = Rp.ym.split('-').map(Number);
    const endT = y * 12 + (m - 1) + (isYear ? 11 : 0), ey = Math.floor(endT / 12), em = (endT % 12) + 1;
    const from = L.toISO(y, m, 1), to = L.toISO(ey, em, L.daysInMonth(ey, em)), isNow = Rp.ym === tm;
    const label = isYear ? MONTHS_SHORT[m - 1] + ' ' + (y + 543) + ' – ' + MONTHS_SHORT[em - 1] + ' ' + (ey + 543) : MONTHS_FULL[m - 1] + ' ' + (y + 543);
    const where = isYear ? 'ช่วง 12 เดือนนี้' : label;
    const S = L.sumByCategory(state.items, from, to);
    ui.repRange = { from, to, where };
    const pctOf = v => S.total > 0 ? v / S.total * 100 : 0, pctTxt = p => p > 0 && p < 1 ? '<1%' : Math.round(p) + '%';
    const hasCat = state.items.some(i => i.category && !i.cancelledAt);
    const noCatCount = state.items.filter(i => !i.category && !i.cancelledAt).length;
    const seg = [['month', 'รายเดือน'], ['year', '12 เดือน']].map(([k, l]) => '<button type="button" data-act="repMode" data-v="' + k + '" aria-pressed="' + (Rp.mode === k) + '">' + l + '</button>').join('');
    const pnav = '<div class="pnav"><button type="button" class="icon-btn soft" data-act="repPrev" aria-label="' + (isYear ? 'ช่วง 12 เดือนก่อนหน้า' : 'เดือนก่อนหน้า') + '">' + icon('left', 's') + '</button>' +
      '<div class="pt"><span class="pl' + (isYear ? ' yr' : '') + '">' + esc(label) + '</span><span class="xs mute">' + (isNow ? (isYear ? '12 เดือน เริ่มจากเดือนนี้' : 'เดือนนี้') : '<button type="button" class="linkbtn" data-act="repNow">กลับไปเดือนนี้</button>') + '</span></div>' +
      '<button type="button" class="icon-btn soft" data-act="repNext" aria-label="' + (isYear ? 'ช่วง 12 เดือนถัดไป' : 'เดือนถัดไป') + '">' + icon('right', 's') + '</button></div>';
    // งบ: งบรายเดือน (ตั้งในแอป) เทียบกับยอดหักตลอดช่วง; รายปี = งบ x 12 ; อยู่ในการ์ดยอดรวมเดียวกัน
    const bud = state.budget ? state.budget * (isYear ? 12 : 1) : null;
    let budget;
    if (bud) {
      const used = S.total, ratio = used / bud, over = used > bud, near = !over && ratio >= 0.8;
      const stateTxt = over ? 'เกินงบ ' + money(used - bud, 0) : 'เหลือ ' + money(bud - used, 0);
      budget = '<div style="display:flex;flex-direction:column;gap:6px"><div class="row" style="justify-content:space-between"><span class="sm" style="color:var(--hero-ink)">' + (isYear ? 'งบ 12 เดือน ' : 'งบ ') + money(bud, 0) + (isYear ? ' (' + money(state.budget, 0) + ' × 12)' : '') + '</span><button type="button" class="linkbtn" data-act="budgetEdit">แก้ไขงบ</button></div>' +
        '<div class="meter' + (over ? ' over' : near ? ' near' : '') + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.min(100, Math.round(ratio * 100)) + '" aria-valuetext="ใช้ไป ' + Math.round(ratio * 100) + '% ' + esc(stateTxt) + '"><i style="width:' + Math.min(100, ratio * 100).toFixed(1) + '%"></i></div>' +
        '<div class="row" style="justify-content:space-between"><span class="sm" style="color:var(--hero-ink)">ใช้ไป ' + Math.round(ratio * 100) + '%</span><b class="sm mstate ' + (over ? 'over' : near ? 'near' : 'ok') + '">' + (over ? '▲ ' : near ? '● ' : '') + stateTxt + '</b></div></div>';
    } else {
      budget = '<button type="button" class="linkcard" data-act="budgetEdit"><span style="display:flex;flex-direction:column;text-align:left"><b>ตั้งงบรายเดือน <span class="hint">· ไม่บังคับ</span></b><span class="xs mute">ดูได้ว่าเหลือเท่าไร หรือเกินแล้วหรือยัง</span></span>' + icon('right', 's') + '</button>';
    }
    let overInfo = ''; // มุมมอง 12 เดือน: บรรทัดเดียวบอกเดือนที่เกินงบ (งบรวม 12 เดือนอาจไม่เกิน ทั้งที่บางเดือนเกิน)
    if (state.budget && isYear) {
      const ov = budgetMonths(state.items, Rp.ym).filter(r => r.excess > 0);
      if (ov.length) overInfo = '<p class="xs" style="text-align:center;color:var(--bad-fg);font-weight:600">▲ เดือนที่เกินงบ: ' + ov.slice(0, 4).map(r => esc(MONTHS_SHORT[r.m - 1] + ' ' + (r.y + 543)) + ' (+' + money(r.excess, 0) + ')').join(', ') + (ov.length > 4 ? ' และอีก ' + (ov.length - 4) + ' เดือน' : '') + '</p>';
    }    let body;
    const PS = payStats(from, to);
    const sc2 = (cls, lab, v, vcls) => '<div class="sc"><span class="pills"><span class="pill ' + cls + '">' + lab + '</span></span><b class="num ' + vcls + '">' + money(v, 0) + '</b></div>';
    const payCard2 = '<section class="card sumbar sum2" aria-label="สถานะการจ่าย' + esc(where) + '">' + sc2('keep', 'จ่ายแล้ว', PS.paid, 'okc') + sc2('unpaid', 'ยังไม่จ่าย', PS.unpaid, PS.unpaid > 0 ? 'overc' : '') + '</section>' +
      (PS.unrecN ? '<p class="xs mute" style="text-align:center">ไม่รวม ' + money(PS.unrec, 0) + ' ที่เป็นรอบก่อนเริ่มบันทึกการจ่าย ไม่รู้ว่าจ่ายหรือยัง</p>' : '');
    const totalCard = '<section class="hero" aria-label="ยอดรวม' + esc(where) + '"><div style="display:flex;flex-direction:column;gap:2px"><span class="lab">' + (isYear ? 'รวม 12 เดือน' : isNow ? 'รวมเดือนนี้' : 'รวมเดือน' + MONTHS_FULL[m - 1]) + '</span><span class="big">' + money(S.total, 0) + '</span><span class="sub">หัก ' + S.count + ' ครั้ง</span></div>' + budget + '</section>' + (S.rows.length ? payCard2 : '');
    if (!S.rows.length) {
      body = '<div class="card empty sm">ไม่มีรายการหักเงินใน' + esc(where) + '</div>';
    } else {
      const list = S.rows.map(r => {
        const p = pctOf(r.total), m = CAT[catKey(r.category)];
        return '<li class="mrow"><button type="button" class="mrowbtn" data-act="catDetail" data-v="' + (r.category || '') + '" aria-label="ดูบริการในหมวด ' + esc(catName(r.category)) + '"><div class="row" style="gap:10px;min-width:0">' + catTile(r.category, true) + '<div style="min-width:0;flex:1"><div class="row" style="justify-content:space-between;gap:8px"><span class="mn">' + esc(catName(r.category)) + '</span><span class="num mv">' + money(r.total, 0) + '</span></div>' +
          '<div class="row" style="justify-content:space-between;gap:8px"><span class="xs mute">' + r.count + ' ครั้ง · ' + pctTxt(p) + '</span></div></div>' + icon('right', 's') + '</div>' +
          '<div class="mbar" aria-hidden="true"><i style="width:' + Math.max(p, 1.5).toFixed(1) + '%;background:' + m.c + '"></i></div></button></li>';
      }).join('');
      const catOpen = !!ui.repCatOpen;
      body = '<section style="display:flex;flex-direction:column;gap:4px"><button type="button" class="drop" data-act="repCatToggle" aria-expanded="' + catOpen + '" aria-controls="catList"><span style="display:flex;flex-direction:column;text-align:left"><b id="dnT">แยกตามหมวด</b><span class="xs mute">' + S.rows.length + ' หมวด · ' + (catOpen ? 'แตะเพื่อซ่อน' : 'แตะเพื่อดูยอดแต่ละหมวด') + '</span></span>' + icon(catOpen ? 'chevU' : 'chevD', 's') + '</button>' +
        (catOpen ? '<ul class="mlist" id="catList" aria-labelledby="dnT">' + list + '</ul>' : '') + '</section>';
      // ยอดแยกตามบริการ: รวมของแต่ละรายการในช่วงที่เลือก (ใช้การนับวันหักชุดเดียวกับยอดรวม จึงรวมกันได้เท่ากับ "รวม" ด้านบน)
      const svcRows = state.items.filter(x => !x.cancelledAt).map(x => { const n = L.occurrencesInRange(x.date, x.cycle, from, to, x.endDate).length; return { x, n, total: x.amount * n }; })
        .filter(r => r.n > 0).sort((a, b) => b.total - a.total || (a.x.name < b.x.name ? -1 : 1));
      const open = !!ui.repAll, maxT = svcRows.length ? svcRows[0].total : 0;
      const svcList = svcRows.map(r => { const k = CAT[catKey(r.x.category)];
        return '<li class="mrow"><a class="mrowbtn" href="#/item/' + esc(r.x.id) + '" aria-label="' + esc(r.x.name + ' รวม ' + money(r.total, 0) + ' ' + r.n + ' ครั้ง') + '"><div class="row" style="gap:10px;min-width:0">' + catTile(r.x.category, true) + '<div style="min-width:0;flex:1"><div class="row" style="justify-content:space-between;gap:8px"><span class="mn">' + esc(r.x.name) + '</span><span class="num mv">' + money(r.total, 0) + '</span></div>' +
          '<div class="row" style="justify-content:space-between;gap:8px"><span class="xs mute">' + (r.n > 1 ? money(r.x.amount, 0) + ' × ' + r.n + ' ครั้ง' : '1 ครั้ง · ' + money(r.x.amount, 0)) + ' · ' + pctTxt(pctOf(r.total)) + '</span></div>' + (PS.by[r.x.id] && PS.by[r.x.id].unpaid > 0 ? '<span class="pills"><span class="pill unpaid">ยังไม่จ่าย</span></span>' : PS.by[r.x.id] && PS.by[r.x.id].paid > 0 ? '<span class="pills"><span class="pill keep">จ่ายแล้ว</span></span>' : '') + '</div>' + icon('right', 's') + '</div>' +
          '<div class="mbar" aria-hidden="true"><i style="width:' + Math.max(maxT ? r.total / maxT * 100 : 0, 1.5).toFixed(1) + '%;background:' + k.c + '"></i></div></a></li>'; }).join('');
      // แยกตามบริการ: เป็นหัวข้อพับได้ (ปิดไว้ก่อน) แตะเพื่อกางดูทุกบริการ ; สถานะกาง/พับคงอยู่ตอนเปลี่ยนเดือน
      body += '<section style="display:flex;flex-direction:column;gap:4px"><button type="button" class="drop" data-act="repSvcAll" aria-expanded="' + open + '" aria-controls="svList"><span style="display:flex;flex-direction:column;text-align:left"><b id="svT">แยกตามบริการ</b><span class="xs mute">' + svcRows.length + ' รายการ · ' + (open ? 'แตะเพื่อซ่อน' : 'แตะเพื่อดูยอดแต่ละบริการ') + '</span></span>' + icon(open ? 'chevU' : 'chevD', 's') + '</button>' +
        (open ? '<ul class="mlist" id="svList" aria-labelledby="svT">' + svcList + '</ul>' : '') + '</section>';
    }
    // ยอดนับเฉพาะวันหักตั้งแต่วันตั้งต้นของแต่ละรายการ (ไม่เดาย้อนหลัง) ถ้ามีรายการที่เริ่มหลังต้นช่วง ต้องบอกให้ชัดว่ายอดอาจต่ำกว่าจริง
    const lateStart = from < tm + '-01' && state.items.some(i => !i.cancelledAt && i.date > from); // เตือนเฉพาะตอนดูช่วงที่เริ่มก่อนเดือนนี้
    const note = lateStart ? '<p class="xs mute" style="text-align:center">นับเฉพาะการหักตั้งแต่ “วันหักตั้งต้น” ของแต่ละรายการ ไม่นับย้อนหลังก่อนหน้านั้น ยอดช่วงก่อนหน้าจึงอาจต่ำกว่าที่จ่ายจริง</p>' : '';
    const tip = !hasCat && state.items.length ? '<div class="notice info" role="status"><div class="tx"><b>ยังไม่ได้ตั้งหมวดหมู่</b>เปิดรายการ กด “แก้ไข” แล้วเลือกหมวด กราฟจะแยกสีให้ ตอนนี้ทุกอย่างรวมอยู่ใน “ยังไม่ระบุหมวด”</div></div>'
      : (noCatCount && S.rows.some(r => r.category === null) ? '<p class="xs mute" style="text-align:center">ยังไม่ระบุหมวด ' + noCatCount + ' รายการ · แก้ไขรายการเพื่อเลือกหมวด</p>' : '');
    return '<header class="head"><div class="t"><h1>สรุปค่าใช้จ่าย</h1><p class="sm mute">นับตามวันที่ถูกหักจริง</p></div></header>' +
      '<div class="segp" role="group" aria-label="ช่วงเวลา">' + seg + '</div>' + pnav + totalCard + overInfo + body + note + tip;
  }
  function payStats(from, to) {
    const t = today(), r = { paid: 0, paidN: 0, unpaid: 0, unpaidN: 0, unrec: 0, unrecN: 0, by: {} };
    state.items.forEach(x => {
      if (x.cancelledAt) return;
      const b = r.by[x.id] = { paid: 0, unpaid: 0 };
      L.occurrencesInRange(x.date, x.cycle, from, to, x.endDate).forEach(d => {
        const st = L.payStatus(x, d, t), k = st === 'paid' || (st === 'na' && d <= t) ? 'paid' : st === 'unrecorded' ? 'unrec' : 'unpaid';
        r[k] += x.amount; r[k + 'N']++;
        if (b[k] !== undefined) b[k]++;
      });
    });
    return r;
  }
  function budgetDialog() {
    openOverlay('<h2 id="dlgT">งบรายเดือน</h2><p class="sm mute">งบรวมของบริการทั้งหมดต่อเดือน (บาท) ใช้เทียบกับยอดที่ถูกหักจริงในหน้าสรุป</p><div class="field"><label for="budN">จำนวนเงิน (บาท)</label><input id="budN" type="text" inputmode="decimal" autocomplete="off" placeholder="เช่น 1500" value="' + esc(state.budget || '') + '"></div><div id="budErr" class="err" role="alert" hidden></div>' +
      '<div class="grid2"><button class="btn" data-act="close">ยกเลิก</button><button class="btn primary" data-act="budgetSave">บันทึกงบ</button></div>' + (state.budget ? '<button class="btn ghost block" data-act="budgetClear">ไม่ใช้งบ (ล้างค่า)</button>' : ''), {}, true);
  }

  // ---------- ตั้งค่า / ติดตั้ง ----------
  function themeSeg() {
    const cur = window.SWTheme ? window.SWTheme.pref() : 'auto';
    return '<div class="themeseg" role="group" aria-label="เลือกธีมสี">' + [['auto', 'ตามเครื่อง'], ['light', 'สว่าง'], ['dark', 'มืด']].map(([k, l]) => '<button type="button" data-act="themeSet" data-v="' + k + '" aria-pressed="' + (cur === k) + '">' + l + '</button>').join('') + '</div>';
  }
  function viewSettings() {
    const b = L.backupStatus(state, today());
    const row = (t, s, act, label) => '<div class="row" style="justify-content:space-between;min-height:60px"><div style="display:flex;flex-direction:column"><span style="font-weight:600">' + t + '</span><span class="xs mute">' + s + '</span></div><button type="button" class="btn tint" style="min-height:44px;padding:0 16px;font-size:13px" data-act="' + act + '">' + label + '</button></div>';
    return '<header class="head"><div class="t"><h1>ตั้งค่าและสำรองข้อมูล</h1><p class="sm mute">ข้อมูลเก็บในเครื่องนี้เท่านั้น · schema v' + L.SCHEMA_VERSION + '</p></div></header>' + noticesHtml() +
      '<section class="card" style="border-radius:20px;padding:16px;display:flex;flex-direction:column;gap:12px" aria-labelledby="bkT"><div><h2 id="bkT">สำรองและย้ายเครื่อง (JSON)</h2><p class="sm mute">สำรองล่าสุด: ' + (state.lastBackupAt ? esc(L.fmtThai(state.lastBackupAt)) : 'ยังไม่เคย') + (b.due && state.items.length ? ' · ควรสำรองได้แล้ว' : '') + '</p></div>' +
      '<div class="grid2"><button type="button" class="btn primary" style="font-size:14px" data-act="backup">' + icon('down', 's') + 'สำรอง</button><button type="button" class="btn" data-act="importPick">' + icon('up', 's') + 'นำเข้า</button></div></section>' +
      '<section class="card" style="border-radius:20px;padding:16px;display:flex;flex-direction:column;gap:10px" aria-labelledby="thT"><div><h2 id="thT">ธีมสี</h2><p class="sm mute">ตามเครื่องจะสลับสว่าง/มืดเองตามการตั้งค่าของมือถือ</p></div>' + themeSeg() + '</section>' +
      '<section class="card" style="border-radius:20px;padding:4px 16px"><div class="row" style="justify-content:space-between;min-height:60px"><div style="display:flex;flex-direction:column"><span style="font-weight:600">งบรายเดือน</span><span class="xs mute">' + (state.budget ? money(state.budget, 0) + ' ต่อเดือน · ดูผลในหน้าสรุป' : 'ยังไม่ตั้ง (ไม่บังคับ)') + '</span></div><button type="button" class="btn tint" style="min-height:44px;padding:0 16px;font-size:13px" data-act="budgetEdit">' + (state.budget ? 'แก้ไข' : 'ตั้งงบ') + '</button></div></section>' +
      '<section class="card" style="border-radius:20px;padding:4px 16px 8px" aria-labelledby="exT"><h2 id="exT" style="padding-top:12px">ส่งออกเป็นไฟล์</h2>' + row('ปฏิทินมือถือ (.ics)', 'ให้ปฏิทินเตือนก่อนวันหักเงิน แม้ไม่ได้เปิดแอป · ตามที่ตั้งเตือนไว้ในแต่ละรายการ', 'ics', 'ส่งออก') + row('ตาราง CSV', 'เปิดใน Excel ภาษาไทยไม่เพี้ยน', 'csv', 'ส่งออก') + '</section>' +
      '<section class="card" style="border-radius:20px;padding:4px 16px"><div class="row" style="justify-content:space-between;min-height:60px"><div style="display:flex;flex-direction:column"><span style="font-weight:600">แนะนำการใช้งาน</span><span class="xs mute">ลุงเตือนแนะนำวิธีใช้ใน 6 ขั้นสั้นๆ</span></div><button type="button" class="btn tint" style="min-height:44px;padding:0 16px;font-size:13px" data-act="tourOpen">ดูอีกครั้ง</button></div></section>' +
      '<section class="card" style="border-radius:20px;padding:16px;display:flex;flex-direction:column;gap:6px" aria-labelledby="fbT"><h2 id="fbT">ส่งความคิดเห็น</h2><p class="sm mute">แอปไม่เก็บสถิติ จึงรู้ปัญหาก็ต่อเมื่อคุณบอก</p><p class="sm">' + (FEEDBACK_NOTE ? esc(FEEDBACK_NOTE) : 'บอกคนที่ส่งแอปนี้ให้คุณได้เลย') + '</p><p class="xs mute">เวอร์ชันทดสอบ ' + APP_VERSION + '</p></section>' +
      '<section class="card" style="border-radius:20px;padding:4px 16px;border-color:var(--bad)"><div class="row" style="justify-content:space-between;min-height:60px;gap:12px"><div style="display:flex;flex-direction:column;min-width:0"><span style="font-weight:600">ล้างข้อมูลทั้งหมด</span><span class="xs mute">ลบรายการ งบ และข้อมูลที่เก็บในเครื่องนี้ ย้อนคืนไม่ได้ (ไฟล์สำรองที่ดาวน์โหลดไว้ไม่ถูกลบ)</span></div><button type="button" class="btn bad" style="min-height:44px;padding:0 16px;font-size:13px;flex:none" data-act="wipeAsk">ล้าง</button></div></section>' +
      '<p class="xs mute" style="display:flex;gap:8px;align-items:flex-start;padding:0 8px">' + icon('shield', 's') + '<span>ไม่มีเซิร์ฟเวอร์ ไม่มีบัญชี ไม่เก็บสถิติการใช้งาน · วันที่คำนวณตามเขตเวลา Asia/Bangkok</span></p>';
  }
  function viewInstall() {
    if (window.SWLINE && window.SWLINE.isLine) return window.SWLINE.install(); // นอกไลน์ใช้หน้าติดตั้งเดิม
    const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    const offline = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
    const steps = ui.installTab === 'android'
      ? ['เปิดหน้านี้ด้วย Chrome', 'แตะเมนู ⋮ แล้วเลือก “ติดตั้งแอป” หรือ “เพิ่มลงในหน้าจอหลัก”', 'เปิดจากไอคอนบนหน้าจอหลักได้เลย']
      : ['เปิดหน้านี้ด้วย Safari', 'แตะปุ่มแชร์ แล้วเลือก “เพิ่มลงในหน้าจอโฮม”', 'เปิดจากไอคอนบนหน้าจอโฮม'];
    return headBack('#/settings', 'ติดตั้งแอป', 'ใช้ได้เหมือนแอปทั่วไป') +
      '<div class="notice ' + (standalone ? 'info' : '') + '" role="status"><div class="tx"><b>' + (standalone ? 'ติดตั้งแล้ว' : 'ยังไม่ได้ติดตั้ง') + '</b>' + (offline ? 'พร้อมใช้งานออฟไลน์' : 'ยังไม่พร้อมออฟไลน์ (เปิดหน้านี้ตอนมีอินเทอร์เน็ตอีกครั้ง)') + '</div>' + (deferredPrompt && !standalone ? '<button class="btn" data-act="install">ติดตั้งเลย</button>' : '') + '</div>' +
      '<div class="segp" role="group" aria-label="ระบบของมือถือ"><button type="button" data-act="installTab" data-v="android" aria-pressed="' + (ui.installTab === 'android') + '">Android</button><button type="button" data-act="installTab" data-v="ios" aria-pressed="' + (ui.installTab === 'ios') + '">iPhone</button></div>' +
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
    return { name: seg === 'item' || seg === 'edit' || seg === 'add' || seg === 'review' || seg === 'calendar' || seg === 'report' || seg === 'settings' || seg === 'install' ? seg : 'home', id };
  }
  let curRoute = parseRoute();
  // ---------- ประวัติการนำทาง ----------
  // เป้าหมาย: กด Back ของมือถือ (หรือปัดย้อนกลับ) จากหน้าแรกของแอปแล้วออกกลับห้องแชตไลน์ทันที ไม่ต้องไล่ย้อนทุกแท็บที่เคยแตะ
  //  - เปลี่ยนแท็บล่าง/หลังนำเข้า/หลังล้างข้อมูล = "แทนที่" หน้าเดิม ไม่ต่อประวัติ
  //  - ปุ่มกลับ/ยกเลิก/หลังบันทึก = ย้อนประวัติจริงถ้าก่อนหน้าเป็นหน้าในแอป ไม่งั้นแทนที่ด้วยหน้าปลายทาง (ไม่ต่อประวัติซ้ำ)
  // navDepth = จำนวนหน้าในแอปที่อยู่ก่อนหน้านี้ในประวัติ (เก็บใน history.state จึงรอดตอนรีเฟรช)
  let navDepth = 0, navReplacing = false;
  { const st = history.state; if (st && typeof st.d === 'number') navDepth = st.d; else { try { history.replaceState({ d: 0 }, ''); } catch (e) { /* ignore */ } } }
  const curHash = () => location.hash || '#/';
  function go(hash, replace) {
    if (curHash() === hash) { render(); return; }
    if (replace) { navReplacing = true; location.replace(location.pathname + location.search + hash); } else location.hash = hash;
  }
  function goBackOr(hash) { if (navDepth > 0) history.back(); else go(hash, true); }
  function render() {
    const r = curRoute = parseRoute();
    let html, nav = null, bar = '';
    switch (r.name) {
      case 'calendar': html = viewCalendar(); nav = 'calendar'; break;
      case 'report': html = viewReport(); nav = 'report'; break;
      case 'settings': html = viewSettings(); nav = 'settings'; break;
      case 'install': html = viewInstall(); break;
      case 'item': html = viewItem(r.id); break;
      case 'review': html = viewReview(); break;
      case 'add': case 'edit': html = viewForm(r.name === 'edit' ? r.id : null); bar = '<div class="savebar"><a class="btn" href="' + (r.name === 'edit' ? '#/item/' + esc(r.id) : '#/') + '" data-act="formCancel" data-fallback="' + (r.name === 'edit' ? '#/item/' + esc(r.id) : '#/') + '">ยกเลิก</a><button type="button" class="btn primary" data-act="formSave">บันทึกบริการ</button></div>'; break;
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
    // แท่งเมนูลอยทับเนื้อหา: บอก CSS ให้เว้นที่ด้านล่าง และยก toast ขึ้นพ้นแท่งเมนู/แถบบันทึก
    $('app').classList.toggle('dock', !bar && !!nav);
    document.body.classList.toggle('has-dock', !bar && !!nav);
    document.body.classList.toggle('has-bar', !!bar);
    if (keepId && $(keepId)) { try { $(keepId).focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    lastToday = today();
  }
  // เปลี่ยนธีม (กดเลือกเอง หรือเครื่องสลับโหมดตอนเปิดแอปค้างอยู่) → ใช้ชุดสีหมวดหมู่ให้ตรงแล้ววาดใหม่
  window.addEventListener('themechange', () => { CAT = isDark() ? CAT_DARK : CAT_LIGHT; TINT = isDark() ? TINT_DARK : TINT_LIGHT; if (typeof render === 'function' && document.getElementById('view')) render(); });
  window.addEventListener('hashchange', () => {
    { const st = history.state; // ย้อน/ไปข้างหน้าในประวัติ = มี state เดิม ; หน้าใหม่ = ยังไม่มี state
      if (st && typeof st.d === 'number') navDepth = st.d;
      else { if (!navReplacing) navDepth++; try { history.replaceState({ d: navDepth }, ''); } catch (e) { /* ignore */ } }
      navReplacing = false; }
    const prev = curRoute, next = parseRoute();
    if (next.name === 'review' && prev.name !== 'review') ui.rq = null;
    if (next.name !== 'add' && next.name !== 'edit') { ui.draft = null; }
    if (next.name === 'calendar' && prev.name !== 'calendar') { ui.calMonth = null; ui.calSel = undefined; }
    if (next.name === 'report' && prev.name !== 'report' && prev.name !== 'item' && !ui.repJump) { ui.rep = { mode: 'month', ym: null, y: null }; }
    ui.repJump = false;
    // จำว่าเปิดหน้ารายละเอียดมาจากไหน เพื่อกลับไปที่เดิมหลังตอบ "ใช้ต่อ/จะยกเลิก"
    if (next.name === 'item' && ['home', 'calendar', 'report'].indexOf(prev.name) >= 0) ui.itemFrom = prev.name === 'home' ? '#/' : '#/' + prev.name;
    closeOverlay(); render(); $('view').scrollTop = 0; $('view').focus({ preventScroll: true });
    if (ui.budgetAlert) showBudgetAlert();
    maybePayPrompt();
  });

  // ---------- แนะนำการใช้งาน (tour) ----------
  // เปิดอัตโนมัติครั้งเดียวตอนเปิดแอปครั้งแรก (จำด้วยคีย์ swtour-v1 ซึ่งไม่ขึ้นต้น subscription-watcher/swline- จึงไม่ถูก "ล้างข้อมูล" ลบ) ; เปิดซ้ำได้จากหน้าตั้งค่า
  // ภาพประกอบเป็นตัวอย่างสมมติ ไม่ดึงข้อมูลผู้ใช้ และใช้สีคงที่ (การ์ดขาวบนพื้นมืด) ให้อ่านชัดทั้งธีมสว่าง/มืด
  const TOUR_KEY = 'swlt-v1';
  const TOUR_SLIDES = [
    { t: 'สวัสดีครับ ลุงเตือนเอง', d: 'ถึงลุงจะอายุเยอะแล้ว แต่ความจำยังดีนะ ลุงจะคอยเตือนว่าอะไรกำลังจะหักเงิน ให้ใช้จ่ายอย่างมีระบบ', art: '<img class="tr-lung" src="icons/lung-card.svg" alt="">' },
    { t: 'รู้ก่อนโดนหักเงิน', d: 'จดไว้แป๊บเดียว แอปจะบอกว่าอะไรกำลังจะหักเงิน และอีกกี่วัน',
      art: '<div class="tr-row"><div class="tr-up" style="background:#E6F0FD;color:#1A5FB4"><span class="tr-bd now">พรุ่งนี้</span><span class="tr-ic">' + icon('c_entertainment') + '</span><span class="tr-nm">ดูหนังออนไลน์</span><span class="tr-am">฿419</span></div>' +
        '<div class="tr-up" style="background:#FFEDE3;color:#B4430B"><span class="tr-bd">อีก 5 วัน</span><span class="tr-ic">' + icon('c_music') + '</span><span class="tr-nm">ฟังเพลง</span><span class="tr-am">฿129</span></div></div>' +
        '<span class="tr-ring" style="right:14px;top:6px">' + icon('bell') + '</span>' },
    { t: 'จดง่าย แค่ไม่กี่วินาที', d: 'กด + เลือกบริการยอดนิยม ใส่ราคากับวันหัก เสร็จเลย จะผ่อนเป็นงวดหรือตั้งวันสิ้นสุดก็ได้',
      art: '<div class="tr-card"><div class="tr-chips"><span class="on">ดูหนัง</span><span>ฟังเพลง</span><span>เก็บไฟล์</span></div><div class="tr-field"><small>ราคา</small><b>฿199</b></div><div class="tr-field"><small>วันหักเงิน</small><b>สิ้นเดือน (ทุกเดือน)</b></div></div>' +
        '<span class="tr-fab">' + icon('plus') + '</span>' },
    { t: 'ดูเลยว่าเดือนนี้เสียเท่าไร', d: 'รวมยอดให้เสร็จ แยกตามหมวด และเทียบกับงบที่ตั้งไว้',
      art: '<div class="tr-card tr-hero"><small>เดือนนี้ต้องจ่าย</small><b class="big">฿1,248</b><small class="ok">เหลือ ฿752 จากงบ ฿2,000</small><div class="tr-stack"><i style="flex:5;background:#257de0"></i><i style="flex:3;background:#f47230"></i><i style="flex:2;background:#00b894"></i></div><div class="tr-leg"><span><i style="background:#257de0"></i>บันเทิง</span><span><i style="background:#f47230"></i>เพลง</span><span><i style="background:#00b894"></i>คลาวด์</span></div></div>' },
    { t: 'เตือนถึงมือถือ', d: 'ส่งเข้าปฏิทินมือถือ แล้วปฏิทินจะเตือนก่อนวันหักเงินให้ แม้ไม่ได้เปิดแอป',
      art: '<div class="tr-card"><div class="tr-week"><span>อา</span><span>จ</span><span>อ</span><span>พ</span><span>พฤ</span><span>ศ</span><span>ส</span><em>12</em><em>13</em><em class="mk">14</em><em>15</em><em class="hit">16</em><em>17</em><em>18</em></div><div class="tr-alarm">' + icon('bell', 's') + '<span>เตือนล่วงหน้า · หัก ฿419 วันที่ 16</span></div></div>' },
    { t: 'ยกเลิกก่อนโดนหักอีก', d: 'ติดป้าย “จะยกเลิก” แล้วดูว่าประหยัดได้ปีละเท่าไร ข้อมูลอยู่ในเครื่องคุณ ไม่ต้องสมัครบัญชี',
      art: '<div class="tr-card"><div class="tr-line"><span>ดูหนังออนไลน์</span><b class="keep">ใช้อยู่</b></div><div class="tr-line"><span>ฟังเพลง</span><b class="cancel">จะยกเลิก</b></div><div class="tr-save">ประหยัดได้ ≈ ฿1,548/ปี</div></div><span class="tr-ring" style="left:10px;bottom:4px">' + icon('shield') + '</span>' }
  ];
  let tourEl = null, tourI = 0, tourFocus = null, tourX = null;
  function tourBody() {
    const s = TOUR_SLIDES[tourI], last = tourI === TOUR_SLIDES.length - 1;
    return '<button type="button" class="tr-x" data-act="tourClose" aria-label="ปิดแนะนำการใช้งาน">' + icon('x') + '</button>' +
      '<div class="tr-main"><div class="tr-art" aria-hidden="true">' + s.art + '</div><div class="tr-tx" aria-live="polite"><h2 id="trT">' + esc(s.t) + '</h2><p>' + esc(s.d) + '</p><span class="sr">ขั้นที่ ' + (tourI + 1) + ' จาก ' + TOUR_SLIDES.length + '</span></div></div>' +
      '<div class="tr-dots" aria-hidden="true">' + TOUR_SLIDES.map((_, i) => '<i' + (i === tourI ? ' class="on"' : '') + '></i>').join('') + '</div>' +
      '<div class="tr-btns"><button type="button" class="tr-back" data-act="tourPrev"' + (tourI ? '' : ' hidden') + '>ย้อนกลับ</button><button type="button" class="tr-next" data-act="' + (last ? 'tourClose' : 'tourNext') + '">' + (last ? 'เริ่มใช้งาน' : 'ต่อไป') + '</button></div>';
  }
  function tourPaint(focusNext) {
    tourEl.innerHTML = tourBody();
    if (focusNext) { const b = tourEl.querySelector('.tr-next'); if (b) b.focus({ preventScroll: true }); }
  }
  function openTour() {
    if (tourEl) return;
    closeOverlay(); tourFocus = document.activeElement; tourI = 0;
    tourEl = document.createElement('div'); tourEl.className = 'tour'; tourEl.setAttribute('role', 'dialog'); tourEl.setAttribute('aria-modal', 'true'); tourEl.setAttribute('aria-labelledby', 'trT');
    document.body.appendChild(tourEl); document.body.classList.add('tour-open'); tourPaint(true);
    try { if (storage) storage.setItem(TOUR_KEY, '1'); } catch (e) { /* ignore */ }
  }
  function closeTour() {
    if (!tourEl) return;
    tourEl.remove(); tourEl = null; document.body.classList.remove('tour-open');
    if (tourFocus && tourFocus.focus && document.contains(tourFocus)) { try { tourFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    maybePayPrompt();
  }
  function tourStep(d) {
    const n = Math.max(0, Math.min(TOUR_SLIDES.length - 1, tourI + d)); if (n === tourI || !tourEl) return;
    tourI = n; tourEl.classList.remove('fwd', 'bwd'); void tourEl.offsetWidth; tourEl.classList.add(d > 0 ? 'fwd' : 'bwd'); tourPaint(false);
    const b = tourEl.querySelector('.tr-next'); if (b) b.focus({ preventScroll: true });
  }
  document.addEventListener('keydown', e => {
    if (!tourEl) return;
    if (e.key === 'Escape') { e.preventDefault(); closeTour(); }
    else if (e.key === 'ArrowRight') tourStep(1);
    else if (e.key === 'ArrowLeft') tourStep(-1);
    else if (e.key === 'Tab') { // ล็อกโฟกัสไว้ในหน้าแนะนำ
      const f = [].slice.call(tourEl.querySelectorAll('button:not([hidden])')); if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  document.addEventListener('touchstart', e => { tourX = tourEl && e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  document.addEventListener('touchend', e => { if (tourX == null || !tourEl) return; const dx = e.changedTouches[0].clientX - tourX; tourX = null; if (Math.abs(dx) > 50) tourStep(dx < 0 ? 1 : -1); }, { passive: true });

  // ---------- ยืนยันการจ่าย (ถึงกำหนด → เด้งถาม "จ่ายแล้วหรือยัง") ----------
  // เด้งตอนเปิดแอป (วันละครั้งต่อการเปิด) ไม่ใช่แจ้งเตือนของระบบ: เว็บแอปที่ปิดอยู่เด้งเองไม่ได้ถ้าไม่มีเซิร์ฟเวอร์ ; ตอนปิดแอปให้ใช้ปฏิทินมือถือ (.ics)
  const PAY_MASCOT = '<img class="paymas" src="icons/icon-192.png" alt="" width="52" height="52">'; // PAY_MASCOT: build-line.js สลับเป็นรูปลุงเตือน
  const payRows = () => state.readOnly ? [] : L.payAlerts(state.items, today());
  // หัวข้อ: ถ้ามีทั้งถึงกำหนดและใกล้ถึงกำหนดให้บอกทั้งคู่
  const payHead = rows => { const near = rows.filter(r => r.late < 0).length; return near === 0 ? 'ถึงกำหนดจ่าย' : near === rows.length ? 'ใกล้ถึงกำหนดจ่าย' : 'ถึงกำหนดและใกล้ถึงกำหนดจ่าย'; };
  const payMini = x => { const st = x.nxt && !x.cancelledAt && !x.ended ? L.payStatus(x, x.nxt, today()) : 'na'; return st === 'paid' ? '<span class="pill keep">จ่ายแล้ว</span>' : st === 'due' || st === 'upcoming' ? '<span class="pill unpaid">ยังไม่จ่าย</span>' : ''; };
  function payRow(r) {
    const x = r.item;
    return '<div class="srow">' + catTile(x.category, true) + '<a class="main" href="#/item/' + esc(x.id) + '"><span class="name">' + esc(x.name) + '</span><span class="xs mute">' + money(x.amount) + '</span>' + (r.late < 0 ? '<span class="pills"><span class="pill unpaid">ยังไม่จ่าย · ' + (r.late === -1 ? 'พรุ่งนี้' : 'อีก ' + (-r.late) + ' วัน') + '</span></span>' : payPill('due', r.date, today())) + '</a>' + payBtn(x, r.date, r.late < 0 ? 'upcoming' : 'due') + '</div>';
  }
  // การ์ดบนหน้าแรก (ซ่อนเมื่อไม่มีรายการค้าง)
  function payCard() {
    const rows = payRows(); if (!rows.length) return '';
    const tot = rows.reduce((s, r) => s + r.item.amount, 0);
    return '<section class="savecard" aria-labelledby="payT"><div class="sechd"><h2 id="payT">' + payHead(rows) + ' ' + rows.length + ' รายการ</h2><span class="sm mute num" style="font-weight:600">' + money(tot, 0) + '</span></div>' +
      '<p class="xs mute">แตะ “จ่ายเงิน” เมื่อจ่ายเรียบร้อย แอปจะจำไว้ว่ารอบนี้จ่ายแล้ว</p>' + rows.slice(0, 6).map(payRow).join('') +
      (rows.length > 6 ? '<p class="xs mute">และอีก ' + (rows.length - 6) + ' รายการ</p>' : '') +
      (rows.length > 1 ? '<button type="button" class="btn tint block" data-act="payAll">จ่ายเงินทั้งหมด (' + rows.length + ')</button>' : '') + '</section>';
  }
  // ป้ายสถานะการจ่ายของรอบ (ใช้ทั้งปฏิทินและหน้ารายละเอียด) — ไม่พึ่งสีอย่างเดียว: มีข้อความกำกับเสมอ
  function payPill(st, d, t) {
    if (st === 'paid') return '<span class="pills"><span class="pill keep">จ่ายแล้ว</span></span>';
    if (st === 'due') { const late = L.daysBetween(d, t); return '<span class="pills"><span class="pill unpaid">ยังไม่จ่าย' + (late > 0 ? ' · เลย ' + late + ' วัน' : ' · วันนี้') + '</span></span>'; }
    if (st === 'upcoming') return '<span class="pills"><span class="pill unpaid">ยังไม่ถึงกำหนด</span></span>';
    if (st === 'unrecorded') return '<span class="pills"><span class="pill">ก่อนเริ่มบันทึก</span></span>';
    return '';
  }
  function payBtn(it, d, st) {
    if (st === 'na' || state.readOnly) return '';
    const on = st === 'paid';
    return '<button type="button" class="savebtn pbtn' + (on ? '' : ' off') + '" data-act="' + (on ? 'payUntick' : 'payTick') + '" data-id="' + esc(it.id) + '" data-d="' + esc(d) + '" aria-pressed="' + on + '" aria-label="' + esc((on ? 'จ่ายแล้ว แตะเพื่อยกเลิก: ' : 'ติ๊กว่าจ่ายแล้ว: ') + it.name + ' ' + shortDate(d)) + '">' + (on ? icon('check', 's') + 'จ่ายแล้ว' : '<span class="ck" aria-hidden="true"></span>' + (st === 'upcoming' ? 'จ่ายล่วงหน้า' : 'จ่ายเงิน')) + '</button>';
  }
  // การ์ดในหน้ารายละเอียด: ประวัติการจ่ายรายรอบ (6 รอบล่าสุด + รอบถัดไป) แตะสลับจ่ายแล้ว/ยังไม่จ่าย (ไว้แก้กรณีกดผิดหรือย้อนบันทึก)
  function payItemCard(it) {
    const t = today(); if (it.cancelledAt || it.cycle === 'day') return '';
    const past = L.occurrencesInRange(it.date, it.cycle, L.addDays(t, -730), t, it.endDate).slice(-6).reverse();
    const nx = L.nextCharge(it.date, it.cycle, L.addDays(t, 1), it.endDate);
    const rounds = (nx ? [nx] : []).concat(past); if (!rounds.length) return '';
    const st = d => L.payStatus(it, d, t);
    return '<section class="card" aria-labelledby="pyT" style="display:flex;flex-direction:column;gap:2px"><h2 id="pyT">ประวัติการจ่าย</h2>' + rounds.map(d =>
      '<div class="item prow" style="min-height:60px"><div class="main" style="flex:1;min-width:0"><span class="name" style="font-size:15px;line-height:22px">' + esc(shortDate(d) + ' ' + (L.parseISO(d).y + 543)) + ' · ' + money(it.amount) + '</span>' + payPill(st(d), d, t) + '</div>' + payBtn(it, d, st(d)) + '</div>').join('') +
      '<p class="xs mute">ดูรวมทุกรายการของแต่ละเดือนได้ที่แท็บ “ปฏิทิน”</p></section>';
  }
  function payDialog() {
    const rows = payRows(); if (!rows.length) { closeOverlay(); return; }
    const lf = lastFocus, tot = rows.reduce((s, r) => s + r.item.amount, 0), late = rows.some(r => r.late > 0);
    openOverlay('<div class="row" style="gap:12px;align-items:center">' + PAY_MASCOT + '<div style="min-width:0"><h2 id="dlgT">' + (late ? 'ถึงกำหนดและเลยกำหนดจ่าย ' : rows.some(r => r.late === 0) ? 'วันนี้ถึงกำหนดจ่าย ' : payHead(rows) + ' ') + rows.length + ' รายการ</h2><p class="xs mute">รวม ' + money(tot) + ' · แตะ “จ่ายเงิน” เมื่อจ่ายเรียบร้อย</p></div></div>' +
      '<div class="paylist">' + rows.slice(0, 6).map(payRow).join('') + '</div>' + (rows.length > 6 ? '<p class="xs mute">และอีก ' + (rows.length - 6) + ' รายการ ดูต่อในหน้าแรก</p>' : '') +
      (rows.length > 1 ? '<button type="button" class="btn primary block" data-act="payAll">จ่ายเงินทั้งหมด</button>' : '') + '<button type="button" class="btn ghost block" data-act="close">ไว้ก่อน</button>');
    lastFocus = lf;
  }
  function maybePayPrompt() {
    if (tourEl || state.readOnly || $('overlay').firstChild || curRoute.name === 'add' || curRoute.name === 'edit') return; // ไม่แทรกตอนกรอกฟอร์ม/มีหน้าต่างอื่นอยู่/กำลังดูหน้าแนะนำ
    const t = today(); if (ui.payAsked === t || !payRows().length) return;
    ui.payAsked = t; payDialog();
  }
  function payMark(id, date, on) {
    if (state.readOnly || !findItem(id)) return false;
    clearUndo(); state.items = state.items.map(i => i.id === id ? L.setPaid(i, date, on) : i); persist(); return true;
  }
  function afterPay() { if ($('overlay').querySelector('.paylist')) payDialog(); render(); }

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
    if (window.SWLINE && await window.SWLINE.backup()) return; // ไลน์: คัดลอกข้อความแทนดาวน์โหลดไฟล์
    if (await saveFile('subscriptions-backup-' + today() + '.json', L.buildBackup(state), 'application/json')) {
      state.lastBackupAt = today(); persist(); render(); toast('สำรองข้อมูลแล้ว เก็บไฟล์ไว้ในที่ปลอดภัย');
    }
  }
  let importPending = null, importPendingBudget = null, undoBudget = null;
  function handleImportText(text) {
    const r = L.parseBackup(text);
    if (!r.ok) { openOverlay('<h2 id="dlgT">นำเข้าไม่ได้</h2><p class="sm mute">ข้อมูลเดิมไม่ถูกแตะต้อง</p><ul class="sm" style="margin:0;padding-left:18px">' + r.errors.map(e => '<li>' + esc(e) + '</li>').join('') + '</ul><button class="btn primary block" data-act="close">ปิด</button>', {}, true); return; }
    if (state.readOnly) { toast('อยู่ในโหมดอ่านอย่างเดียว นำเข้าไม่ได้'); return; }
    importPending = r.items; importPendingBudget = r.budget;
    openOverlay('<h2 id="dlgT">นำเข้าข้อมูลสำรอง</h2><p class="sm mute">ไฟล์ถูกต้อง มี ' + r.items.length + ' รายการ ตอนนี้ในเครื่องมี ' + state.items.length + ' รายการ</p><p class="sm mute">“รวม” เพิ่มต่อจากของเดิมโดยไม่ทับ · “แทนที่” แทนรายการเดิมทั้งหมด (เลิกทำได้ทันทีหลังนำเข้า)</p>' +
      '<button class="btn primary block" data-act="impMerge">รวมเข้ากับรายการเดิม</button><button class="btn bad block" data-act="impReplace">แทนที่ทั้งหมด</button><button class="btn ghost block" data-act="close">ยกเลิก</button>', {
      impMerge: () => doImport('merge'), impReplace: () => doImport('replace')
    }, true);
  }
  function doImport(choice) {
    const items = importPending, fileBudget = importPendingBudget; importPending = null; importPendingBudget = null; closeOverlay(); if (!items) return;
    undoSnapshot = state.items.slice(); undoBudget = state.budget; let msg;
    // งบ: แทนที่ = ใช้งบในไฟล์ (ถ้าไฟล์ไม่มีงบ ก็คงงบเดิมไว้) ; รวม = คงงบเดิม ใช้งบในไฟล์เฉพาะเมื่อเครื่องนี้ยังไม่ตั้ง
    if (choice === 'replace') { state.items = items; if (fileBudget) state.budget = fileBudget; msg = 'แทนที่ด้วย ' + items.length + ' รายการจากไฟล์แล้ว'; }
    else { const m = L.mergeItems(state.items, items); state.items = m.items; if (!state.budget && fileBudget) state.budget = fileBudget; msg = 'รวมแล้ว: เพิ่ม ' + m.added + ' รายการ, ข้าม ' + m.skipped + ' รายการที่มีอยู่แล้ว'; }
    state.items = L.stampPayFrom(state.items, today()).items; // ไฟล์สำรองเก่าไม่มีวันเริ่มนับยืนยันการจ่าย → เริ่มนับจากวันนี้ ไม่ให้ค้างย้อนหลัง
    persist(); notices = notices.filter(n => n.type !== 'import-done'); notices.push({ id: 'imp', type: 'import-done', msg });
    if (location.hash !== '#/' && location.hash !== '') go('#/', true); else render();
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
    tourOpen: () => openTour(), tourClose: () => closeTour(), tourNext: () => tourStep(1), tourPrev: () => tourStep(-1),
    payTick: el => { const it = findItem(el.dataset.id); if (payMark(el.dataset.id, el.dataset.d, true)) { toast('จ่ายแล้ว: ' + it.name); afterPay(); } },
    payUntick: el => { if (payMark(el.dataset.id, el.dataset.d, false)) { toast('ยกเลิกการติ๊กแล้ว'); afterPay(); } },
    payAll: () => {
      const rows = payRows(); if (!rows.length) return;
      clearUndo(); rows.forEach(r => { state.items = state.items.map(i => i.id === r.item.id ? L.setPaid(i, r.date, true) : i); });
      persist(); toast('บันทึกว่าจ่ายแล้ว ' + rows.length + ' รายการ'); afterPay();
    },
    scrim: (el, ev) => { if (ev.target === el) closeOverlay(); },
    ok: () => { if (overlayActs.ok) overlayActs.ok(); },
    impMerge: () => overlayActs.impMerge && overlayActs.impMerge(),
    impReplace: () => overlayActs.impReplace && overlayActs.impReplace(),
    filter: el => { ui.filter = el.dataset.v; render(); },
    arch: () => { ui.arch = !ui.arch; render(); },
    openSort: () => {
      const o = [['date', 'วันหักใกล้สุดก่อน'], ['cost', 'ค่าใช้จ่ายต่อเดือนมากสุดก่อน'], ['status', 'สถานะ (จะยกเลิกก่อน)']];
      openOverlay('<h2 id="dlgT">เรียงลำดับ</h2><div role="radiogroup" aria-labelledby="dlgT" style="display:flex;flex-direction:column;gap:8px">' + o.map(([k, l]) => '<button type="button" class="opt-row" role="radio" aria-checked="' + (ui.sort === k) + '" data-act="setSort" data-v="' + k + '"><span>' + l + '</span>' + (ui.sort === k ? icon('check', 's') : '') + '</button>').join('') + '</div><button class="btn ghost block" data-act="close">ปิด</button>');
    },
    setSort: el => { ui.sort = el.dataset.v; closeOverlay(); render(); },
    calPrev: () => calMove(-1), calNext: () => calMove(1),
    calPick: el => { ui.calSel = el.dataset.d; render(); },
    calPay: el => { ui.calPay = el.dataset.v; if (ui.calPay !== 'all') ui.calSel = null; render(); }, // กรองตามสถานะ = ดูทั้งเดือน
    calToggle: () => { ui.calSel = ui.calSel ? null : today(); render(); },
    calPicker: () => openMonthPicker(Number((ui.calMonth || today().slice(0, 7)).slice(0, 4))),
    pickYear: el => openMonthPicker(ui.pickYear + Number(el.dataset.d)),
    calGoMonth: el => { ui.calMonth = el.dataset.ym; ui.calSel = ui.calMonth === today().slice(0, 7) ? today() : null; closeOverlay(); render(); },
    catDetail: el => {
      const R = ui.repRange; if (!R) return; const key = el.dataset.v || null;
      const rows = state.items.filter(x => !x.cancelledAt && (x.category || null) === key).map(x => ({ x, n: L.occurrencesInRange(x.date, x.cycle, R.from, R.to, x.endDate).length })).filter(r => r.n > 0).sort((a, b) => b.x.amount * b.n - a.x.amount * a.n);
      const tot = rows.reduce((s, r) => s + r.x.amount * r.n, 0), cnt = rows.reduce((s, r) => s + r.n, 0);
      const list = rows.map(r => '<a class="item" href="#/item/' + esc(r.x.id) + '"><div class="row" style="min-width:0"><span class="sh">' + shape(r.x.status) + '</span><div class="main"><span class="name">' + esc(r.x.name) + '</span><span class="when">' + STATUS_SHORT[r.x.status] + ' · ' + money(r.x.amount) + ' × ' + r.n + ' ครั้ง</span></div></div><span class="num">' + money(r.x.amount * r.n) + '</span></a>').join('');
      openOverlay('<div class="row" style="gap:10px">' + catTile(key, false) + '<div style="min-width:0"><h2 id="dlgT">' + esc(catName(key)) + '</h2><p class="xs mute">' + esc(R.where) + ' · รวม ' + money(tot, 0) + ' · ' + cnt + ' ครั้ง</p></div></div>' +
        '<div class="list" style="margin:4px 0">' + list + '</div><button class="btn ghost block" data-act="close">ปิด</button>');
    },
    chanPick: el => { if (!ui.draft) return; const v = el.dataset.v; ui.draft.channel = (ui.draft.channel || '').trim() === v ? '' : v; render(); },
    wipeAsk: () => {
      const n = state.items.length + state.quarantine.length, b = L.backupStatus(state, today());
      openOverlay('<h2 id="dlgT">ล้างข้อมูลทั้งหมดในเครื่องนี้?</h2><p class="sm mute">จะลบ' + (n ? ' ' + n + ' รายการ' : 'ข้อมูล') + (state.budget ? ' งบรายเดือน' : '') + ' และสำเนาข้อมูลเก่าที่แอปเก็บไว้ ออกจากเครื่องนี้ ' + (state.lastBackupAt ? 'สำรองล่าสุด ' + esc(L.fmtThai(state.lastBackupAt)) + (b.due ? ' (นานแล้ว)' : '') : 'ยังไม่เคยสำรอง') + '</p>' +
        '<p class="sm" style="color:var(--bad-fg);font-weight:600">ถ้าไม่มีไฟล์สำรอง จะกู้คืนไม่ได้ (เลิกทำได้เฉพาะทันทีหลังล้าง และหายไปเมื่อรีเฟรชหน้า)</p>' +
        '<button class="btn tint block" data-act="wipeBackup">สำรองข้อมูลก่อน</button>' +
        '<div class="grid2" style="margin-top:2px"><button class="btn" data-act="close">ยกเลิก</button><button class="btn danger" data-act="wipeGo">ล้างทั้งหมด</button></div>', {}, true);
    },
    wipeBackup: () => { doBackup(); },
    wipeGo: () => {
      closeOverlay(); clearUndo();
      const snap = {};
      try { if (storage) { const keys = []; for (let i = 0; i < storage.length; i++) { const k = storage.key(i); if (k && k.indexOf('swline-') === 0 && k !== 'swline-theme') keys.push(k); } keys.forEach(k => { snap[k] = storage.getItem(k); storage.removeItem(k); }); } } catch (e) { toast('ล้างไม่สำเร็จ ลองใหม่อีกครั้ง'); render(); return; }
      state = L.loadState({ getItem: () => null, setItem: () => { } }, today()).state; // เริ่มใหม่จากค่าว่างโดยไม่เขียนอะไรลงเครื่อง
      wipeSnapshot = Object.keys(snap).length ? snap : null; ui.draft = null; ui.filter = 'all';
      notices = notices.filter(n => n.type !== 'wipe-done'); notices.push({ id: 'wipe', type: 'wipe-done' });
      toast('ล้างข้อมูลทั้งหมดแล้ว'); go('#/', true);
      render();
    },
    undoWipe: () => {
      if (!wipeSnapshot || !storage) return;
      try { Object.keys(wipeSnapshot).forEach(k => { if (wipeSnapshot[k] != null) storage.setItem(k, wipeSnapshot[k]); }); } catch (e) { toast('เลิกทำไม่สำเร็จ'); return; }
      const r = L.loadState(storage, today()); state = r.state; wipeSnapshot = null; notices = notices.filter(n => n.type !== 'wipe-done'); toast('กู้ข้อมูลคืนแล้ว'); render();
    },
    themeSet: el => { if (window.SWTheme) window.SWTheme.set(el.dataset.v); render(); },
    repMode: el => { ui.rep.mode = el.dataset.v; render(); },
    repSvcAll: () => { ui.repAll = !ui.repAll; render(); },
    repCatToggle: () => { ui.repCatOpen = !ui.repCatOpen; render(); },
    homeCat: el => { const k = el.dataset.v; ui.homeOpen[k] = !ui.homeOpen[k]; render(); },
    // จากหน้ารายละเอียด ไปหน้าแก้ไขแบบเปิด "ตัวเลือกเพิ่มเติม" ไว้แล้ว (ช่องเริ่มใช้อยู่ในนั้น)
    editStarted: () => { const id = curRoute.id; ui.draft = newDraft(id); ui.more = true; location.hash = '#/edit/' + id; },
    repPrev: () => repMove(-1), repNext: () => repMove(1),
    repNow: () => { ui.rep.ym = null; ui.rep.y = null; render(); },
    budgetView: el => { ui.rep = { mode: 'month', ym: el.dataset.ym, y: null }; ui.repJump = true; closeOverlay(); if (location.hash === '#/report') { ui.repJump = false; render(); } else location.hash = '#/report'; },
    budgetEdit: () => { if (state.readOnly) { toast('อยู่ในโหมดอ่านอย่างเดียว ตั้งงบไม่ได้'); return; } budgetDialog(); },
    budgetSave: () => {
      const v = $('budN').value.replace(/[,\s฿]/g, ''), n = L.validBudget(v), err = $('budErr');
      if (n == null) { err.textContent = 'ใส่ตัวเลขมากกว่า 0 (บาท) เช่น 1500'; err.hidden = false; return; }
      clearUndo(); state.budget = n; persist(); closeOverlay(); toast('ตั้งงบรายเดือน ' + money(n, 0) + ' แล้ว'); render();
    },
    budgetClear: () => { clearUndo(); state.budget = null; persist(); closeOverlay(); toast('ล้างงบแล้ว'); render(); },
    catOpen: () => {
      const cur = ui.draft ? ui.draft.category : null;
      const opt = (k) => '<button type="button" class="catopt" role="radio" aria-checked="' + ((cur || '') === k) + '" data-act="catPick" data-v="' + k + '">' + catTile(k || null, true) + '<span>' + esc(catName(k || null)) + '</span></button>';
      openOverlay('<h2 id="dlgT">เลือกหมวดหมู่</h2><div role="radiogroup" aria-labelledby="dlgT" class="catgrid">' + L.CATEGORY_KEYS.map(opt).join('') + opt('') + '</div><button class="btn ghost block" data-act="close">ปิด</button>');
    },
    catPick: el => { if (!ui.draft) return; ui.draft.category = el.dataset.v || null; ui.draft.catAuto = false; closeOverlay(); render(); },
    svcPick: el => { const d = ui.draft; if (!d) return; d.name = el.dataset.v; if (!d.category || d.catAuto) { d.category = el.dataset.c || null; d.catAuto = true; } render(); const a = $('f-amount'); if (a && !a.value) a.focus(); },
    formStatus: el => { ui.draft.status = el.dataset.v; render(); },
    formSaveOn: () => { const d = ui.draft; d.saveOn = !d.saveOn; if (d.saveOn && !Number(d.saveMonths)) d.saveMonths = saveDefault(d); render(); const s = $('f-saveMonths'); if (s) s.focus(); },
    // ติ๊ก/ยกเลิกติ๊ก "เก็บแล้ว" ของเดือนหนึ่ง (จากหน้าแรกหรือหน้ารายละเอียด)
    saveTick: el => {
      if (state.readOnly) { toast('อยู่ในโหมดอ่านอย่างเดียว บันทึกไม่ได้'); return; }
      const it = findItem(el.dataset.id), ym = el.dataset.ym; if (!it || !/^\d{4}-\d{2}$/.test(ym)) return;
      const s = new Set(it.savedMonths || []), on = !s.has(ym);
      if (on) s.add(ym); else s.delete(ym);
      it.savedMonths = Array.from(s).sort().slice(-36);
      clearUndo(); persist(); render();
      toast(on ? 'เก็บเงิน ' + it.name + ' เดือน ' + ymShort(ym) + ' แล้ว' : 'ยกเลิกการติ๊กเดือน ' + ymShort(ym));
    },
    endMode: el => { ui.draft.endMode = el.dataset.v; render(); },
    priceRec: () => { ui.draft.priceRec = !ui.draft.priceRec; const p = $('priceNote'); if (p) p.innerHTML = priceNoteHtml(ui.draft); },
    formTrial: () => { const d = ui.draft; d.trial = !d.trial; if (!d.remindTouched) d.remind = defRemind(d.trial, d.cycle); render(); },
    remindTog: el => {
      const d = ui.draft; if (!d) return; const n = Number(el.dataset.v), i = d.remind.indexOf(n);
      if (i >= 0) { if (d.remind.length > 1) d.remind.splice(i, 1); } else if (d.remind.length < 5) d.remind.push(n);
      d.remind.sort((a, b) => b - a); d.remindTouched = true; render();
    },
    formMore: () => { ui.more = !ui.more; render(); },
    formSave: saveDraft,
    formCancel: el => { ui.draft = null; goBackOr(el.getAttribute('href')); },
    back: el => goBackOr(el.getAttribute('href')),
    tab: el => go(el.getAttribute('href'), true), // เปลี่ยนแท็บ = แทนที่หน้าเดิม ไม่ต่อประวัติ
    // ตอบแล้วออกจากหน้ารายละเอียดทันที กลับไปหน้าที่เปิดมา (รายการ/ปฏิทิน/สรุป ไม่ทราบ = รายการ)
    itemKeep: () => { const id = curRoute.id; if (review('keep', id)) { toast('บันทึกแล้วว่ายังใช้อยู่'); goBackOr(ui.itemFrom || '#/'); } },
    itemCancelMark: () => { const id = curRoute.id; if (review('cancel', id)) { toast('ทำเครื่องหมายว่าจะยกเลิกแล้ว'); goBackOr(ui.itemFrom || '#/'); } },
    itemDone: () => { const it = findItem(curRoute.id); if (!it) return; confirmDialog({ title: 'ยกเลิก ' + it.name + ' แล้วใช่ไหม?', body: 'จะย้ายออกจากยอดรวม ปฏิทิน และรายการทบทวน เก็บไว้ในหมวด “ยกเลิกแล้ว” และเปิดกลับมาได้ภายหลัง', ok: 'ใช่ ยกเลิกแล้ว', fn: () => { if (state.readOnly) return; clearUndo(); it.cancelledAt = today(); persist(); toast('ย้ายไปหมวดยกเลิกแล้ว'); goBackOr('#/'); } }); },
    reopen: () => { const it = findItem(curRoute.id); if (!it || state.readOnly) return; clearUndo(); it.cancelledAt = null; persist(); toast('เปิดใช้งานอีกครั้งแล้ว'); render(); },
    itemDelete: () => { const it = findItem(curRoute.id); if (!it) return; confirmDialog({ title: 'ลบ ' + it.name + ' ถาวร?', body: 'ลบแล้วกู้คืนไม่ได้ ถ้าไม่มีไฟล์สำรอง ถ้าแค่ยกเลิกบริการแล้ว ใช้ “ยกเลิกบริการแล้ว” แทนจะเก็บประวัติไว้', ok: 'ลบถาวร', okClass: 'danger', fn: () => { if (state.readOnly) return; clearUndo(); state.items = state.items.filter(i => i.id !== it.id); persist(); toast('ลบ ' + it.name + ' แล้ว'); goBackOr('#/'); } }); },
    rvKeep: () => rvAnswer('keep'), rvCancel: () => rvAnswer('cancel'), rvSkip: () => { ui.rq.skip++; ui.rq.i++; render(); },
    dismiss: el => { notices = notices.filter(n => n.id !== el.dataset.id); render(); },
    undoImport: () => { if (undoSnapshot) { state.items = undoSnapshot; undoSnapshot = null; state.budget = undoBudget; undoBudget = null; persist(); notices = notices.filter(n => n.type !== 'import-done'); toast('เลิกทำการนำเข้าแล้ว'); render(); } },
    dlQuarantine: () => download('subscriptions-unreadable-' + today() + '.json', JSON.stringify(state.quarantine, null, 2), 'application/json'),
    clearQuarantine: () => confirmDialog({ title: 'ลบรายการที่อ่านไม่ได้ถาวร?', body: 'แนะนำให้ดาวน์โหลดเก็บไว้ก่อน', ok: 'ลบทิ้ง', okClass: 'danger', fn: () => { clearUndo(); state.quarantine = []; persist(); render(); } }),
    backup: doBackup,
    importPick: () => { if (!(window.SWLINE && window.SWLINE.importPick())) $('file').click(); },
    ics: () => {
      if (!activeItems().length) { toast('ยังไม่มีรายการที่ยังใช้อยู่'); return; }
      saveFile('subscription-watcher.ics', L.buildICS(state.items, today()), 'text/calendar;charset=utf-8').then(ok => { if (!ok) return; state.icsSig = L.icsSignature(state.items); persist(); render(); toast('ส่งออกแล้ว เปิดไฟล์เพื่อเพิ่มลงปฏิทิน'); });
    },
    csv: () => { saveFile('subscriptions.csv', L.buildCSV(state.items, today()), 'text/csv;charset=utf-8').then(ok => ok && toast('ส่งออก CSV แล้ว')); },
    installTab: el => { ui.installTab = el.dataset.v; render(); },
    install: () => { if (!deferredPrompt) return; deferredPrompt.prompt(); deferredPrompt.userChoice.finally(() => { deferredPrompt = null; render(); }); }
  };
  function rvAnswer(status) { const q = ui.rq, id = q.ids.filter(i => findItem(i) && !findItem(i).cancelledAt)[q.i]; if (id && review(status, id)) { q[status]++; q.i++; render(); } }
  function repMove(delta) {
    const R = ui.rep, tm = today().slice(0, 7);
    { const step = R.mode === 'year' ? 12 : 1; const [y, m] = (R.ym || tm).split('-').map(Number); const t = y * 12 + (m - 1) + delta * step; R.ym = Math.floor(t / 12) + '-' + String((t % 12) + 1).padStart(2, '0'); }
    render();
  }
  function calMove(delta) {
    const [y, m] = (ui.calMonth || today().slice(0, 7)).split('-').map(Number);
    const t = y * 12 + (m - 1) + delta; ui.calMonth = Math.floor(t / 12) + '-' + String((t % 12) + 1).padStart(2, '0');
    ui.calSel = ui.calMonth === today().slice(0, 7) ? today() : null; render();
  }
  window.SWApp = { A, esc, icon, headBack, render, toast, openOverlay, closeOverlay, handleImportText,
    buildBackup: () => L.buildBackup(state), markBackedUp: () => { state.lastBackupAt = today(); persist(); render(); } };
  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]'); if (!el) return;
    const fn = A[el.dataset.act]; if (!fn) return;
    if (el.tagName === 'A') ev.preventDefault();
    fn(el, ev);
  });
  document.addEventListener('input', ev => { // เก็บค่าที่พิมพ์ลง draft โดยไม่ render ใหม่ (เคอร์เซอร์ไม่กระโดด)
    const t = ev.target; if (!ui.draft || !t.dataset || !t.dataset.f) return;
    ui.draft[t.dataset.f] = t.value;
    if (t.dataset.f === 'day' || t.dataset.f === 'date') ui.draft.dateAuto = false;
    if (t.dataset.f === 'endDate') { const h = $('endHint'); if (h) h.textContent = endHintText(ui.draft); }
    { const ih = $('instHint'); if (ih) ih.textContent = instHintText(ui.draft); if (t.dataset.f === 'amount') { const pn = $('priceNote'); if (pn) pn.innerHTML = priceNoteHtml(ui.draft); } }
    if (t.dataset.f === 'day') { const n = Number(t.value); ui.draft.date = n ? (L.anchorForDay(n, today()) || '') : ''; const h = $('dayHint'); if (h) h.textContent = dayHintText(ui.draft.date); }
    else if (t.dataset.f === 'cycle') { const dr = ui.draft; if (!dr.remindTouched || !dr.remind.length) dr.remind = defRemind(dr.trial, dr.cycle); if (dr.dateAuto) dr.date = dr.cycle === 'month' ? (L.anchorForDay(31, today()) || '') : dr.cycle === 'day' ? today() : ''; render(); const c = $('f-cycle'); if (c) c.focus(); } // รอบเปลี่ยน → ช่องวันหักเปลี่ยนรูป (เลือกวัน ↔ ปฏิทิน)
    if (['amount', 'date', 'saveMonths'].indexOf(t.dataset.f) >= 0) { const h = $('saveHint'); if (h) h.textContent = saveHintText(ui.draft); }
  });
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; if (curRoute.name === 'install') render(); });
  window.addEventListener('appinstalled', () => { deferredPrompt = null; });

  // วันเปลี่ยนตอนเปิดแอปค้างไว้ => คำนวณใหม่ (ไม่รีเรนเดอร์หน้าฟอร์ม กันค่าที่กำลังพิมพ์หาย)
  function refreshIfNewDay() { if (today() !== lastToday && curRoute.name !== 'add' && curRoute.name !== 'edit') { render(); maybePayPrompt(); } }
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
  { let seen = true; try { seen = !storage || storage.getItem(TOUR_KEY) === '1'; } catch (e) { seen = true; } if (!seen) openTour(); else maybePayPrompt(); } // ไม่มี storage = จำไม่ได้ ก็ไม่เปิดเอง (กันเด้งทุกครั้ง)
})();
