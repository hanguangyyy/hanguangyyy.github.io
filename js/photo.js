// The T-shirt in the About photo is printed with an earlier photo. Point at the
// picture (or tap it) and the camera dives into the print until that photo fills the frame.
(() => {
  const box = document.querySelector('.about-photo');
  if (!box) return;
  const frame = box.querySelector('.frame'), [now, then] = frame.querySelectorAll('img');
  const about = box.closest('.about');
  // Corners of the print in the 2000 x 1500 photo: top left, top right, bottom right, bottom left
  const PRINT = [[1137.5, 1144], [1360.8, 1130], [1397.7, 1462], [1162.5, 1473.5]].map(([x, y]) => [x / 2000, y / 1500]);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 1020px)');

  // Projective map of the unit square onto four corners, as a 3 x 3 matrix
  const onto = ([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) => {
    const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
    const ax = x1 - x2, bx = x3 - x2, ay = y1 - y2, by = y3 - y2, d = ax * by - bx * ay;
    const g = (sx * by - bx * sy) / d, h = (ax * sy - sx * ay) / d;
    return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
  };
  const times = (a, b) => a.map((_, i) => [0, 1, 2].reduce((s, k) => s + a[i - i % 3 + k] * b[k * 3 + i % 3], 0));
  const inverse = ([a, b, c, d, e, f, g, h, i]) =>
    [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d];
  // The element is w x h pixels and the matrix works on a unit square
  const css = (m, w, h) => {
    const [a, b, c, d, e, f, g, k, i] = m.map(v => v / m[8]);
    return `matrix3d(${[a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, c, f, 0, i].map(v => v.toFixed(12)).join()})`;
  };
  const fromPrint = inverse(onto(PRINT));

  let at = 0, goal = 0, last = 0, running = false;
  const draw = () => {
    if (!at) {
      box.style.cssText = frame.style.cssText = now.style.cssText = then.style.cssText = '';
      return;
    }
    const w = box.clientWidth, h = w * .75;
    if (!w) return;
    // Beside the text the frame may grow down to where the text ends; stacked above it, the page makes room
    const tall = Math.min(w * 4 / 3, narrow.matches ? Math.max(h, innerHeight * .8) : Math.max(h, about.clientHeight));
    const wide = tall * .75, left = narrow.matches ? (w - wide) / 2 : 0;
    const t = at * at * (3 - 2 * at), zoom = tall / (h * .225);
    const u = (zoom ** t - 1) / (zoom - 1);          // steady zoom: the same factor every moment
    const mix = (a, b) => a + (b - a) * u;
    const end = [[0, 0], [wide, 0], [wide, tall], [0, tall]];
    const quad = PRINT.map(([x, y], i) => [mix(x * w, end[i][0]), mix(y * h, end[i][1])]);
    const print = onto(quad);
    frame.style.width = mix(w, wide) + 'px';
    frame.style.height = mix(h, tall) + 'px';
    frame.style.left = mix(0, left) + 'px';
    // Without 'auto' the set height would feed back into the width through the aspect ratio
    box.style.cssText = `aspect-ratio:auto;height:${narrow.matches ? mix(h, tall) : h}px`;
    now.style.cssText = `width:${w}px;height:${h}px;transform:${css(times(print, fromPrint), w, h)}`;
    then.style.cssText = `width:${wide}px;height:${tall}px;transform:${css(print, wide, tall)};opacity:${Math.min(1, Math.max(0, (t - .25) / .45))}`;
  };
  const step = time => {
    const dt = Math.min(200, Math.max(0, time - last)) / 1300;
    last = time;
    at = goal > at ? Math.min(goal, at + dt) : Math.max(goal, at - dt * 1.3);
    draw();
    running = at !== goal;
    if (running) requestAnimationFrame(step);
  };
  // Load and decode the second photo once, before it is needed
  let loaded;
  const ready = () => loaded ??= (then.loading = 'eager', then.decode());
  new IntersectionObserver((seen, watch) => {
    if (seen.some(s => s.isIntersecting)) { watch.disconnect(); ready().catch(() => { loaded = null; }); }
  }, { rootMargin: '300px' }).observe(box);

  const go = async inside => {
    goal = inside ? 1 : 0;
    box.setAttribute('aria-pressed', !!inside);
    if (inside) await ready().catch(() => { goal = 0; });
    if (still.matches) { at = goal; draw(); return; }
    if (!running && at !== goal) { running = true; last = performance.now(); requestAnimationFrame(step); }
  };

  let pointer = '';
  box.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') go(true); });
  box.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') go(false); });
  const tease = box.querySelector('.tease');
  box.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = box.getBoundingClientRect();
    tease.style.transform = `translate(${Math.min(e.clientX - r.left + 20, r.width - tease.offsetWidth - 8)}px, ${e.clientY - r.top + 20}px)`;
  });
  box.addEventListener('pointerdown', e => { pointer = e.pointerType; });
  // Mouse users already have the hover; taps and the keyboard switch back and forth
  box.addEventListener('click', e => { if (e.detail === 0 || pointer !== 'mouse') go(!goal); });
  addEventListener('resize', draw);
})();
