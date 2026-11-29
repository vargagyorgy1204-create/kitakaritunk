// Motion for direction A. With reduced motion (or without GSAP) the page is simply static.
(function () {
  if (!window.gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.registerPlugin(ScrollTrigger);

  // Smooth scrolling for mouse users only; touch keeps native scrolling.
  if (window.Lenis && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var lenis = new Lenis();
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  var wide = window.matchMedia('(min-width: 900px)').matches;

  // Entrance: headline lands, then the mess pops up around the photo.
  gsap.from('.x-title span, .x-sub, .x-actions, .x-rating', { y: 36, autoAlpha: 0, duration: 0.7, stagger: 0.08, ease: 'power4.out' });
  gsap.from('.a-photo', { scale: 0.92, autoAlpha: 0, duration: 0.8, ease: 'power3.out' });
  gsap.from('.a-chip', { scale: 0, rotation: -25, duration: 0.5, delay: 0.45, stagger: 0.09, ease: 'back.out(2.2)' });

  // Scroll: "ki!" - every bit of mess is flung out of the screen.
  var range = wide ? { start: 0, end: 380 } : { trigger: '.a-stage', start: 'top 45%', end: 'center 20%' };
  var out = [[-1.0, -0.2, -50], [0.7, -0.45, 40], [-0.9, 0.35, 35], [0.8, 0.15, -40], [0.55, 0.6, 55]];
  gsap.utils.toArray('.a-fly').forEach(function (el, i) {
    gsap.to(el, {
      x: function () { return out[i][0] * window.innerWidth; },
      y: function () { return out[i][1] * window.innerHeight; },
      rotation: out[i][2] * 4, ease: 'power1.in',
      scrollTrigger: Object.assign({ scrub: 0.4, invalidateOnRefresh: true }, range)
    });
  });
  gsap.fromTo('.a-photo img', { scale: 1.12, yPercent: -4 }, { yPercent: 4, ease: 'none',
    scrollTrigger: { trigger: '.a-stage', start: 'top bottom', end: 'bottom top', scrub: true } });
})();
