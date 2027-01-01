// Life page: a world map with live day and night, the journey drawn city by city, a timeline and photos.
// The places are in js/trips.js.
(() => {
  const root = document.getElementById('travel'), trips = window.TRIPS;
  if (!root || !trips?.length || !window.LAND) return;
  const $ = s => root.querySelector(s);
  const box = $('.map'), canvas = box.querySelector('canvas'), ctx = canvas.getContext('2d');
  const line = $('.timeline'), stop = $('.stop'), play = $('.play');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const make = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });

  // Each photo comes in three sizes: -s for the map, -m for the wall, and the full one when opened
  const sized = (src, size) => src.replace('.webp', `-${size}.webp`);

  /* Projection: Equal Earth centred on 155°E, so the Pacific is in the middle. The map is 1000 x 434.8 units. */
  const RAD = Math.PI / 180, M = Math.sqrt(3) / 2, A = [1.340264, -.081106, .000893, .003796];
  const SCALE = 184.7315677, TOP = 1.3067131, CENTRE = 155, MW = 1000, MH = 434.8;
  const wrap = d => ((d + 180) % 360 + 360) % 360 - 180;
  const rowY = t => { const u = t * t, v = u ** 3; return t * (A[0] + A[1] * u + v * (A[2] + A[3] * u)); };
  const rowX = t => { const u = t * t, v = u ** 3; return Math.cos(t) / (M * (A[0] + 3 * A[1] * u + v * (7 * A[2] + 9 * A[3] * u))); };
  const project = (lon, lat) => {
    const t = Math.asin(M * Math.sin(lat * RAD));
    return [MW / 2 + wrap(lon - CENTRE) * RAD * rowX(t) * SCALE, (TOP - rowY(t)) * SCALE];
  };
  // Parametric angle for a height on the map
  const angle = y => { const g = TOP - y / SCALE; let t = g / 1.3; for (let i = 0; i < 6; i++) t -= (rowY(t) - g) * rowX(t) * M / Math.cos(t); return t; };

  const land = new Path2D();
  land.addPath(new Path2D(window.LAND), new DOMMatrix().scale(.1));
  const globe = new Path2D(), grid = new Path2D();
  const edge = [];
  for (let y = 0; y <= MH; y += 4) edge.push([Math.PI * rowX(angle(y)) * SCALE, y]);
  edge.forEach(([x, y]) => globe.lineTo(MW / 2 - x, y));
  edge.reverse().forEach(([x, y]) => globe.lineTo(MW / 2 + x, y));
  globe.closePath();
  for (let lon = -150; lon <= 150; lon += 30) for (let lat = -57, n = 0; lat <= 84; lat += 3, n++) grid[n ? 'lineTo' : 'moveTo'](...project(CENTRE + lon, lat));
  for (let lat = -30; lat <= 60; lat += 30) { const [x, y] = project(CENTRE + 179.99, lat); grid.moveTo(MW - x, y); grid.lineTo(x, y); }

  /* Sun and night */
  let sunLat = 0, sunLon = 0;
  const shade = document.createElement('canvas');
  shade.width = 250; shade.height = 109;
  const height = (lat, lon) => Math.asin(Math.sin(lat * RAD) * Math.sin(sunLat) + Math.cos(lat * RAD) * Math.cos(sunLat) * Math.cos((lon - sunLon) * RAD)) / RAD;
  const dark = h => { const v = Math.min(1, Math.max(0, (2 - h) / 16)); return v * v * (3 - 2 * v); };
  function daylight() {
    const n = Date.now() / 864e5 - 10957.5, g = (357.528 + .9856003 * n) * RAD;
    const l = (280.46 + .9856474 * n + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * RAD, tilt = 23.439 * RAD;
    sunLat = Math.asin(Math.sin(tilt) * Math.sin(l));
    sunLon = wrap(Math.atan2(Math.cos(tilt) * Math.sin(l), Math.cos(l)) / RAD - (280.46061837 + 360.98564736629 * n));
    const g2 = shade.getContext('2d'), img = g2.createImageData(shade.width, shade.height);
    for (let j = 0; j < shade.height; j++) {
      const t = angle((j + .5) / shade.height * MH), lat = Math.asin(Math.min(1, Math.sin(t) / M)) / RAD, r = rowX(t) * SCALE * RAD;
      for (let i = 0; i < shade.width; i++) {
        const lon = ((i + .5) / shade.width - .5) * MW / r;
        img.data.set([16, 26, 63, dark(height(lat, CENTRE + lon)) * 185], (j * shade.width + i) * 4);
      }
    }
    g2.putImageData(img, 0, 0);
  }

  /* Places: one pin per city, however often it was visited */
  const places = new Map();
  const stops = trips.map((trip, i) => {
    const key = trip.city + '|' + trip.country;
    if (!places.has(key)) {
      const pin = make('button', 'pin');
      pin.type = 'button';
      const place = { ...trip, xy: project(trip.lon, trip.lat), pin, visits: [] };
      pin.addEventListener('click', () => {
        // Clicking again walks through the visits to the same city
        pause();
        const v = place.visits.filter(n => n <= current);
        go(v.includes(current) ? v[(v.indexOf(current) + 1) % v.length] : v[v.length - 1]);
      });
      box.append(pin);
      places.set(key, place);
    }
    const place = places.get(key);
    place.visits.push(i);
    place.thumb ||= trip.photos?.[0];
    return place;
  });
  places.forEach(p => {
    if (p.thumb) p.pin.append(Object.assign(make('img'), { src: sized(p.thumb.src, 's'), alt: '', loading: 'lazy' }));
    p.pin.append(make('span', '', p.city));
  });
  const arcs = stops.slice(1).map((b, i) => {
    const [x0, y0] = stops[i].xy, [x1, y1] = b.xy, d = Math.hypot(x1 - x0, y1 - y0);
    const cx = (x0 + x1) / 2, cy = Math.max(6, (y0 + y1) / 2 - d * (/car|train/.test(trips[i + 1].by) ? .12 : .3)); // flights arch higher
    return t => [(1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y1];
  });

  /* Ways to travel: drawn facing right. The plane is seen from above, the car and the train from the side. */
  const RIDES = {
    plane: [new Path2D('M11 0Q11-1.6 8-1.6H3L-2-10H-4.6L-2.4-1.6H-7L-9.4-4.6H-11L-9.8 0L-11 4.6H-9.4L-7 1.6H-2.4L-4.6 10H-2L3 1.6H8Q11 1.6 11 0Z')],
    car: [new Path2D('M-11.5 4V0Q-11.5-1.6-9.5-2L-6.5-2.6L-3.5-7H3L7-2.4L10-1.6Q11.5-1 11.5 1V4ZM-4.2-2.6H-.6V-5.3H-2.4ZM1-2.6H4.7L2.2-5.3H1Z'),
      new Path2D('M-9 4a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0-5.6 0ZM3.6 4a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0-5.6 0Z')],
    train: [new Path2D('M-12 4.5V-6H3Q9-5.5 12 1.5Q12.8 4.5 10 4.5ZM-10-3.5V-.5H-7V-3.5ZM-5.3-3.5V-.5H-2.3V-3.5ZM-.6-3.5V-.5H2.4V-3.5ZM4.1-3.5V-.5H8.8Q7.5-2.8 5.6-3.5Z'),
      new Path2D('M-12 6.2H11V8H-12Z')],
  };
  function ride(by, [x, y], [x2, y2], size) {
    const back = x2 < x;
    ctx.save();
    ctx.translate(x, y);
    if (by === 'plane') ctx.rotate(Math.atan2(y2 - y, x2 - x));
    else { ctx.rotate(Math.max(-.5, Math.min(.5, Math.atan2(y2 - y, Math.abs(x2 - x)))) * (back ? -1 : 1)); ctx.scale(back ? -1 : 1, 1); }
    ctx.scale(size, size);
    ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = ctx.fillStyle = '#fff';
    RIDES[by].forEach(p => { ctx.stroke(p); ctx.fill(p); });
    ctx.fillStyle = red;
    RIDES[by].forEach(p => ctx.fill(p, 'evenodd'));
    ctx.restore();
  }

  /* Camera */
  let W = 0, H = 0, view = { x: MW / 2, y: MH / 2, k: 1 }, current = still.matches ? trips.length - 1 : 0, along = current, moved = false;
  const reached = p => p.visits[0] <= along + .03; // the map only shows where the journey has been so far
  const clampView = v => {
    const k = Math.min(14, Math.max(1, v.k)), w = MW / k / 2, h = H / W * w;
    const hold = (c, half, size) => half * 2 >= size ? size / 2 : Math.min(size - half, Math.max(half, c));
    return { k, x: hold(v.x, w, MW), y: hold(v.y, h, MH) };
  };
  // The view that shows all the given points, with room for pins
  const fit = (points, most = 14) => {
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys);
    const s = Math.min((W - 110) / Math.max(1, b - a), (H - 150) / Math.max(1, d - c));
    const k = Math.min(most, Math.max(1, s * MW / W));
    return clampView({ x: (a + b) / 2, y: (c + d) / 2 - 30 / (W / MW * k), k });
  };
  const everywhere = () => W < 600 ? fit([...places.values()].map(p => p.xy), 3) : clampView({ x: MW / 2, y: MH / 2, k: 1 });
  const closeUp = i => fit([stops[i].xy], W < 600 ? 8 : 5.5);

  const css = getComputedStyle(document.documentElement);
  const red = css.getPropertyValue('--red').trim(), sea = css.getPropertyValue('--tint').trim();
  function draw() {
    if (!W) return;
    const dpr = canvas.width / W, s = W / MW * view.k, ox = W / 2 - view.x * s, oy = H / 2 - view.y * s;
    const at = ([x, y]) => [x * s + ox, y * s + oy];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    ctx.fillStyle = sea; ctx.fill(globe);
    ctx.lineWidth = .8 / s; ctx.strokeStyle = '#c9d8e0'; ctx.stroke(grid);
    ctx.fillStyle = '#9fb8a9'; ctx.fill(land);
    ctx.strokeStyle = '#86a294'; ctx.stroke(land);
    ctx.save(); ctx.clip(globe); ctx.drawImage(shade, 0, 0, MW, MH); ctx.restore();

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    arcs.forEach((arc, i) => {
      const trace = (from, to) => {
        ctx.beginPath();
        for (let n = 0; n <= 40; n++) ctx.lineTo(...at(arc(from + (to - from) * n / 40)));
        ctx.stroke();
      };
      const done = Math.min(1, Math.max(0, along - i)), by = trips[i + 1].by;
      if (!done) return;
      const stroke = (width, color, dash = []) => { ctx.lineWidth = width; ctx.strokeStyle = color; ctx.setLineDash(dash); trace(0, done); };
      // Roads are solid, railways striped, flights dashed
      ctx.lineCap = by === 'train' || by === 'plane' ? 'butt' : 'round';
      stroke(by === 'train' ? 6 : 3.5, '#fff');
      stroke(by === 'train' ? 4 : 2, red, by === 'plane' ? [7, 5] : []);
      if (by === 'train') stroke(2, '#fff', [6, 6]);
      ctx.setLineDash([]);
    });
    // Finished legs keep a small sign of how they were travelled, where there is room for one; the latest go first
    const signs = [];
    for (let i = Math.min(arcs.length, Math.floor(along)) - 1; i >= 0; i--) {
      const by = trips[i + 1].by, a = at(arcs[i](0)), b = at(arcs[i](1)), c = at(arcs[i](.5));
      if (!RIDES[by] || Math.hypot(b[0] - a[0], b[1] - a[1]) < 70 || signs.some(o => Math.hypot(o[0] - c[0], o[1] - c[1]) < 30)) continue;
      signs.push(c);
      ride(by, c, at(arcs[i](.52)), .8);
    }
    places.forEach(p => {
      if (!reached(p)) return;
      const [x, y] = at(p.xy), night = dark(height(p.lat, p.lon));
      if (night > .05) { // after dark the cities light up
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 26);
        glow.addColorStop(0, `rgba(255,206,120,${.85 * night})`); glow.addColorStop(1, 'rgba(255,160,90,0)');
        ctx.fillStyle = glow; ctx.fillRect(x - 26, y - 26, 52, 52);
      }
      const on = p === stops[current];
      ctx.beginPath(); ctx.arc(x, y, on ? 7 : 5, 0, 7);
      ctx.fillStyle = on ? red : '#fff'; ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = on ? '#fff' : red; ctx.stroke();
    });
    const leg = Math.floor(along), part = along - leg;
    if (part > .001 && arcs[leg]) {
      const [x, y] = at(arcs[leg](part)), by = trips[leg + 1].by;
      // Just before the end the direction is taken from the point behind
      const t = Math.min(part, .98);
      if (RIDES[by]) {
        const [ax, ay] = at(arcs[leg](t)), [bx, by2] = at(arcs[leg](t + .02));
        ride(by, [x, y], [x + bx - ax, y + by2 - ay], 1.35);
      } else { ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = red; ctx.stroke(); }
    }

    // Only the current city shows its photo; the ones before stay as dots
    places.forEach(p => {
      const shown = p === stops[current] && reached(p);
      p.pin.classList.toggle('off', !shown);
      if (!shown) return;
      const [x, y] = at(p.xy), w = p.w ||= p.pin.offsetWidth, h = p.h ||= p.pin.offsetHeight;
      const l = Math.min(W - w - 4, Math.max(4, x - w / 2)), t = y - h - 13 < 4 ? y + 13 : y - h - 13;
      p.pin.style.transform = `translate(${l}px, ${t}px)`;
    });
  }

  /* Movement */
  let flight = 0;
  function fly(target, to = along, time = 450, arc) {
    cancelAnimationFrame(flight);
    target = clampView(target);
    const from = { ...view }, start = along, t0 = performance.now();
    if (still.matches || !W) { view = target; along = to; draw(); return; }
    // Long trips pull back far enough to see both ends
    const both = fit([[from.x, from.y], [target.x, target.y]]).k;
    const rise = Math.max(0, Math.log(Math.sqrt(from.k * target.k) / both)) * (arc ? .5 : 1);
    const [a, b] = arc ? [arc(0), arc(1)] : [];
    const step = now => {
      const p = Math.min(1, Math.max(0, (now - t0) / time)), e = p * p * (3 - 2 * p);
      // On a leg of the journey the camera stays with the moving dot
      const [dx, dy] = arc ? arc(e).map((v, n) => v - a[n] - (b[n] - a[n]) * e) : [0, 0];
      view = clampView({
        x: from.x + (target.x - from.x) * e + dx, y: from.y + (target.y - from.y) * e + dy,
        k: Math.exp(Math.log(from.k) * (1 - e) + Math.log(target.k) * e - rise * Math.sin(Math.PI * p)),
      });
      along = start + (to - start) * e;
      draw();
      if (p < 1) flight = requestAnimationFrame(step);
    };
    flight = requestAnimationFrame(step);
  }

  /* Timeline and the open stop */
  const marks = trips.map((trip, i) => {
    const item = make('li'), button = make('button');
    button.type = 'button';
    button.append(make('time', '', trip.date || '\u00a0'), make('i'), make('strong', '', trip.city));
    button.addEventListener('click', () => { pause(); go(i); });
    item.append(button); line.append(item);
    return button;
  });
  function show(i) {
    const trip = trips[i], photos = trip.photos || stops[i].photos || [];
    current = i;
    marks.forEach((m, n) => { m.classList.toggle('past', n <= i); n === i ? m.setAttribute('aria-current', 'true') : m.removeAttribute('aria-current'); });
    const m = marks[i].parentNode;
    line.scrollTo({ left: m.offsetLeft - (line.clientWidth - m.offsetWidth) / 2, behavior: still.matches ? 'auto' : 'smooth' });
    places.forEach(p => p.pin.classList.toggle('on', p === stops[i]));

    const now = trip.zone && new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: trip.zone }).format();
    stop.replaceChildren(
      make('h2', '', trip.city),
      make('p', 'muted', [trip.country, trip.date, now && `${now} there now`].filter(Boolean).join(', ')));
    if (trip.note) stop.append(make('p', '', trip.note));
    if (!photos.length) { stop.append(make('p', 'muted', 'Photos are on their way.')); return; }
    const wall = make('div', 'wall');
    photos.forEach((photo, n) => {
      const open = make('button');
      open.type = 'button';
      open.style.setProperty('--ratio', photo.width / photo.height);
      const { src, alt = `${trip.city}, photo ${n + 1}`, width, height } = photo;
      open.append(Object.assign(make('img'), { src: sized(src, 'm'), alt, width, height, loading: 'lazy' }));
      open.addEventListener('click', () => look(photos, n));
      wall.append(open);
    });
    stop.append(wall);
  }
  // Returns how long the move takes: a little longer across an ocean
  function go(i) {
    const from = stops[current].xy, next = i === current + 1 && along === current;
    const time = 450 + Math.min(450, Math.hypot(stops[i].xy[0] - from[0], stops[i].xy[1] - from[1]));
    moved = true; show(i); fly(closeUp(i), i, time, next && arcs[current - 1]);
    return time;
  }

  let timer = 0;
  function pause() { clearTimeout(timer); timer = 0; play.textContent = 'Play the journey'; }
  function start(i) {
    if (!i) along = 0;
    play.textContent = 'Pause';
    const next = i => {
      const time = go(i);
      (trips[i + 1]?.photos || []).slice(0, 3).forEach(p => { new Image().src = sized(p.src, 'm'); }); // ready in time for the next stop
      const tick = () => {
        if (document.hidden) timer = setTimeout(tick, 500);
        else if (i + 1 < trips.length) next(i + 1);
        else { pause(); moved = false; fly(everywhere(), current, 1200); } // the whole journey at the end
      };
      timer = setTimeout(tick, time + 650);
    };
    next(i);
  }
  const resume = () => start(current === trips.length - 1 ? 0 : current + 1);
  play.addEventListener('click', () => timer ? pause() : resume());
  // Plays by itself while the map is in view, until the visitor takes over
  let seen = false, begun = false;
  new IntersectionObserver(([e]) => {
    if (e.intersectionRatio >= .3) {
      if (!seen && !still.matches) begun ? resume() : start(0);
      seen = begun = true;
    } else if (timer || !box.clientWidth) { pause(); seen = false; }
  }, { threshold: [0, .3] }).observe(box);
  addEventListener('hashchange', pause);

  /* Map controls: buttons, and dragging sideways */
  const zoom = f => { moved = true; fly({ ...view, k: view.k * f }, current, 350); };
  $('.in').addEventListener('click', () => zoom(1.7));
  $('.out').addEventListener('click', () => zoom(1 / 1.7));
  $('.world').addEventListener('click', () => { pause(); moved = false; fly(everywhere(), current, 1000); });
  let drag = null, press = null;
  // The city whose dot is under the pointer
  const dotAt = e => {
    const r = canvas.getBoundingClientRect(), s = W / MW * view.k;
    const far = p => Math.hypot((p.xy[0] - view.x) * s + W / 2 - e.clientX + r.left, (p.xy[1] - view.y) * s + H / 2 - e.clientY + r.top);
    return [...places.values()].filter(p => reached(p) && far(p) < 16).sort((a, b) => far(a) - far(b))[0];
  };
  canvas.addEventListener('pointerdown', e => { pause(); cancelAnimationFrame(flight); along = current; drag = press = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!drag) { canvas.style.cursor = dotAt(e) ? 'pointer' : ''; return; }
    const s = W / MW * view.k;
    view = clampView({ k: view.k, x: view.x - (e.clientX - drag[0]) / s, y: view.y - (e.clientY - drag[1]) / s });
    drag = [e.clientX, e.clientY]; moved = true;
    draw();
  });
  canvas.addEventListener('pointerup', e => {
    if (press && Math.hypot(e.clientX - press[0], e.clientY - press[1]) < 6) dotAt(e)?.pin.click();
  });
  ['pointerup', 'pointercancel'].forEach(t => canvas.addEventListener(t, () => { drag = null; }));

  /* A photo on its own */
  const viewer = $('dialog'), big = viewer.querySelector('img');
  let album = [], shown = 0;
  const turn = d => {
    shown = (shown + d + album.length) % album.length;
    const { src, alt = '', width, height } = album[shown];
    Object.assign(big, { src, alt, width, height });
    big.style.setProperty('--ratio', width / height);
  };
  function look(photos, n) {
    pause();
    album = photos; shown = n; turn(0);
    viewer.classList.toggle('single', photos.length < 2);
    viewer.showModal();
  }
  viewer.querySelector('.prev').addEventListener('click', () => turn(-1));
  viewer.querySelector('.next').addEventListener('click', () => turn(1));
  viewer.addEventListener('click', e => { if (!e.target.closest('.prev, .next')) viewer.close(); });
  viewer.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') turn(-1); if (e.key === 'ArrowRight') turn(1); });

  daylight();
  show(current);
  new ResizeObserver(() => {
    if (!box.clientWidth) return pause(); // another page is open
    const fresh = !W;
    W = box.clientWidth; H = box.clientHeight;
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = W * dpr; canvas.height = H * dpr;
    places.forEach(p => { p.w = p.h = 0; });
    view = fresh && !still.matches ? closeUp(current) : fresh || !moved ? everywhere() : clampView(view);
    if (fresh) show(current);
    draw();
  }).observe(box);
  setInterval(() => { if (box.clientWidth) { daylight(); draw(); } }, 60000);
})();
