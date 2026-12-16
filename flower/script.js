/* 모란 플라워 — 공통 스크립트 (메뉴, 등장 효과, 상품 필터/모달, 주문 폼 검증) */
(function () {
  'use strict';

  /* 상품 데이터 — 실제 사진 교체: img:"images/파일명.jpg" 만 채우면 카드·모달에 자동 적용됩니다. */
  var PRODUCTS = [
    { id:'p1', cat:'bouquet', name:'로즈 & 피오니 시그니처', price:68000, tag:'BEST', g:'linear-gradient(135deg,#f6c9d4,#c2677f)', img:'', desc:'로즈와 작약을 중심으로 한 대표 꽃다발. 기념일·프러포즈에 가장 많이 찾으시는 구성입니다.', items:['장미·작약·유칼립투스','크기: 중(지름 약 30cm)','당일배송 가능(오후 3시 전 주문)'] },
    { id:'p2', cat:'bouquet', name:'졸업 축하 튤립 부케', price:45000, tag:'시즌', g:'linear-gradient(135deg,#fde2c8,#f0a37f)', img:'', desc:'봄빛 튤립과 프리지어로 만든 졸업식 꽃다발. 포토존에서 예쁘게 나오는 컬러 조합입니다.', items:['튤립·프리지어·스타티스','크기: 중','졸업 시즌 사전 예약 권장'] },
    { id:'p3', cat:'bouquet', name:'상견례 소프트 핑크 꽃다발', price:59000, tag:'', g:'linear-gradient(135deg,#fbeff2,#e7a7b8)', img:'', desc:'단정하고 부담스럽지 않은 파스텔 톤. 상견례·부모님 선물용으로 추천드립니다.', items:['라넌큘러스·스프레이장미·안개','크기: 중','메시지 카드 무료'] },
    { id:'p4', cat:'bouquet', name:'미니 데일리 부케', price:32000, tag:'', g:'linear-gradient(135deg,#f9efc9,#e8b94f)', img:'', desc:'가볍게 건네기 좋은 미니 사이즈. 감사·사과·생일 선물로 인기입니다.', items:['미니 거베라·왁스플라워','크기: 소','퀵배송 가능'] },
    { id:'p5', cat:'plant', name:'올리브 트리 화분', price:52000, tag:'BEST', g:'linear-gradient(135deg,#e3ebe2,#7f9a82)', img:'', desc:'개업·이사 선물로 사랑받는 올리브 나무. 도자 화기에 담아 드립니다.', items:['높이 약 60cm','도자 화기 포함','관리 안내문 동봉'] },
    { id:'p6', cat:'plant', name:'유칼립투스 행잉 화분', price:38000, tag:'', g:'linear-gradient(135deg,#d6e4d8,#5b7560)', img:'', desc:'은은한 향의 유칼립투스. 공간 어디에나 잘 어울리는 감성 화분입니다.', items:['높이 약 40cm','마크라메 행거 포함','햇빛 잘 드는 곳 권장'] },
    { id:'p7', cat:'plant', name:'개업 축하 난 화분', price:75000, tag:'', g:'linear-gradient(135deg,#f3e3f0,#b88bb0)', img:'', desc:'격식 있는 개업·승진 선물. 리본 문구를 원하시는 대로 작성해 드립니다.', items:['호접란 2대','리본·문구 제작 포함','전국 배송 가능'] },
    { id:'p8', cat:'plant', name:'스투키 미니 세트', price:24000, tag:'', g:'linear-gradient(135deg,#eef3e6,#9bb28c)', img:'', desc:'관리가 쉬운 스투키 3종 세트. 사무실 책상용 선물로 좋습니다.', items:['스투키 3종','소형 토분','택배 안전 포장'] },
    { id:'p9', cat:'subscription', name:'주간 꽃 구독 (월 4회)', price:96000, tag:'인기', g:'linear-gradient(135deg,#fde7ea,#d98aa0)', img:'', desc:'매주 제철 꽃으로 구성된 꽃다발이 문 앞에 도착합니다. 요일·시간은 선택하세요.', items:['주 1회 / 월 4회','제철 꽃 랜덤 구성','일시정지·해지 언제든 가능'] },
    { id:'p10', cat:'subscription', name:'격주 꽃 구독 (월 2회)', price:52000, tag:'', g:'linear-gradient(135deg,#f9e6d6,#e3a77f)', img:'', desc:'부담 없이 시작하는 구독. 집과 사무실의 분위기를 가볍게 바꿔보세요.', items:['2주 1회 / 월 2회','제철 꽃 구성','택배 또는 퀵 선택'] },
    { id:'p11', cat:'subscription', name:'사무실·카페 플라워 구독', price:150000, tag:'B2B', g:'linear-gradient(135deg,#dfe9e0,#6f8d74)', img:'', desc:'매장·사무실용 중대형 화병 정기 교체. 세금계산서 발행이 가능합니다.', items:['월 4회 / 대형 화병','교체·수거 서비스','세금계산서 발행'] },
    { id:'p12', cat:'wedding', name:'웨딩 부케 & 부토니에', price:180000, tag:'', g:'linear-gradient(135deg,#ffffff,#e9c3cd)', img:'', desc:'드레스·콘셉트에 맞춘 맞춤 제작. 촬영 전 상담으로 컬러와 형태를 정합니다.', items:['신부 부케 + 부토니에 1','사전 상담 1회','웨딩일 1주 전 확정'] },
    { id:'p13', cat:'wedding', name:'행사·공간 플라워 장식', price:350000, tag:'문의', g:'linear-gradient(135deg,#f0e4d7,#a8836b)', img:'', desc:'웨딩홀·돌잔치·브랜드 행사 공간 장식. 현장 설치까지 도와드립니다.', items:['규모별 견적','현장 설치·철거','방문 상담 가능'] },
    { id:'p14', cat:'wedding', name:'플라워 샤워 & 포토테이블', price:120000, tag:'', g:'linear-gradient(135deg,#f6dfe5,#9bb28c)', img:'', desc:'스몰웨딩·상견례 식사 자리에 어울리는 포토테이블 세팅입니다.', items:['테이블 센터피스','플라워 샤워 꽃잎','설치 포함(서울·경기)'] }
  ];
  var CATS = { bouquet:'꽃다발', plant:'화분', subscription:'정기구독', wedding:'웨딩·행사' };
  var won = function (n) { return n.toLocaleString('ko-KR') + '원'; };
  var qs = function (s, r) { return (r || document).querySelector(s); };
  var qsa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* 이미지 영역: 그라데이션 기본 + img 값이 있으면 <img> 덮어쓰기 */
  function phHTML(p) {
    var img = p.img ? '<img src="' + p.img + '" alt="' + p.name + '" loading="lazy">' : '';
    return '<div class="ph" style="--g:' + p.g + '" role="img" aria-label="' + p.name + ' 이미지 자리">' + img + (p.img ? '' : '<span class="blossom" aria-hidden="true">✿</span>') + '</div>';
  }
  function cardInner(p) {
    return (p.tag ? '<span class="tag">' + p.tag + '</span>' : '') + phHTML(p) +
      '<div class="info"><span class="cat">' + CATS[p.cat] + '</span><span class="name">' + p.name + '</span><span class="price">' + won(p.price) + (p.cat === 'subscription' ? ' ~' : '') + '</span></div>';
  }

  /* ---------- 모바일 메뉴 ---------- */
  var btn = qs('.menu-btn'), links = qs('.nav-links');
  if (btn && links) {
    var setMenu = function (open) {
      links.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open);
      btn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    };
    btn.addEventListener('click', function () { setMenu(!links.classList.contains('open')); });
    links.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth >= 860) setMenu(false); });
  }

  /* ---------- 홈: 인기 상품 ---------- */
  var featured = qs('#featured');
  if (featured) {
    featured.innerHTML = PRODUCTS.filter(function (p) { return ['p1', 'p2', 'p5', 'p9'].indexOf(p.id) > -1; })
      .map(function (p) { return '<a class="product reveal" href="shop.html?item=' + p.id + '" style="text-decoration:none">' + cardInner(p) + '</a>'; }).join('');
  }

  /* ---------- 상품 목록 / 필터 / 모달 ---------- */
  var grid = qs('#productGrid');
  if (grid) {
    var count = qs('#resultCount'), current = 'all';
    var modal = qs('#productModal'), lastFocus = null;

    var render = function () {
      var list = PRODUCTS.filter(function (p) { return current === 'all' || p.cat === current; });
      grid.innerHTML = list.map(function (p) {
        return '<button type="button" class="product reveal in" data-id="' + p.id + '" aria-haspopup="dialog">' + cardInner(p) + '</button>';
      }).join('');
      count.textContent = list.length + '개의 상품';
    };
    qsa('.chip').forEach(function (c) {
      c.addEventListener('click', function () {
        current = c.dataset.cat;
        qsa('.chip').forEach(function (x) { x.setAttribute('aria-pressed', x === c); });
        render();
      });
    });

    var openModal = function (id, trigger) {
      var p = PRODUCTS.filter(function (x) { return x.id === id; })[0];
      if (!p) return;
      lastFocus = trigger || document.activeElement;
      qs('#modalImg').innerHTML = phHTML(p);
      qs('#modalCat').textContent = CATS[p.cat];
      qs('#modalTitle').textContent = p.name;
      qs('#modalPrice').textContent = won(p.price) + (p.cat === 'subscription' ? ' ~' : '');
      qs('#modalDesc').textContent = p.desc;
      qs('#modalList').innerHTML = p.items.map(function (i) { return '<li>' + i + '</li>'; }).join('');
      qs('#modalOrder').href = 'order.html?product=' + p.cat;
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
      qs('.modal-close', modal).focus();
    };
    var closeModal = function () {
      modal.classList.remove('open');
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    };
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('.product');
      if (b) openModal(b.dataset.id, b);
    });
    modal.addEventListener('click', function (e) { if (e.target.hasAttribute('data-close')) closeModal(); });
    document.addEventListener('keydown', function (e) {
      if (!modal.classList.contains('open')) return;
      if (e.key === 'Escape') closeModal();
      if (e.key === 'Tab') { /* 포커스 트랩 */
        var f = qsa('button,a[href]', modal).filter(function (x) { return x.offsetParent !== null; });
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    render();
    var params = new URLSearchParams(location.search);
    if (params.get('item')) openModal(params.get('item'));
  }

  /* ---------- 주문 폼 ---------- */
  var form = qs('#orderForm');
  if (form) {
    var dateInput = qs('#date');
    var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    dateInput.min = today.toISOString().slice(0, 10);
    var pre = new URLSearchParams(location.search).get('product');
    if (pre) qs('#product').value = pre;

    var msg = qs('#message'), cnt = qs('#msgCount');
    msg.addEventListener('input', function () { cnt.textContent = msg.value.length + ' / 60'; });

    var rules = {
      method: function () { return !!form.querySelector('[name=method]:checked'); },
      date: function () { return !!dateInput.value && dateInput.value >= dateInput.min; },
      product: function () { return !!qs('#product').value; },
      budget: function () { return !!qs('#budget').value; },
      name: function () { return qs('#name').value.trim().length >= 2; },
      phone: function () { return /^01[016789]-?\d{3,4}-?\d{4}$/.test(qs('#phone').value.trim()); },
      agree: function () { return qs('#agree').checked; }
    };
    var mark = function (key, ok) {
      var box = qs('[data-field="' + key + '"]');
      if (!box) return;
      box.classList.toggle('invalid', !ok);
      var ctl = box.querySelector('input,select,textarea');
      if (ctl) ctl.setAttribute('aria-invalid', !ok);
    };
    Object.keys(rules).forEach(function (k) {
      var box = qs('[data-field="' + k + '"]');
      qsa('input,select', box).forEach(function (el) {
        el.addEventListener('change', function () { mark(k, rules[k]()); });
        if (k === 'name' || k === 'phone') el.addEventListener('blur', function () { mark(k, rules[k]()); });
      });
    });
    qs('#phone').addEventListener('input', function (e) {
      var d = e.target.value.replace(/\D/g, '').slice(0, 11);
      e.target.value = d.length > 7 ? d.replace(/(\d{3})(\d{3,4})(\d{4})/, '$1-$2-$3') : d.length > 3 ? d.replace(/(\d{3})(\d+)/, '$1-$2') : d;
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstBad = null;
      Object.keys(rules).forEach(function (k) {
        var ok = rules[k]();
        mark(k, ok);
        if (!ok && !firstBad) firstBad = qs('[data-field="' + k + '"]');
      });
      if (firstBad) {
        firstBad.scrollIntoView({ behavior: 'smooth', block: 'center' });
        var c = firstBad.querySelector('input,select'); if (c) c.focus({ preventScroll: true });
        return;
      }
      var text = function (id) { var s = qs('#' + id); return s.options ? s.options[s.selectedIndex].text : s.value; };
      qs('#sName').textContent = qs('#name').value.trim();
      qs('#sMethod').textContent = form.querySelector('[name=method]:checked').value;
      qs('#sDate').textContent = qs('#date').value;
      qs('#sProduct').textContent = text('product');
      form.hidden = true;
      var ok = qs('#success'); ok.classList.add('show');
      ok.setAttribute('tabindex', '-1'); ok.focus();
      ok.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    qs('#again').addEventListener('click', function () {
      form.reset(); form.hidden = false; qs('#success').classList.remove('show'); cnt.textContent = '0 / 60';
      qsa('.invalid', form).forEach(function (x) { x.classList.remove('invalid'); });
    });
  }

  /* ---------- 스크롤 등장 효과 ---------- */
  var targets = qsa('.reveal:not(.in)');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    targets.forEach(function (t, i) { t.style.setProperty('--d', (i % 4) * 0.08 + 's'); io.observe(t); });
  } else { targets.forEach(function (t) { t.classList.add('in'); }); }

  var y = qs('#year'); if (y) y.textContent = new Date().getFullYear();
})();
