// Interactions. Everything here works without the motion library.
(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var scrollBehavior = reduceMotion ? 'auto' : 'smooth';

  if (window.lucide) window.lucide.createIcons();

  /* ---------- Promo bar ---------- */
  var promo = $('.promo-bar');
  if (promo && !document.documentElement.classList.contains('promo-closed')) {
    var slides = $$('.promo-slide', promo);
    var box = $('.promo-slides', promo);
    var pause = $('.promo-pause', promo);
    var current = 0, timer = null, userPaused = false, hovered = false, focused = false;
    var setInert = function () { slides.forEach(function (s, i) { s.inert = i !== current; }); };
    var show = function (index) {
      var old = slides[current];
      current = (index + slides.length) % slides.length;
      old.classList.remove('is-active');
      old.classList.add('is-leaving');
      setTimeout(function () { old.classList.remove('is-leaving'); }, 450);
      slides[current].classList.remove('is-leaving');
      slides[current].classList.add('is-active');
      setInert();
    };
    var sync = function () {
      var run = !reduceMotion && !userPaused && !hovered && !focused;
      clearInterval(timer);
      timer = run ? setInterval(function () { show(current + 1); }, 4000) : null;
      box.setAttribute('aria-live', run ? 'off' : 'polite');
    };
    promo.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovered = true; sync(); } });
    promo.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hovered = false; sync(); } });
    box.addEventListener('focusin', function (e) { focused = e.target.matches(':focus-visible'); sync(); });
    box.addEventListener('focusout', function () { focused = false; sync(); });
    pause.addEventListener('click', function () {
      userPaused = !userPaused;
      pause.classList.toggle('is-paused', userPaused);
      pause.setAttribute('aria-label', userPaused ? 'Váltakozás folytatása' : 'Váltakozás szüneteltetése');
      sync();
    });
    $('.promo-prev', promo).addEventListener('click', function () { show(current - 1); });
    $('.promo-next', promo).addEventListener('click', function () { show(current + 1); });
    $('.promo-close', promo).addEventListener('click', function () {
      clearInterval(timer);
      document.documentElement.classList.add('promo-closed');
      try { sessionStorage.setItem('promoBarClosed', '1'); } catch (e) {}
    });
    setInert();
    sync();
  }

  /* ---------- Menu ---------- */
  var burger = $('.hamburger');
  var menu = $('.menu');
  var setMenu = function (open) {
    menu.classList.toggle('open', open);
    burger.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    menu.inert = !open;
  };
  burger.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); }
  });
  document.addEventListener('click', function (e) {
    if (menu.classList.contains('open') && !e.target.closest('.header')) setMenu(false);
  });

  /* ---------- Order buttons: price cards go to contact, the others to prices ---------- */
  $$('.cta-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = document.getElementById(btn.closest('.price-card') ? 'kapcsolat' : 'arak');
      setMenu(false);
      target.scrollIntoView({ behavior: scrollBehavior });
    });
  });

  /* ---------- Demo social buttons: a small pop, nothing opens ---------- */
  $$('.social-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (reduceMotion || !btn.animate) return;
      btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3) rotate(-8deg)' }, { transform: 'scale(1)' }],
        { duration: 450, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    });
  });

  var press = function (buttons, active) {
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === active)); });
  };

  /* ---------- Room photo and hotspots ---------- */
  var rooms = {
    konyha: { img: 'kitchen', alt: 'Konyha takarítás közben', spots: [[28, 32, 'Páraelszívó eleje, szekrényfrontok letörlése'], [52, 62, 'Munkalap fertőtlenítése, tűzhely tisztítása'], [78, 45, 'Edények elmosogatása, szemét kivitele']] },
    szobak: { img: 'bedroom', alt: 'Hálószoba takarítás közben', spots: [[26, 28, 'Üvegfelületek, tükrök tisztítása'], [50, 68, 'Könnyű tárgyak és alattuk lévő felület, porszívózás/felmosás az ágy alatt'], [74, 42, 'Ágy megvetése, felületek rendbetétele, padló porszívózása/felmosása']] },
    furdoszoba: { img: 'bathroom', alt: 'Fürdőszoba takarítás közben', spots: [[30, 58, 'WC fertőtlenítése, csaptelepek fényesítése'], [58, 30, 'Padló porszívózása, felmosása; kád tisztítása'], [80, 62, 'Vízkő eltávolítása, mosdókagyló tisztítása']] },
    bejarat: { img: null, alt: 'Bejárat / Előszoba takarítás közben', spots: [[22, 30, 'Bejárati ajtó és tok letörlése'], [50, 74, 'Cipők elrendezése, cipőtartó polc letörlése'], [80, 30, 'Padló porszívózása, felmosása']] }
  };
  var roomImage = document.getElementById('roomImage');
  var hotspots = document.getElementById('roomHotspots');
  var renderSpots = function (room) {
    hotspots.textContent = '';
    room.spots.forEach(function (spot) {
      var wrap = document.createElement('div');
      wrap.className = 'hotspot' + (spot[0] >= 65 ? ' right' : spot[0] <= 35 ? ' left' : '');
      wrap.style.left = spot[0] + '%';
      wrap.style.top = spot[1] + '%';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', spot[2]);
      btn.setAttribute('aria-expanded', 'false');
      var tip = document.createElement('div');
      tip.className = 'hotspot-tip';
      tip.textContent = spot[2];
      btn.addEventListener('click', function () {
        var open = !wrap.classList.contains('open');
        $$('.hotspot', hotspots).forEach(function (w) {
          w.classList.remove('open');
          $('button', w).setAttribute('aria-expanded', 'false');
        });
        wrap.classList.toggle('open', open);
        btn.setAttribute('aria-expanded', String(open));
      });
      wrap.appendChild(btn);
      wrap.appendChild(tip);
      hotspots.appendChild(wrap);
    });
  };
  var roomTabs = $$('.room-tab');
  roomTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var room = rooms[tab.dataset.room];
      press(roomTabs, tab);
      if (room.img) {
        var base = 'images/opt/room-' + room.img;
        roomImage.srcset = base + '-720.webp 720w, ' + base + '-1200.webp 1200w';
        roomImage.src = base + '-720.webp';
      } else {
        roomImage.removeAttribute('srcset');
        roomImage.src = 'images/placeholder-entry.svg';
      }
      roomImage.alt = room.alt;
      renderSpots(room);
    });
  });
  renderSpots(rooms.konyha);

  /* ---------- Price toggle ---------- */
  var bills = $$('.bill');
  bills.forEach(function (btn) {
    btn.addEventListener('click', function () {
      press(bills, btn);
      $$('.price').forEach(function (el) {
        el.textContent = el.dataset[btn.dataset.billing];
        el.classList.remove('flip');
        void el.offsetWidth;
        el.classList.add('flip');
      });
    });
  });

  /* ---------- FAQ ---------- */
  var setAnswer = function (button, open) {
    button.setAttribute('aria-expanded', String(open));
    var item = button.closest('.qa');
    item.classList.toggle('open', open);
    $('.qa-a', item).inert = !open;
  };
  var questions = $$('.qa-q');
  questions.forEach(function (q) {
    q.addEventListener('click', function () {
      var open = q.getAttribute('aria-expanded') !== 'true';
      questions.forEach(function (other) { setAnswer(other, false); });
      setAnswer(q, open);
    });
  });
  var faqTabs = $$('.faq-tab');
  faqTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      press(faqTabs, tab);
      $$('.qa').forEach(function (item) {
        item.hidden = item.dataset.faqCategory !== tab.dataset.faqCategory;
        if (item.hidden) setAnswer($('.qa-q', item), false);
      });
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    });
  });

  /* ---------- Team ---------- */
  var members = $$('.member');
  members.forEach(function (member) {
    member.addEventListener('click', function () {
      var open = member.getAttribute('aria-expanded') !== 'true';
      members.forEach(function (m) { m.setAttribute('aria-expanded', 'false'); });
      member.setAttribute('aria-expanded', String(open));
    });
  });

  /* ---------- Floating button: after the hero, never over the contact block or footer notice ---------- */
  var fab = $('.fab');
  if ('IntersectionObserver' in window) {
    var seen = new Map();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { seen.set(e.target, e.isIntersecting); });
      var hide = Array.from(seen.values()).some(Boolean);
      fab.classList.toggle('is-visible', !hide);
      fab.inert = hide;
    });
    $$('.hero, .contact, .footer-bottom').forEach(function (el) { io.observe(el); });
  }
})();
