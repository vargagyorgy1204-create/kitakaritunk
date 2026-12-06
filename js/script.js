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

  /* ---------- Order buttons (menu, price cards, round badge) all go to the quote form ---------- */
  $$('.cta-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = document.getElementById('ajanlat');
      var card = btn.closest('.price-card');
      // A price card carries over what is being priced: subscription or one-off.
      if (card) pickService($('.bill[data-billing="subscription"]').getAttribute('aria-pressed') === 'true' ? 'Előfizetéses rendszeres takarítás' : 'Alap takarítás');
      setMenu(false);
      target.scrollIntoView({ behavior: scrollBehavior });
    });
  });

  /* ---------- Demo quote form: checked here, never sent anywhere ---------- */
  var form = $('.quote-form');
  var done = $('.quote-done');
  var announce = $('.quote-announce');
  var today = function () {
    var d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  };
  form.elements.idopont.min = today();
  // Each returns an error message, or nothing when the value is fine.
  var checks = {
    nev: function (v) { if (v.trim().length < 2) return 'Kérjük, adja meg a nevét.'; },
    telefon: function (v) {
      // Hungarian mobile: +36 / 0036 / 06, then 20, 30, 31, 50 or 70 and seven digits.
      if (!/^(\+36|0036|06)(20|30|31|50|70)\d{7}$/.test(v.replace(/[\s\-\/().]/g, ''))) return 'Magyar mobilszámot adjon meg, például: +36 30 000 0000.';
    },
    szolgaltatas: function (v) { if (!v) return 'Kérjük, válasszon szolgáltatást.'; },
    alapterulet: function (v) { if (!/^\d+$/.test(v) || v < 10 || v > 2000) return 'Az alapterületet 10 és 2000 m² között adja meg.'; },
    idopont: function (v) {
      if (!v) return 'Kérjük, válasszon időpontot.';
      if (v < today()) return 'A kívánt időpont nem lehet a múltban.';
    },
    adatkezeles: function (v, el) { if (!el.checked) return 'Az ajánlatkéréshez szükséges a hozzájárulása.'; }
  };
  var showError = function (el, message) {
    var box = document.getElementById(el.id + '-hiba');
    el.setAttribute('aria-invalid', String(!!message));
    // The message is only linked while it is visible, so it is never read out early.
    if (message) { $('span', box).textContent = message; el.setAttribute('aria-describedby', box.id); }
    else el.removeAttribute('aria-describedby');
    box.hidden = !message;
  };
  var validate = function (el) {
    var message = checks[el.id](el.value, el);
    showError(el, message);
    return message;
  };
  var edited = new WeakSet();
  Object.keys(checks).forEach(function (id) {
    var el = form.elements[id];
    el.setAttribute('aria-invalid', 'false');
    // Complain only after a field was edited and left; stop as soon as it is fixed.
    el.addEventListener('input', function () {
      edited.add(el);
      if (el.getAttribute('aria-invalid') === 'true' && !checks[id](el.value, el)) showError(el);
    });
    el.addEventListener('change', function () {
      edited.add(el);
      if (el.type === 'checkbox' || el.tagName === 'SELECT') validate(el);
    });
    el.addEventListener('blur', function () {
      if (!edited.has(el)) return;
      var message = validate(el);
      announce.textContent = message ? el.labels[0].textContent.trim() + ': ' + message : '';
    });
  });
  var refresh = function () { if (window.ScrollTrigger) window.ScrollTrigger.refresh(); };
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var wrong = Object.keys(checks).map(function (id) { return form.elements[id]; }).filter(function (el) { return validate(el); });
    announce.textContent = '';
    if (wrong.length) { wrong[0].focus(); refresh(); return; }
    done.style.minHeight = form.offsetHeight + 'px';
    form.reset();
    form.hidden = true;
    done.hidden = false;
    done.focus({ preventScroll: true });
    refresh();
  });
  var reopen = function () {
    done.hidden = true;
    form.hidden = false;
    refresh();
  };
  $('.quote-again').addEventListener('click', function () { reopen(); form.elements.nev.focus(); });
  var pickService = function (name) {
    if (!done.hidden) reopen();
    form.elements.szolgaltatas.value = name;
    showError(form.elements.szolgaltatas);
  };
  $$('[data-service]').forEach(function (link) {
    link.addEventListener('click', function () { pickService(link.dataset.service); });
  });

  /* ---------- Job links: land on the phone number and light up the line about applying ---------- */
  var jobLine = $('.job-line');
  var lit = null, watcher = null;
  $$('.job-link').forEach(function (link) {
    link.addEventListener('click', function () {
      clearTimeout(lit);
      jobLine.classList.remove('is-lit');
      if (watcher) watcher.disconnect();
      // Start once the line has scrolled into view, so the whole flash is seen.
      watcher = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        watcher.disconnect();
        jobLine.classList.add('is-lit');
        lit = setTimeout(function () { jobLine.classList.remove('is-lit'); }, 2600);
      }, { threshold: 1 });
      watcher.observe(jobLine);
    });
  });

  /* ---------- Privacy notice: a native modal (Esc closes it and focus returns by itself) ---------- */
  $('.privacy-open').addEventListener('click', function () { $('.privacy').showModal(); });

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
