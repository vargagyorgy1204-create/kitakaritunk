// One motion system, "out with the mess": things pop in with a quick bounce, dirt gets flung out,
// and everything replays when you come back to it. With reduced motion (or without GSAP)
// the page stays in its finished state: nothing below runs.
(function () {
  if (!window.gsap || !window.ScrollTrigger || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Start once the browser has finished the first render, so setup never competes with it.
  function whenIdle(fn) {
    var run = function () { if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 800 }); else setTimeout(fn, 200); };
    if (document.readyState === 'complete') run(); else window.addEventListener('load', run);
  }
  whenIdle(function () {
  gsap.registerPlugin(ScrollTrigger);

  var IN = 0.45, OUT = 0.7, STAGGER = 0.07, POP = 'back.out(1.7)';
  var wide = window.matchMedia('(min-width: 900px)').matches;

  // Smooth scrolling for mouse users only; touch keeps native scrolling.
  if (window.Lenis && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var lenis = new Lenis();
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  // Run "play" whenever the element comes into view (from either side), "reset" once it is fully gone.
  // Observers are far cheaper than one scroll trigger per element.
  var actions = new Map();
  var enter = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) actions.get(e.target).play(); });
  }, { rootMargin: '-8% 0px -8% 0px' });
  var leave = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (!e.isIntersecting) actions.get(e.target).reset(); });
  });
  function replay(el, play, reset) {
    actions.set(el, { play: play, reset: reset });
    enter.observe(el);
    leave.observe(el);
  }

  /* ---------- Hero ---------- */
  // The headline and photo are already on screen (first paint stays fast); the mess pops up around them.
  gsap.from('.chip', { scale: 0, rotation: -25, duration: IN, stagger: STAGGER, ease: POP });

  // "Ki!": scrolling flings every bit of mess out of the screen; scrolling up brings it back.
  var range = wide ? { start: 0, end: 380 } : { trigger: '.stage', start: 'top 45%', end: 'center 20%' };
  var out = [[-1.0, -0.2, -200], [0.7, -0.45, 160], [-0.9, 0.35, 140], [0.8, 0.15, -160], [0.55, 0.6, 220]];
  gsap.utils.toArray('.fly').forEach(function (el, i) {
    gsap.to(el, {
      x: function () { return out[i][0] * window.innerWidth; },
      y: function () { return out[i][1] * window.innerHeight; },
      rotation: out[i][2], ease: 'power1.in',
      scrollTrigger: Object.assign({ scrub: 0.4, invalidateOnRefresh: true }, range)
    });
  });

  /* ---------- Items pop in ---------- */
  // Opacity (not visibility) so hidden items stay reachable by keyboard; focus shows them at once.
  // Items already on screen are left alone: hiding them now would make them blink.
  gsap.utils.toArray('[data-pop]').forEach(function (el) {
    var order = Array.prototype.indexOf.call(el.parentElement.children, el);
    var tween = null;
    var build = function () {
      return tween || (tween = gsap.fromTo(el, { opacity: 0, y: 40, scale: 0.92 },
        { opacity: 1, y: 0, scale: 1, duration: IN, delay: (order % 4) * STAGGER, ease: POP, paused: true }));
    };
    replay(el, function () { if (tween) tween.play(); }, function () { build().pause(0); });
    el.addEventListener('focusin', function () { if (tween) tween.progress(1); });
  });

  /* ---------- Headings kick up dust ---------- */
  gsap.utils.toArray('[data-dust]').forEach(function (el) {
    var burst = null;
    var build = function () {
      el.style.position = 'relative';
      var bits = [];
      for (var i = 0; i < 9; i++) {
        var bit = document.createElement('span');
        bit.className = 'dust';
        bit.setAttribute('aria-hidden', 'true');
        bit.style.left = (4 + i * 5) + '%';
        bit.style.top = '45%';
        el.appendChild(bit);
        bits.push(bit);
      }
      return gsap.fromTo(bits,
        { x: 0, y: 0, opacity: 1, scale: function (i) { return 0.5 + (i % 3) * 0.4; } },
        { x: function (i) { return (i - 4) * 26; }, y: function (i) { return (i % 2 ? 1 : -1) * (50 + (i % 3) * 26); },
          opacity: 0, scale: 0.2, duration: OUT, ease: 'power3.out', paused: true, immediateRender: false });
    };
    replay(el, function () { (burst || (burst = build())).restart(); }, function () { if (burst) burst.pause(0).targets().forEach(function (b) { b.style.opacity = 0; }); });
  });

  /* ---------- Task list: each task ticks as it scrolls up, and its grime flies off ---------- */
  // The contact button follows the last tick: in after it, out again when it resets.
  var contact = document.querySelector('.tasks-contact');
  contact.classList.add('is-waiting');
  gsap.utils.toArray('.task').forEach(function (task, i, all) {
    var set = function (done) {
      task.classList.toggle('is-done', done);
      if (i === all.length - 1) contact.classList.toggle('is-waiting', !done);
    };
    task.classList.remove('is-done');
    ScrollTrigger.create({
      trigger: task, start: 'top 68%',
      onEnter: function () { set(true); },
      onLeaveBack: function () { set(false); }
    });
  });

  /* ---------- Safety band: heading words pop in, the text fades up ---------- */
  (function () {
    var band = document.querySelector('.safety-inner');
    var tween = null;
    var build = function () {
      return tween || (tween = gsap.timeline({ paused: true })
        .fromTo(band.querySelectorAll('.word'), { opacity: 0, y: 28, scale: 0.8 },
          { opacity: 1, y: 0, scale: 1, duration: IN, stagger: STAGGER, ease: POP })
        .fromTo(band.querySelector('p'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: IN, ease: 'power2.out' }, '-=0.2'));
    };
    replay(band, function () { if (tween) tween.play(); }, function () { build().pause(0); });
  })();

  /* ---------- Agreement section: photo wipes in and gets its sticker; list rows follow ---------- */
  // Plays on the way down, resets once scrolled back above, so it can be watched again.
  var onArrival = function (trigger, timeline) {
    ScrollTrigger.create({
      trigger: trigger, start: 'top 72%',
      onEnter: function () { timeline.play(); },
      onLeaveBack: function () { timeline.pause(0); }
    });
  };
  (function () {
    var photo = document.querySelector('.agreed');
    onArrival(photo, gsap.timeline({ paused: true })
      .fromTo(photo.querySelector('.agreed-frame'), { clipPath: 'polygon(0% 100%, 0% 100%, 0% 100%)' },
        { clipPath: 'polygon(0% -100%, 200% 100%, 0% 100%)', duration: 0.85, ease: 'power2.inOut' })
      .fromTo(photo.querySelector('img'), { scale: 1.12 }, { scale: 1, duration: 1.2, ease: 'power2.out' }, 0)
      .fromTo(photo.querySelector('.seal'), { opacity: 0, scale: 2.2, rotation: -24 },
        { opacity: 1, scale: 1, rotation: -7, duration: IN, ease: 'back.out(2.4)' }, 0.75));

    var list = document.querySelector('.points');
    onArrival(list, gsap.timeline({ paused: true })
      .fromTo(list.children, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: IN, stagger: 0.12, ease: 'power2.out' })
      .fromTo(list.querySelectorAll('.point-dot'), { scale: 0.6 }, { scale: 1, duration: IN, stagger: 0.12, ease: POP }, 0.12));
  })();

  /* ---------- Counter ---------- */
  var counter = document.querySelector('.counter');
  var state = { value: 0 };
  var count = gsap.to(state, {
    value: Number(counter.dataset.target), duration: 1.4, ease: 'power2.out', paused: true,
    onUpdate: function () { counter.textContent = Math.round(state.value); }
  });
  counter.textContent = '0';
  replay(counter, function () { count.play(); }, function () { count.pause(0); counter.textContent = '0'; });

  // Opened panels change the page height; keep trigger positions right.
  document.addEventListener('toggle', function () { ScrollTrigger.refresh(); }, true);
  });
})();
