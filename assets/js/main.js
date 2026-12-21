// Header behaviour shared by every page, plus the homepage timeline.
(() => {
  const top = document.querySelector('.top');
  const nav = document.getElementById('nav');
  const menu = document.getElementById('menu');

  const setMenu = (open) => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); }
  });

  const stage = document.querySelector('.stage');
  if (!stage) return;
  new IntersectionObserver(([entry]) => top.classList.toggle('solid', !entry.isIntersecting), { rootMargin: '-80px 0px 0px' }).observe(stage);

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    document.querySelectorAll('.chart').forEach((chart) => {
      const side = chart.querySelector('.lanes') ? 'scaleX' : 'scaleY';
      gsap.from(chart.querySelectorAll('i'), { [side]: 0, duration: 0.9, ease: 'power3.out', stagger: 0.025, scrollTrigger: { trigger: chart, start: 'top 75%', once: true } });
    });
    document.querySelectorAll('.rail').forEach((rail) => {
      gsap.from(rail.querySelector('i'), { scaleY: 0, ease: 'none', scrollTrigger: { trigger: rail.parentElement, start: 'top 60%', end: 'bottom 60%', scrub: true } });
    });
    gsap.from('.years li', { y: 24, opacity: 0, duration: 0.6, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: '.years', start: 'top 80%', once: true } });
  });
})();
