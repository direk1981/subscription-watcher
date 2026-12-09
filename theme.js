'use strict';
// ธีมสว่าง/มืด: โหลดใน <head> แบบบล็อก เพื่อตั้ง data-theme ก่อนวาดหน้า (กันจอวาบสว่างตอนเปิดในโหมดมืด)
// ค่าที่ผู้ใช้เลือกเก็บแยกจากข้อมูลบริการ (ไม่อยู่ในไฟล์สำรอง ไม่กระทบ schema): auto = ตามโหมดของเครื่อง
(function () {
  var KEY = 'subscription-watcher-theme', root = document.documentElement;
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var COLORS = { light: '#4F36E0', dark: '#14121F' };
  function read() { try { var v = window.localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'auto'; } catch (e) { return 'auto'; } }
  function resolve(pref) { return pref === 'auto' ? (mq && mq.matches ? 'dark' : 'light') : pref; }
  var pref = read(), cur = null;
  function apply() {
    var next = resolve(pref);
    root.setAttribute('data-theme', next);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', COLORS[next]);
    if (next !== cur) { cur = next; try { window.dispatchEvent(new Event('themechange')); } catch (e) { } }
  }
  function onSystem() { if (pref === 'auto') apply(); }
  if (mq) { if (mq.addEventListener) mq.addEventListener('change', onSystem); else if (mq.addListener) mq.addListener(onSystem); }
  window.SWTheme = {
    pref: function () { return pref; },
    resolved: function () { return cur || resolve(pref); },
    set: function (p) {
      pref = p === 'light' || p === 'dark' ? p : 'auto';
      try { if (pref === 'auto') window.localStorage.removeItem(KEY); else window.localStorage.setItem(KEY, pref); } catch (e) { }
      apply();
    }
  };
  root.setAttribute('data-theme', resolve(pref)); cur = resolve(pref);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply); else apply();
})();
