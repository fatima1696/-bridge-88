import * as THREE from "three";
import { PALETTE } from "./palette.js";
import { SHOTS, getShotAtTime } from "../config/shots.js";
import { loadEnvironment, loadModel, fitHeight, loadTexture } from "./assetLoader.js";

// ---------- settings ----------
const MAX_WALKERS = 140;        // animated people on the deck (220 in the script is mapped onto these)
const PERSON_HEIGHT = 0.78;
const FACING = 0;               // if people walk backwards, change to Math.PI
const SIM_BLEND = 1.4;          // seconds to ease simulation values between shots (no pops)

function rand(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// Simulation values eased across shot boundaries
function getSimAt(t) {
  const shot = getShotAtTime(t);
  const i = SHOTS.indexOf(shot);
  const sim = { ...shot.sim };
  if (i > 0 && t - shot.start < SIM_BLEND) {
    const k = (t - shot.start) / SIM_BLEND;
    const e = k * k * (3 - 2 * k);
    const prev = SHOTS[i - 1].sim;
    for (const key of ["crowdCount", "swayAmplitude", "syncRatio"]) {
      sim[key] = THREE.MathUtils.lerp(prev[key], shot.sim[key], e);
    }
  }
  return sim;
}

function skyDome() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      zenith: { value: new THREE.Color(PALETTE.skyZenith) },
      horizon: { value: new THREE.Color(PALETTE.skyHorizon) },
      sunDir: { value: new THREE.Vector3(0.55, 0.35, -0.75).normalize() },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 zenith; uniform vec3 horizon; uniform vec3 sunDir; varying vec3 vDir;
      void main(){
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 col = mix(horizon, zenith, pow(h, 0.45));
        float s = max(dot(normalize(vDir), sunDir), 0.0);
        col += vec3(1.0, 0.82, 0.55) * (pow(s, 64.0) * 1.6 + pow(s, 6.0) * 0.25);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(120, 32, 16), mat);
}

function makeBoat(hullColor) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-2.2, -0.5); shape.lineTo(1.6, -0.5); shape.quadraticCurveTo(2.6, 0, 1.6, 0.5); shape.lineTo(-2.2, 0.5); shape.lineTo(-2.2, -0.5);
  const hull = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.45, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06 }),
    new THREE.MeshStandardMaterial({ color: hullColor, roughness: 0.4, metalness: 0.1 }),
  );
  hull.rotation.x = -Math.PI / 2;
  hull.position.y = -0.1;
  hull.castShadow = true;
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.5, 0.75),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }),
  );
  cabin.position.set(-0.4, 0.55, 0);
  cabin.castShadow = true;
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.22, 0.78),
    new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.05, metalness: 0.6 }),
  );
  glass.position.set(-0.4, 0.62, 0);
  g.add(hull, cabin, glass);
  return g;
}

function makeGull() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide });
  const wingGeo = new THREE.PlaneGeometry(0.42, 0.12);
  wingGeo.translate(0.21, 0, 0);
  const left = new THREE.Mesh(wingGeo, mat);
  const right = new THREE.Mesh(wingGeo, mat);
  right.scale.x = -1;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.16, 3, 6), mat);
  body.rotation.x = Math.PI / 2;
  g.add(body, left, right);
  return { group: g, left, right };
}

export async function createBridgeScene(renderer) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(PALETTE.fog, 32, 100);
  scene.add(skyDome());

  // ---------- light: HDRI for real reflections + a warm sun for crisp shadows ----------
  await loadEnvironment(renderer, scene, "spruit_sunrise_1k.hdr", 0.85);
  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x5b4a3a, 0.35));
  const sun = new THREE.DirectionalLight(0xffe2b8, 3.0);
  sun.position.set(16, 20, -14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 20, bottom: -20, near: 1, far: 80 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const surfaceNormal = loadTexture("textures/surface_normal.png", 6);
  const metal = (color, rough = 0.32, metalness = 0.85) =>
    new THREE.MeshStandardMaterial({ color, roughness: rough, metalness, normalMap: surfaceNormal, normalScale: new THREE.Vector2(0.25, 0.25) });
  const concrete = (color) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, normalMap: surfaceNormal, normalScale: new THREE.Vector2(0.6, 0.6) });

  // ---------- the Thames: glossy water with moving ripples ----------
  const waterNormal = loadTexture("textures/water_normal.png", 14);
  const waterMat = new THREE.MeshStandardMaterial({
    color: PALETTE.thames, roughness: 0.12, metalness: 0.15,
    normalMap: waterNormal, normalScale: new THREE.Vector2(0.55, 0.55),
  });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), waterMat);
  river.rotation.x = -Math.PI / 2;
  river.position.y = -2.2;
  river.receiveShadow = true;
  scene.add(river);

  // ---------- embankments, St Paul's, Tate Modern, city skyline, trees ----------
  const embankMat = concrete(PALETTE.embankment);
  for (const side of [-1, 1]) {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(120, 3.2, 18), embankMat);
    bank.position.set(0, -0.6, side * 26.5);
    bank.receiveShadow = true;
    scene.add(bank);
  }

  const stoneMat = concrete(PALETTE.stone);
  const stPauls = new THREE.Group();
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.9, 3.4, 40), stoneMat);
  drum.position.y = 1.7;
  const colonnade = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.13, 2.6, 10), stoneMat, 28);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    m4.makeTranslation(Math.cos(a) * 3.05, 1.6, Math.sin(a) * 3.05);
    colonnade.setMatrixAt(i, m4);
  }
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x9fb4b8, roughness: 0.35, metalness: 0.55 }),
  );
  dome.position.y = 3.4;
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.3, 16), stoneMat);
  lantern.position.y = 6.5;
  const cross = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 12), metal(0xffcf5a, 0.2, 1));
  cross.position.y = 7.6;
  stPauls.add(drum, colonnade, dome, lantern, cross);
  stPauls.position.set(-3, 1, -30);
  stPauls.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(stPauls);

  const brickMat = concrete(PALETTE.brick);
  const tate = new THREE.Mesh(new THREE.BoxGeometry(12, 4.2, 5), brickMat);
  tate.position.set(6, 3.1, 30);
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.4, 9.5, 1.4), brickMat);
  chimney.position.set(6, 5.8, 30);
  for (const o of [tate, chimney]) { o.castShadow = true; o.receiveShadow = true; scene.add(o); }

  const buildingFiles = [
    "skyscraper-a", "skyscraper-b", "skyscraper-c", "skyscraper-d", "skyscraper-e",
    "building-a", "building-c", "building-f", "building-h", "building-k", "building-n",
  ];
  const buildingProtos = await Promise.all(buildingFiles.map((f) => loadModel(`buildings/${f}.glb`)));
  let seed = 11;
  for (const side of [-1, 1]) {
    for (let x = -46; x <= 46; x += 4.4) {
      if (Math.abs(x) < 5) continue;
      for (let row = 0; row < 2; row++) {
        seed++;
        const isTower = rand(seed) > 0.55;
        const pick = isTower ? Math.floor(rand(seed + 1) * 5) : 5 + Math.floor(rand(seed + 2) * 6);
        const h = isTower ? 6 + rand(seed + 3) * 9 : 2.6 + rand(seed + 4) * 3;
        const b = fitHeight(cloneModelScene(buildingProtos[pick].scene), h);
        b.position.set(x + (rand(seed + 5) - 0.5) * 1.5, 1, side * (24 + row * 5.5 + rand(seed + 6) * 1.5));
        b.rotation.y = side > 0 ? Math.PI : 0;
        b.traverse((o) => { if (o.isMesh) { o.castShadow = row === 0; o.receiveShadow = true; } });
        scene.add(b);
      }
    }
  }

  const treeProtos = await Promise.all(["nature/tree_oak.glb", "nature/tree_detailed.glb"].map(loadModel));
  for (const side of [-1, 1]) {
    for (let x = -40; x <= 40; x += 2.6) {
      if (Math.abs(x) < 3.2) continue;
      const tr = fitHeight(cloneModelScene(treeProtos[Math.abs(Math.round(x)) % 2].scene), 1.6 + rand(x * side) * 0.8);
      tr.position.set(x, 1, side * 19.2);
      tr.rotation.y = rand(x + side) * Math.PI * 2;
      tr.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      scene.add(tr);
    }
  }

  // ---------- Y-shaped river piers ----------
  const pierMat = concrete(PALETTE.pierConcrete);
  for (const z of [-7.5, 7.5]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 3.4, 24), pierMat);
    base.position.set(0, -0.9, z);
    base.castShadow = base.receiveShadow = true;
    scene.add(base);
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.9, 0.6), pierMat);
      arm.position.set(side * 0.85, 0.95, z);
      arm.rotation.z = -side * 0.5;
      arm.castShadow = true;
      scene.add(arm);
    }
  }

  // ---------- bridge deck (sways sideways) ----------
  const deckGroup = new THREE.Group();
  scene.add(deckGroup);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 34), metal(PALETTE.deckSteel, 0.38, 0.7));
  deck.position.y = 1.2;
  deck.castShadow = deck.receiveShadow = true;
  deckGroup.add(deck);

  const edgeMat = metal(PALETTE.deckEdge, 0.3, 0.9);
  for (const side of [-1, 1]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 34), edgeMat);
    beam.position.set(side * 1.32, 1.2, 0);
    beam.castShadow = true;
    deckGroup.add(beam);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 34, 8), metal(0xc9d3df, 0.2, 1));
    rail.rotation.x = Math.PI / 2;
    rail.position.set(side * 1.25, 1.88, 0);
    deckGroup.add(rail);
  }
  // balustrade posts and transverse arms that carry the deck to the cables
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.55, 6), edgeMat, 2 * 69);
  const arms = new THREE.InstancedMesh(new THREE.BoxGeometry(3.4, 0.1, 0.14), edgeMat, 17);
  let pi = 0;
  for (let z = -17; z <= 17; z += 0.5) {
    for (const side of [-1, 1]) { m4.makeTranslation(side * 1.25, 1.6, z); posts.setMatrixAt(pi++, m4); }
  }
  for (let i = 0; i < 17; i++) { m4.makeTranslation(0, 1.04, -16 + i * 2); arms.setMatrixAt(i, m4); }
  arms.castShadow = true;
  deckGroup.add(posts, arms);

  // shallow-sag suspension cables, four per side
  const cableMat = metal(PALETTE.cableSteel, 0.25, 1);
  for (const side of [-1, 1]) {
    for (let c = 0; c < 4; c++) {
      const pts = [];
      for (let i = 0; i <= 48; i++) {
        const z = -17 + (i / 48) * 34;
        const sag = Math.cos((z / 16.5) * Math.PI * 1.5) * 0.45 + 1.15;
        pts.push(new THREE.Vector3(side * (1.62 + c * 0.07), sag + (c % 2) * 0.06, z));
      }
      const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, 0.028, 8), cableMat);
      cable.castShadow = true;
      deckGroup.add(cable);
    }
  }

  // closure barriers (shot 5)
  const barriers = new THREE.Group();
  const stripeMat = new THREE.MeshStandardMaterial({ color: PALETTE.warningRed, emissive: PALETTE.warningRed, emissiveIntensity: 0.4, roughness: 0.4 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  for (const z of [-15.5, 15.5]) {
    for (let k = 0; k < 4; k++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.06), k % 2 ? whiteMat : stripeMat);
      bar.position.set(-0.96 + k * 0.64, 1.75, z);
      barriers.add(bar);
    }
    for (const x of [-1.2, 1.2]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.06), whiteMat);
      leg.position.set(x, 1.55, z);
      barriers.add(leg);
    }
  }
  deckGroup.add(barriers);

  // ---------- dampers under the deck ----------
  const damperGroup = new THREE.Group();
  deckGroup.add(damperGroup);
  const housingMat = new THREE.MeshStandardMaterial({ color: PALETTE.damperGreen, emissive: PALETTE.damperGreen, emissiveIntensity: 0.35, roughness: 0.3, metalness: 0.5 });
  const pistonMat = metal(0xf2f5f9, 0.15, 1);
  const damperPistons = [];
  for (let i = -3; i <= 3; i++) {
    const z = i * 3.6;
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.1, 20), housingMat);
    housing.rotation.z = Math.PI / 2;
    housing.position.set(0, 0.85, z);
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 16), pistonMat);
    piston.rotation.z = Math.PI / 2;
    piston.position.set(0.35, 0.85, z);
    damperGroup.add(housing, piston);
    damperPistons.push(piston);
  }

  // ---------- force / resonance pulses ----------
  const forceGroup = new THREE.Group();
  deckGroup.add(forceGroup);
  const rings = [];
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.05, 48),
      new THREE.MeshBasicMaterial({ color: PALETTE.forceCyan, side: THREE.DoubleSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 1.36, (i - 1.5) * 4.5);
    forceGroup.add(ring);
    rings.push(ring);
  }

  // ---------- the crowd: real animated walkers ----------
  const crowdGroup = new THREE.Group();
  deckGroup.add(crowdGroup);
  const walkers = [];
  for (let i = 0; i < MAX_WALKERS; i++) {
    const { scene: body, animations } = await loadModel("people/human.glb");
    const person = fitHeight(body, PERSON_HEIGHT);
    const mats = [];
    person.traverse((o) => {
      if (o.isMesh) {
        o.frustumCulled = false;
        o.material = o.material.clone();
        o.material.emissive = new THREE.Color(PALETTE.crowdNeutral);
        mats.push(o.material);
      }
    });
    const mixer = new THREE.AnimationMixer(body);
    const walk = animations.find((a) => /walk/i.test(a.name)) || animations[0];
    mixer.clipAction(walk).play();
    const holder = new THREE.Group();
    holder.add(person);
    crowdGroup.add(holder);
    walkers.push({
      holder, person, mats, mixer, clipLen: walk.duration,
      order: rand(i * 5 + 9),
      laneX: (rand(i * 3 + 1) - 0.5) * 1.9,
      baseZ: (rand(i * 3 + 2) - 0.5) * 32,
      phase: rand(i * 3 + 3),
      speed: 0.85 + rand(i * 7) * 0.4,
      dir: i % 2 === 0 ? 1 : -1,
    });
  }
  walkers.sort((a, b) => a.order - b.order); // people appear/disappear in a scattered order, not front-to-back

  // ---------- river life: tour boats and gulls ----------
  const boats = [makeBoat(0xd62839), makeBoat(0x1d4ed8)];
  boats.forEach((b) => scene.add(b));
  const gulls = Array.from({ length: 14 }, () => { const g = makeGull(); scene.add(g.group); return g; });

  const swayFreq = 0.9 * Math.PI * 2;
  const neutral = new THREE.Color(PALETTE.crowdNeutral);
  const sync = new THREE.Color(PALETTE.crowdSync);
  const danger = new THREE.Color(PALETTE.warningRed);
  const tint = new THREE.Color();

  function update(t) {
    const shot = getShotAtTime(t);
    const sim = getSimAt(t);
    const { swayAmplitude, syncRatio } = sim;
    const visibleCount = Math.round((sim.crowdCount / 220) * MAX_WALKERS);

    waterNormal.offset.set(t * 0.012, t * 0.02);

    const deckSway = Math.sin(t * swayFreq) * swayAmplitude;
    deckGroup.position.x = deckSway;
    deckGroup.rotation.z = -deckSway * 0.05;

    barriers.visible = !!shot.sim.bridgeClosed;
    damperGroup.visible = shot.sim.dampersVisible;
    for (const p of damperPistons) p.position.x = shot.sim.damperActive ? 0.35 - deckSway * 1.6 : 0.35;
    housingMat.emissiveIntensity = shot.sim.damperActive ? 0.45 + Math.sin(t * swayFreq) ** 2 * 0.6 : 0.2;

    forceGroup.visible = shot.sim.showForces;
    const ringColor = shot.sim.damperActive ? PALETTE.damperGreen : syncRatio > 0.6 ? PALETTE.warningRed : PALETTE.forceCyan;
    rings.forEach((ring, i) => {
      const pulse = (t * 1.4 + i * 0.25) % 1;
      ring.scale.setScalar(0.6 + pulse * 1.8);
      ring.material.opacity = (1 - pulse) * 0.85;
      ring.material.color.setHex(ringColor);
    });

    if (syncRatio > 0.7) tint.copy(sync).lerp(danger, (syncRatio - 0.7) / 0.3);
    else tint.copy(neutral).lerp(sync, syncRatio / 0.7);
    const glow = 0.15 + syncRatio * 0.55;

    for (let i = 0; i < walkers.length; i++) {
      const w = walkers[i];
      w.holder.visible = i < visibleCount;
      if (!w.holder.visible) continue;
      const z = ((w.baseZ + w.dir * w.speed * t + 16.5) % 33 + 33) % 33 - 16.5;
      // stride timing: each walker has its own rhythm, which locks to the bridge as syncRatio rises
      const own = w.phase * w.clipLen + t * w.speed;
      const locked = ((t * swayFreq) / (Math.PI * 2)) * w.clipLen; // one stride cycle per sway cycle
      w.mixer.setTime(THREE.MathUtils.lerp(own, locked, syncRatio));
      const step = THREE.MathUtils.lerp(Math.sin(t * 5.6 + w.phase * 6.28), Math.sin(t * swayFreq), syncRatio);
      const waddle = 0.03 + syncRatio * 0.14;
      w.holder.position.set(w.laneX + step * waddle, 1.31, z);
      w.holder.rotation.set(0, (w.dir > 0 ? 0 : Math.PI) + FACING, -step * (0.03 + syncRatio * 0.15));
      for (const m of w.mats) { m.emissive.copy(tint); m.emissiveIntensity = glow; }
    }

    boats[0].position.set(((t * 1.6 + 40) % 110) - 55, -2.0, -11);
    boats[1].position.set(55 - ((t * 1.25 + 20) % 110), -2.0, 12.5);
    boats[1].rotation.y = Math.PI;
    boats.forEach((b, i) => { b.rotation.z = Math.sin(t * 1.3 + i) * 0.03; b.position.y = -2.0 + Math.sin(t * 1.7 + i) * 0.04; });

    gulls.forEach((g, i) => {
      const a = t * (0.25 + rand(i) * 0.15) + i * 0.9;
      const r = 9 + rand(i + 4) * 10;
      g.group.position.set(Math.cos(a) * r, 5 + rand(i + 8) * 4 + Math.sin(t + i) * 0.4, Math.sin(a) * r * 0.6 - 4);
      g.group.rotation.y = -a;
      const flap = Math.sin(t * 9 + i) * 0.6;
      g.left.rotation.z = flap;
      g.right.rotation.z = -flap;
    });
  }

  return { scene, update };
}

function cloneModelScene(s) {
  return s.clone(true);
}
