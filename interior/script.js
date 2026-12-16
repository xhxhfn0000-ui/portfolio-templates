/* MOOD.LAB 무드랩 인테리어 — 스크립트 */
(function () {
  'use strict';
  var qs = function (s, r) { return (r || document).querySelector(s); };
  var qsa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 로더 (0 → 100) ---------- */
  var loader = qs('#loader'), num = qs('#loader-num'), bar = qs('#loader-bar');
  function finish() {
    loader.classList.add('done');
    document.body.classList.remove('is-loading');
    initReveal();
    if (!reduce) playIntro();
  }
  if (reduce) { finish(); }
  else {
    var t0 = performance.now(), dur = 1100;
    (function tick(now) {
      var p = Math.min(1, ((now || performance.now()) - t0) / dur);
      var v = Math.round(100 * (1 - Math.pow(1 - p, 2)));
      num.textContent = v; bar.style.width = v + '%';
      if (p < 1) requestAnimationFrame(tick); else setTimeout(finish, 120);
    })();
    setTimeout(function () { if (!loader.classList.contains('done')) finish(); }, 4000); // 안전장치
  }

  /* ---------- 헤더 / 모바일 메뉴 ---------- */
  var header = qs('#header'), burger = qs('.burger'), nav = qs('#nav');
  function setMenu(open) {
    if (open) nav.style.setProperty('--hdr', header.getBoundingClientRect().bottom + 'px');
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  }
  burger.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  qsa('a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  window.addEventListener('resize', function () { if (innerWidth > 860) setMenu(false); });

  /* ---------- 스크롤: 히어로 원형 마스크 + 헤더 ---------- */
  /* 로더 → 히어로 전환: 로더가 사라지는 동시에 원이 중앙에서 커지며 시작합니다 */
  var introP = reduce ? 1 : 0;
  function playIntro() {
    var t = performance.now(), d = 1600;
    (function step(now) {
      var p = Math.min(1, (now - t) / d);
      introP = 1 - Math.pow(1 - p, 4);   // easeOutQuart
      onScroll();
      if (p < 1) requestAnimationFrame(step);
    })(t);
  }
  var hero = qs('.hero'), heroImg = qs('#heroImg'), hint = qs('.scroll-hint'), ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY;
    header.classList.toggle('stuck', y > 40);
    var total = hero.offsetHeight - innerHeight;
    var p = Math.max(0, Math.min(1, y / total));
    var e = p * p * (3 - 2 * p);                 // easing
    var r = reduce ? 150 : (20 + e * 130) * introP;         // 22% → 150% 로 원이 커집니다
    heroImg.style.setProperty('--r', r.toFixed(1));
    hint.style.opacity = p > .05 ? 0 : 1;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- 스크롤 연동 등장 효과 (양옆에서 글자·사진이 들어옴) ---------- */
  function countUp(el) {
    var target = +el.dataset.count, dec = +el.dataset.dec || 0, t0 = performance.now(), d = 1400;
    if (reduce) return;
    (function step(now) {
      var p = Math.min(1, (now - t0) / d), v = target * (1 - Math.pow(1 - p, 3));
      el.textContent = dec ? (v / 10).toFixed(1) : Math.round(v);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  var fxEls = qsa('[data-fx]'), counted = false, fxOn = false;
  function updateFx() {
    var vh = window.innerHeight;
    fxEls.forEach(function (el) {
      var top = el.getBoundingClientRect().top, d = +el.dataset.d || 0;
      // 화면 아래 95% 지점에서 시작 → 55% 지점에서 완성 (translateX/clip-path 만 쓰므로 top 값이 흔들리지 않음)
      var p = (vh * 0.95 - top) / (vh * 0.4);
      p = Math.max(0, Math.min(1, (p - d) / (1 - d)));
      p = 1 - Math.pow(1 - p, 3);                       // easeOutCubic
      if (el._p !== p) { el._p = p; el.style.setProperty('--p', p.toFixed(3)); }
      if (p > .6 && !el._c) { el._c = 1; qsa('[data-count]', el).forEach(countUp); }
    });
  }
  function initReveal() {
    if (fxOn) return; fxOn = true;
    if (reduce) return;
    window.addEventListener('scroll', function () { requestAnimationFrame(updateFx); }, { passive: true });
    window.addEventListener('resize', updateFx);
    updateFx();
  }
  if (!reduce) updateFx(); // 로더 뒤에서 초기 상태(숨김)를 먼저 적용

  /* ---------- 견적 문의 폼 (데모: 서버 전송 없음) ---------- */
  var form = qs('#quote-form');
  var rules = {
    name: function (v) { return v.trim().length >= 2 ? '' : '이름을 2자 이상 입력해 주세요.'; },
    phone: function (v) { return /^01[016789]-?\d{3,4}-?\d{4}$/.test(v.replace(/\s/g, '')) ? '' : '휴대폰 번호를 정확히 입력해 주세요. (예: 010-1234-5678)'; },
    type: function (v) { return v ? '' : '시공 종류를 선택해 주세요.'; },
    size: function (v) { return v && +v >= 1 && +v <= 500 ? '' : '평수를 1~500 사이 숫자로 입력해 주세요.'; },
    budget: function (v) { return v ? '' : '예산 범위를 선택해 주세요.'; },
    msg: function (v) { return v.trim().length >= 10 ? '' : '문의 내용을 10자 이상 적어 주세요.'; },
    agree: function (v, el) { return el.checked ? '' : '개인정보 수집·이용에 동의해 주세요.'; }
  };
  function check(el) {
    var rule = rules[el.name]; if (!rule) return true;
    var msg = rule(el.value, el), field = el.closest('.field');
    field.classList.toggle('invalid', !!msg);
    qs('.err', field).textContent = msg;
    el.setAttribute('aria-invalid', !!msg);
    return !msg;
  }
  qsa('input,select,textarea', form).forEach(function (el) {
    el.addEventListener('blur', function () { if (rules[el.name]) check(el); });
    el.addEventListener('input', function () { if (el.closest('.field').classList.contains('invalid')) check(el); });
  });
  /* 견적서 헤더: 작성일 / 접수번호 */
  function newDoc() {
    var d = new Date(), z = function (n) { return ('0' + n).slice(-2); };
    qs('#q-date').textContent = d.getFullYear() + '.' + z(d.getMonth() + 1) + '.' + z(d.getDate());
    qs('#q-no').textContent = '#MOOD-' + ('000' + (Math.floor(Math.random() * 9000) + 1)).slice(-4);
  }
  newDoc();
  /* 예상 견적 (가상 단가, 평당 만 원) */
  var UNIT = { '아파트 리모델링': [150, 175], '상가 · 매장 인테리어': [200, 240], '주택 · 한옥 시공': [220, 280], '부분 시공 (욕실·주방 등)': [100, 150] };
  function fmt(n) { return n >= 10000 ? (n / 10000).toFixed(1).replace(/\.0$/, '') + '억' : n.toLocaleString('ko-KR') + '만'; }
  function estimate() {
    var u = UNIT[form.elements.type.value], size = +form.elements.size.value, out = qs('#q-est');
    if (!u || !(size >= 1 && size <= 500)) { out.textContent = '—'; return; }
    var lo = Math.round(u[0] * size / 100) * 100, hi = Math.round(u[1] * size / 100) * 100;
    out.textContent = '약 ' + fmt(lo) + ' ~ ' + fmt(hi) + ' 원';
  }
  ['type', 'size'].forEach(function (n) { form.elements[n].addEventListener('input', estimate); form.elements[n].addEventListener('change', estimate); });
  var phone = form.elements.phone;
  phone.addEventListener('input', function () {
    var d = phone.value.replace(/\D/g, '').slice(0, 11);
    phone.value = d.length > 7 ? d.replace(/(\d{3})(\d{3,4})(\d{0,4})/, '$1-$2-$3') : d.length > 3 ? d.replace(/(\d{3})(\d+)/, '$1-$2') : d;
  });
  form.elements.date.min = new Date().toISOString().slice(0, 10);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = null;
    qsa('input,select,textarea', form).forEach(function (el) { if (!check(el) && !bad) bad = el; });
    if (bad) { bad.focus(); return; }
    form.hidden = true;
    var done = qs('#done'); done.classList.add('show');
    qs('#done-no').textContent = qs('#q-no').textContent;
    qs('#done-name').textContent = form.elements.name.value.trim();
    done.focus();
  });
  qs('#again').addEventListener('click', function () {
    form.reset(); form.hidden = false; qs('#done').classList.remove('show'); newDoc(); estimate();
    qsa('.field.invalid', form).forEach(function (f) { f.classList.remove('invalid'); });
  });
})();
