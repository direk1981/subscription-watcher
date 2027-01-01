// logic.js — ตรรกะล้วน (ไม่แตะ DOM) ของ Subscription Watcher
// แหล่งความจริงเดียว: build.js จะฝังไฟล์นี้ลงใน subscription-watcher.html (ระหว่าง LOGIC-START/END)
// วันที่ทุกตัวเป็น date-only สตริง 'YYYY-MM-DD' และคำนวณด้วยเลขวัน (UTC) เท่านั้น
// จึงไม่ขึ้นกับเขตเวลาของเครื่อง / DST
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SWLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MS_DAY = 86400000;
  const SCHEMA_VERSION = 2;
  const KEY_V1 = 'subscription-watcher-v1';
  const KEY_V2 = 'subscription-watcher-v2';
  // 'quarter' (ราย 3 เดือน) เลิกให้เลือกในฟอร์มแล้ว แต่ยังต้องอ่านได้: ข้อมูลและไฟล์สำรองเก่าที่มีรายการรอบนี้ต้องนำเข้า/โหลดได้ (ไม่งั้นถูกกักกัน)
  const CYCLES = ['day', 'week', 'month', 'quarter', 'year'];
  const CYCLES_UI = ['day', 'week', 'month', 'year']; // รอบที่เลือกได้ตอนเพิ่มรายการใหม่
  const STATUSES = ['keep', 'cancel']; // สถานะ "review" (ควรทบทวน) ถูกเอาออกแล้ว ; ข้อมูล/ไฟล์สำรองเก่าที่มี review จะถูกแปลงเป็น keep ตอนอ่าน (ดู validateItem)
  // หมวดหมู่ (ฟิลด์เสริม category; ไม่ใส่ = null) รายการนี้ตายตัว ผู้ใช้เพิ่มหมวดเองยังไม่ได้
  // ไม่เพิ่ม SCHEMA_VERSION: ฟิลด์เสริมที่เวอร์ชันเก่าไม่รู้จักจะถูกข้ามเฉยๆ ไม่ทำให้เปิดไฟล์ไม่ได้
  const CATEGORIES = [
    { key: 'entertainment', name: 'บันเทิง' }, { key: 'music', name: 'เพลงและพอดแคสต์' }, { key: 'cloud', name: 'คลาวด์และแอป' },
    { key: 'work', name: 'งานและธุรกิจ' }, { key: 'learn', name: 'เรียนรู้' }, { key: 'health', name: 'สุขภาพ' },
    { key: 'telecom', name: 'โทรศัพท์และเน็ต' }, { key: 'loan', name: 'เงินกู้และผ่อนชำระ' }, { key: 'other', name: 'อื่นๆ' }
  ];
  const CATEGORY_KEYS = CATEGORIES.map(c => c.key);
  const CATEGORY_NAME = CATEGORIES.reduce((o, c) => { o[c.key] = c.name; return o; }, {});
  const BACKUP_WARN_DAYS = 30;
  const MAX_ROWS = 5000;
  const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
  const THAI_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

  // ---------- วันที่ (date-only) ----------
  const pad2 = n => String(n).padStart(2, '0');
  function isValidISODate(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const [y, m, d] = s.split('-').map(Number);
    if (m < 1 || m > 12 || d < 1) return false;
    return d <= daysInMonth(y, m);
  }
  function parseISO(s) { const [y, m, d] = s.split('-').map(Number); return { y, m, d }; }
  function toISO(y, m, d) { return String(y).padStart(4, '0') + '-' + pad2(m) + '-' + pad2(d); }
  function daysInMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); } // m = 1..12
  function dayNum(s) { const p = parseISO(s); return Math.round(Date.UTC(p.y, p.m - 1, p.d) / MS_DAY); }
  function fromDayNum(n) {
    const t = new Date(n * MS_DAY);
    return toISO(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  }
  function addDays(s, n) { return fromDayNum(dayNum(s) + n); }
  function daysBetween(a, b) { return dayNum(b) - dayNum(a); } // b - a
  function addMonths(anchor, n) {
    const p = parseISO(anchor);
    const total = p.y * 12 + (p.m - 1) + n;
    const y = Math.floor(total / 12), m = (total % 12) + 1;
    return toISO(y, m, Math.min(p.d, daysInMonth(y, m)));
  }
  // "วันนี้" ตามเวลาไทย (UTC+7 ไม่มี DST) ไม่พึ่งนาฬิกาโซนของเครื่อง
  function todayBangkok(now) {
    const t = new Date((now ? now.getTime() : Date.now()) + 7 * 3600000);
    return toISO(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  }
  function monthsOf(cycle) { return cycle === 'month' ? 1 : cycle === 'quarter' ? 3 : cycle === 'year' ? 12 : 0; }

  // วันหักถัดไป (รวมวันนี้) คำนวณจากวันตั้งต้นเสมอ ไม่ทบจากรอบก่อน; cycle/วันที่ผิด => null
  // end (ไม่บังคับ) = วันสิ้นสุด (รวมวันนั้น): ถ้าวันหักถัดไปเลยวันสิ้นสุด => null (ไม่มีการหักอีก) ; ไม่ใส่ = หักไปเรื่อยๆ
  function nextCharge(anchor, cycle, today, end) {
    const c = nextChargeRaw(anchor, cycle, today);
    return c && isValidISODate(end) && c > end ? null : c;
  }
  function nextChargeRaw(anchor, cycle, today) {
    if (!isValidISODate(anchor) || !isValidISODate(today) || CYCLES.indexOf(cycle) < 0) return null;
    if (anchor >= today) return anchor;
    if (cycle === 'day') return today;
    if (cycle === 'week') {
      const k = Math.ceil(daysBetween(anchor, today) / 7);
      return addDays(anchor, 7 * k);
    }
    const step = monthsOf(cycle);
    const a = parseISO(anchor), t = parseISO(today);
    const diff = (t.y - a.y) * 12 + (t.m - a.m);
    let k = Math.max(0, Math.floor(diff / step));
    let c = addMonths(anchor, k * step);
    while (c < today) { k++; c = addMonths(anchor, k * step); }
    return c;
  }
  // วันตั้งต้นจาก "หักทุกวันที่ N ของเดือน" : คืนวันที่จริงที่มีเลขวัน N เพื่อให้ nextCharge/addMonths ได้ผลถูกเสมอ
  // N<=28 หรือเดือนนี้มีวัน N => วัน N ครั้งถัดไป (รวมวันนี้) ; N=29-31 และมีวันสิ้นเดือน (ที่สั้นกว่า N) ยังมาไม่ถึง
  // => ใช้เดือนก่อนหน้าที่มีวัน N เป็นฐาน เพื่อไม่ให้ข้ามการหักวันสิ้นเดือนนั้น
  function anchorForDay(day, today) {
    if (!Number.isInteger(day) || day < 1 || day > 31 || !isValidISODate(today)) return null;
    const t = parseISO(today);
    const mk = off => { const total = t.y * 12 + (t.m - 1) + off; const y = Math.floor(total / 12), m = (total % 12) + 1; return { y, m, dim: daysInMonth(y, m) }; };
    let up = null, clampedBefore = false;
    for (let off = 0; off <= 13; off++) {
      const c = mk(off);
      if (c.dim >= day) { const iso = toISO(c.y, c.m, day); if (iso >= today) { up = iso; break; } }
      else if (toISO(c.y, c.m, c.dim) >= today) clampedBefore = true;
    }
    if (!clampedBefore) return up;
    for (let off = -1; off >= -14; off--) { const c = mk(off); if (c.dim >= day) return toISO(c.y, c.m, day); }
    return up;
  }
  // ทุกวันหักในช่วง [from, to] (รวมปลายทั้งสอง) ใช้ nextCharge ซ้ำ จึงได้กฎวัน 29-31 เหมือนที่อื่น; ใส่เพดานกันวนไม่รู้จบ
  function occurrencesInRange(anchor, cycle, from, to, end) {
    const out = [];
    if (!isValidISODate(anchor) || !isValidISODate(from) || !isValidISODate(to) || CYCLES.indexOf(cycle) < 0) return out;
    let c = nextCharge(anchor, cycle, from, end);
    for (let guard = 0; c && c <= to && guard < 1000; guard++) { out.push(c); c = nextCharge(anchor, cycle, addDays(c, 1), end); }
    return out;
  }
  // เหมือน occurrencesInRange แต่นับย้อนก่อนวันตั้งต้นได้ (ใช้กับยอดรวมตั้งแต่เริ่มใช้) ; คิดจากวันตั้งต้นเสมอ ไม่ทบจากรอบก่อน กฎวัน 29-31 เหมือน nextCharge
  function occurrencesAny(anchor, cycle, from, to, end) {
    const out = [];
    if (isValidISODate(end) && end < to) to = end;
    if (!isValidISODate(anchor) || !isValidISODate(from) || !isValidISODate(to) || CYCLES.indexOf(cycle) < 0 || from > to) return out;
    if (cycle === 'day') { for (let c = from, g = 0; c <= to && g < 20000; g++, c = addDays(c, 1)) out.push(c); return out; }
    if (cycle === 'week') {
      let k = Math.ceil((dayNum(from) - dayNum(anchor)) / 7);
      for (let g = 0; g < 4000; g++, k++) { const c = addDays(anchor, 7 * k); if (c > to) break; if (c >= from) out.push(c); }
      return out;
    }
    const step = monthsOf(cycle), a = parseISO(anchor), f = parseISO(from);
    let k = Math.floor(((f.y - a.y) * 12 + (f.m - a.m)) / step) - 1;
    for (let g = 0; g < 1500; g++, k++) { const c = addMonths(anchor, k * step); if (c > to) break; if (c >= from) out.push(c); }
    return out;
  }
  // ยอดจ่ายรวมตั้งแต่เริ่มใช้ (ประมาณ): นับทุกวันหักตั้งแต่ "เริ่มใช้เมื่อ" ถึงวันนี้ (หรือวันที่ยกเลิก) ด้วยราคาปัจจุบัน
  // ไม่มีวันเริ่มใช้ => null (ไม่เดา) ; รายการทดลองฟรีเริ่มนับที่วันหักตั้งต้น (= วันเริ่มหักจริง) ; ยังไม่ถึงวันเริ่ม => 0 ครั้ง
  function lifetimeTotal(item, today) {
    if (!item || !isValidISODate(item.startedAt) || !isValidISODate(item.date) || !isValidISODate(today) || !(item.amount >= 0)) return null;
    const from = item.trial && item.date > item.startedAt ? item.date : item.startedAt;
    let end = isValidISODate(item.cancelledAt) && item.cancelledAt < today ? item.cancelledAt : today;
    if (isValidISODate(item.endDate) && item.endDate < end) end = item.endDate; // รายการที่ตั้งวันสิ้นสุด นับถึงวันสิ้นสุดเท่านั้น
    const occ = occurrencesAny(item.date, item.cycle, from, end, item.endDate);
    const total = occ.reduce((s, d) => s + priceAt(item, d), 0); // ใช้ราคาที่มีผล ณ วันหักแต่ละครั้ง (ถ้าบันทึกการขึ้นราคาไว้)
    return { count: occ.length, total, from: item.startedAt, to: end, first: occ[0] || null, last: occ.length ? occ[occ.length - 1] : null, notStarted: item.startedAt > today };
  }
  // ---------- ประวัติราคา / ผ่อนเป็นงวด / ยอดที่ประหยัดได้ / เตือนทดลองฟรี ----------
  // priceHistory = [{date, was, amount}] เรียงตามวัน: ตั้งแต่ date ราคาเปลี่ยนจาก was เป็น amount ; ก่อนรายการแรก = was ของรายการแรก
  function priceAt(item, d) {
    const h = item && Array.isArray(item.priceHistory) ? item.priceHistory : [];
    if (!h.length) return item.amount;
    let p = h[0].was;
    for (const e of h) { if (e.date <= d) p = e.amount; else break; }
    return p;
  }
  // บันทึกการขึ้น/ลดราคา (คืน priceHistory ใหม่) ; ราคาเท่าเดิมหรือวันไม่ถูกต้อง => ไม่เพิ่ม
  function withPriceChange(prev, newAmount, date) {
    const h = prev && Array.isArray(prev.priceHistory) ? prev.priceHistory.slice() : [];
    if (!prev || !(newAmount >= 0) || newAmount === prev.amount || !isValidISODate(date)) return h;
    h.push({ date, was: prev.amount, amount: newAmount });
    h.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
    return h.slice(-20);
  }
  // วันหักงวดสุดท้าย เมื่อเหลืออีก remaining งวด นับจากวันนี้ (รวมงวดที่หักวันนี้)
  function endDateForRemaining(anchor, cycle, today, remaining) {
    if (!Number.isInteger(remaining) || remaining < 1 || remaining > 600) return null;
    let c = nextCharge(anchor, cycle, today);
    for (let i = 1; c && i < remaining; i++) c = nextCharge(anchor, cycle, addDays(c, 1));
    return c;
  }
  // ผ่อนชำระ: installments = จำนวนงวดทั้งหมด (ใช้ร่วมกับ endDate = วันหักงวดสุดท้าย) ; จ่ายแล้ว = ทั้งหมด − ที่เหลือ (งวดที่หักวันนี้ยังนับเป็นเหลือ)
  function installmentProgress(item, today) {
    if (!item || !Number.isInteger(item.installments) || !isValidISODate(item.endDate) || !isValidISODate(item.date) || !isValidISODate(today)) return null;
    const remaining = Math.min(item.installments, occurrencesInRange(item.date, item.cycle, today, item.endDate, item.endDate).length);
    return { total: item.installments, paid: item.installments - remaining, remaining, left: remaining * item.amount, done: remaining === 0 };
  }
  // ยอดที่ประหยัดได้ต่อปีจากรายการที่กดยกเลิกแล้ว (ไม่รวมรายการที่แค่หมดวันสิ้นสุดเอง)
  function savedSummary(items) {
    let count = 0, perYear = 0;
    (items || []).forEach(x => { if (x.cancelledAt) { count++; perYear += monthlyCost(x.amount, x.cycle) * 12; } });
    return { count, perYear };
  }
  // รายการทดลองฟรีที่จะเริ่มหักจริงภายใน within วัน (วันหักตั้งต้นของรายการทดลองคือวันเริ่มหักจริง) เรียงตามใกล้สุด
  function trialAlerts(items, today, within) {
    const out = [];
    (items || []).forEach(x => {
      if (x.cancelledAt || !x.trial || !isValidISODate(x.date) || x.date < today) return;
      const days = daysBetween(today, x.date);
      if (days <= within) out.push({ item: x, days });
    });
    return out.sort((a, b) => a.days - b.days);
  }
  function monthlyCost(amount, cycle) {
    return cycle === 'day' ? amount * 365 / 12 : cycle === 'week' ? amount * 52 / 12 : cycle === 'month' ? amount : cycle === 'quarter' ? amount / 3 : amount / 12;
  }
  function daysUntil(dateISO, today) { return daysBetween(today, dateISO); }
  // ตั้งวันสิ้นสุดไว้ และไม่เหลือวันหักอีกแล้ว (ยังไม่ได้กดยกเลิก) : ออกจากยอดรวม/รายการที่ใช้อยู่ เหมือนรายการที่ยกเลิก
  function isEnded(item, today) { return !!item && !item.cancelledAt && isValidISODate(item.endDate) && nextCharge(item.date, item.cycle, today, item.endDate) === null; }

  // ---------- เก็บเงินล่วงหน้า ----------
  const SAVE_MAX = { quarter: 3, year: 12 }, YM_RE = /^\d{4}-\d{2}$/;
  function ymAdd(ym, k) { const t = +ym.slice(0, 4) * 12 + (+ym.slice(5, 7) - 1) + k; return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0'); }
  // แผนเก็บเงินสำหรับการจ่ายครั้งถัดไป: เก็บ n เดือนติดกัน จบเดือนก่อนเดือนที่จ่าย (จ่าย ก.ย. เก็บ 8 เดือน = ม.ค.–ส.ค.)
  // รอบถัดไปเริ่มนับใหม่เอง เพราะคิดจากวันจ่ายครั้งถัดไปเสมอ ; ยอดต่อเดือนปัดขึ้นเป็นบาทเต็ม (เก็บครบแล้วไม่ขาด)
  function savingPlan(item, today) {
    if (!item || item.cancelledAt || !SAVE_MAX[item.cycle] || !Number.isInteger(item.saveMonths) || item.saveMonths < 1) return null;
    const due = nextCharge(item.date, item.cycle, today, item.endDate);
    if (!due) return null;
    const n = Math.min(item.saveMonths, SAVE_MAX[item.cycle]), cur = today.slice(0, 7);
    const months = []; for (let k = n; k >= 1; k--) months.push(ymAdd(due.slice(0, 7), -k));
    const got = new Set(item.savedMonths || []), saved = months.filter(m => got.has(m));
    const per = Math.ceil(item.amount / n);
    return { due, n, per, months, saved, cur, inWindow: months.indexOf(cur) >= 0, curSaved: got.has(cur),
      missed: months.filter(m => m < cur && !got.has(m)), savedAmt: Math.min(item.amount, saved.length * per), done: saved.length >= n };
  }
  // ---------- ยืนยันการจ่าย ----------
  // paidDates = วันหักของแต่ละรอบที่ผู้ใช้กด "จ่ายแล้ว" ; payFrom = วันที่เริ่มนับการยืนยัน (รายการเดิมจะถูกประทับเป็นวันแรกที่เปิดเวอร์ชันนี้
  // รอบก่อนหน้านั้นถือว่าเรียบร้อยแล้ว ไม่งั้นผู้ใช้เดิมจะเห็น "เลยกำหนด" ย้อนหลังเป็นกอง) ; รายวัน (day) ไม่ถามยืนยัน เพราะถี่เกินไป
  const PAY_LOOKBACK = 60, PAID_MAX = 120;
  const payTracked = it => !!it && !it.cancelledAt && it.cycle !== 'day';
  function payFloor(it, today) { const lb = addDays(today, -PAY_LOOKBACK); return it.payFrom && it.payFrom > lb ? it.payFrom : lb; }
  // ทุกรอบหักตั้งแต่จุดเริ่มนับถึงวันนี้ พร้อมสถานะจ่ายแล้ว (เก่า→ใหม่)
  function payOccurrences(it, today) {
    if (!payTracked(it) || !it.payFrom) return [];
    const got = new Set(it.paidDates || []);
    return occurrencesInRange(it.date, it.cycle, payFloor(it, today), today, it.endDate).map(d => ({ date: d, paid: got.has(d) }));
  }
  // รอบที่ถึงกำหนด/เลยกำหนดและยังไม่ได้ยืนยัน (เก่า→ใหม่) ; รวมรายการที่สิ้นสุดแล้ว เพื่อไม่ให้งวดสุดท้ายหาย
  function payDue(items, today) {
    const rows = [];
    items.forEach(it => payOccurrences(it, today).forEach(o => { if (!o.paid) rows.push({ item: it, date: o.date, late: daysBetween(o.date, today) }); }));
    return rows.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.item.name < b.item.name ? -1 : 1));
  }
  // รอบถัดไปที่ "ใกล้ถึงกำหนด" และยังไม่จ่าย: ภายในช่วงเตือนล่วงหน้าของรายการนั้น (ค่าสูงสุดใน remindDaysBefore ; ไม่ตั้ง = 1 วัน)
  // late ติดลบ = อีก N วันถึงกำหนด ; รอบที่จ่ายล่วงหน้าแล้วไม่นับ
  function payNear(items, today) {
    const rows = [];
    (items || []).forEach(it => {
      if (!payTracked(it) || !it.payFrom) return;
      const rd = Array.isArray(it.remindDaysBefore) ? it.remindDaysBefore : [1];
      const win = rd.length ? Math.max.apply(null, rd) : 0;
      const nx = nextCharge(it.date, it.cycle, addDays(today, 1), it.endDate);
      if (!nx) return;
      const k = daysBetween(today, nx);
      if (k > win || (it.paidDates || []).indexOf(nx) >= 0) return;
      rows.push({ item: it, date: nx, late: -k });
    });
    return rows;
  }
  // รายการที่ต้องแจ้งตอนเปิดแอป: ถึง/เลยกำหนดและยังไม่จ่าย + ใกล้ถึงกำหนดและยังไม่จ่าย (เรียงตามวัน)
  function payAlerts(items, today) {
    return payDue(items, today).concat(payNear(items, today)).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.item.name < b.item.name ? -1 : 1));
  }
  // ตั้ง/ยกเลิกสถานะจ่ายแล้วของรอบ date คืนรายการใหม่ (ไม่แก้ของเดิม)
  function setPaid(it, date, on) {
    const s = new Set(it.paidDates || []);
    if (on) s.add(date); else s.delete(date);
    return Object.assign({}, it, { paidDates: Array.from(s).sort().slice(-PAID_MAX) });
  }
  // สถานะของรอบ date: paid (ติ๊กแล้ว — นับแม้เป็นรอบล่วงหน้า) | upcoming (ยังไม่ถึงวัน) | due (ถึง/เลยกำหนดและยังไม่ติ๊ก)
  // | unrecorded (ก่อนเริ่มบันทึกการจ่าย ไม่รู้ว่าจ่ายหรือยัง) | na (รายการรายวัน/ยกเลิกแล้ว ไม่มีการยืนยัน)
  function payStatus(it, date, today) {
    if (!it || it.cancelledAt || it.cycle === 'day') return 'na';
    if (Array.isArray(it.paidDates) && it.paidDates.indexOf(date) >= 0) return 'paid';
    if (date > today) return 'upcoming';
    if (!it.payFrom || date < payFloor(it, today)) return 'unrecorded';
    return 'due';
  }
  // ยอดของช่วง [from,to] แบ่งเป็น 3 ส่วน: จ่ายแล้ว / ถึงกำหนดแต่ยังไม่ยืนยัน / ยังไม่ถึงกำหนด (รวมกัน = sumByCategory.total)
  // รอบก่อนเริ่มบันทึก และรายการรายวันที่ผ่านมาแล้ว ถือเป็นจ่ายแล้ว (unrecorded = ส่วนที่ไม่ได้บันทึกจริง ซึ่งรวมอยู่ใน paid)
  function payMonth(items, from, to, today) {
    let paid = 0, due = 0, upcoming = 0, unrecorded = 0;
    items.forEach(it => {
      if (it.cancelledAt) return;
      occurrencesInRange(it.date, it.cycle, from, to, it.endDate).forEach(d => {
        const st = payStatus(it, d, today);
        if (st === 'paid') paid += it.amount;
        else if (st === 'upcoming') upcoming += it.amount;
        else if (st === 'due') due += it.amount;
        else if (st === 'unrecorded') { paid += it.amount; unrecorded += it.amount; }
        else if (d > today) upcoming += it.amount; else paid += it.amount; // na (รายวัน)
      });
    });
    return { paid, due, upcoming, unrecorded, total: paid + due + upcoming };
  }
  // ประทับ payFrom ให้รายการที่ยังไม่มี (ต้องบันทึกลงเครื่องทันที ไม่งั้นค่าจะรีเซ็ตเป็นวันนี้ทุกครั้งที่เปิดแอป)
  function stampPayFrom(items, today) {
    let changed = false;
    const out = items.map(it => { if (it.payFrom) return it; changed = true; return Object.assign({}, it, { payFrom: today }); });
    return { items: out, changed };
  }
  // แสดงวันที่เป็น พ.ศ. เช่น 9 ธ.ค. 2569
  function fmtThai(s) { const p = parseISO(s); return p.d + ' ' + THAI_MONTHS[p.m - 1] + ' ' + (p.y + 543); }

  // ---------- ตรวจและทำให้เป็นรูปมาตรฐาน (schema v2) ----------
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function isStr(v, max) { return typeof v === 'string' && v.length <= max; }

  // คืน { item, errors:[{field,msg}] } ; ถ้ามี errors item จะเป็น null
  function validateItem(raw) {
    const errors = [];
    const bad = (field, msg) => errors.push({ field, msg });
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { item: null, errors: [{ field: '(แถว)', msg: 'ไม่ใช่ข้อมูลรายการ' }] };
    const it = {};
    it.id = typeof raw.id === 'string' && ID_RE.test(raw.id) ? raw.id : newId();

    if (typeof raw.name === 'string' && raw.name.trim() && raw.name.trim().length <= 200) it.name = raw.name.trim();
    else bad('name', 'ต้องเป็นข้อความ 1 ถึง 200 ตัวอักษร');

    const amt = typeof raw.amount === 'string' && raw.amount.trim() !== '' ? Number(raw.amount) : raw.amount;
    if (typeof amt === 'number' && isFinite(amt) && amt >= 0 && amt <= 1e9) it.amount = amt;
    else bad('amount', 'ต้องเป็นตัวเลขตั้งแต่ 0 ขึ้นไป');

    if (CYCLES.indexOf(raw.cycle) >= 0) it.cycle = raw.cycle; else bad('cycle', 'ต้องเป็น ' + CYCLES.join(' / '));
    if (isValidISODate(raw.date)) it.date = raw.date; else bad('date', 'ต้องเป็นวันที่จริงรูปแบบ YYYY-MM-DD');

    if (raw.status == null) it.status = 'keep';
    else if (raw.status === 'review') it.status = 'keep'; // ของเก่า: ควรทบทวน -> ใช้อยู่
    else if (STATUSES.indexOf(raw.status) >= 0) it.status = raw.status;
    else bad('status', 'ต้องเป็น ' + STATUSES.join(' / '));

    for (const f of ['channel', 'note', 'cancelUrl']) {
      if (raw[f] == null) it[f] = '';
      else if (isStr(raw[f], 2000)) it[f] = raw[f];
      else bad(f, 'ต้องเป็นข้อความไม่เกิน 2000 ตัวอักษร');
    }
    // หมวดหมู่เป็นแค่การจัดกลุ่ม: ค่าที่ไม่รู้จัก (เช่นมาจากเวอร์ชันใหม่กว่า) ถือเป็น "ไม่ระบุ" แทนที่จะทำให้ทั้งไฟล์นำเข้าไม่ได้
    it.category = typeof raw.category === 'string' && CATEGORY_KEYS.indexOf(raw.category) >= 0 ? raw.category : null;

    if (raw.trial == null) it.trial = false;
    else if (typeof raw.trial === 'boolean') it.trial = raw.trial;
    else bad('trial', 'ต้องเป็น true/false');

    if (raw.currency == null) it.currency = 'THB';
    else if (typeof raw.currency === 'string' && /^[A-Z]{3}$/.test(raw.currency)) it.currency = raw.currency;
    else bad('currency', 'ต้องเป็นรหัสสกุลเงิน 3 ตัวอักษร เช่น THB');

    for (const f of ['startedAt', 'cancelledAt', 'lastReviewedAt']) {
      if (raw[f] == null) it[f] = null;
      else if (isValidISODate(raw[f])) it[f] = raw[f];
      else bad(f, 'ต้องเป็นวันที่จริงหรือ null');
    }
    // วันสิ้นสุด (ฟิลด์เสริม ไม่บังคับ): ว่าง/null = หักไปเรื่อยๆ ไม่มีวันหมดอายุ ; เป็นวันหักครั้งสุดท้ายที่ยังนับ (รวมวันนั้น)
    if (raw.endDate == null || raw.endDate === '') it.endDate = null;
    else if (isValidISODate(raw.endDate)) it.endDate = raw.endDate;
    else bad('endDate', 'ต้องเป็นวันที่จริงหรือ null');
    // ผ่อนเป็นงวด (ฟิลด์เสริม): ใช้ได้เมื่อมี endDate เท่านั้น ; ค่าผิดรูปถือว่าไม่ได้ตั้ง
    it.installments = it.endDate && Number.isInteger(raw.installments) && raw.installments >= 1 && raw.installments <= 600 ? raw.installments : null;
    // ประวัติราคา (ฟิลด์เสริม): แถวผิดรูปถูกทิ้งเงียบๆ ไม่ทำให้ไฟล์นำเข้าไม่ได้
    it.priceHistory = Array.isArray(raw.priceHistory)
      ? raw.priceHistory.filter(e => e && isValidISODate(e.date) && typeof e.was === 'number' && isFinite(e.was) && e.was >= 0 && e.was <= 1e9 && typeof e.amount === 'number' && isFinite(e.amount) && e.amount >= 0 && e.amount <= 1e9)
        .map(e => ({ date: e.date, was: e.was, amount: e.amount })).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0).slice(-20) : [];
    // เก็บเงินล่วงหน้า (ฟิลด์เสริม): saveMonths = เก็บกี่เดือนก่อนเดือนที่จ่าย ใช้ได้เฉพาะรอบ 3 เดือน/ปี ;
    // savedMonths = เดือน 'YYYY-MM' ที่ผู้ใช้ติ๊กว่าเก็บแล้ว ; ค่าผิดรูปถือว่าไม่ได้ตั้ง (ไม่ทำให้ไฟล์นำเข้าไม่ได้ เหมือน category)
    const smax = SAVE_MAX[it.cycle] || 0;
    it.saveMonths = smax && Number.isInteger(raw.saveMonths) && raw.saveMonths >= 1 ? Math.min(raw.saveMonths, smax) : null;
    it.savedMonths = Array.isArray(raw.savedMonths)
      ? Array.from(new Set(raw.savedMonths.filter(m => typeof m === 'string' && YM_RE.test(m) && +m.slice(5) >= 1 && +m.slice(5) <= 12))).sort().slice(-36) : [];

    // ยืนยันการจ่าย (ฟิลด์เสริม): ค่าผิดรูปถือว่าไม่ได้ตั้ง ไม่ทำให้ไฟล์นำเข้าไม่ได้
    it.paidDates = Array.isArray(raw.paidDates) ? Array.from(new Set(raw.paidDates.filter(isValidISODate))).sort().slice(-PAID_MAX) : [];
    it.payFrom = isValidISODate(raw.payFrom) ? raw.payFrom : null;

    if (raw.remindDaysBefore == null) it.remindDaysBefore = [1];
    else if (Array.isArray(raw.remindDaysBefore) && raw.remindDaysBefore.length <= 5 &&
             raw.remindDaysBefore.every(n => Number.isInteger(n) && n >= 0 && n <= 60)) {
      it.remindDaysBefore = Array.from(new Set(raw.remindDaysBefore)).sort((a, b) => b - a);
    } else bad('remindDaysBefore', 'ต้องเป็น array ของจำนวนเต็ม 0 ถึง 60 (ไม่เกิน 5 ค่า)');

    return errors.length ? { item: null, errors } : { item: it, errors };
  }

  // งบรายเดือนรวม (บาท): ตัวเลข > 0 ไม่เกิน 1e9 ; ค่าอื่น = ไม่ตั้งงบ (null)
  function validBudget(v) {
    const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
    return typeof n === 'number' && isFinite(n) && n > 0 && n <= 1e9 ? n : null;
  }

  // ยอดหักจริงในช่วง [from, to] แยกตามหมวด (ไม่รวมรายการที่ยกเลิกแล้ว) ใช้วันหักชุดเดียวกับปฏิทิน
  // คืน { total, count, rows:[{category|null, total, count}] } เรียงยอดมาก->น้อย (ยอดเท่ากันเรียงตามลำดับหมวด)
  function sumByCategory(items, from, to) {
    const map = new Map(); let total = 0, count = 0;
    items.forEach(x => {
      if (x.cancelledAt) return;
      const n = occurrencesInRange(x.date, x.cycle, from, to, x.endDate).length;
      if (!n) return;
      const k = x.category && CATEGORY_KEYS.indexOf(x.category) >= 0 ? x.category : null;
      const r = map.get(k) || { category: k, total: 0, count: 0 };
      r.total += x.amount * n; r.count += n; map.set(k, r);
      total += x.amount * n; count += n;
    });
    const ord = k => k === null ? 99 : CATEGORY_KEYS.indexOf(k);
    const rows = Array.from(map.values()).sort((a, b) => (b.total - a.total) || (ord(a.category) - ord(b.category)));
    return { total, count, rows };
  }

  const describeRow = (raw, i) => 'รายการที่ ' + (i + 1) + (raw && typeof raw.name === 'string' && raw.name ? ' ("' + raw.name.slice(0, 30) + '")' : '');

  // แปลงรายการดิบทั้งชุด: ถูก => items, ผิด => bad[] (ไม่ทิ้งเงียบๆ)
  function validateRows(rows) {
    const items = [], bad = [], seen = new Set();
    rows.forEach((raw, i) => {
      const r = validateItem(raw);
      if (!r.item) { bad.push({ index: i, raw, errors: r.errors }); return; }
      if (seen.has(r.item.id)) r.item.id = newId(); // id ซ้ำในไฟล์เดียวกัน => ออก id ใหม่ ไม่ทิ้งข้อมูล
      seen.add(r.item.id);
      items.push(r.item);
    });
    return { items, bad };
  }

  // ---------- นำเข้า/ส่งออกไฟล์สำรอง ----------
  function buildBackup(state, now) {
    return JSON.stringify({
      app: 'subscription-watcher', schemaVersion: SCHEMA_VERSION,
      exportedAt: (now || new Date()).toISOString(), items: state.items, budget: validBudget(state.budget),
      quarantine: state.quarantine || [] // รายการที่อ่านไม่ได้ เก็บไว้ในไฟล์สำรองด้วย (ตอนนำเข้าจะไม่ถูกใช้)
    }, null, 2);
  }
  // all-or-nothing: ถ้ามีแถวผิดแม้แถวเดียว => ok:false และยังไม่แตะข้อมูลเดิม
  function parseBackup(text) {
    let data;
    try { data = JSON.parse(text); } catch (e) { return { ok: false, errors: ['ไฟล์ไม่ใช่ JSON ที่อ่านได้'] }; }
    let rows, version = 1, budget = null;
    if (Array.isArray(data)) rows = data;
    else if (data && typeof data === 'object' && Array.isArray(data.items)) {
      rows = data.items;
      budget = validBudget(data.budget);
      version = data.schemaVersion == null ? 1 : data.schemaVersion;
      if (!Number.isInteger(version) || version < 1) return { ok: false, errors: ['schemaVersion ไม่ถูกต้อง'] };
      if (version > SCHEMA_VERSION) return { ok: false, errors: ['ไฟล์นี้มาจากเวอร์ชันที่ใหม่กว่า (schemaVersion ' + version + ') เปิดด้วยเวอร์ชันนี้ไม่ได้'] };
    } else return { ok: false, errors: ['รูปแบบไฟล์ไม่ถูกต้อง: ต้องเป็นรายการ (array) หรือ {"items": [...]}'] };
    if (!rows.length) return { ok: false, errors: ['ไฟล์ไม่มีรายการเลย'] };
    if (rows.length > MAX_ROWS) return { ok: false, errors: ['ไฟล์มีรายการมากเกิน ' + MAX_ROWS] };
    const { items, bad } = validateRows(rows);
    if (bad.length) {
      const errors = bad.slice(0, 10).map(b => describeRow(b.raw, b.index) + ': ' + b.errors.map(e => e.field + ' ' + e.msg).join(', '));
      if (bad.length > 10) errors.push('...และอีก ' + (bad.length - 10) + ' รายการที่ผิด');
      return { ok: false, errors, totalBad: bad.length };
    }
    return { ok: true, items, version, budget };
  }
  // category และการเก็บเงินไม่นับเป็นเนื้อหา: นำเข้าไฟล์เก่า (ยังไม่มีหมวด/ยังไม่ได้ติ๊กเก็บ) เข้ากับข้อมูลปัจจุบัน จะไม่ซ้ำเป็นสองรายการ
  const contentKey = it => JSON.stringify(Object.assign({}, it, { id: null, category: null, saveMonths: null, savedMonths: null, paidDates: null, payFrom: null }));
  // รวม: รายการที่เนื้อหาเหมือนเดิมเป๊ะ => ข้าม; id ชนแต่เนื้อหาต่าง => เก็บทั้งคู่ (ออก id ใหม่ให้ของที่นำเข้า)
  function mergeItems(current, incoming) {
    const ids = new Set(current.map(i => i.id));
    const keys = new Set(current.map(contentKey));
    const out = current.slice();
    let added = 0, skipped = 0;
    for (const it of incoming) {
      if (keys.has(contentKey(it))) { skipped++; continue; }
      const copy = Object.assign({}, it);
      if (ids.has(copy.id)) copy.id = newId();
      ids.add(copy.id); keys.add(contentKey(copy)); out.push(copy); added++;
    }
    return { items: out, added, skipped };
  }

  // ---------- เตือนล่วงหน้า + ลายเซ็นของปฏิทินที่ส่งออก ----------
  // ค่าเริ่มต้นเตือนล่วงหน้า (วัน): ทดลองฟรี = 3,1,วันหัก ; รายปี/ราย 3 เดือน (ยอดก้อนใหญ่ ต้องเตรียมเงิน) = 7,1 ; อื่นๆ = 1
  function defaultReminders(trial, cycle) {
    if (cycle === 'day') return []; // รายวัน: ไม่มีเตือนล่วงหน้า (เตือนทุกวันจะรบกวน)
    if (trial) return [3, 1, 0];
    if (cycle === 'year' || cycle === 'quarter') return [7, 1];
    return [1];
  }
  // ลายเซ็นของข้อมูลที่อยู่ในไฟล์ปฏิทิน (เฉพาะรายการที่ยังใช้อยู่) ใช้เทียบว่าหลังส่งออกครั้งล่าสุดมีอะไรเปลี่ยนไหม
  // ไม่รวมวันนี้/เวลา จึงไม่เปลี่ยนเองเมื่อเวลาผ่านไป
  function icsSignature(items) {
    const rows = (items || []).filter(x => !x.cancelledAt).map(x => { const r = [x.id, x.name, x.amount, x.cycle, x.date, x.remindDaysBefore || [1], x.channel || '', x.note || '', x.cancelUrl || '']; if (x.endDate) r.push(x.endDate); return r; });
    rows.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
    const s = JSON.stringify(rows);
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36) + '-' + rows.length;
  }
  const validSig = v => (typeof v === 'string' && /^[a-z0-9]{1,8}-\d{1,5}$/.test(v)) ? v : null;

  // ---------- โหลด/บันทึก state (storage = อะไรที่มี getItem/setItem) ----------
  function emptyState(today) { return { schemaVersion: SCHEMA_VERSION, items: [], quarantine: [], lastBackupAt: null, createdAt: today, budget: null, icsSig: null, readOnly: false }; }
  function saveState(storage, state) {
    if (state.readOnly) return { ok: false, error: 'readOnly' };
    try {
      storage.setItem(KEY_V2, JSON.stringify({
        schemaVersion: SCHEMA_VERSION, items: state.items, quarantine: state.quarantine,
        lastBackupAt: state.lastBackupAt, createdAt: state.createdAt, budget: validBudget(state.budget), icsSig: validSig(state.icsSig)
      }));
      return { ok: true };
    } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
  }
  function stashCorrupt(storage, key, raw, today) {
    const k = key + '.corrupt-' + today + '-' + Date.now().toString(36);
    try { storage.setItem(k, raw); return k; } catch (e) { return null; }
  }
  // ไม่ลบ/ทับข้อมูลเดิมในทุกกรณี: ข้อมูลเสียถูกเก็บสำเนาไว้, key v1 ไม่ถูกแตะ (ย้อนกลับได้)
  function loadState(storage, today) {
    const notices = [];
    let corruptNotice = null;
    const read = key => { try { return storage.getItem(key); } catch (e) { return null; } };
    let stamped = false;
    const fromRows = (rows, base) => {
      const v = validateRows(rows), bad = v.bad, sp = stampPayFrom(v.items, today);
      if (sp.changed) stamped = true;
      const st = Object.assign(emptyState(today), base, { items: sp.items });
      if (bad.length) {
        st.quarantine = (st.quarantine || []).concat(bad.map(b => ({ raw: b.raw, errors: b.errors.map(e => e.field + ' ' + e.msg) })));
        notices.push({ type: 'quarantine', count: bad.length });
      }
      return st;
    };

    const rawV2 = read(KEY_V2);
    if (rawV2 != null) {
      let obj = null;
      try { obj = JSON.parse(rawV2); } catch (e) { obj = null; }
      if (obj && typeof obj === 'object' && Array.isArray(obj.items)) {
        if (obj.schemaVersion > SCHEMA_VERSION) {
          notices.push({ type: 'newer-version', version: obj.schemaVersion });
          const st = emptyState(today); st.readOnly = true; return { state: st, notices };
        }
        const st = fromRows(obj.items, {
          quarantine: Array.isArray(obj.quarantine) ? obj.quarantine : [],
          lastBackupAt: isValidISODate(obj.lastBackupAt) ? obj.lastBackupAt : null,
          createdAt: isValidISODate(obj.createdAt) ? obj.createdAt : today,
          budget: validBudget(obj.budget),
          icsSig: validSig(obj.icsSig)
        });
        if (notices.length || stamped) saveState(storage, st); // stamped: ต้องเก็บวันเริ่มนับยืนยันการจ่ายไว้ทันที
        return { state: st, notices };
      }
      const k = stashCorrupt(storage, KEY_V2, rawV2, today);
      corruptNotice = { type: 'corrupt', key: k, recoveredFromV1: null };
      notices.push(corruptNotice);
      // ตกลงไปลองกู้จาก v1 ต่อ (เป็นสำเนาเก่าก่อนอัปเกรด การเปลี่ยนแปลงหลังจากนั้นอาจหาย)
    }
    const rawV1 = read(KEY_V1);
    if (rawV1 != null) {
      let arr = null;
      try { arr = JSON.parse(rawV1); } catch (e) { arr = null; }
      if (Array.isArray(arr)) {
        const st = fromRows(arr, {});
        if (corruptNotice) corruptNotice.recoveredFromV1 = st.items.length; // แจ้งข้อความเดียว ไม่แสดง "ย้ายข้อมูล" ซ้ำ
        else notices.push({ type: 'migrated', count: st.items.length });
        saveState(storage, st);
        return { state: st, notices };
      }
      const k = stashCorrupt(storage, KEY_V1, rawV1, today);
      notices.push({ type: 'corrupt', key: k });
    }
    return { state: emptyState(today), notices };
  }

  function backupStatus(state, today) {
    if (!state.items.length) return { due: false };
    const since = state.lastBackupAt || state.createdAt;
    const days = daysBetween(since, today);
    return { due: days > BACKUP_WARN_DAYS, days, never: !state.lastBackupAt };
  }

  // ---------- CSV ----------
  const CYCLE_TH = { day: 'วัน', week: 'สัปดาห์', month: 'เดือน', quarter: '3 เดือน', year: 'ปี' };
  const STATUS_TH = { keep: 'ใช้อยู่ คุ้ม', cancel: 'จะยกเลิก' };
  function csvCell(v) {
    let s = String(v == null ? '' : v);
    if (/^[=+@\t\r]/.test(s) || (/^-/.test(s) && isNaN(Number(s)))) s = "'" + s; // กันสูตร Excel
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function buildCSV(items, today) {
    const rows = [['ชื่อ', 'ราคา', 'รอบ', 'หักครั้งถัดไป', 'ต่อเดือนเฉลี่ย', 'ช่องทาง', 'สถานะ', 'หมายเหตุ', 'หมวดหมู่', 'เก็บล่วงหน้าต่อเดือน', 'เก็บแล้ว', 'สิ้นสุด']];
    items.forEach(x => {
      const nxt = nextCharge(x.date, x.cycle, today, x.endDate), sp = savingPlan(x, today);
      rows.push([x.name, x.amount, CYCLE_TH[x.cycle], nxt, monthlyCost(x.amount, x.cycle).toFixed(2), x.channel, STATUS_TH[x.status], x.note, CATEGORY_NAME[x.category] || '',
        sp ? sp.per : '', sp ? sp.savedAmt : '', x.endDate || '']);
    });
    return '﻿' + rows.map(r => r.map(csvCell).join(',')).join('\r\n');
  }

  // ---------- ICS ----------
  function utf8Len(ch) { const c = ch.codePointAt(0); return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; }
  // พับบรรทัดที่ 75 octets (ไม่ผ่าตัวอักษรกลางคัน; ภาษาไทย 3 bytes/ตัว)
  function foldLine(line) {
    const out = []; let cur = '', bytes = 0;
    for (const ch of line) {
      const b = utf8Len(ch);
      if (bytes + b > 75) { out.push(cur); cur = ' '; bytes = 1; }
      cur += ch; bytes += b;
    }
    out.push(cur);
    return out.join('\r\n');
  }
  const icsText = s => String(s == null ? '' : s).replace(/\r\n?|\n/g, '\n').replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  // กฎซ้ำ สร้างจากวันตั้งต้น (anchor) เสมอ ไม่ใช่จากวันที่ถูกบีบแล้ว
  //  วัน 31 => BYMONTHDAY=-1 ; วัน 29/30 => "วันสุดท้ายที่ไม่เกินวันนั้น" ด้วย BYSETPOS=-1 ; 29 ก.พ. รายปี => BYMONTH=2
  // end (ไม่บังคับ) => ต่อท้าย UNTIL (วันที่ล้วน ตรงกับ DTSTART แบบ VALUE=DATE) ให้ปฏิทินหยุดนัดหลังวันสิ้นสุด
  function rruleFor(anchor, cycle, end) {
    const r = rruleCore(anchor, cycle);
    return isValidISODate(end) ? r + ';UNTIL=' + end.replace(/-/g, '') : r;
  }
  function rruleCore(anchor, cycle) {
    const a = parseISO(anchor);
    if (cycle === 'day') return 'FREQ=DAILY';
    if (cycle === 'week') return 'FREQ=WEEKLY';
    if (cycle === 'year') {
      if (a.m === 2 && a.d === 29) return 'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=28,29;BYSETPOS=-1';
      return 'FREQ=YEARLY';
    }
    const base = 'FREQ=MONTHLY' + (cycle === 'quarter' ? ';INTERVAL=3' : '');
    if (a.d === 31) return base + ';BYMONTHDAY=-1';
    if (a.d === 30) return base + ';BYMONTHDAY=28,29,30;BYSETPOS=-1';
    if (a.d === 29) return base + ';BYMONTHDAY=28,29;BYSETPOS=-1';
    return base;
  }
  function triggerFor(daysBefore) { // เตือนเวลา 09:00 ของวันก่อนหัก (all-day event เริ่ม 00:00)
    const h = daysBefore * 24 - 9;
    return h >= 0 ? '-PT' + h + 'H' : 'PT' + (-h) + 'H';
  }
  function buildICS(items, today, now) {
    const stamp = (now || new Date()).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const ymd = s => s.replace(/-/g, '');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//subscription-watcher//TH//', 'CALSCALE:GREGORIAN',
      'X-WR-CALNAME:' + icsText('บริการรายเดือน')];
    items.filter(x => !x.cancelledAt).forEach(x => {
      const nxt = nextCharge(x.date, x.cycle, today, x.endDate);
      if (!nxt) return;
      const desc = (x.channel ? 'ช่องทาง: ' + x.channel + '\n' : '') + (x.note ? 'วิธียกเลิก/หมายเหตุ: ' + x.note : '') +
        (x.cancelUrl ? '\nลิงก์ยกเลิก: ' + x.cancelUrl : '');
      lines.push('BEGIN:VEVENT', 'UID:' + x.id + '@subscription-watcher', 'DTSTAMP:' + stamp,
        'DTSTART;VALUE=DATE:' + ymd(nxt), 'DTEND;VALUE=DATE:' + ymd(addDays(nxt, 1)), 'RRULE:' + rruleFor(x.date, x.cycle, x.endDate),
        'SUMMARY:' + icsText('หักเงิน ' + x.name + ' ' + x.amount + ' บาท'), 'DESCRIPTION:' + icsText(desc), 'TRANSP:TRANSPARENT');
      (x.cycle === 'day' ? [] : x.remindDaysBefore && x.remindDaysBefore.length ? x.remindDaysBefore : [1]).forEach(n => { // รายวันไม่ใส่การเตือน (ไม่งั้นเด้งทุกวัน)
        lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsText(n === 0 ? 'วันนี้หักเงิน ' + x.name : n === 1 ? 'พรุ่งนี้หักเงิน ' + x.name : 'อีก ' + n + ' วันหักเงิน ' + x.name),
          'TRIGGER:' + triggerFor(n), 'END:VALARM');
      });
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.map(foldLine).join('\r\n') + '\r\n';
  }

  return {
    SCHEMA_VERSION, KEY_V1, KEY_V2, CYCLES, CYCLES_UI, STATUSES, CYCLE_TH, STATUS_TH, BACKUP_WARN_DAYS, CATEGORIES, CATEGORY_KEYS, CATEGORY_NAME, validBudget, sumByCategory,
    isValidISODate, parseISO, toISO, daysInMonth, dayNum, fromDayNum, addDays, addMonths, daysBetween,
    todayBangkok, nextCharge, anchorForDay, savingPlan, ymAdd, occurrencesInRange, occurrencesAny, lifetimeTotal, monthlyCost, daysUntil, fmtThai, newId,
    payOccurrences, payDue, payNear, payAlerts, setPaid, payMonth, payStatus, stampPayFrom, payTracked, PAY_LOOKBACK,
    isEnded, priceAt, withPriceChange, endDateForRemaining, installmentProgress, savedSummary, trialAlerts, validateItem, validateRows, buildBackup, parseBackup, mergeItems,
    emptyState, loadState, saveState, backupStatus, buildCSV, rruleFor, triggerFor, foldLine, buildICS, defaultReminders, icsSignature
  };
});
