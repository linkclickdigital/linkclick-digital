// Homepage only. Keep in step with the copy in mockup/homepage.html.
// 1. Cut the link: the four services are one chain. Cutting one snaps its line and dims every
//    service after it; the closing reads the cut back.
// 2. The line lands (desktop, motion allowed): the margin thread falls over and becomes the
//    underline of "your path breaks." in the closing.

const pillars = [...document.querySelectorAll<HTMLElement>('.pillar')];
const status = document.querySelector<HTMLElement>('[data-cut-status]');
const readback = document.querySelector<HTMLElement>('[data-readback]');
let cutAt = -1;

function renderCut() {
  pillars.forEach((p, i) => {
    const on = i === cutAt;
    const btn = p.querySelector<HTMLButtonElement>('.cut');
    const loss = p.querySelector<HTMLElement>('.pillar-loss');
    const name = btn?.dataset.name || '';
    p.classList.toggle('is-cut', on);
    p.classList.toggle('is-dark', cutAt >= 0 && i > cutAt);
    if (btn) {
      btn.setAttribute('aria-pressed', String(on));
      btn.textContent = on ? 'Rejoin' : 'Cut';
      btn.setAttribute('aria-label', `${on ? 'Rejoin' : 'Cut'} the ${name} link`);
    }
    if (loss) loss.hidden = !on;
  });
  const cut = pillars[cutAt];
  const name = cut?.querySelector<HTMLButtonElement>('.cut')?.dataset.name || '';
  if (status) status.textContent = cut ? `${name.charAt(0).toUpperCase() + name.slice(1)} cut. ${cut.querySelector('.pillar-loss')?.textContent || ''}` : 'All four services joined.';
  if (readback) {
    readback.hidden = !cut;
    readback.textContent = cut ? `You cut ${name} earlier. On the call we find where your own path breaks.` : '';
  }
}
pillars.forEach((p, i) => {
  p.querySelector('.cut')?.addEventListener('click', () => { cutAt = cutAt === i ? -1 : i; renderCut(); });
});

// ---------------------------------------------------------------- the line lands --
const thread = document.querySelector<HTMLElement>('.thread');
const closing = document.querySelector<HTMLElement>('.closing');
const ul = document.querySelector<HTMLElement>('.closing-title .ul');
const snap = ul?.querySelector<HTMLElement>('.snap');
const wide = matchMedia('(min-width: 64rem)');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const timelines = typeof CSS !== 'undefined' && CSS.supports('animation-timeline: view()');

if (thread && closing && ul && snap && timelines) {
  const root = document.documentElement;
  const faller = document.createElement('div');
  faller.className = 'faller';
  faller.setAttribute('aria-hidden', 'true');
  document.body.appendChild(faller);

  const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const settle = (t: number) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);  // a small overshoot
  let near = false, raf = 0, last = '';

  const enabled = () => wide.matches && !still.matches;
  const sync = () => {
    root.classList.toggle('has-faller', enabled());
    if (!enabled()) { faller.style.opacity = '0'; thread.style.opacity = ''; closing.classList.remove('is-landed'); snap.style.transform = ''; }
  };
  sync();
  wide.addEventListener('change', sync);
  still.addEventListener('change', sync);

  const frame = () => {
    raf = 0;
    if (!enabled()) return;
    const vh = innerHeight;
    const r = ul.getBoundingClientRect();
    const tr = thread.getBoundingClientRect();
    const fs = parseFloat(getComputedStyle(ul).fontSize) || 100;
    const th = Math.max(fs * 0.06, 3);
    const ulTop = r.top + (r.height - th) * 0.94;    // matches background-position 0 94%
    // starts when the line of text clears the bottom edge; lands with it at 58% of the screen
    const t = clamp((vh * 0.98 - r.top) / (vh * 0.4));
    const e = ease(t);

    if (t <= 0) {
      faller.style.opacity = '0';
      thread.style.opacity = '';
      closing.classList.remove('is-landed');
    } else if (t >= 1) {
      faller.style.opacity = '0';
      thread.style.opacity = '0';
      closing.classList.add('is-landed');
    } else {
      thread.style.opacity = '0';
      closing.classList.remove('is-landed');
      // a pole that topples to the right, pivoting at its base
      const bx = lerp(tr.left, r.left, e);
      const by = lerp(tr.bottom, ulTop + th, e);
      const ang = lerp(-90, 0, settle(e));
      const len = lerp(tr.height, r.width, e);
      const thick = lerp(2, th, e);
      const key = `${bx.toFixed(1)}|${by.toFixed(1)}|${ang.toFixed(2)}|${len.toFixed(1)}`;
      if (key !== last) {
        last = key;
        faller.style.opacity = '1';
        faller.style.transform = `translate3d(${bx.toFixed(1)}px,${by.toFixed(1)}px,0) rotate(${ang.toFixed(2)}deg) scale(${len.toFixed(1)},${(-thick).toFixed(2)})`;
        faller.style.background = `color-mix(in oklch, var(--accent) ${Math.round(100 - e * 100)}%, var(--accent-on-dark))`;
      }
    }
    // after it lands, the end of the line snaps off where the sentence says it breaks
    const s2 = clamp((vh * 0.58 - r.top) / (vh * 0.14));
    snap.style.transform = `translateY(${(0.09 * s2).toFixed(3)}em) rotate(${(16 * s2).toFixed(2)}deg)`;
  };
  const request = () => { if (near && !raf) raf = requestAnimationFrame(frame); };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request, { passive: true });
  new IntersectionObserver(([en]) => { near = en.isIntersecting; request(); }, { rootMargin: '25% 0px 25% 0px' }).observe(closing);
}
