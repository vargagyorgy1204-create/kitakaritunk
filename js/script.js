document.addEventListener('DOMContentLoaded', function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (window.lucide) window.lucide.createIcons();

  /* ---------- Promo bar: rotating showcase messages ---------- */
  var promoBar = document.getElementById('promoBar');
  if (promoBar && !document.documentElement.classList.contains('promo-closed')) {
    var slides = promoBar.querySelectorAll('.promo-slide');
    var slidesBox = document.getElementById('promoSlides');
    var pauseBtn = promoBar.querySelector('.promo-pause');
    var current = 0, timer = null, userPaused = false, hovered = false, focused = false;

    function showSlide(index) {
      var old = slides[current];
      current = (index + slides.length) % slides.length;
      if (slides[current] === old) return;
      old.classList.remove('is-active');
      old.classList.add('is-leaving');
      setTimeout(function () { old.classList.remove('is-leaving'); }, 450);
      slides[current].classList.remove('is-leaving');
      slides[current].classList.add('is-active');
    }
    function syncRotation() {
      var run = !reduceMotion && !userPaused && !hovered && !focused;
      clearInterval(timer);
      timer = run ? setInterval(function () { showSlide(current + 1); }, 4000) : null;
      // Announce changes only when they are not automatic.
      slidesBox.setAttribute('aria-live', run ? 'off' : 'polite');
    }

    // Mouse only: on touch screens a tap would leave the bar stuck in "hover".
    promoBar.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovered = true; syncRotation(); } });
    promoBar.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hovered = false; syncRotation(); } });
    // Keyboard focus inside a message pauses; the control buttons do not, so "play" works.
    slidesBox.addEventListener('focusin', function (e) { focused = e.target.matches(':focus-visible'); syncRotation(); });
    slidesBox.addEventListener('focusout', function () { focused = false; syncRotation(); });

    pauseBtn.addEventListener('click', function () {
      userPaused = !userPaused;
      pauseBtn.classList.toggle('is-paused', userPaused);
      pauseBtn.setAttribute('aria-label', userPaused ? 'Váltakozás folytatása' : 'Váltakozás szüneteltetése');
      syncRotation();
    });
    promoBar.querySelector('.promo-prev').addEventListener('click', function () { showSlide(current - 1); });
    promoBar.querySelector('.promo-next').addEventListener('click', function () { showSlide(current + 1); });
    promoBar.querySelector('.promo-close').addEventListener('click', function () {
      clearInterval(timer);
      document.documentElement.classList.add('promo-closed');
      try { sessionStorage.setItem('promoBarClosed', '1'); } catch (e) {}
    });
    syncRotation();
  }

  /* ---------- Mobile menu ---------- */
  var hamburger = document.querySelector('.hamburger');
  var mobileNav = document.querySelector('.mobile-nav');
  if (hamburger && mobileNav) {
    hamburger.addEventListener('click', function () {
      var isOpen = mobileNav.classList.toggle('open');
      hamburger.classList.toggle('open', isOpen);
      hamburger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        mobileNav.classList.remove('open');
        hamburger.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
      });
    });
  }
  /* ---------- Demo social buttons: a small pop, nothing opens ---------- */
  document.querySelectorAll('.social-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (reduceMotion || !btn.animate) return;
      btn.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }],
        { duration: 280, easing: 'ease-out' }
      );
    });
  });

  /* ---------- Side panel (slide-in menu, desktop hamburger) ---------- */
  var hamburgerToggle = document.querySelector('.hamburger-toggle');
  var sidePanel = document.getElementById('sidePanel');
  var sidePanelBackdrop = document.getElementById('sidePanelBackdrop');
  var sidePanelClose = document.querySelector('.side-panel-close');
  if (hamburgerToggle && sidePanel && sidePanelBackdrop) {
    function openSidePanel() {
      sidePanel.classList.add('open');
      sidePanelBackdrop.classList.add('open');
      hamburgerToggle.classList.add('open');
      hamburgerToggle.setAttribute('aria-expanded', 'true');
      sidePanel.setAttribute('aria-hidden', 'false');
    }
    function closeSidePanel() {
      sidePanel.classList.remove('open');
      sidePanelBackdrop.classList.remove('open');
      hamburgerToggle.classList.remove('open');
      hamburgerToggle.setAttribute('aria-expanded', 'false');
      sidePanel.setAttribute('aria-hidden', 'true');
    }
    hamburgerToggle.addEventListener('click', function () {
      if (sidePanel.classList.contains('open')) closeSidePanel();
      else openSidePanel();
    });
    if (sidePanelClose) sidePanelClose.addEventListener('click', closeSidePanel);
    sidePanelBackdrop.addEventListener('click', closeSidePanel);
    sidePanel.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', closeSidePanel);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeSidePanel();
    });
  }

  /* ---------- "Hogyan takarítunk?" room tabs + photo hotspots ---------- */
  var ROOMS = {
    konyha: {
      label: 'Konyha',
      img: 'images/room-kitchen.jpg',
      alt: 'Konyha takarítás közben',
      hotspots: [
        { x: 28, y: 32, caption: 'Páraelszívó eleje, szekrényfrontok letörlése' },
        { x: 52, y: 62, caption: 'Munkalap fertőtlenítése, tűzhely tisztítása' },
        { x: 78, y: 45, caption: 'Edények elmosogatása, szemét kivitele' }
      ]
    },
    szobak: {
      label: 'Szobák',
      img: 'images/room-bedroom.jpg',
      alt: 'Hálószoba takarítás közben',
      hotspots: [
        { x: 26, y: 28, caption: 'Üvegfelületek, tükrök tisztítása' },
        { x: 50, y: 68, caption: 'Könnyű tárgyak és alattuk lévő felület, porszívózás/felmosás az ágy alatt' },
        { x: 74, y: 42, caption: 'Ágy megvetése, felületek rendbetétele, padló porszívózása/felmosása' }
      ]
    },
    furdoszoba: {
      label: 'Fürdőszoba',
      img: 'images/room-bathroom.jpg',
      alt: 'Fürdőszoba takarítás közben',
      hotspots: [
        { x: 30, y: 58, caption: 'WC fertőtlenítése, csaptelepek fényesítése' },
        { x: 58, y: 30, caption: 'Padló porszívózása, felmosása; kád tisztítása' },
        { x: 80, y: 62, caption: 'Vízkő eltávolítása, mosdókagyló tisztítása' }
      ]
    },
    bejarat: {
      label: 'Bejárat / Előszoba',
      img: 'images/placeholder-entry.svg',
      alt: 'Bejárat / Előszoba takarítás közben',
      hotspots: [
        { x: 25, y: 35, caption: 'Bejárati ajtó és tok letörlése' },
        { x: 55, y: 60, caption: 'Cipők elrendezése, cipőtartó polc letörlése' },
        { x: 80, y: 40, caption: 'Padló porszívózása, felmosása' }
      ]
    }
  };

  var roomTabs = document.querySelectorAll('.room-tab');
  var roomImage = document.getElementById('roomImage');
  var roomHotspots = document.getElementById('roomHotspots');

  function renderHotspots(room) {
    if (!roomHotspots) return;
    roomHotspots.innerHTML = '';
    room.hotspots.forEach(function (spot) {
      var wrap = document.createElement('div');
      wrap.className = 'hotspot-wrap';
      if (spot.x >= 70) wrap.classList.add('align-right');
      else if (spot.x <= 22) wrap.classList.add('align-left');
      if (spot.y <= 22) wrap.classList.add('tip-below');
      wrap.style.left = spot.x + '%';
      wrap.style.top = spot.y + '%';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hotspot-btn';
      btn.setAttribute('aria-label', spot.caption);
      btn.setAttribute('aria-expanded', 'false');
      btn.textContent = '+';

      var tip = document.createElement('div');
      tip.className = 'hotspot-tip';
      tip.textContent = spot.caption;

      btn.addEventListener('click', function () {
        var isOpen = wrap.classList.contains('open');
        // Close any other open hotspot first
        roomHotspots.querySelectorAll('.hotspot-wrap.open').forEach(function (openWrap) {
          openWrap.classList.remove('open');
          openWrap.querySelector('.hotspot-btn').textContent = '+';
          openWrap.querySelector('.hotspot-btn').setAttribute('aria-expanded', 'false');
        });
        if (!isOpen) {
          wrap.classList.add('open');
          btn.textContent = '×';
          btn.setAttribute('aria-expanded', 'true');
        }
      });

      wrap.appendChild(btn);
      wrap.appendChild(tip);
      roomHotspots.appendChild(wrap);
    });
  }

  if (roomTabs.length && roomImage) {
    roomTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var key = tab.getAttribute('data-room');
        var room = ROOMS[key];
        if (!room) return;
        roomTabs.forEach(function (t) {
          var active = t === tab;
          t.classList.toggle('active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        roomImage.src = room.img;
        roomImage.alt = room.alt;
        renderHotspots(room);
      });
    });
    // Initial render for the default active tab
    renderHotspots(ROOMS.konyha);
  }

  /* ---------- Scroll-reveal (IntersectionObserver) ----------
     Variants (data-reveal): up/fade (headings, text), curtain (section
     titles), rise (feature/process/price/team/review cards, auto-
     staggered below), image (large photos), pop (badges/pills). */
  var revealEls = document.querySelectorAll('[data-reveal]');

  // Auto-stagger card grids: index within each shared parent, capped so a
  // grid with many items never leaves the last card waiting too long.
  function capStaggerByParent(selector, delayStep, maxDelay) {
    var counts = new Map();
    document.querySelectorAll(selector).forEach(function (el) {
      var parent = el.parentElement;
      var i = counts.get(parent) || 0;
      counts.set(parent, i + 1);
      if (el.hasAttribute('data-delay')) return; // explicit delay wins
      el.setAttribute('data-delay', String(Math.min(i * delayStep, maxDelay)));
    });
  }
  capStaggerByParent('[data-reveal="rise"]', 90, 360);

  // Badges/pills tagged "pop" land shortly after the nearest revealing
  // ancestor so they feel like they arrive once their card has landed.
  document.querySelectorAll('[data-reveal="pop"]').forEach(function (el) {
    if (el.hasAttribute('data-delay')) return;
    var host = el.closest('[data-reveal="rise"], [data-reveal="image"], [data-reveal="up"]');
    var base = host ? parseInt(host.getAttribute('data-delay') || '0', 10) : 0;
    el.setAttribute('data-delay', String(base + 350));
  });

  if ('IntersectionObserver' in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var el = entry.target;
          var delay = el.getAttribute('data-delay') || 0;
          setTimeout(function () {
            el.classList.add('is-visible');
            el.addEventListener('transitionend', function clear() {
              el.style.willChange = 'auto';
              el.removeEventListener('transitionend', clear);
            });
          }, reduceMotion ? 0 : parseInt(delay, 10));
          io.unobserve(el);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px -60px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- Pricing toggle (Előfizetéssel / Egyszeri) ---------- */
  var billingPills = document.querySelectorAll('.pricing-toggle .pill-btn');
  var priceEls = document.querySelectorAll('.price-card .price');
  billingPills.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var billing = btn.getAttribute('data-billing');
      billingPills.forEach(function (b) { b.classList.toggle('active', b === btn); });
      priceEls.forEach(function (el) {
        var value = billing === 'subscription' ? el.getAttribute('data-subscription') : el.getAttribute('data-onetime');
        if (value) el.textContent = value;
      });
    });
  });

  /* ---------- FAQ category tabs ---------- */
  var faqTabs = document.querySelectorAll('.faq-tab');
  var faqItems = document.querySelectorAll('.accordion-item');
  function showFaqCategory(category) {
    faqItems.forEach(function (item) {
      var isVisible = item.getAttribute('data-faq-category') === category;
      item.hidden = !isVisible;
      if (!isVisible) {
        item.querySelector('.accordion-trigger').setAttribute('aria-expanded', 'false');
        item.querySelector('.accordion-panel').style.maxHeight = null;
        item.querySelector('.accordion-panel').classList.remove('is-open');
      }
    });
  }
  if (faqTabs.length && faqItems.length) {
    showFaqCategory('cleaning');
    faqTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var category = tab.getAttribute('data-faq-category');
        faqTabs.forEach(function (currentTab) {
          var isActive = currentTab === tab;
          currentTab.classList.toggle('active', isActive);
          currentTab.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
        showFaqCategory(category);
      });
    });
  }

  /* ---------- FAQ accordion ---------- */
  document.querySelectorAll('.accordion-trigger').forEach(function (trigger) {
    var panel = trigger.nextElementSibling;
    trigger.addEventListener('click', function () {
      var isOpen = trigger.getAttribute('aria-expanded') === 'true';
      document.querySelectorAll('.accordion-trigger').forEach(function (t) {
        t.setAttribute('aria-expanded', 'false');
        t.nextElementSibling.style.maxHeight = null;
        t.nextElementSibling.classList.remove('is-open');
      });
      if (!isOpen) {
        trigger.setAttribute('aria-expanded', 'true');
        panel.classList.add('is-open');
        panel.style.maxHeight = panel.scrollHeight + 'px';
      }
    });
  });

  /* ---------- Team tiles (2x2 grid, click-to-expand bio) ---------- */
  document.querySelectorAll('.team-tile').forEach(function (tile) {
    var toggle = tile.querySelector('.team-tile-toggle');
    tile.addEventListener('click', function () {
      var isOpen = tile.classList.contains('is-expanded');
      document.querySelectorAll('.team-tile.is-expanded').forEach(function (open) {
        if (open !== tile) {
          open.classList.remove('is-expanded');
          open.setAttribute('aria-expanded', 'false');
          open.querySelector('.team-tile-toggle').textContent = '+';
        }
      });
      tile.classList.toggle('is-expanded', !isOpen);
      tile.setAttribute('aria-expanded', !isOpen ? 'true' : 'false');
      if (toggle) toggle.textContent = !isOpen ? '×' : '+';
    });
  });

  /* ---------- Animated stat counter ---------- */
  var counterEl = document.querySelector('.counter');
  if (counterEl) {
    var target = parseInt(counterEl.getAttribute('data-target'), 10) || 0;
    var animated = false;

    function animateCounter() {
      if (animated) return;
      animated = true;
      if (reduceMotion) {
        counterEl.textContent = target.toLocaleString('hu-HU');
        return;
      }
      var start = 0;
      var duration = 7000;
      var startTime = null;
      function step(ts) {
        if (!startTime) startTime = ts;
        var progress = Math.min((ts - startTime) / duration, 1);
        var easedProgress = 1 - Math.pow(1 - progress, 3);
        var value = Math.floor(easedProgress * target);
        counterEl.textContent = value.toLocaleString('hu-HU');
        if (progress < 1) requestAnimationFrame(step);
        else counterEl.textContent = target.toLocaleString('hu-HU');
      }
      requestAnimationFrame(step);
    }

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCounter();
            observer.disconnect();
          }
        });
      }, { threshold: 0.4 });
      observer.observe(counterEl);
    } else {
      animateCounter();
    }
  }

  /* ---------- CTA scroll targets: price cards -> contact, others -> pricing ---------- */
  document.querySelectorAll('.cta-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = document.getElementById(btn.closest('.price-card') ? 'kapcsolat' : 'arak');
      if (mobileNav && mobileNav.classList.contains('open')) hamburger.click();
      if (target) target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });
});

/* ---------- Floating CTA: appears after the hero, steps aside at the footer ---------- */
(function () {
  var fab = document.querySelector('.fab-cta');
  if (!fab || !('IntersectionObserver' in window)) return;
  var seen = new Map();
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { seen.set(e.target, e.isIntersecting); });
    var hide = Array.from(seen.values()).some(Boolean);
    fab.classList.toggle('fab-cta--visible', !hide);
    fab.inert = hide;
  });
  document.querySelectorAll('.x-hero, .footer-bottom').forEach(function (el) { io.observe(el); });
})();

/* ---------- Menu: Escape closes it ---------- */
document.addEventListener('keydown', function (e) {
  var button = document.querySelector('.hamburger.open');
  if (e.key === 'Escape' && button) { button.click(); button.focus(); }
});
