/* Small seasonal surprises for the 3D city in js/city3d.js.
   A festival shows while its date is "today" anywhere on Earth, from UTC+14 to UTC-12.
   Preview any of them with ?festival=halloween, or several with ?festival=dragonboat,hearts. ?festival=none hides them. */
(() => {
  const DAY = 864e5, HOUR = 36e5;
  const pad = n => String(n).padStart(2, '0');

  // ---- Dates: each test gets a calendar day as { y, m, d, week, lunar(offset) } ----
  let lunarFormat = null;
  try {
    const f = new Intl.DateTimeFormat('en-u-ca-chinese', { month: 'numeric', day: 'numeric', timeZone: 'UTC' });
    if (f.resolvedOptions().calendar === 'chinese') lunarFormat = f;
  } catch { /* no lunar calendar in this browser: lunar festivals are skipped */ }
  function calendarDay(ms) {
    const date = new Date(ms);
    return { y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate(), week: date.getUTCDay(),
      lunar(offset = 0) { // "8-15"; leap months read like "6bis-15" and never match
        if (!lunarFormat) return '';
        const parts = Object.fromEntries(lunarFormat.formatToParts(ms + offset * DAY).map(p => [p.type, p.value]));
        return `${parts.month}-${parts.day}`;
      } };
  }
  function easter(y) { // Gregorian computus, returns "month-day"
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
    return `${Math.floor(n / 31)}-${n % 31 + 1}`;
  }
  const on = (m, from, to = from) => t => t.m === m && t.d >= from && t.d <= to;
  const DATES = {
    newyear: t => on(12, 31)(t) || on(1, 1)(t),
    cake: on(2, 3),
    spring: t => [-3, -2, -1, 0, 1, 2, 3].some(k => t.lunar(k) === '1-1'), // the week around Lunar New Year
    lantern: t => t.lunar() === '1-15',
    weather: on(3, 23), // World Meteorological Day
    easter: t => `${t.m}-${t.d}` === easter(t.y),
    earth: on(4, 22),
    balloons: on(5, 30),
    dragonboat: t => t.lunar() === '5-5',
    hearts: on(6, 20),
    midautumn: t => t.lunar() === '8-15',
    thanksgiving: t => (t.m === 10 && t.week === 1 && t.d >= 8 && t.d <= 14) || (t.m === 11 && t.week === 4 && t.d >= 22 && t.d <= 28), // Canada, United States
    halloween: on(10, 31),
    christmas: on(12, 22, 28)
  };
  const ALONE = ['cake', 'balloons']; // on these days nothing else shows
  const choose = names => names.some(n => ALONE.includes(n)) ? names.filter(n => ALONE.includes(n)) : names;
  function active(now = Date.now()) {
    const days = new Set([-12, 0, 14].map(zone => Math.floor((now + zone * HOUR) / DAY) * DAY));
    return choose(Object.keys(DATES).filter(name => [...days].some(ms => DATES[name](calendarDay(ms)))));
  }

  // ---- Decorations ----
  function decorate(city) {
    const wanted = new URLSearchParams(location.search).get('festival');
    const names = wanted === null ? active() : choose(wanted.split(',').filter(n => Object.hasOwn(DATES, n)));
    const { T, scene, u, add, lambert, shader, pointUniforms, trees, crowns, trunks, leaf, snowy, labels, PARK, HILL, DOWNTOWN, hillHeight, blocks } = city;
    const result = { names, snow: 0, flakes: 0, moon: 1, tick() {} };
    if (!names.length) return result;

    let seed = 77;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const pick = list => list[Math.floor(random() * list.length)];
    const ticks = [], glows = [], focal = [], FRONT = .62; // FRONT: turned towards the starting camera
    const glow = (color, power = .8) => { const m = lambert(color, { emissive: color }); glows.push([m, power]); return m; };
    const group = (x = 0, y = 0, z = 0, parent = scene) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };
    const ball = (r, w = 18, h = 12) => new T.SphereGeometry(r, w, h);
    const rod = (top, bottom, h, sides = 12) => new T.CylinderGeometry(top, bottom, h, sides);
    const cube = (x, y, z) => new T.BoxGeometry(x, y, z);
    const raw = c => new T.Color(c).convertLinearToSRGB(); // plain values for the raw shaders
    function painted(w, h, draw) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      draw(c.getContext('2d'));
      const texture = new T.CanvasTexture(c);
      texture.colorSpace = T.SRGBColorSpace;
      return texture;
    }
    // Many copies of one shape; place(o, i, time) positions each. still: placed only once
    function swarm(geometry, material, n, place, { colours, still = false } = {}) {
      const mesh = new T.InstancedMesh(geometry, material, n), o = new T.Object3D(), colour = new T.Color();
      const update = time => {
        for (let i = 0; i < n; i++) {
          o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1);
          place(o, i, time); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      };
      if (colours) {
        for (let i = 0; i < n; i++) mesh.setColorAt(i, colour.set(colours[i % colours.length]));
        material.onBeforeCompile = s => { // glow in each copy's own colour
          s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor;');
        };
      }
      mesh.frustumCulled = false; mesh.castShadow = true;
      scene.add(mesh); update(0);
      if (!still) ticks.push(update);
      return mesh;
    }
    // Twinkling lights: [x, y, z, colour]
    function lights(list, size = .3, parent = scene) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(list.flatMap(l => l.slice(0, 3)), 3));
      g.setAttribute('aColour', new T.Float32BufferAttribute(list.flatMap(l => raw(l[3]).toArray()), 3));
      const points = new T.Points(g, shader(
        `attribute vec3 aColour; varying vec3 vC; varying float vOn; uniform float uScale;
         void main() { vC = aColour; vOn = .65 + .35 * sin(uTime * 3. + position.x * 17. + position.y * 11. + position.z * 23.);
          vec4 v = modelViewMatrix * vec4(position, 1.); gl_PointSize = uScale * ${size.toFixed(2)} / -v.z; gl_Position = projectionMatrix * v; }`,
        `varying vec3 vC; varying float vOn; void main() { float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
          gl_FragColor = vec4(mix(vC, vec3(1.), smoothstep(.45, 0., d) * .6), (smoothstep(1., .2, d)) * vOn); }`));
      points.material.uniforms = pointUniforms; points.frustumCulled = false;
      parent.add(points);
    }
    function fireworks(colours, bursts = 7) {
      const spread = [], centre = [], colour = [], per = 110;
      for (let b = 0; b < bursts; b++) {
        const c = [-13 + 28 * b / (bursts - 1), 14 + random() * 3.5, -9 + random() * 6], phase = (b * .37) % 1, a = raw(colours[b % colours.length]), a2 = raw(colours[(b + 1) % colours.length]);
        for (let i = 0; i < per; i++) {
          const y = random() * 2 - 1, t = random() * 6.283, r = Math.sqrt(1 - y * y), far = i % 3 ? 4.6 : 2.7;
          spread.push(Math.cos(t) * r * far, y * far, Math.sin(t) * r * far); centre.push(...c, phase); colour.push(...(i % 3 ? a : a2).toArray());
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(spread, 3));
      g.setAttribute('aCentre', new T.Float32BufferAttribute(centre, 4));
      g.setAttribute('aColour', new T.Float32BufferAttribute(colour, 3));
      const points = new T.Points(g, shader(
        `attribute vec4 aCentre; attribute vec3 aColour; varying vec3 vC; varying float vA; uniform float uScale;
         void main() { float t = uTime * .24 + aCentre.w, turn = floor(t), life = fract(t), up = min(life / .22, 1.), open = clamp((life - .22) / .78, 0., 1.);
          vec3 c = aCentre.xyz + vec3(sin(turn * 12.9 + aCentre.w * 40.) * 2.5, sin(turn * 7.3 + aCentre.w * 9.), 0.);
          vec3 p = vec3(c.x, mix(3., c.y, 1. - (1. - up) * (1. - up)), c.z) + position * (1. - pow(1. - open, 3.)) - vec3(0., open * open * 1.6, 0.);
          vC = aColour; vA = life < .22 ? .5 : (1. - open) * (1. - open) * 1.5;
          vec4 v = modelViewMatrix * vec4(p, 1.); gl_PointSize = uScale * .34 / -v.z; gl_Position = projectionMatrix * v; }`,
        `varying vec3 vC; varying float vA; void main() { float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
          gl_FragColor = vec4(mix(vC, vec3(1.), smoothstep(.5, 0., d) * .7), min(1., vA) * smoothstep(1., .3, d)); }`));
      points.material.uniforms = pointUniforms; points.frustumCulled = false;
      scene.add(points);
    }
    // The main ornament stands in the park; two on the same day share the space
    function inPark(height, build) { const g = group(); build(g); focal.push([g, height]); }
    const hide = (mesh, i) => mesh.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0));
    const heartGeometry = (depth = .35) => {
      const s = new T.Shape();
      s.moveTo(0, -.9); s.bezierCurveTo(-.35, -.5, -1, -.15, -1, .35); s.bezierCurveTo(-1, .95, -.2, 1, 0, .45);
      s.bezierCurveTo(.2, 1, 1, .95, 1, .35); s.bezierCurveTo(1, -.15, .35, -.5, 0, -.9);
      return new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .14, bevelThickness: .14, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -depth / 2);
    };
    // Open countryside, hill and riverside spots for small things on the ground
    const groundSpots = n => {
      const list = [];
      while (list.length < n) {
        const x = -19 + random() * 38, z = -13 + random() * 21.8;
        if (Math.hypot(x - DOWNTOWN[0], z - DOWNTOWN[1]) < 9.5 && z < 8.3) continue;
        if (blocks.some(b => Math.abs(b[0] - x) < b[3] / 2 + .35 && Math.abs(b[2] - z) < b[5] / 2 + .35)) continue;
        if (Math.hypot(x - PARK[0], z - PARK[1]) < 2.4 || Math.hypot(x + 15, z - 6) < 1) continue;
        list.push([x, Math.max(0, hillHeight(x, z)), z]);
      }
      return list;
    };
    function riverLanterns(colour, trim = '#ffcf5a') { // a row of lanterns along the river
      const n = 22, x = i => -19.2 + i * 1.83, swing = (o, i, time) => { o.position.set(x(i), 1.75, 9); o.rotation.z = Math.sin(time * 1.6 + i) * .09; };
      const under = (y, geometry) => geometry.translate(0, y, 0);
      add(cube(38.6, .05, .05), lambert('#5a3b34'), 0, 2.35, 9);
      swarm(rod(.05, .06, 2.4, 6), lambert('#5a3b34'), 12, (o, i) => o.position.set(-19.3 + i * 3.51, 1.2, 9), { still: true });
      swarm(under(0, ball(.5).scale(1, .82, 1)), glow(colour, .9), n, swing);
      swarm(under(.42, rod(.2, .2, .12)), glow(trim, .5), n, swing); swarm(under(-.42, rod(.2, .2, .12)), glow(trim, .5), n, swing);
      swarm(under(-.72, rod(.03, .09, .5, 6)), glow(trim, .5), n, swing);
    }
    // ---- Things that drift down the river. Shapes are built with the waterline at y = 0, facing +x ----
    function floats(n, parts, { shift = 0, size = 1, lanes = [10.2, 13.1, 11.6] } = {}) { // parts: [geometry, material, colours]
      const place = (o, i, t) => {
        const x = ((i + shift) / n * 41 + t * .45) % 41 - 20.5;
        o.position.set(x, -.43 + Math.sin(t * 1.5 + i * 2 + shift) * .06, lanes[i % lanes.length]);
        o.rotation.set(Math.sin(t * 1.2 + i) * .06, Math.sin(t * .5 + i * 1.7) * .22, Math.sin(t * 1.4 + i * 3) * .05);
        o.scale.setScalar(size * Math.max(.001, Math.min(1, (19.6 - Math.abs(x)) / 1.2)));
      };
      for (const [geometry, material, colours] of parts) swarm(geometry, material, n, place, { colours });
    }
    const flat = (points, depth) => { // an outline in x and y, given some thickness
      const s = new T.Shape(points.map(p => new T.Vector2(...p)));
      return new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
    };
    const hull = (l, h, w) => flat([[-l * .32, -.1], [l * .32, -.1], [l * .5, h], [-l * .5, h]], w);
    const gifts = () => {
      const ribbon = glow('#ffffff', .4);
      return [[cube(1, .85, 1).translate(0, .32, 0), glow('#ffffff', .35), ['#e23b3b', '#3a7de0', '#f2b632', '#9b5de0', '#2fa36b']],
        [cube(1.04, .88, .2).translate(0, .32, 0), ribbon], [cube(.2, .88, 1.04).translate(0, .32, 0), ribbon],
        [ball(.18, 8, 6).scale(1.5, .8, .7).translate(.2, .85, 0), ribbon], [ball(.18, 8, 6).scale(1.5, .8, .7).translate(-.2, .85, 0), ribbon]];
    };
    const duck = (body = '#ffd23f', head = body) => [[ball(.5).scale(1.25, .75, .9).translate(0, .2, 0), glow(body, .4)], [ball(.32).translate(.42, .78, 0), glow(head, .4)],
      [new T.ConeGeometry(.2, .45, 8).rotateZ(1.2).translate(-.62, .38, 0), glow(body, .4)], [ball(.14, 8, 6).scale(1.5, .5, 1).translate(.78, .74, 0), glow('#ff8a2a', .5)],
      [ball(.055, 6, 6).translate(.62, .88, .19), lambert('#17131f')], [ball(.055, 6, 6).translate(.62, .88, -.19), lambert('#17131f')]];
    const lotus = (colour = '#ff86b0') => [[new T.ConeGeometry(.55, .45, 8).rotateX(Math.PI).translate(0, .22, 0), glow(colour, .7)], [ball(.2, 8, 8).translate(0, .5, 0), new T.MeshBasicMaterial({ color: '#ffe08a' })]];
    const lily = () => [[new T.CylinderGeometry(.62, .62, .05, 18, 1, false, .3, 5.7), glow('#4fae5c', .25)], [ball(.24, 8, 6).scale(1, .8, 1).translate(.1, .2, 0), glow('#ffffff', .4), ['#ff9ad5', '#ffffff', '#ffd9ec']]];
    const paperBoat = () => [[hull(1.7, .5, .6), glow('#ffffff', .35), ['#ff6f91', '#ffd76a', '#7ad7ff', '#c79bff', '#9bffb0']], [flat([[-.42, .3], [.42, .3], [0, 1.05]], .12), glow('#ffffff', .4)]];
    const sailBoat = () => [[hull(2, .45, .7), glow('#c9563c', .3)], [rod(.04, .04, 2.1, 6).translate(0, 1.4, 0), lambert('#f1e6d2')],
      [flat([[.1, .65], [1, .65], [.1, 2.3]], .05), glow('#ffffff', .35)], [flat([[-.1, .75], [-.8, .75], [-.1, 1.95]], .05), glow('#ffffff', .35), ['#ff8f5a', '#5ab0ff', '#ffd24d']]];
    function leapingFish(n, colours) {
      const leap = (o, i, t) => {
        const life = (t * .2 + i * .381) % 1, up = life / .3;
        if (up > 1) { o.scale.setScalar(.001); return; }
        o.position.set(-17 + (i * 7.3 + Math.floor(t * .2 + i * .381) * 5.1) % 33 + up * 2.2, -.85 + Math.sin(up * Math.PI) * 1.9, 10.4 + (i * 1.7) % 3); o.rotation.z = Math.cos(up * Math.PI) * 1.05;
      };
      swarm(ball(.3, 12, 8).scale(1.9, .85, .7), glow('#ffffff', .4), n, leap, { colours });
      swarm(new T.ConeGeometry(.3, .5, 4).scale(1, 1, .35).rotateZ(-Math.PI / 2).translate(-.7, 0, 0), glow('#ffffff', .4), n, leap, { colours });
    }
    function tintTrees(colours) {
      const c = new T.Color();
      for (let i = 0; i < crowns.count; i++) crowns.setColorAt(i, c.set(pick(colours)));
      leaf.color.set('#ffffff'); snowy.find(s => s[0] === leaf)[1].set('#ffffff');
      leaf.needsUpdate = true;
    }
    function pumpkinGeometry(r) {
      const g = ball(r, 40, 20), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const a = Math.atan2(p.getZ(i), p.getX(i)), rib = .9 + .1 * Math.abs(Math.cos(a * 5));
        p.setXYZ(i, p.getX(i) * rib, p.getY(i) * .8, p.getZ(i) * rib);
      }
      g.computeVertexNormals();
      return g;
    }
    function littlePumpkins(n) {
      const spots = groundSpots(n), size = spots.map(() => .7 + random() * .7);
      swarm(pumpkinGeometry(.42).translate(0, .32, 0), glow('#f0802a', .35), n, (o, i) => { o.position.set(...spots[i]); o.scale.setScalar(size[i]); }, { still: true });
      swarm(rod(.04, .06, .22, 5).translate(0, .72, 0), lambert('#4f7a3a'), n, (o, i) => { o.position.set(...spots[i]); o.scale.setScalar(size[i]); }, { still: true });
    }
    function rabbit(parent, scale = 1) {
      const g = group(0, 0, 0, parent), fur = glow('#fbf8f4', .45), pink = glow('#f6a5b8', .3), dark = lambert('#2b2336');
      g.scale.setScalar(scale); g.rotation.y = FRONT;
      add(ball(1).scale(1, 1.1, .95), fur, 0, 1, 0, g); add(ball(.72), fur, 0, 2.45, .2, g);
      for (const s of [-1, 1]) {
        const ear = group(s * .3, 3, .1, g);
        ear.rotation.z = -s * .16;
        add(ball(.2).scale(1, 3.6, .6), fur, 0, .6, 0, ear); add(ball(.12).scale(1, 3.8, .5), pink, 0, .6, .09, ear);
        add(ball(.09), dark, s * .27, 2.6, .83, g); add(ball(.3).scale(1, .6, 1.5), fur, s * .5, .2, .75, g); add(ball(.24).scale(.9, 1.4, .9), fur, s * .55, 1.25, .75, g);
      }
      add(ball(.09), pink, 0, 2.42, .93, g); add(ball(.34), fur, 0, .7, -1, g);
      return g;
    }
    // path(t) gives [x, y, z, heading]; the rabbit hops along it
    const hopping = (g, path, rate = 7, height = .5) => ticks.push(t => {
      const [x, y, z, heading] = path(t), beat = t * rate;
      g.position.set(x, y + Math.abs(Math.sin(beat)) * height, z); g.rotation.set(-Math.sin(beat * 2) * .16, heading, 0, 'YXZ');
    });
    // Runs back and forth along a line, turning round at each end
    const backAndForth = (cx, cz, dx, dz, pace, offset = 0, ground = () => 0) => t => {
      const a = t * pace + offset, s = Math.sin(a), x = cx + dx * s, z = cz + dz * s;
      return [x, ground(x, z), z, Math.atan2(dx, dz) + Math.PI / 2 * (1 - Math.min(1, Math.max(-1, Math.cos(a) * 4)))];
    };
    const around = (r, pace, offset) => t => { const a = t * pace + offset; return [Math.cos(a) * r, 0, Math.sin(a) * r, Math.atan2(-Math.sin(a) * pace, Math.cos(a) * pace)]; };
    const wingGeometry = () => { // a pair of wings; flock() flaps them by scaling the height
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute([0, 0, .3, 0, 0, -.3, 1, .35, -.1, 0, 0, .3, -1, .35, -.1, 0, 0, -.3], 3));
      g.computeVertexNormals();
      return g;
    };
    const facing = (o, dx, dz) => { o.rotation.y = Math.atan2(-dz, dx); }; // model looks along +x
    function flock(colour, bodyColour, n, path, size = 1) {
      const wings = glow(colour, .7), body = glow(bodyColour, .7);
      wings.side = T.DoubleSide;
      swarm(wingGeometry(), wings, n, (o, i, t) => { path(o, i, t); o.scale.set(size, size * Math.sin(t * 9 + i * 1.7) * 1.6, size); });
      swarm(ball(.15, 8, 6).scale(1, 1, 2.6), body, n, (o, i, t) => { path(o, i, t); o.scale.setScalar(size); });
    }
    const BRIGHT = ['#ff5d6c', '#ffc145', '#4fc3f7', '#7ed67e', '#c58bff', '#ff9ad5'];

    const BUILD = {
      newyear() {
        fireworks(['#ffd76a', '#ff6f91', '#7ad7ff', '#c79bff', '#9bffb0'], 8);
        const year = String(new Date(Date.now() + 183 * DAY).getFullYear());
        const sign = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, map: painted(1024, 384, c => {
          c.font = '900 330px "Segoe UI", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.shadowColor = '#ffb52e'; c.shadowBlur = 40; c.fillStyle = '#ffe9a8'; c.fillText(year, 512, 200);
        }) }));
        sign.renderOrder = 5; // in front of passing clouds
        sign.position.set(DOWNTOWN[0], 15.6, DOWNTOWN[1]); sign.scale.set(10.5, 3.95, 1);
        scene.add(sign);
        floats(8, [...paperBoat(), [ball(.16, 8, 8).scale(1, 1.4, 1).translate(.55, .75, 0), new T.MeshBasicMaterial({ color: '#ffd98a' })]]);
      },
      cake() {
        inPark(6.6, g => {
          const tiers = [[2.5, 1.35, '#fff3e6'], [1.8, 1.2, '#ffc2d4'], [1.1, 1.05, '#fff3e6']], icing = glow('#f0628a', .35), cream = glow('#ffffff', .3);
          let y = .15;
          add(rod(2.95, 2.95, .15, 40), cream, 0, .08, 0, g);
          for (const [r, h, c] of tiers) {
            add(rod(r, r, h, 40), glow(c, .3), 0, y + h / 2, 0, g); y += h;
            add(rod(r + .06, r + .06, .16, 40), icing, 0, y, 0, g);
            const n = Math.round(r * 9);
            for (let i = 0; i < n; i++) { // icing that runs down the side, and cream dots on the edge
              const a = i / n * 6.283, drip = .25 + .3 * ((i * 7) % 5) / 4;
              add(rod(.12, .12, drip, 8), icing, Math.cos(a) * r, y - drip / 2, Math.sin(a) * r, g); add(ball(.12, 8, 6), icing, Math.cos(a) * r, y - drip, Math.sin(a) * r, g);
              if (i % 2) add(ball(.15, 8, 6), cream, Math.cos(a) * (r - .1), y + .14, Math.sin(a) * (r - .1), g);
            }
          }
          const flames = [];
          for (let i = 0; i < 6; i++) {
            const a = i / 6 * 6.283, x = Math.cos(a) * .7, z = Math.sin(a) * .7;
            add(rod(.08, .08, .9, 8), glow(BRIGHT[i], .5), x, y + .5, z, g);
            flames.push(add(ball(.13, 8, 8).scale(1, 1.9, 1), new T.MeshBasicMaterial({ color: '#ffc04a' }), x, y + 1.15, z, g));
          }
          ticks.push(t => flames.forEach((f, i) => f.scale.set(1, 1 + .25 * Math.sin(t * 9 + i * 2), 1)));
        });
        const s = Array.from({ length: 170 }, () => [random(), random() * 9 - 4.5, random() * 9 - 4.5, random() * 6]);
        swarm(cube(.2, .03, .12), glow('#ffffff', .3), s.length, (o, i, t) => {
          const [p, x, z, r] = s[i], life = (p + t * .07) % 1;
          o.position.set(PARK[0] + x + Math.sin(t + r) * .3, 9 * (1 - life), PARK[1] + z); o.rotation.set(t * 2 + r, r, t + r);
        }, { colours: BRIGHT });
        floats(6, gifts()); floats(6, [...duck(), [new T.ConeGeometry(.2, .5, 12).translate(.4, 1.3, 0), glow('#ffffff', .4), BRIGHT]], { shift: .5 });
      },
      spring() {
        riverLanterns('#e3262e'); fireworks(['#ff4b4b', '#ffd34d', '#ff8a3d'], 6);
        // A dragon circles downtown
        const n = 46, at = (o, k, t) => {
          const a = t * .28 - k * .075;
          o.position.set(DOWNTOWN[0] + Math.cos(a) * 10.5, 10.4 + Math.sin(a * 4) * 1.1, DOWNTOWN[1] + Math.sin(a) * 9);
          facing(o, -Math.sin(a) * 10.5, Math.cos(a) * 9);
        };
        swarm(ball(.62, 12, 10), glow('#e8372c', .6), n, (o, i, t) => { at(o, i + 1, t); o.scale.setScalar(1 - .75 * (i / n) ** 2); });
        swarm(new T.ConeGeometry(.24, .8, 5).translate(0, .8, 0), glow('#ffc93c', .7), n, (o, i, t) => { at(o, i + 1, t); o.scale.setScalar(1 - .7 * (i / n) ** 2); });
        const head = group(), red = glow('#e8372c', .6), gold = glow('#ffc93c', .7), black = lambert('#201018');
        add(ball(.95).scale(1.05, .9, .95), red, 0, 0, 0, head); add(cube(1, .4, .95), red, .95, -.05, 0, head); add(cube(.85, .2, .8), gold, .85, -.5, 0, head).rotation.z = -.25;
        for (const s of [-1, 1]) {
          add(ball(.26), glow('#ffffff', .6), .55, .55, s * .5, head); add(ball(.13), black, .75, .6, s * .55, head);
          add(new T.ConeGeometry(.13, 1.2, 6), gold, -.35, 1.15, s * .45, head).rotation.z = .6; add(ball(.13), gold, 1.4, .22, s * .28, head);
          add(rod(.03, .05, 1.5, 5), gold, 1.3, .1, s * .85, head).rotation.set(s * .9, 0, .5);
        }
        add(ball(.55).scale(.9, 1.1, 1.5), gold, -.75, .1, 0, head);
        head.scale.setScalar(1.25);
        ticks.push(t => at(head, 0, t));
        inPark(4.4, g => { // a gold ingot
          g.rotation.y = FRONT;
          const gold2 = glow('#ffcb3f', .5);
          add(ball(1.5).scale(1.35, .62, .8), gold2, 0, .9, 0, g); add(ball(.85), gold2, 0, 1.75, 0, g);
          for (const s of [-1, 1]) add(ball(.8).scale(.75, 1.25, .8), gold2, s * 1.75, 1.45, 0, g).rotation.z = -s * .55;
        });
        floats(7, lotus('#ff5a5a')); leapingFish(9, ['#ff5a2a', '#ffffff', '#ffb52e']);
      },
      lantern() {
        riverLanterns('#ff8a2a', '#ff4f4f');
        const s = Array.from({ length: 80 }, () => [random(), random() * 36 - 18, random() * 20 - 12, .7 + random() * .6]);
        swarm(rod(.42, .3, .95, 10), glow('#ffa040', 1), s.length, (o, i, t) => { // sky lanterns
          const [p, x, z, k] = s[i], life = (p + t * .022) % 1;
          o.position.set(x + Math.sin(t * .4 + i) * .8, 1 + life * 18, z); o.scale.setScalar(k * Math.min(1, life * 8, (1 - life) * 6) + .001);
        });
        floats(13, lotus());
        inPark(4, g => { // a bowl of tangyuan
          const profile = [[.9, 0], [1, .25], [1.9, .8], [2.45, 1.8], [2.55, 1.85], [2.35, 1.7]].map(p => new T.Vector2(...p));
          const china = glow('#3f74d8', .25), rice = glow('#fffaf2', .4);
          china.side = T.DoubleSide;
          add(new T.LatheGeometry(profile, 36), china, 0, 0, 0, g); add(rod(2.35, 2.35, .06, 36), glow('#ffe2b0', .3), 0, 1.62, 0, g);
          for (let i = 0; i < 7; i++) add(ball(.62), rice, i ? Math.cos(i * 1.047) * 1.45 : 0, i ? 1.75 : 2, i ? Math.sin(i * 1.047) * 1.45 : 0, g);
        });
      },
      weather() { // weather balloons carry their instruments up
        const spots = [[-15, 3, 0], [-3, 8, .3], [8, 6, .55], [15, -5, .8], [-9, -9, .15]];
        const rise = (o, i, t) => { const life = (spots[i][2] + t * .03) % 1; o.position.set(spots[i][0] + Math.sin(t * .5 + i) * .6 + life * 2, 1.6 + life * 17, spots[i][1]); return Math.min(1, life * 8, (1 - life) * 6) + .001; };
        const part = (geometry, material) => swarm(geometry, material, spots.length, (o, i, t) => { const k = rise(o, i, t); o.scale.setScalar(k); o.rotation.z = Math.sin(t + i) * .06; });
        part(ball(1.1).scale(1, 1.12, 1).translate(0, 1.6, 0), glow('#fdfdff', .5)); part(rod(.02, .02, 2, 4).translate(0, -.5, 0), lambert('#dfe6f5'));
        part(new T.ConeGeometry(.4, .5, 8).translate(0, -.4, 0), glow('#ff6a3d', .5)); part(cube(.45, .45, .45).translate(0, -1.6, 0), glow('#ffd24d', .5));
        inPark(5.6, g => { // sun, cloud and rain drops on a stand
          g.rotation.y = FRONT;
          const cloudy = glow('#ffffff', .4), sun = glow('#ffc93c', .8), drop = glow('#58b8ff', .6);
          const rays = group(1.1, 4.1, -.5, g);
          add(ball(1), sun, 0, 0, 0, rays);
          for (let i = 0; i < 10; i++) { const a = i * .6283; add(cube(.6, .16, .16), sun, Math.cos(a) * 1.6, Math.sin(a) * 1.6, 0, rays).rotation.z = a; }
          ticks.push(t => { rays.rotation.z = t * .3; });
          for (const [x, y, r] of [[-1.2, 2.9, .8], [-.2, 3.2, 1.05], [.9, 2.9, .8]]) add(ball(r), cloudy, x, y, .4, g);
          const drops = [-1.1, -.2, .7].map(x => add(ball(.18, 10, 8).scale(1, 1.6, 1), drop, x, 1, .4, g));
          ticks.push(t => drops.forEach((d, i) => { d.position.y = 1.9 - ((t * .8 + i * .37) % 1) * 1.7; }));
        });
        floats(5, sailBoat()); floats(5, [[rod(.55, .55, .35, 16).translate(0, .1, 0), glow('#ffc21f', .5)], [rod(.05, .28, 1.3, 6).translate(0, .85, 0), glow('#ff6a3d', .4)], [ball(.17, 8, 8).translate(0, 1.6, 0), new T.MeshBasicMaterial({ color: '#ff5050' })]], { shift: .5 }); // sailing boats and buoys
      },
      easter() {
        const spots = groundSpots(85), size = spots.map(() => .8 + random() * .7), tilt = spots.map(() => random() * .7 - .35);
        const egg = (s, i) => o => { o.position.set(...spots[i]); o.rotation.set(tilt[i], i, tilt[i]); o.scale.setScalar(size[i] * s); };
        swarm(ball(.3).scale(1, 1.32, 1).translate(0, .34, 0), glow('#ffffff', .3), spots.length, (o, i) => egg(1, i)(o), { still: true, colours: ['#ffb3c9', '#ffe08a', '#a8e0ff', '#b9ecb0', '#d7bcff', '#ffc49a'] });
        swarm(rod(.31, .31, .1, 18).translate(0, .36, 0), glow('#ffffff', .35), spots.length, (o, i) => egg(1, i)(o), { still: true });
        inPark(5, g => {
          const big = rabbit(g, 1.15), sway = t => [-.8, 0, 0, FRONT + Math.sin(t * .8) * .5];
          hopping(big, sway, 3, .45);
          for (let i = 0; i < 4; i++) hopping(rabbit(g, .33 + i % 2 * .05), around(2.95, .5, i * 1.571 + i % 2 * .3), 7 + i * .4, .4);
          for (let i = 0; i < 4; i++) hopping(rabbit(scene, .36), backAndForth(-13.5 + i * 8.9, 8.98, 3.9, .02, .5 + i * .07, i * 1.9), 7.5, .45); // along the river
          const stripes = painted(256, 256, c => {
            ['#ff9dbb', '#ffe07a', '#8fd6ff', '#c9a8ff', '#a6e59c', '#ffb07a'].forEach((k, i) => { c.fillStyle = k; c.fillRect(0, i * 43, 256, 43); });
            c.strokeStyle = '#ffffff'; c.lineWidth = 7;
            for (let r = 0; r < 5; r++) { c.beginPath(); for (let x = 0; x <= 256; x += 8) c.lineTo(x, 43 * (r + 1) + (x / 8 % 2 ? 8 : -8)); c.stroke(); }
          });
          const m = lambert('#ffffff', { map: stripes, emissive: '#ffffff', emissiveMap: stripes });
          glows.push([m, .3]); add(ball(1.05, 28, 20).scale(1, 1.32, 1), m, 1.6, 1.3, .6, g).rotation.z = -.12;
        });
        floats(6, [[ball(.5).scale(1.3, 1, 1), glow('#ffffff', .35), ['#ff9dbb', '#8fd6ff', '#ffe07a', '#c9a8ff', '#a6e59c', '#ffb07a']], [rod(.5, .5, .16, 20).rotateZ(Math.PI / 2), glow('#ffffff', .4)]]); floats(6, duck(), { shift: .5 });
      },
      earth() {
        const spots = groundSpots(150);
        swarm(rod(.03, .03, .5, 4).translate(0, .25, 0), lambert('#4f9f5d'), spots.length, (o, i) => o.position.set(...spots[i]), { still: true });
        swarm(ball(.2, 8, 6).scale(1, .6, 1).translate(0, .52, 0), glow('#ffffff', .35), spots.length, (o, i) => o.position.set(...spots[i]), { still: true, colours: ['#ff9ad5', '#ffe066', '#ffffff', '#c7a6ff', '#ff8f7a'] });
        inPark(6.8, g => { // a slowly turning Earth
          const map = painted(512, 256, c => { // simplified continents, longitude and latitude in degrees
            c.fillStyle = '#2f7fd6'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#4fbf6b';
            const lands = ['-168 66,-125 72,-80 73,-56 52,-80 26,-97 18,-83 9,-105 20,-124 40,-135 58', '-80 8,-50 0,-35 -7,-48 -27,-70 -54,-75 -18', '-17 15,-6 35,32 31,51 11,40 -15,20 -35,10 4', '-9 37,-5 58,25 71,100 77,178 68,140 50,121 30,105 10,78 8,58 24,35 32', '114 -22,131 -12,145 -15,153 -30,140 -38,116 -34', '-50 60,-22 70,-30 83,-60 80'];
            for (const land of lands) { c.beginPath(); for (const p of land.split(',')) { const [x, y] = p.split(' ').map(Number); c.lineTo((x + 180) / 360 * 512, (90 - y) / 180 * 256); } c.fill(); }
            c.fillStyle = '#f2f8ff'; c.fillRect(0, 236, 512, 20); c.fillRect(0, 0, 512, 9);
          });
          const m = lambert('#ffffff', { map, emissive: '#ffffff', emissiveMap: map }), axis = group(0, 3.4, 0, g);
          glows.push([m, .35]); axis.rotation.z = -.4;
          const ballOfEarth = add(ball(2.4, 36, 24), m, 0, 0, 0, axis);
          ticks.push(t => { ballOfEarth.rotation.y = t * .3; });
          add(rod(.12, .12, 1.2), lambert('#7d8ab0'), 0, .6, 0, g); add(rod(1, 1.2, .25, 24), lambert('#7d8ab0'), 0, .12, 0, g);
        });
        floats(9, lily()); leapingFish(8, ['#5ad1ff', '#ff9a5a', '#c8e6ff']);
      },
      balloons() {
        const n = 64, bunch = 18, s = Array.from({ length: n }, (_, i) => i < bunch
          ? [PARK[0], PARK[1], random() * 6.28, Math.sqrt(random()) * 1.6, 5.2 + random() * 2.4, 1]
          : [-18 + random() * 36, -12 + random() * 20, random() * 6.28, 0, random(), .7 + random() * .4]);
        const place = (o, i, t) => {
          const [x, z, a, r, y, k] = s[i], sway = Math.sin(t * .8 + a) * .25;
          if (i < bunch) { o.position.set(x + Math.cos(a) * r + sway, y, z + Math.sin(a) * r); o.scale.setScalar(k); return; }
          const life = (y + t * .02) % 1;
          o.position.set(x + sway * 3, 1 + life * 17, z); o.scale.setScalar(k * Math.min(1, life * 8, (1 - life) * 6) + .001);
        };
        swarm(ball(.62).scale(1, 1.2, 1), glow('#ffffff', .3), n, place, { colours: BRIGHT });
        swarm(new T.ConeGeometry(.13, .2, 6).translate(0, -.8, 0), glow('#ffffff', .3), n, place, { colours: BRIGHT });
        swarm(rod(.015, .015, 1.7, 3).translate(0, -1.7, 0), lambert('#e8edf8'), n, place);
        inPark(8.2, g => { // the bunch is tied to a gift
          add(cube(1.8, 1.3, 1.8), glow('#ff8fb8', .35), 0, .7, 0, g); add(cube(1.86, 1.34, .3), glow('#ffffff', .4), 0, .7, 0, g); add(cube(.3, 1.34, 1.86), glow('#ffffff', .4), 0, .7, 0, g);
          for (let i = 0; i < 7; i++) { const a = i * .9, w = add(rod(.015, .015, 3.4, 3), lambert('#e8edf8'), Math.cos(a) * .35, 3, Math.sin(a) * .35, g); w.rotation.set(Math.sin(a) * .22, 0, -Math.cos(a) * .22); }
        });
        floats(5, gifts()); floats(5, [[hull(1.8, .5, .7), glow('#ff8fb8', .35)], ...[[-.4, 2.2, .1], [.1, 2.7, -.2], [.5, 2.1, .2]].flatMap(([x, y, z], k) => [[ball(.42).scale(1, 1.2, 1).translate(x, y, z), glow('#ffffff', .3), [...BRIGHT.slice(k * 2), ...BRIGHT.slice(0, k * 2)]], [rod(.015, .015, y - .7, 3).translate(x / 2, y / 2 + .1, z / 2), lambert('#e8edf8')]])], { shift: .5 });
      },
      dragonboat() {
        const hulls = [['#e23b3b', 10.3, .55], ['#f2b632', 11.7, .48], ['#2fa36b', 13.1, .6]];
        hulls.forEach(([colour, z, speed], b) => {
          const g = group(0, -.35, z), hull = glow(colour, .4), gold = glow('#ffd04a', .5), skin = lambert('#e9b98e'), shirt = glow(['#ffffff', '#c9302c', '#ffd9a0'][b], .25), oars = [];
          add(ball(1, 20, 10).scale(3.6, .42, .5), hull, 0, .15, 0, g); add(cube(6, .08, .7), gold, 0, .45, 0, g);
          const neck = add(rod(.2, .3, 1.3, 8), hull, 3.5, .8, 0, g); neck.rotation.z = -.45;
          add(ball(.42).scale(1.3, .85, .9), hull, 4, 1.45, 0, g); add(cube(.5, .16, .4), gold, 4.45, 1.3, 0, g);
          for (const s of [-1, 1]) { add(ball(.11), lambert('#17131f'), 4.2, 1.7, s * .26, g); add(new T.ConeGeometry(.08, .6, 5), gold, 3.75, 1.95, s * .2, g).rotation.z = .6; }
          add(new T.ConeGeometry(.3, 1.3, 6), hull, -3.6, .95, 0, g).rotation.z = .6;
          for (let i = 0; i < 5; i++) {
            const x = 2.1 - i * 1;
            add(rod(.17, .22, .6, 8), shirt, x, .8, 0, g); add(ball(.18, 10, 8), skin, x, 1.25, 0, g);
            for (const s of [-1, 1]) oars.push(add(cube(.08, 1.2, .1).translate(0, -.4, 0), gold, x + .2, .9, s * .4, g));
          }
          add(rod(.32, .32, .35, 14), glow('#ff5a4a', .5), 2.95, .75, 0, g);
          ticks.push(t => {
            g.position.x = (t * speed * 1.7 + b * 13) % 44 - 22; g.scale.setScalar(Math.max(.001, Math.min(1, (17.5 - Math.abs(g.position.x)) / 2)));
            oars.forEach((o, i) => { o.rotation.z = Math.sin(t * 5 + b) * .6; o.rotation.x = i % 2 ? -.45 : .45; });
          });
        });
        inPark(4.4, g => { // zongzi
          for (const [x, z, k, turn] of [[-1.1, .3, 1.7, .3], [1.3, .7, 1.4, 1.4], [.3, -1.2, 1.5, 2.2]]) {
            const z3 = group(x, k * .62, z, g), shape = new T.ConeGeometry(1, 1.55, 3);
            z3.scale.setScalar(k); z3.rotation.y = turn;
            add(shape, glow('#9ccf4e', .3), 0, .1, 0, z3); add(new T.TorusGeometry(.5, .05, 5, 3), glow('#f4e3b0', .3), 0, .1, 0, z3).rotation.set(Math.PI / 2, 0, -Math.PI / 6 * 1);
            add(new T.TorusGeometry(.72, .05, 5, 3), glow('#f4e3b0', .3), 0, -.28, 0, z3).rotation.set(Math.PI / 2, 0, -Math.PI / 6);
          }
        });
        floats(16, lily(), { size: .62, lanes: [9.55, 13.75] });
      },
      hearts() { // some of the trees grow hearts
        const parkDistance = i => Math.hypot(trees[i][0] - PARK[0], trees[i][2] - PARK[1]);
        const chosen = trees.map((t, i) => i).filter(i => names.length > 1 ? i % 3 === 0 && parkDistance(i) > 3.1 : i % 3 === 0 || parkDistance(i) < 3.5); // leave room for another ornament
        const shape = heartGeometry(.4).scale(.62, .62, .62).translate(0, 1.12, 0);
        swarm(shape, glow('#ffffff', .22), chosen.length, (o, i, t) => {
          const [x, y, z, sx, sy] = trees[chosen[i]], k = 1.05 * (sx + sy) / 2;
          o.position.set(x, y, z); o.scale.setScalar(k); o.rotation.y = FRONT + Math.sin(t * .6 + i) * .25;
        }, { colours: ['#ff6f91', '#ff4d6d', '#ff9bb3', '#e83e68'] });
        chosen.forEach(i => hide(crowns, i));
        // Pairs of swans and drifting hearts
        const feather = glow('#ffffff', .4), swan = turn => {
          const at = g => g.translate(-1.35, 0, 0).rotateY(turn), curve = new T.CatmullRomCurve3([[.45, .25], [.9, .55], [.78, 1.05], [.85, 1.45], [1.12, 1.4]].map(([x, y]) => new T.Vector3(x, y, 0)));
          return [[at(ball(.6).scale(1.3, .65, .85).translate(0, .2, 0)), feather], [at(new T.ConeGeometry(.3, .6, 8).rotateZ(1).translate(-.75, .45, 0)), feather], [at(new T.TubeGeometry(curve, 16, .11, 7)), feather],
            [at(ball(.18, 10, 8).scale(1.2, 1, 1).translate(1.1, 1.4, 0)), feather], [at(new T.ConeGeometry(.08, .28, 6).rotateZ(-1.9).translate(1.34, 1.32, 0)), glow('#ff8a2a', .5)]];
        };
        floats(5, [...swan(0), ...swan(Math.PI)]);
        floats(5, [[heartGeometry(.12).scale(.5, .5, .5).rotateX(-Math.PI / 2).rotateY(FRONT).translate(0, .1, 0), glow('#ff5d8a', .5)]], { shift: .5 });
      },
      midautumn() {
        result.moon = 2.7; riverLanterns('#ffa034', '#ff5a3c');
        const run = [2.5, -1.75]; // across the hilltop, side on to the starting camera
        hopping(rabbit(scene, .85), backAndForth(...HILL, ...run, .7, 0, (x, z) => hillHeight(x, z) - .1), 6, .7);
        trees.forEach((t, i) => { const x = t[0] - HILL[0], z = t[2] - HILL[1], k = Math.max(-1, Math.min(1, (x * run[0] + z * run[1]) / 9.3)); if (Math.hypot(x - run[0] * k, z - run[1] * k) < 1.25 || Math.hypot(x - run[0] * k - .9, z - run[1] * k - 1.3) < .9) { hide(crowns, i); hide(trunks, i); } });
        inPark(4, g => { // mooncakes
          for (let i = 0; i < 2; i++) hopping(rabbit(g, .36), around(2.95, .55, i * 3.1416), 7, .4);
          const crust = glow('#d58a3a', .3), pattern = glow('#f0b45e', .35);
          for (const [x, y, z, k] of [[-1.3, 0, .5, 1.25], [1.45, 0, .2, 1.15], [0, 1.45, .3, 1.1]]) {
            const c = group(x, y, z, g); c.scale.setScalar(k);
            add(rod(1.1, 1.1, 1, 32), crust, 0, .55, 0, c); add(new T.TorusGeometry(.92, .08, 6, 32), pattern, 0, 1.06, 0, c).rotation.x = Math.PI / 2;
            for (let i = 0; i < 12; i++) add(rod(.2, .2, .98, 8), crust, Math.cos(i * .5236) * 1.1, .55, Math.sin(i * .5236) * 1.1, c);
            for (let i = 0; i < 6; i++) add(ball(.24, 10, 6).scale(1.3, .35, .7), pattern, Math.cos(i * 1.047) * .42, 1.07, Math.sin(i * 1.047) * .42, c).rotation.y = -i * 1.047;
          }
        });
        floats(12, lotus('#ffb14a'));
      },
      thanksgiving() {
        tintTrees(['#d9622b', '#e89a2e', '#c23b2b', '#f0be45', '#a8542c']); littlePumpkins(36);
        inPark(5.4, g => { // a turkey
          const b = group(0, 0, 0, g), brown = glow('#8a4f2d', .3), dark = lambert('#5f3520'), gold = glow('#f2b13c', .4), red = glow('#dd3a30', .4);
          b.rotation.y = FRONT;
          add(ball(1.35).scale(1, .95, 1.1), brown, 0, 1.75, 0, b); add(rod(.32, .5, 1.4), brown, 0, 2.9, .9, b).rotation.x = .2; add(ball(.48), brown, 0, 3.65, 1.05, b);
          add(new T.ConeGeometry(.16, .45, 8), gold, 0, 3.6, 1.65, b).rotation.x = Math.PI / 2; add(ball(.15).scale(1, 2, 1), red, .05, 3.2, 1.5, b);
          for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 9; i++) {
            const a = (i - 4) * .33, r = 2.35 - ring * .55, f = add(ball(.34).scale(1, 2.7, .3), glow(['#d9472b', '#f2a03c', '#7c4426'][(i + ring) % 3], .35), Math.sin(a) * r, 1.9 + Math.cos(a) * r, -1.05 + ring * .15, b);
            f.rotation.z = -a;
          }
          for (const s of [-1, 1]) {
            add(ball(.09), lambert('#17131f'), s * .22, 3.78, 1.46, b); add(ball(.75).scale(.4, .8, 1.15), dark, s * 1.25, 1.8, 0, b);
            add(rod(.08, .08, .8, 6), gold, s * .5, .4, .1, b); add(cube(.4, .08, .6), gold, s * .5, .05, .3, b);
          }
        });
        floats(5, [[ball(1, 18, 10).scale(1.5, .4, .5).translate(0, .1, 0), glow('#9a5a30', .3)], ...[-.65, 0, .65].map(x => [pumpkinGeometry(.36).translate(x, .62, 0), glow('#f0802a', .4)])]); floats(5, duck('#8a6a4a', '#2f8a5a'), { shift: .5 }); // canoes with pumpkins, and mallards
      },
      halloween() {
        tintTrees(['#b8562a', '#8a4a7a', '#d9822b', '#6b4a8f']); littlePumpkins(46);
        inPark(5.8, g => {
          const face = (skin, light) => painted(1024, 512, c => { // the middle of the face is a quarter of the way round
            c.fillStyle = skin; c.fillRect(0, 0, 1024, 512); c.fillStyle = light;
            const X = 256, shape = p => { c.beginPath(); for (const [x, y] of p) c.lineTo(X + x, y); c.fill(); };
            shape([[-112, 235], [-28, 235], [-70, 165]]); shape([[112, 235], [28, 235], [70, 165]]); shape([[-18, 275], [18, 275], [0, 245]]);
            shape([[-135, 285], [-95, 305], [-78, 330], [-55, 312], [-30, 318], [-12, 345], [12, 345], [30, 318], [55, 312], [78, 330], [95, 305], [135, 285], [100, 350], [60, 372], [40, 352], [18, 385], [-18, 385], [-40, 352], [-60, 372], [-100, 350]]);
          });
          const m = lambert('#ffffff', { map: face('#ee7a22', '#ffe08a'), emissive: '#ffffff', emissiveMap: face('#8f3d0c', '#ffe27a') });
          glows.push([m, 1]); g.rotation.y = FRONT;
          floats(6, [[pumpkinGeometry(.72).rotateY(FRONT).translate(0, .4, 0), m], [rod(.06, .1, .3, 6).translate(0, 1.05, 0), lambert('#4f7a3a')]]);
          add(pumpkinGeometry(2.7), m, 0, 2.05, 0, g); add(rod(.2, .34, 1, 8), lambert('#4f7a3a'), 0, 4.5, 0, g).rotation.z = .25;
        });
        const paths = Array.from({ length: 18 }, () => [random() * 6.28, 7 + random() * 8, 8 + random() * 7, .3 + random() * .3]);
        flock('#8a63d6', '#4a2f80', 18, (o, i, t) => {
          const [a0, r, y, v] = paths[i], a = a0 + t * v;
          o.position.set(DOWNTOWN[0] + Math.cos(a) * r, y + Math.sin(t * 1.3 + i), DOWNTOWN[1] + Math.sin(a) * r * .8); o.rotation.y = -a;
        }, 1);
        const profile = [[.75, 0], [.68, .5], [.6, 1.2], [.45, 1.65], [.2, 1.88], [0, 1.93]].map(p => new T.Vector2(...p));
        const sheet = glow('#f3f0ff', .75), eye = lambert('#1c1530');
        sheet.transparent = true; sheet.opacity = .88; sheet.side = T.DoubleSide;
        [[-14, 4, 1], [-5, 8.4, .5], [6, 7.6, 0], [15.5, -5, .8], [-4, -3, 5]].forEach(([x, z, y], k) => {
          const g = group(x, y, z);
          add(new T.LatheGeometry(profile, 18), sheet, 0, 0, 0, g);
          for (const s of [-1, 1]) add(ball(.1, 8, 8).scale(1, 1.6, 1), eye, s * .2, 1.4, .52, g);
          add(ball(.1, 8, 8).scale(1.1, 1.5, 1), eye, 0, 1.05, .6, g); g.scale.setScalar(1.25);
          ticks.push(t => { g.position.set(x + Math.sin(t * .5 + k * 2) * 1.2, y + 1 + Math.sin(t * 1.4 + k) * .4, z); g.rotation.y = FRONT + Math.sin(t * .7 + k) * .4; });
        });
        floats(6, [[hull(1.9, .5, .8), lambert('#3a2a4a')], [new T.LatheGeometry(profile, 14).scale(.75, .75, .75).translate(0, .3, 0), sheet], ...[-.16, .16].map(z => [ball(.08, 8, 6).scale(1, 1.6, 1).translate(.38, 1.35, z), eye])], { shift: .5 }); // ghosts in rowing boats
      },
      christmas() {
        result.snow = .85; result.flakes = .4;
        const colours = ['#ff5252', '#ffd54a', '#5ad1ff', '#79e27d', '#ff8ad0'];
        inPark(9.4, g => {
          const green = glow('#1f7a4a', .2), bulbs = [];
          add(rod(.35, .42, 1, 10), lambert('#6b4632'), 0, .5, 0, g);
          for (const [y, r, h] of [[2.2, 2.6, 2.9], [3.9, 2.05, 2.6], [5.5, 1.5, 2.3], [6.9, .95, 1.8]]) add(new T.ConeGeometry(r, h, 18), green, 0, y, 0, g);
          for (let i = 0; i < 150; i++) { const f = i / 150, a = f * 56, r = (1 - f) * 2.45 + .12; bulbs.push([Math.cos(a) * r, 1.2 + f * 6.4, Math.sin(a) * r, colours[i % 5]]); }
          lights(bulbs, .5, g);
          const s = new T.Shape();
          for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .32 : .75; s.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
          add(new T.ExtrudeGeometry(s, { depth: .16, bevelSize: .05, bevelThickness: .05 }), new T.MeshBasicMaterial({ color: '#ffdc5c' }), 0, 8.2, 0, g).rotation.y = FRONT;
          [[2.3, 1.2, 1, '#e23b3b'], [1.3, 2.4, .8, '#3a7de0'], [-.4, 2.6, 1.05, '#f2b632'], [2.6, -.2, .75, '#9b5de0']].forEach(([x, z, k, c], i) => {
            const b = group(x, 0, z, g), ribbon = glow('#ffffff', .4);
            b.rotation.y = i; b.scale.setScalar(k);
            add(cube(1, .9, 1), glow(c, .35), 0, .45, 0, b); add(cube(1.03, .93, .18), ribbon, 0, .45, 0, b); add(cube(.18, .93, 1.03), ribbon, 0, .45, 0, b);
            for (const e of [-1, 1]) add(ball(.17, 10, 8).scale(1.4, .8, .6), ribbon, e * .2, 1, 0, b);
          });
        });
        lights(trees.filter((t, i) => i % 2).flatMap(([x, y, z, sx, sy]) => Array.from({ length: 4 }, (_, i) => { const a = i * 1.9 + x; return [x + Math.cos(a) * .42 * sx, y + (.55 + i * .22) * sy, z + Math.sin(a) * .42 * sx, colours[(i + Math.round(z + 20)) % 5]]; })), .3);
        // Sleigh and reindeer cross the sky
        const team = group(), red = glow('#d8242f', .5), gold = glow('#ffcd4a', .6), white = glow('#ffffff', .5), fur = glow('#9a6a42', .45), skin = glow('#f3c3a0', .4), legs = [];
        add(cube(2, .7, 1.1), red, -2.2, .35, 0, team); add(cube(.35, 1.3, 1.1), red, -3.1, .75, 0, team); add(cube(.3, .6, 1.1), red, -1.15, .6, 0, team).rotation.z = -.4;
        for (const s of [-1, 1]) add(cube(2.9, .1, .1), gold, -2, -.2, s * .5, team);
        add(ball(.62), glow('#7a4f2e', .4), -2.75, 1.05, 0, team);
        add(ball(.55).scale(1, 1.1, 1), red, -1.85, 1.1, 0, team); add(ball(.33), skin, -1.8, 1.85, 0, team); add(ball(.3), white, -1.62, 1.68, 0, team); add(new T.ConeGeometry(.32, .7, 10), red, -1.88, 2.3, 0, team).rotation.z = .3; add(ball(.12), white, -2.02, 2.65, 0, team);
        for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
          const x = .4 + i * 1.75, z = s * .45;
          add(ball(.36, 12, 8).scale(1.7, .9, .8), fur, x, .55, z, team); add(rod(.12, .17, .7, 7), fur, x + .6, .95, z, team).rotation.z = -.5; add(ball(.22, 10, 8).scale(1.4, .9, .9), fur, x + .9, 1.3, z, team);
          add(ball(i === 2 && s === 1 ? .13 : .07, 8, 8), i === 2 && s === 1 ? new T.MeshBasicMaterial({ color: '#ff3030' }) : lambert('#2a1c14'), x + 1.2, 1.32, z, team);
          for (const e of [-1, 1]) { add(rod(.03, .03, .6, 4), gold, x + .75, 1.7, z + e * .15, team).rotation.x = e * .4; for (const f of [-1, 1]) legs.push([add(rod(.05, .05, .7, 5).translate(0, -.3, 0), fur, x + f * .4, .4, z + e * .15, team), f, i]); }
        }
        add(cube(5.8, .04, .04), gold, 1.6, .75, 0, team); team.scale.setScalar(1.15);
        ticks.push(t => {
          const a = 1.9 - t * .2;
          team.position.set(DOWNTOWN[0] - 1 + Math.cos(a) * 12, 13.2 + Math.sin(t * .9) * .5, DOWNTOWN[1] + Math.sin(a) * 8.5); facing(team, Math.sin(a) * 12, -Math.cos(a) * 8.5);
          for (const [leg, f, i] of legs) leg.rotation.z = Math.sin(t * 8 + i) * .5 * f;
        });
        floats(6, gifts());
        const coat = lambert('#26304a'), belly = glow('#ffffff', .4), orange = glow('#ff9a2e', .5); // penguins on ice
        floats(6, [[rod(1.05, 1.2, .3, 7).translate(0, .06, 0), glow('#e6f6ff', .35)], [ball(.36).scale(.95, 1.35, 1).translate(0, .7, 0), coat], [ball(.3).scale(.9, 1.25, .9).translate(.11, .66, 0), belly], [ball(.25).translate(.03, 1.3, 0), coat],
          [new T.ConeGeometry(.08, .22, 6).rotateZ(-Math.PI / 2).translate(.34, 1.28, 0), orange], [cube(.3, .06, .4).translate(.12, .24, 0), orange], [rod(.27, .27, .12, 12).translate(.02, 1.09, 0), glow('#e23b3b', .5)],
          ...[-.12, .12].map(z => [ball(.05, 6, 6).translate(.24, 1.38, z), belly])], { shift: .5 });
      }
    };
    names.forEach(name => BUILD[name]());

    // Room in the park for the main ornaments
    if (focal.length) {
      trees.forEach((t, i) => { if (Math.hypot(t[0] - PARK[0], t[2] - PARK[1]) < 3.1) { hide(crowns, i); hide(trunks, i); } });
      const k = focal.length > 1 ? .62 : 1;
      focal.forEach(([g], i) => { g.position.set(PARK[0] + (i - (focal.length - 1) / 2) * 3.4, .08, PARK[1] - (i - (focal.length - 1) / 2) * 1.2); g.scale.setScalar(k); g.traverse(m => { if (m.isMesh) m.castShadow = true; }); });
      labels.find(l => l.name === 'Park').at.y = Math.max(...focal.map(f => f[1])) * k + .4;
    }
    crowns.instanceMatrix.needsUpdate = trunks.instanceMatrix.needsUpdate = true;
    result.tick = (time, dark) => {
      for (const [m, power] of glows) m.emissiveIntensity = power * (.12 + 1.2 * dark);
      for (const f of ticks) f(time);
    };
    return result;
  }
  window.festivals = { active, decorate, names: Object.keys(DATES) };
})();
