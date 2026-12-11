'use strict';
// ส่วนเสริมเฉพาะ "เวอร์ชันไลน์" (โหลดหลัง app.js) — ไฟล์ต้นฉบับอยู่ที่ line-src/line.js แล้ว build-line.js คัดลอกไป line/
// ทำหน้าที่: ตรวจว่าเปิดในไลน์ไหม, สำรอง/นำเข้าแบบคัดลอก-วาง (ดาวน์โหลดไฟล์ในเบราว์เซอร์ไลน์ไม่เสถียร),
// หน้า "ใช้ผ่านไลน์" แทนหน้าติดตั้ง, และข้อความเตือนเรื่องที่เก็บข้อมูล
(function () {
  const App = window.SWApp; if (!App) return;
  const { esc, icon, A } = App;
  // ?inline=1 ใช้ทดสอบหน้าตาแบบไลน์บนคอมพิวเตอร์
  const isLine = /\bLine\//i.test(navigator.userAgent || '') || /[?&]inline=1\b/.test(location.search);
  const HINT_KEY = 'swline-hint';
  const $ = id => document.getElementById(id);
  const hintSeen = () => { try { return window.localStorage.getItem(HINT_KEY) === '1'; } catch (e) { return false; } };
  const appUrl = () => location.origin + location.pathname;
  // ลิงก์ของไลน์: ?openExternalBrowser=1 ให้ไลน์เปิดลิงก์นี้ใน Safari/Chrome แทนเบราว์เซอร์ในตัว
  const externalUrl = () => appUrl() + '?openExternalBrowser=1' + (location.hash && location.hash !== '#/install' ? location.hash : '#/');
  const shareUrl = () => 'https://line.me/R/msg/text/?' + encodeURIComponent('แอปจดบริการรายเดือน ดูวันหักเงินและยอดต่อเดือน\n' + appUrl());

  if (isLine) document.documentElement.classList.add('in-line');

  async function copyText(text, ta) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* ลองวิธีสำรอง */ }
    try { ta.focus(); ta.select(); ta.setSelectionRange(0, text.length); return !!document.execCommand('copy'); } catch (e) { return false; }
  }

  // ---------- สำรอง: คัดลอกข้อความ JSON ไปเก็บในแชต Keep ----------
  function backupSheet() {
    const text = App.buildBackup();
    App.openOverlay('<h2 id="dlgT">สำรองข้อมูล</h2>' +
      '<p class="sm mute">กด “คัดลอก” แล้วไปวางในแชต Keep หรือแชตกับตัวเองในไลน์ เก็บไว้ ถ้าข้อมูลหายค่อยกลับมากด “นำเข้า” แล้ววาง</p>' +
      '<textarea id="lineBk" class="lineta" readonly aria-label="ข้อมูลสำรอง">' + esc(text) + '</textarea>' +
      '<button type="button" class="btn primary block" data-act="lineCopy">คัดลอกข้อมูลสำรอง</button>' +
      '<button type="button" class="btn tint block" data-act="lineCopied">ฉันคัดลอกเองแล้ว</button>' +
      '<button type="button" class="btn ghost block" data-act="close">ปิด</button>', {});
  }
  A.lineCopy = async () => {
    const ta = $('lineBk'); if (!ta) return;
    if (await copyText(ta.value, ta)) { App.markBackedUp(); App.closeOverlay(); App.toast('คัดลอกแล้ว ไปวางเก็บไว้ในแชต Keep ได้เลย'); }
    else { ta.focus(); ta.select(); App.toast('คัดลอกอัตโนมัติไม่ได้ กดค้างที่ข้อความแล้วเลือก “คัดลอก” เอง'); }
  };
  A.lineCopied = () => { App.markBackedUp(); App.closeOverlay(); App.toast('บันทึกว่าสำรองแล้ว'); };

  // ---------- นำเข้า: วางข้อความ หรือเลือกไฟล์ ----------
  function importSheet() {
    App.openOverlay('<h2 id="dlgT">นำเข้าข้อมูลสำรอง</h2>' +
      '<p class="sm mute">วางข้อความสำรองที่คัดลอกไว้ (กดค้างในช่องแล้วเลือก “วาง”) หรือเลือกไฟล์ .json</p>' +
      '<textarea id="linePaste" class="lineta" aria-label="วางข้อมูลสำรองที่นี่" placeholder="วางข้อมูลสำรองที่นี่"></textarea>' +
      '<button type="button" class="btn primary block" data-act="linePasteGo">นำเข้าจากข้อความ</button>' +
      '<button type="button" class="btn tint block" data-act="lineFile">เลือกไฟล์ .json</button>' +
      '<button type="button" class="btn ghost block" data-act="close">ยกเลิก</button>', {});
  }
  A.linePasteGo = () => {
    const ta = $('linePaste'), t = ta ? ta.value.trim() : '';
    if (!t) { App.toast('ยังไม่ได้วางข้อมูล'); return; }
    App.closeOverlay(); App.handleImportText(t);
  };
  A.lineFile = () => { App.closeOverlay(); $('file').click(); };

  // ---------- ส่งออกปฏิทิน: เบราว์เซอร์ในไลน์รับไฟล์ไม่เสถียร จึงพาไปเปิดใน Safari/Chrome ----------
  if (isLine) {
    A.ics = () => App.openOverlay('<h2 id="dlgT">ส่งเข้าปฏิทินมือถือ</h2>' +
      '<p class="sm mute">เบราว์เซอร์ในไลน์บันทึกไฟล์ปฏิทินไม่ได้ ให้เปิดแอปใน Safari/Chrome แล้วกด “ส่งออก” ที่หน้านี้อีกครั้ง ข้อมูลที่จดในไลน์ให้ย้ายไปด้วยการสำรองและนำเข้าก่อน</p>' +
      '<a class="btn primary block" href="' + esc(externalUrl().split('#')[0] + '#/settings') + '">เปิดใน Safari/Chrome</a>' +
      '<button type="button" class="btn ghost block" data-act="close">ปิด</button>', {});
  }

  // ---------- ข้อความเตือนที่หน้าแรก/ตั้งค่า (ปิดแล้วไม่ขึ้นอีก) ----------
  A.lineHide = () => { try { window.localStorage.setItem(HINT_KEY, '1'); } catch (e) { /* ignore */ } App.render(); };

  window.SWLINE = {
    isLine,
    backup: async function () { if (!isLine) return false; backupSheet(); return true; },
    importPick: function () { if (isLine) { importSheet(); return true; } return false; },
    notice: function () {
      if (!isLine || hintSeen()) return '';
      return '<div class="notice info" role="status"><div class="tx"><b>เปิดใน Safari/Chrome จะลื่นกว่า</b>แล้วติดตั้งลงหน้าจอหลัก ข้อมูลที่จดในไลน์ย้ายได้ด้วยการสำรองและนำเข้า</div><div class="stack"><a class="btn" href="' + esc(externalUrl()) + '">เปิดเลย</a><a class="btn" href="#/install">วิธีทำ</a><button type="button" class="btn" data-act="lineHide">ปิด</button></div></div>';
    },
    install: function () {
      const where = isLine ? 'ตอนนี้คุณเปิดอยู่ในไลน์' : 'ตอนนี้คุณเปิดนอกไลน์ (ข้อมูลชุดนี้แยกจากที่เปิดในไลน์)';
      return App.headBack('#/settings', 'ใช้ผ่านไลน์', 'เปิดจากเมนูในแชตไลน์') +
        '<div class="notice info" role="status"><div class="tx"><b>' + where + '</b>' + (isLine ? 'ใช้ในไลน์ได้เลย แต่ใน Safari/Chrome จะลื่นกว่าและติดตั้งลงหน้าจอหลักได้' : 'เปิดจากเมนูในห้องแชตของบัญชีไลน์ได้ หรือติดตั้งลงหน้าจอหลักเพื่อเปิดเต็มจอ') + '</div></div>' +
        (isLine ? '<section class="card" style="border-radius:20px;padding:16px;display:flex;flex-direction:column;gap:10px"><h2>ให้ลื่นขึ้น: ใช้ผ่าน Safari/Chrome แล้วติดตั้ง</h2>' +
          '<div class="steps"><div class="step"><span class="n">1</span><span>ในหน้านี้ กดปุ่ม “เปิดใน Safari/Chrome” ด้านล่าง</span></div>' +
          '<div class="step"><span class="n">2</span><span>iPhone: แตะปุ่มแชร์ แล้วเลือก “เพิ่มลงในหน้าจอโฮม” · Android: แตะเมนู ⋮ แล้วเลือก “ติดตั้งแอป”</span></div>' +
          '<div class="step"><span class="n">3</span><span>ย้ายข้อมูลเดิม: ที่นี่กด “สำรอง” แล้วคัดลอก จากนั้นในแอปใหม่กด “นำเข้า” แล้ววาง</span></div></div>' +
          '<a class="btn primary block" href="' + esc(externalUrl()) + '">เปิดใน Safari/Chrome</a></section>' : '') +
        '<section class="card" style="border-radius:20px;padding:16px;display:flex;flex-direction:column;gap:8px"><h2>ข้อมูลของคุณอยู่ที่ไหน</h2>' +
        '<ul class="sm" style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px">' +
        '<li>เก็บในเบราว์เซอร์ของไลน์ในเครื่องนี้เท่านั้น ไม่ได้ส่งไปเซิร์ฟเวอร์ใด</li>' +
        '<li>เปิดจาก Safari/Chrome หรือเครื่องอื่น จะเห็นข้อมูลคนละชุด</li>' +
        '<li>ถ้าล้างแคชของไลน์หรือลบแอปไลน์ ข้อมูลอาจหาย กดสำรองไว้เป็นระยะ</li></ul></section>' +
        '<section class="card" style="border-radius:20px;padding:16px;display:flex;flex-direction:column;gap:10px"><h2>ย้ายข้อมูลระหว่างที่ต่างๆ</h2>' +
        '<p class="sm mute">กด “สำรอง” ในหน้าตั้งค่า คัดลอกไปเก็บในแชต Keep แล้วไปกด “นำเข้า” แล้ววางในที่ใหม่</p>' +
        '<a class="btn block" href="' + esc(shareUrl()) + '">ส่งแอปนี้ให้เพื่อนในไลน์</a></section>';
    }
  };
  App.render(); // app.js วาดหน้าไปก่อนที่ไฟล์นี้จะโหลดเสร็จ จึงวาดซ้ำให้ข้อความเตือนของไลน์ขึ้นตั้งแต่เปิดครั้งแรก
})();
