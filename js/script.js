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
    var current = 0, timer = null, hovered = false, focused = false;
    // One cycle: every message once, then back to the second (the VarBro one) and stay there.
    var turns = slides.length, rest = 1;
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
      var run = !reduceMotion && !hovered && !focused && turns > 0;
      clearInterval(timer);
      timer = run ? setInterval(function () {
        turns -= 1;
        show(turns ? current + 1 : rest);
        if (!turns) sync();
      }, 4000) : null;
      box.setAttribute('aria-live', run ? 'off' : 'polite');
    };
    promo.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovered = true; sync(); } });
    promo.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hovered = false; sync(); } });
    box.addEventListener('focusin', function (e) { focused = e.target.matches(':focus-visible'); sync(); });
    box.addEventListener('focusout', function () { focused = false; sync(); });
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

  /* ---------- Order buttons: price cards and the round badge go to contact, the menu one to prices ---------- */
  $$('.cta-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = document.getElementById(btn.closest('.price-card') || btn.classList.contains('fab') ? 'kapcsolat' : 'arak');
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

  /* ---------- Room tour: tabs and hotspots; on tall desktop screens scrolling drives it ---------- */
  var tour = $('.tour');
  var views = $$('.room-view', tour);
  var roomTabs = $$('.room-tab', tour);
  // Which corner of the card sits on the spot: the one matching the spot's quarter of the picture.
  // If that card would leave the picture or hide another spot (small screens), it goes underneath.
  var placeCard = function (spot) {
    var view = spot.closest('.room-view'), tip = $('.hotspot-tip', spot);
    spot.classList.remove('q-tl', 'q-tr', 'q-bl', 'q-br', 'q-under');
    var box = view.getBoundingClientRect(), dot = $('button', spot).getBoundingClientRect();
    var x = dot.left + dot.width / 2 - box.left, y = dot.top + dot.height / 2 - box.top;
    var left = x < box.width / 2, top = y < box.height / 2;
    var corner = 'q-' + (top ? 't' : 'b') + (left ? 'l' : 'r');
    spot.classList.add(corner);
    if (tour.classList.contains('is-pinned')) return;
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var x0 = box.left + (left ? x : x - w), y0 = box.top + (top ? y : y - h);
    var fits = x0 >= box.left && x0 + w <= box.right && y0 >= box.top && y0 + h <= box.bottom;
    var covers = $$('.hotspot button', view).some(function (b) {
      var r = b.getBoundingClientRect();
      return !spot.contains(b) && r.left < x0 + w && r.right > x0 && r.top < y0 + h && r.bottom > y0;
    });
    // Narrow pictures leave no room for a corner card beside the cleaner.
    if (!fits || covers || box.width < 850) {
      spot.classList.remove(corner);
      spot.classList.add('q-under');
    }
  };
  var openSpot = function (spot) {
    $$('.hotspot', tour).forEach(function (s) {
      s.classList.toggle('open', s === spot);
      $('button', s).setAttribute('aria-expanded', String(s === spot));
    });
    if (spot) placeCard(spot);
  };
  var showRoom = function (index) {
    views.forEach(function (v, i) {
      v.classList.toggle('is-active', i === index);
      v.inert = i !== index;
    });
    press(roomTabs, roomTabs[index]);
    // Bring the chosen tab into the middle of the sideways-scrolling row.
    var tab = roomTabs[index], row = tab.parentNode;
    row.scrollLeft += tab.getBoundingClientRect().left + tab.offsetWidth / 2 - row.getBoundingClientRect().left - row.clientWidth / 2;
  };

  var pinQuery = window.matchMedia('(min-width: 900px) and (min-height: 520px) and (prefers-reduced-motion: no-preference)');
  var stick = $('.tour-stick', tour);
  var bar = $('.tour-progress span', tour);
  var nativeTimeline = window.CSS && CSS.supports('animation-timeline', 'scroll()') && CSS.supports('animation-range', '0% 100%');
  var PER_ROOM = 3, STEPS = views.length * PER_ROOM, step = -1;
  var track = function () { return tour.offsetHeight - stick.offsetHeight; };
  var stickTop = function () { return parseFloat(getComputedStyle(stick).top) || 0; };
  var follow = function () {
    if (!tour.classList.contains('is-pinned')) return;
    var done = Math.min(1, Math.max(0, (stickTop() - tour.getBoundingClientRect().top) / track()));
    if (!nativeTimeline) bar.style.transform = 'scaleX(' + done + ')';
    var next = Math.min(STEPS - 1, Math.floor(done * STEPS));
    if (next === step) return;
    step = next;
    var room = Math.floor(step / PER_ROOM);
    showRoom(room);
    openSpot($$('.hotspot', views[room])[step % PER_ROOM]);
  };
  var setPin = function () {
    tour.classList.toggle('is-pinned', pinQuery.matches);
    step = -1;
    openSpot(null);
    follow();
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  };
  window.addEventListener('scroll', follow, { passive: true });
  window.addEventListener('resize', function () {
    follow();
    var open = $('.hotspot.open', tour);
    if (open) placeCard(open);
  });
  pinQuery.addEventListener('change', setPin);
  setPin();

  roomTabs.forEach(function (tab, index) {
    tab.addEventListener('click', function () {
      if (tour.classList.contains('is-pinned')) {
        // Jump to this room's first step; the images crossfade.
        var start = tour.getBoundingClientRect().top + window.scrollY - stickTop();
        step = -1;
        window.scrollTo({ top: start + track() * (index * PER_ROOM + 0.5) / STEPS, behavior: 'instant' });
        follow();
      } else {
        showRoom(index);
        openSpot(null);
      }
    });
  });
  $$('.hotspot', tour).forEach(function (spot) {
    $('button', spot).addEventListener('click', function () { openSpot(spot.classList.contains('open') ? null : spot); });
  });
  document.addEventListener('keydown', function (e) {
    var open = e.key === 'Escape' && $('.hotspot.open', tour);
    if (!open) return;
    var hadFocus = tour.contains(document.activeElement);
    openSpot(null);
    if (hadFocus) $('button', open).focus();
  });

  /* ---------- Quality photo: gentle tilt and glare following a mouse ---------- */
  if (!reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('.depth').forEach(function (box) {
      var card = $('.depth-tilt', box);
      var set = function (x, y) {   // -0.5 .. 0.5 from the middle; 12deg across gives 6deg at the edges
        card.style.setProperty('--ry', (x * 12) + 'deg');
        card.style.setProperty('--rx', (y * -12) + 'deg');
        card.style.setProperty('--gx', (x * 70) + '%');
        card.style.setProperty('--gy', (y * 70) + '%');
      };
      box.addEventListener('pointermove', function (e) {
        var r = box.getBoundingClientRect();
        box.classList.add('is-tilting');
        set((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
      });
      box.addEventListener('pointerleave', function () {
        box.classList.remove('is-tilting');
        set(0, 0);
      });
    });
  }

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
    $$('.hero, .tour, .contact, .footer-bottom').forEach(function (el) { io.observe(el); });
  }
})();
