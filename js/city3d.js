/* 3D urban climate scene for the home page. Illustrative only, not model output.
   Uses hour, night(), skyColours(), still and showPage() from index.html.
   Time, cloud, rain, snow and wind follow the visitor's forecast from js/weather.js.
   If three.js or WebGL is missing, the 2D skyline in index.html stays in place. */
(() => {
  if (!window.THREE) return;
  const hero = document.querySelector('.hero'), panel = document.querySelector('.lab-controls');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return; }

  const T = THREE, scene = new T.Scene(), camera = new T.PerspectiveCamera(28, 1, 1, 600);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.domElement.className = 'city-3d';
  renderer.domElement.setAttribute('aria-hidden', 'true');

  // ---- State shared by every shader ----
  const u = { uTime: { value: 0 }, uSun: { value: 0 }, uNight: { value: 1 }, uLight: { value: 0 },
    uRoofs: { value: 0 }, uTrees: { value: 0 }, uRain: { value: 0 },
    uSnow: { value: 0 }, uFlakes: { value: 0 }, uCloud: { value: .2 }, uFlow: { value: 0 }, uDrift: { value: new T.Vector2(.3, -1) } };
  const goal = { uRoofs: 0, uTrees: 0, uRain: 0, uSnow: 0, uFlakes: 0, uCloud: .2 };
  let seed = 23;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const DOWNTOWN = [3, -2], HILL = [-10, -6], PARK = [11.5, 3.5];
  const density = (x, z) => bump(Math.hypot(x - DOWNTOWN[0], z - DOWNTOWN[1]) / 6.5);
  const hillHeight = (x, z) => 4.8 * bump(Math.hypot(x - HILL[0], (z - HILL[1]) * 1.1) / 3.6) - .12;

  const THERMAL_GLSL = `
    uniform float uTime, uSun, uNight, uLight, uRoofs, uTrees, uRain, uSnow, uFlakes, uCloud, uFlow;
    uniform vec2 uDrift;
    vec3 thermal(float q) {
      q = clamp(q, 0., 1.) * 4.;
      vec3 c = mix(vec3(36., 62., 132.), vec3(88., 66., 160.), clamp(q, 0., 1.));
      c = mix(c, vec3(196., 66., 122.), clamp(q - 1., 0., 1.));
      c = mix(c, vec3(250., 122., 84.), clamp(q - 2., 0., 1.));
      return mix(c, vec3(255., 206., 120.), clamp(q - 3., 0., 1.)) / 255.;
    }
    vec3 linear(vec3 c) { return pow(c, vec3(2.2)); }`;
  function patch(material, vertexHead, vertexBody, colour, glow) {
    material.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vertexHead)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vertexBody);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\n' + THERMAL_GLSL + vertexHead.replace(/attribute[^;]*;/g, ''))
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + colour)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + glow);
    };
    return material;
  }
  const shader = (vertexShader, fragmentShader, extra = {}) => new T.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, vertexShader: THERMAL_GLSL + vertexShader, fragmentShader: THERMAL_GLSL + fragmentShader, ...extra });
  const lambert = (color, extra = {}) => new T.MeshLambertMaterial({ color, ...extra });
  function add(geometry, material, x = 0, y = 0, z = 0, parent = scene) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function instances(geometry, material, items) { // items: [x, y, z, sx, sy, sz, turn]
    const mesh = new T.InstancedMesh(geometry, material, items.length), o = new T.Object3D();
    items.forEach(([x, y, z, sx, sy, sz, turn = 0], i) => {
      o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.y = turn; o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
    });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  }

  // ---- Land, river and hill ----
  add(new T.BoxGeometry(40.8, 1.5, 29), lambert('#26304f'), 0, -1.35, 0).receiveShadow = true;
  add(new T.BoxGeometry(40, .6, 23.4), lambert('#4c5570'), 0, -.31, -2.5);
  const land = new T.PlaneGeometry(40, 23.4, 60, 36).rotateX(-Math.PI / 2);
  land.translate(0, 0, -2.5);
  const landHeat = [];
  for (let i = 0; i < land.attributes.position.count; i++) landHeat.push(density(land.attributes.position.getX(i), land.attributes.position.getZ(i)));
  land.setAttribute('aHeat', new T.Float32BufferAttribute(landHeat, 1));
  add(land, patch(lambert('#ffffff'), 'attribute float aHeat; varying float vHeat;', 'vHeat = aHeat;',
    'diffuseColor.rgb = linear(mix(vec3(.30, .52, .42), vec3(.33, .33, .45), smoothstep(.06, .3, vHeat))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .87, .95), uSnow * (.95 - .75 * smoothstep(.1, .5, vHeat)));',
    'totalEmissiveRadiance += linear(thermal(vHeat * (.5 + .3 * uNight) - .12 * uTrees - .15 * uRain)) * vHeat * (1. - uLight) * .5;')).receiveShadow = true;
  add(new T.PlaneGeometry(40, 4.8).rotateX(-Math.PI / 2), shader(
    'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    `varying vec2 vP; void main() {
      float wave = sin(vP.x * 1.7 + uTime * 1.1 + sin(vP.y * 3.)) * sin(vP.y * 5. - uTime * .7 + vP.x * .4);
      vec3 c = mix(vec3(.08, .19, .42), vec3(.20, .58, .74), uLight) + smoothstep(.72, 1., wave) * vec3(.22, .28, .3);
      gl_FragColor = vec4(c, 1.); }`, { transparent: false, depthWrite: true }), 0, -.45, 11.6);
  const hill = new T.PlaneGeometry(15, 14, 20, 18).rotateX(-Math.PI / 2);
  hill.translate(HILL[0], 0, HILL[1]);
  for (let i = 0, p = hill.attributes.position; i < p.count; i++) p.setY(i, hillHeight(p.getX(i), p.getZ(i)));
  hill.computeVertexNormals();
  const snowy = []; // [material, summer colour, share of snow it can hold]
  const holdsSnow = (material, share) => { snowy.push([material, material.color.clone(), share]); return material; };
  const hillMesh = add(hill, holdsSnow(lambert('#3f8a68', { flatShading: true }), .9));
  hillMesh.castShadow = hillMesh.receiveShadow = true;
  add(new T.BoxGeometry(6.4, .08, 5.2), holdsSnow(lambert('#58a873'), .9), PARK[0], .04, PARK[1]).receiveShadow = true;
  add(new T.CylinderGeometry(1, 1, .1, 24), holdsSnow(lambert('#4fa3c4'), .6), PARK[0] - 1.2, .06, PARK[1] + .8);

  // ---- Buildings, houses and trees ----
  const blocks = [], heats = [], roofs = [], trees = [], streetTrees = [];
  const tree = (list, x, y, z) => list.push([x, y, z, .75 + random() * .5, .8 + random() * .6, .75 + random() * .5]);
  const block = (x, y, z, w, h, d, heat) => { blocks.push([x, y, z, w, h, d]); heats.push(heat); };
  for (let gx = -18.8; gx <= 19; gx += 2.1) for (let gz = -13; gz <= 8.6; gz += 2.1) {
    const inPark = Math.abs(gx - PARK[0]) < 3.6 && Math.abs(gz - PARK[1]) < 3;
    const onHill = Math.hypot(gx - HILL[0], gz - HILL[1]) < 5.6;
    const d = density(gx, gz), r = random(), x = gx + (random() - .5) * .2, z = gz + (random() - .5) * .2;
    if (inPark || onHill) continue;
    if (d < .12) {
      if (Math.hypot(gx + 15, gz - 6) < 2) continue; // room for the weather station
      if (r < .4) { block(x, 0, z, 1, .55, .85, d); roofs.push([x, .55, z, 1, .5, .9, 0]); tree(trees, x + .95, 0, z + .5); }
      else if (r < .85) tree(trees, x, 0, z);
      continue;
    }
    const w = 1.3 + random() * .35, dz = 1.3 + random() * .35, h = .8 + d ** 1.7 * 9.5 * (.4 + .6 * r);
    block(x, 0, z, w, h, dz, d);
    if (h > 3.4) block(x, h, z, w * .62, h * .22, dz * .62, d);
    if (d > .2) { tree(streetTrees, gx + 1.05, 0, gz + .5); if (r > .4) tree(streetTrees, gx - .3, 0, gz + 1.05); }
  }
  for (let i = 0; i < 95; i++) {
    const a = random() * 6.28, far = Math.sqrt(random()) * 5.4, x = HILL[0] + Math.cos(a) * far, z = HILL[1] + Math.sin(a) * far * .95;
    tree(trees, x, Math.max(0, hillHeight(x, z) - .1), z);
  }
  for (let i = 0; i < 26; i++) {
    const x = PARK[0] + (random() - .5) * 5.8, z = PARK[1] + (random() - .5) * 4.6;
    if (Math.hypot(x - PARK[0] + 1.2, z - PARK[1] - .8) > 1.4) tree(trees, x, .05, z);
  }
  const box = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0);
  box.setAttribute('aHeat', new T.InstancedBufferAttribute(new Float32Array(heats), 1));
  instances(box, patch(lambert('#ffffff'), 'attribute float aHeat; varying float vHeat, vUp, vRoof; varying vec3 vSize, vFace;',
    `vHeat = aHeat; vUp = position.y; vRoof = step(.5, normal.y); vFace = abs(normal);
     vSize = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)) + instanceMatrix[3].xyz;`,
    `// Roofs are hottest by day; street level keeps its heat at night
     float q = .1 + .4 * uSun + vHeat * (.24 + .36 * uNight) - .17 * uTrees * step(.12, vHeat) * (1.2 - vUp * .6) - .2 * uRain;
     q += mix(mix(.12, -.1, uSun) * (1. - vUp * 1.6), .2 * uSun, vRoof) - uRoofs * uSun * mix(.12, .5, vRoof);
     vec3 heatColour = linear(thermal(q));
     diffuseColor.rgb = mix(heatColour, vec3(.86, .93, .97), vRoof * max(uRoofs, uSnow * .9) * .8);`,
    `vec2 grid = vec2(vFace.x > .5 ? vSize.z : vSize.x, vSize.y) * vec2(4.2, 3.2);
     vec2 cell = abs(fract(grid) - .5);
     float lit = step(.62, fract(sin(dot(floor(grid) + floor(vSize.xz * .4), vec2(12.99, 78.23))) * 43758.5));
     float pane = step(cell.x, .24) * step(cell.y, .28) * (1. - vRoof);
     totalEmissiveRadiance += heatColour * (1. - uLight) * .75 + vec3(1., .72, .36) * pane * lit * (1. - uLight) * .8;
     diffuseColor.rgb *= 1. - .16 * pane * uLight;`), blocks);
  instances(new T.ConeGeometry(.82, 1, 4).rotateY(Math.PI / 4).translate(0, .5, 0), holdsSnow(lambert('#b4676b', { flatShading: true }), .8), roofs);
  const crown = new T.IcosahedronGeometry(.42, 1).scale(1, 1.25, 1).translate(0, .85, 0), trunk = new T.CylinderGeometry(.05, .07, .5, 5).translate(0, .25, 0);
  const leaf = holdsSnow(lambert('#4f9f6d', { flatShading: true }), .45), bark = lambert('#5b4a4a');
  const crowns = instances(crown, leaf, trees), trunks = instances(trunk, bark, trees);
  // Extra street trees grow when "More trees" is on
  const grow = patch(holdsSnow(lambert('#7cc47a', { flatShading: true }), .4), '', '', '', ''), growing = grow.onBeforeCompile;
  grow.onBeforeCompile = s => {
    growing(s);
    s.vertexShader = 'uniform float uTrees;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed *= uTrees * 1.15;');
  };
  instances(crown, grow, streetTrees).castShadow = false;

  // ---- Weather station in the countryside, the reference for every temperature ----
  const station = new T.Group(), white = lambert('#f4f7fb'), cups = new T.Group();
  station.position.set(-15, 0, 6);
  add(new T.CylinderGeometry(.07, .09, 3.4, 8), white, 0, 1.7, 0, station);
  add(new T.CylinderGeometry(.3, .3, .7, 12), white, .5, 1.6, 0, station);
  add(new T.BoxGeometry(.9, .06, .6), lambert('#31508f'), -.5, 1.4, 0, station).rotation.z = .5;
  cups.position.y = 3.5;
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    add(new T.SphereGeometry(.17, 10, 8), lambert('#ed1b2f'), Math.cos(a) * .6, 0, Math.sin(a) * .6, cups);
    add(new T.CylinderGeometry(.025, .025, .6), white, Math.cos(a) * .3, 0, Math.sin(a) * .3, cups).rotation.set(0, -a, Math.PI / 2, 'YXZ');
  }
  station.add(cups); scene.add(station);
  station.traverse(m => { m.castShadow = true; });

  // ---- Heat dome, rising warm air, wind, clouds and rain ----
  add(new T.SphereGeometry(1, 48, 24, 0, 6.2832, 0, Math.PI / 2).scale(10.5, 10, 9.5), shader(
    `varying vec3 vN, vV; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }`,
    `varying vec3 vN, vV; void main() { float rim = pow(1. - abs(dot(vN, vV)), 2.2);
      gl_FragColor = vec4(1., .47, .36, (rim * .42 + .05) * uNight * (1. - .35 * uTrees) * (1. - .5 * uRain)); }`,
    { blending: T.AdditiveBlending }), DOWNTOWN[0], 0, DOWNTOWN[1]);

  const tall = blocks.map((b, i) => [...b, heats[i]]).filter(b => b[6] > .15), spots = [], phases = [];
  for (let i = 0; i < 620; i++) {
    const b = tall[Math.floor(random() * tall.length)];
    spots.push(b[0] + (random() - .5) * b[3], b[1] + b[4], b[2] + (random() - .5) * b[5]);
    phases.push(random(), b[6]);
  }
  const plume = new T.BufferGeometry();
  plume.setAttribute('position', new T.Float32BufferAttribute(spots, 3));
  plume.setAttribute('aPhase', new T.Float32BufferAttribute(phases, 2));
  const plumes = new T.Points(plume, shader(
    `attribute vec2 aPhase; varying float vLife, vHeat; uniform float uScale;
     void main() { vLife = fract(uTime * (.07 + .06 * aPhase.x) + aPhase.x * 7.); vHeat = aPhase.y;
      vec3 p = position + vec3(sin(uTime + aPhase.x * 40.) * .25 * vLife, vLife * 6., cos(uTime * .8 + aPhase.x * 30.) * .25 * vLife);
      p.xz += uDrift * vLife * vLife;
      vec4 v = modelViewMatrix * vec4(p, 1.);
      gl_PointSize = uScale * (.1 + .16 * fract(aPhase.x * 91.)) / -v.z; gl_Position = projectionMatrix * v; }`,
    `varying float vLife, vHeat; void main() { float d = length(gl_PointCoord - .5); if (d > .5) discard;
      float strength = clamp(vHeat * .8 + .35 * uSun - .4 * uTrees - .5 * uRain - .25 * uRoofs * uSun, 0., 1.);
      gl_FragColor = vec4(thermal(.95 - vLife * .5), sin(vLife * 3.14) * strength * .9); }`));
  plumes.material.uniforms = { ...u, uScale: { value: 1000 } };
  plumes.frustumCulled = false;
  scene.add(plumes);

  // Wind crosses the city from the forecast direction and warms over downtown. North is away from the river.
  const wind = new T.Group();
  wind.position.set(DOWNTOWN[0], 0, DOWNTOWN[1]);
  scene.add(wind);
  for (let i = 0; i < 13; i++) {
    const x = -13 + i * 2.3, low = 1 + random() * 1.2, lift = density(x, -2) * (7 + random() * 3), points = [];
    for (let k = 0; k <= 8; k++) {
      const z = 14 - k * 3.6;
      points.push(new T.Vector3(x + Math.sin(k * .9 + i) * .8 + k * .25, low + lift * bump((z + 2) / 6), z));
    }
    const material = shader(
      'varying vec2 vUv; varying vec3 vP; void main() { vUv = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      `varying vec2 vUv; varying vec3 vP; uniform float uOffset; void main() {
        float trail = pow(fract(vUv.x * 1.4 - uFlow * .16 + uOffset), 5.);
        float warm = exp(-dot(vP.xz - vec2(3., -4.), vP.xz - vec2(3., -4.)) / 60.);
        gl_FragColor = vec4(mix(vec3(.55, .88, 1.), vec3(1., .66, .5), warm * uNight), trail * .85 * sin(vUv.x * 3.14)); }`);
    material.uniforms = { ...u, uOffset: { value: random() } };
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points), 70, .06, 5), material, -DOWNTOWN[0], 0, -DOWNTOWN[1], wind);
  }

  const cloudWhite = lambert('#ffffff', { flatShading: true }), clouds = [];
  function cloud(x, y, z, size, puffs) {
    const group = new T.Group();
    for (let i = 0; i < puffs; i++) {
      const puff = add(new T.IcosahedronGeometry(1, 2), cloudWhite, (i - (puffs - 1) / 2) * 1.05, random() * .5, (random() - .5) * 1.4, group);
      puff.scale.set(1.1 + random() * .5, .65 + .5 * Math.sin((i + .5) / puffs * Math.PI), 1 + random() * .4);
    }
    group.position.set(x, y, z); group.scale.setScalar(size);
    scene.add(group);
    clouds.push(group);
    return group;
  }
  cloud(-14, 11, -10, .9, 4); cloud(13, 12.5, -11, 1.1, 5); cloud(-3, 13.5, -13, .7, 4);
  for (let i = 0; i < 15; i++) cloud(-18 + (i * 7.7) % 37, 13 + random() * 2.5, -13.5 + (i * 3.1) % 11, .9 + random() * .5, 5);
  const storm = clouds.length;
  cloud(2, 14, -2, 1, 8); cloud(4.5, 14.4, .8, 1, 7); cloud(1, 14.6, -4.4, 1, 6);
  const drops = [];
  for (let i = 0; i < 1100; i++) {
    const x = (random() - .5) * 39, z = (random() - .5) * 27, phase = random();
    drops.push(x, phase, z, x, phase + .055, z);
  }
  const rain = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(drops, 3)), shader(
    `void main() { float base = fract(position.x * 13.7 + position.z * 7.3);
      float y = 13. - mod(uTime * 11. + base * 13., 13.) + (gl_VertexID % 2 == 0 ? 0. : .7);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, y, position.z, 1.); }`,
    'void main() { gl_FragColor = vec4(.72, .88, 1., uRain * .6); }'));
  rain.frustumCulled = false;
  scene.add(rain);

  const flakeSpots = [];
  for (let i = 0; i < 1500; i++) flakeSpots.push((random() - .5) * 39, random(), (random() - .5) * 27);
  const flakes = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(flakeSpots, 3)), shader(
    `uniform float uScale; void main() { float fall = fract(position.y - uTime * .11);
      vec3 p = vec3(position.x + sin(uTime + position.y * 60.) * .4, fall * 13., position.z + cos(uTime * .8 + position.y * 50.) * .4);
      p.xz += uDrift * (1. - fall) * .6;
      vec4 v = modelViewMatrix * vec4(p, 1.); gl_PointSize = uScale * .13 / -v.z; gl_Position = projectionMatrix * v; }`,
    'void main() { if (length(gl_PointCoord - .5) > .5) discard; gl_FragColor = vec4(1., 1., 1., uFlakes * .9); }'));
  flakes.material.uniforms = plumes.material.uniforms;
  flakes.frustumCulled = false;
  scene.add(flakes);

  // ---- Sky objects and light ----
  const starSpots = [];
  for (let i = 0; i < 260; i++) starSpots.push((random() - .5) * 260, (random() - .3) * 130, -70 - random() * 40);
  const stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(starSpots, 3)),
    new T.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, transparent: true }));
  const orb = add(new T.SphereGeometry(1.5, 24, 16), new T.MeshBasicMaterial({ transparent: true }));
  const key = new T.DirectionalLight(), fill = new T.HemisphereLight('#ffffff', '#4a5272', 1);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -25, right: 25, top: 22, bottom: -20, near: 1, far: 90 });
  key.shadow.bias = -.0006; key.shadow.normalBias = .04;
  scene.add(key, key.target, fill);
  camera.add(stars); scene.add(camera);

  // ---- Labels ----
  const labels = [
    { name: 'Downtown', at: new T.Vector3(DOWNTOWN[0], 11.2, DOWNTOWN[1]), value: heat => heat },
    { name: 'Park', at: new T.Vector3(PARK[0], 2.2, PARK[1]), value: heat => heat * .3 },
    { name: 'Rural station', at: new T.Vector3(-15, 4.4, 6), value: () => 0 }
  ].map(l => {
    l.el = document.createElement('div');
    l.el.className = 'scene-label';
    l.el.setAttribute('aria-hidden', 'true');
    return l;
  });

  // ---- Seasonal surprises from js/festivals.js ----
  const plain = { names: [], snow: 0, flakes: 0, moon: 1, tick() {} };
  let festive = plain;
  try {
    festive = window.festivals?.decorate({ T, scene, u, add, lambert, shader, pointUniforms: plumes.material.uniforms,
      trees, crowns, trunks, leaf, snowy, labels, PARK, HILL, DOWNTOWN, hillHeight, blocks }) || plain;
  } catch (e) { console.warn('Festival decorations skipped:', e); }

  // ---- Camera: drag to look around ----
  let W = 0, H = 0, turn = .62, tilt = .5, drag = null, distance = 80, sky = -1;
  function resize() {
    W = hero.clientWidth; H = hero.clientHeight;
    if (!W || !H) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const small = matchMedia('(max-width: 1020px)').matches; // same breakpoint as the stacked layout in style.css
    // On wide screens the city gets the space to the right of the contact tiles and weather card
    const left = hero.querySelector('.links').getBoundingClientRect().right, room = Math.min(W - left, 1100);
    distance = small ? Math.max(92 / camera.aspect, H * .14) : Math.max(76, 98 * H / room);
    // Shift the picture so the city sits in that space, or below the text on small screens
    const x = small ? 0 : W / 2 - left - room / 2, y = small ? -(H / 2 - 330) : H * .035;
    camera.setViewOffset(W, H, x, y, W, H);
    plumes.material.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
  }
  renderer.domElement.addEventListener('pointerdown', e => {
    drag = { x: e.clientX, y: e.clientY, turn, tilt };
    renderer.domElement.setPointerCapture(e.pointerId);
  });
  renderer.domElement.addEventListener('pointermove', e => {
    if (!drag) return;
    turn = drag.turn - (e.clientX - drag.x) * .006;
    tilt = Math.min(1.25, Math.max(.16, drag.tilt + (e.clientY - drag.y) * .004));
  });
  for (const type of ['pointerup', 'pointercancel']) renderer.domElement.addEventListener(type, () => { drag = null; });

  // ---- Controls ----
  const slider = panel.querySelector('input'), clock = panel.querySelector('output'), play = panel.querySelector('.play');
  const live = panel.querySelector('.live');
  // live: the real time; play: runs through today; scrub: a chosen hour; paused: everything stands still
  let mode = 'live', clockHour = new Date().getHours() + new Date().getMinutes() / 60, shown = '', angle = Math.PI, speed = 3;
  function setMode(next) {
    mode = next;
    play.textContent = mode === 'play' ? 'Pause' : 'Play day';
    live.setAttribute('aria-pressed', mode === 'live');
  }
  play.addEventListener('click', () => setMode(mode === 'play' ? 'paused' : 'play'));
  live.addEventListener('click', () => setMode('live'));
  slider.addEventListener('input', () => { clockHour = Math.min(+slider.value, 23.99); setMode('scrub'); });
  let touched = false; // once the visitor uses the time controls, keep their choice
  panel.querySelector('.time').addEventListener('pointerdown', () => { touched = true; });
  panel.querySelector('.time').addEventListener('keydown', () => { touched = true; });
  let placed = false;
  addEventListener('weatherready', () => {
    shown = '';
    if (!placed && !touched) clockHour = weather.now(); // start from the local time of the visitor's city
    placed = true;
  });

  // The scene assumes sunrise at 6:00 and sunset at 18:48; stretch the real day to fit
  function solarHour(h) {
    if (!weather) return h;
    const day = Math.min(23.5, Math.max(.5, weather.day)), since = (h - weather.noon + day / 2 + 48) % 24;
    return (since < day ? 6 + 12.8 * since / day : 18.8 + 11.2 * (since - day) / (24 - day)) % 24;
  }
  function follow(step) {
    const moving = mode !== 'paused' && !still.matches;
    if (mode === 'live') clockHour = weather ? weather.now() : new Date().getHours() + new Date().getMinutes() / 60;
    if (mode === 'play') clockHour = (clockHour + step / 2.5) % 24; // one day lasts a minute
    hour = solarHour(clockHour);

    const w = weather && (mode === 'live' ? weather.current : weather.at(clockHour));
    const added = panel.querySelector('[data-layer="uRain"]').getAttribute('aria-pressed') === 'true' ? 1 : 0;
    goal.uRain = Math.max(added, w ? w.rain : 0);
    goal.uFlakes = Math.max(festive.flakes, w ? w.snow : 0); goal.uSnow = Math.max(festive.snow, w ? w.ground : 0); goal.uCloud = w ? w.cloud : .2;
    const ease = still.matches ? 1 : Math.min(1, step * 3);
    for (const k in goal) u[k].value += (goal[k] - u[k].value) * ease;
    speed += ((w ? w.wind / 3.6 : 3) - speed) * ease; // m/s
    const target = Math.PI - (w ? w.from : 180) * Math.PI / 180;
    angle += Math.atan2(Math.sin(target - angle), Math.cos(target - angle)) * ease;
    wind.rotation.y = angle;
    u.uDrift.value.set(-Math.sin(angle), -Math.cos(angle)).multiplyScalar(Math.min(6, speed * .9));
    if (moving) { u.uTime.value += step; u.uFlow.value += step * Math.min(4, .25 + speed / 4); }

    const key = mode === 'live' ? 'live' : String(Math.floor(clockHour));
    if (weather && key !== shown) { shown = key; weather.show(mode === 'live' ? null : Math.floor(clockHour)); }
  }

  panel.querySelectorAll('[data-layer]').forEach(button => button.addEventListener('click', () => {
    const on = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', on);
    goal[button.dataset.layer] = on ? 1 : 0; // rain is combined with the forecast in follow()
  }));

  const spot = new T.Vector3(), snowWhite = new T.Color('#e4edf7');
  function render() {
    const light = clamp(Math.sin((hour - 6) / 12 * Math.PI) * 1.6), dusk = clamp(bump((hour - 6) / 1.5) + bump((hour - 18.8) / 1.7));
    const N = night(), sun = clamp(Math.cos((hour - 14.5) / 12 * Math.PI)), wet = Math.max(u.uRain.value, u.uFlakes.value * .6), cover = u.uCloud.value;
    // Cloud and wind weaken a heat island: it is strongest on clear, calm nights
    const strength = N * (1 - .4 * cover) * Math.exp(-speed / 12);
    u.uSun.value = sun * (1 - Math.max(wet * .5, cover * .45)) * (1 - .3 * u.uSnow.value); u.uNight.value = strength * 1.2; u.uLight.value = light * (1 - Math.max(wet, cover) * .3);

    const day = hour > 6 && hour < 18.8, f = day ? (hour - 6) / 12.8 : ((hour + 24 - 18.8) % 24) / 11.2, a = f * Math.PI;
    orb.position.set(-Math.cos(a) * 27, Math.sin(a) * 17 + 1, -19);
    orb.material.color.set(day ? '#ffdf9a' : '#dfe7ff'); orb.scale.setScalar(day ? 1 : .65 * festive.moon);
    orb.material.opacity = Math.max(!day && festive.moon > 1 ? .75 : 0, 1 - .92 * Math.max(wet, cover) ** 2);
    key.position.set(-Math.cos(a) * 30, Math.sin(a) * 30 + 6, 14);
    key.color.set(day ? '#fff0d2' : '#9db4ff').lerp(new T.Color('#ff9a6a'), dusk * (day ? .7 : 0));
    key.intensity = (day ? .5 + 2.3 * light : .75) * (1 - Math.max(wet * .55, cover * .5));
    fill.intensity = .75 + 1.3 * light;
    fill.color.set('#8a9be0').lerp(new T.Color('#e4f4ff'), light);
    stars.material.opacity = (1 - light) * (1 - dusk * .7) * (1 - Math.max(wet, cover));
    cloudWhite.color.set('#ffffff').lerp(new T.Color('#7a86a6'), Math.max(wet * .7, cover * .25, (1 - light) * .6));
    clouds.forEach((c, i) => {
      c.userData.size ??= c.scale.x;
      // Cloud cover brings in the deck one cloud after another; rain and snow add the storm over downtown
      const amount = i < storm ? clamp(cover * storm - i) : wet;
      c.scale.setScalar(Math.max(.001, amount * c.userData.size)); c.visible = amount > .01;
      if (i < storm) c.position.x = ((c.userData.x ??= c.position.x) + u.uFlow.value * .2 + 20) % 40 - 20;
    });
    rain.visible = u.uRain.value > .01; flakes.visible = u.uFlakes.value > .01;
    festive.tick(u.uTime.value, 1 - light);
    cups.rotation.y = u.uFlow.value * 3;
    for (const [material, colour, share] of snowy) material.color.copy(colour).lerp(snowWhite, u.uSnow.value * share);

    const sway = drag ? 0 : Math.sin(u.uTime.value * .12) * .12, t = turn + sway;
    camera.position.set(Math.sin(t) * Math.cos(tilt), Math.sin(tilt), Math.cos(t) * Math.cos(tilt)).multiplyScalar(distance);
    camera.position.y += 2.5;
    camera.lookAt(0, 2.5, 0);
    renderer.render(scene, camera);

    const skyKey = hour + cover * 3 + wet;
    if (Math.abs(sky - skyKey) > .03) {
      sky = skyKey;
      const [top, middle, low] = skyColours(Math.max(cover ** 2, wet) * .8);
      hero.style.background = `linear-gradient(${top}, ${middle} 60%, ${low})`;
    }
    const heat = strength * PEAK * (1 - .24 * u.uTrees.value) * (1 - .3 * sun * u.uRoofs.value) * (1 - .35 * wet);
    for (const l of labels) {
      spot.copy(l.at).project(camera);
      l.el.style.transform = `translate(-50%, -100%) translate(clamp(50% + 8px, ${((spot.x + 1) / 2 * W).toFixed(1)}px, ${W - 8}px - 50%), ${((1 - spot.y) / 2 * H).toFixed(1)}px)`;
      const text = `${l.name}  +${l.value(heat).toFixed(1)} °C`;
      if (l.el.textContent !== text) l.el.textContent = text;
    }
    const time = `${String(Math.floor(clockHour)).padStart(2, '0')}:${String(Math.floor(clockHour * 6 % 6) * 10).padStart(2, '0')}`;
    if (clock.textContent !== time) { clock.textContent = time; slider.setAttribute('aria-valuetext', time); }
    if (mode !== 'scrub') slider.value = clockHour;
  }
  let before = 0;
  requestAnimationFrame(function frame(now) {
    requestAnimationFrame(frame);
    const step = Math.min(now - before, 100) / 1000;
    before = now;
    if (!W || !hero.offsetParent || hero.getBoundingClientRect().bottom < 0) return;
    follow(step);
    render();
  });

  // Take over from the 2D skyline
  hero.prepend(renderer.domElement, ...labels.map(l => l.el));
  hero.classList.add('has-3d');
  setMode(still.matches ? 'live' : 'play'); // plays through today as soon as the page opens
  new ResizeObserver(resize).observe(hero);
  resize();
  city3d = true;
  canvas.remove();
  if (!document.getElementById('panel-home').classList.contains('active')) showPage();
})();
