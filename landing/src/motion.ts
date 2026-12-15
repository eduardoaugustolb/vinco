import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
  if (scrollY < 32 && !location.hash) {
    gsap
      .timeline({ defaults: { ease: 'power3.out' } })
      .from('.hero-line', { yPercent: 105, duration: 0.83, stagger: 0.115 })
      .from(
        '.sticker',
        {
          scale: 0.4,
          opacity: 0,
          duration: 0.64,
          stagger: 0.12,
          ease: 'back.out(2)',
        },
        0.28
      )
      .from(
        '.doodle path',
        { strokeDashoffset: 1, duration: 1.04, stagger: 0.12 },
        0.25
      )
      .from('.hero-art', { x: -30, y: 26, opacity: 0, duration: 0.92 }, 0.23);
  }

  gsap.to('.hero-motion', {
    y: -46,
    opacity: 0.38,
    ease: 'none',
    scrollTrigger: {
      trigger: '.hero',
      start: 'top top',
      end: 'bottom 22%',
      scrub: 0.45,
    },
  });

  gsap.from('.mockup', {
    y: 38,
    rotation: -1.5,
    scale: 0.95,
    ease: 'none',
    scrollTrigger: {
      trigger: '.showcase',
      start: 'top 96%',
      end: 'top 48%',
      scrub: 0.45,
    },
  });

  gsap.from('.download-line', {
    yPercent: 100,
    duration: 0.74,
    stagger: 0.105,
    ease: 'power3.out',
    scrollTrigger: { trigger: '.download', start: 'top 82%', once: true },
  });

  void document.fonts.ready.then(() => ScrollTrigger.refresh());

  const video = document.querySelector<HTMLVideoElement>('#caminhada')!;
  const toggle = document.querySelector<HTMLButtonElement>('.motion-toggle')!;
  const listeners = new AbortController();
  const { signal } = listeners;
  let inView = false;
  let userPaused = false;

  const syncPlayback = () => {
    if (!inView || userPaused || document.hidden) {
      video.pause();
      return;
    }
    video.src ||= video.dataset.src!;
    video.muted = true;
    void video.play().catch(() => {});
  };

  toggle.hidden = false;
  toggle.addEventListener(
    'click',
    () => {
      userPaused = !video.paused;
      syncPlayback();
    },
    { signal }
  );
  video.addEventListener(
    'playing',
    () => {
      video.classList.add('is-ready');
      toggle.textContent = 'Pausar animação';
    },
    { signal }
  );
  video.addEventListener(
    'pause',
    () => {
      toggle.textContent = 'Reproduzir animação';
    },
    { signal }
  );
  video.addEventListener(
    'error',
    () => {
      video.classList.remove('is-ready');
      toggle.hidden = true;
    },
    { signal }
  );

  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncPlayback();
  });
  observer.observe(video);
  document.addEventListener('visibilitychange', syncPlayback, { signal });

  return () => {
    observer.disconnect();
    listeners.abort();
    video.pause();
    video.classList.remove('is-ready');
    toggle.hidden = true;
    toggle.textContent = 'Reproduzir animação';
  };
});
