// iPhone・iPadのSafariで、連打や長押しのときに画面が拡大されたり虫めがねが出たりするのを止める。
// ゲームの中身には触れない。ほかの端末では何もしない。
(function () {
  var ua = navigator.userAgent;
  if (!(/iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1))) return;

  // 詳細度0なので、各ページの指定がいつも優先される
  var css = document.createElement('style');
  css.textContent = ':where(html){-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    ':where(html,body,body *){touch-action:pan-x pan-y}' +
    'html.zoomed,html.zoomed *{touch-action:auto!important}';
  document.head.appendChild(css);

  var root = document.documentElement, vv = window.visualViewport, opt = { capture: true, passive: false };
  var zoomed = function () { return !!vv && vv.scale > 1.02; };
  // それでも拡大されてしまったら、元の大きさに戻すまで2本指の操作をSafariに返す
  if (vv) vv.addEventListener('resize', function () { root.classList.toggle('zoomed', zoomed()); });
  document.addEventListener('touchmove', function (e) { if (zoomed() && e.touches.length > 1) e.stopPropagation(); }, opt);
  ['gesturestart', 'gesturechange'].forEach(function (t) {
    document.addEventListener(t, function (e) { if (!zoomed()) e.preventDefault(); }, opt);
  });

  var BTN = 'button,a[href],[role=button]:not(canvas),label,summary', FIELD = 'input,textarea,select,[contenteditable]';
  var last = -1e9, held = {};
  function scrolls(n) {
    for (; n && n.nodeType === 1 && n !== document.body; n = n.parentElement) {
      var s = getComputedStyle(n);
      if (/auto|scroll/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 1) return true;
      if (/auto|scroll/.test(s.overflowX) && n.scrollWidth > n.clientWidth + 1) return true;
    }
    return false;
  }
  function own(n) {   // 指の操作をゲームが自前で受けている場所か
    for (; n && n.nodeType === 1; n = n.parentElement) if (getComputedStyle(n).touchAction === 'none') return true;
    return false;
  }
  document.addEventListener('touchstart', function (e) {
    var n = e.target, t = e.changedTouches[0];
    if (zoomed() || !n.closest || n.closest(FIELD)) return;
    var b = n.closest(BTN), quick = e.timeStamp - last < 600;
    if (b ? !quick : !(quick || own(n))) return;    // ふつうの1回のタップは、Safariにそのまま任せる
    if (scrolls(n)) return;                         // 説明書などのスクロールは邪魔しない
    if (!b && !own(n) && root.scrollHeight > window.innerHeight + 1) return;
    if (!e.cancelable) return;
    e.preventDefault();
    if (b) held[t.identifier] = { b: b, at: e.timeStamp };   // 止めたぶんのクリックは、指を離したときに返す
  }, opt);
  document.addEventListener('touchend', function (e) {
    last = e.timeStamp;
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i], h = held[t.identifier];
      if (!h) continue;
      delete held[t.identifier];
      var at = document.elementFromPoint(t.clientX, t.clientY);
      if (e.timeStamp - h.at > 600 || h.b.disabled || !at || !h.b.contains(at)) continue;
      at.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: window, detail: 1, clientX: t.clientX, clientY: t.clientY }));
    }
  }, opt);
  document.addEventListener('touchcancel', function (e) {
    for (var i = 0; i < e.changedTouches.length; i++) delete held[e.changedTouches[i].identifier];
  }, opt);
})();
