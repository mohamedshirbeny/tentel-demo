/* Ten-Tel 3D visit - one small site, first person, three.js bundled locally.
   Everything is geometry built in code: no model files, no network requests. */
import * as THREE from './three.min.js';

/* ---------------------------------------------------------------- content */
/* The three cards are the only text on the 3D page. Edit them here. */
const STATIONS = [
  {
    id: 'coverage',
    step: 1,
    title: 'Coverage',
    text: 'Fiber and business internet up to 1 Gbps, with VoIP, PBX and SIP on the same team.',
    at: [-6.2, -3.4],
    radius: 3.2,
    color: 0x35d0ff
  },
  {
    id: 'landline',
    step: 2,
    title: 'Landline',
    text: 'Business phone lines and phone systems, from PBX to SIP, installed and supported by us.',
    at: [-4.0, 1.45],
    radius: 2.8,
    color: 0xff640a
  },
  {
    id: 'leased',
    step: 3,
    title: 'Leased Line',
    text: 'A dedicated business line up to 1 Gbps, for a site that cannot afford to drop.',
    at: [3.3, 12.4],
    radius: 3.1,
    color: 0x38e08a
  }
];

/* ------------------------------------------------------------------ shell */
const canvas = document.getElementById('c');
const stage = document.getElementById('stage');
const hintEl = document.getElementById('hint');
const cardEl = document.getElementById('card');
const dots = [...document.querySelectorAll('.dot')];

function fail(reason) {
  document.body.classList.add('nogl');
  stage.setAttribute('hidden', '');
  const box = document.getElementById('fallback');
  if (box) box.removeAttribute('hidden');
  if (reason) console.warn('3D view unavailable:', reason);
}

let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  if (!renderer.getContext()) throw new Error('no webgl context');
} catch (err) {
  fail(err && err.message);
}

if (renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a1024);
  scene.fog = new THREE.Fog(0x0d1631, 26, 72);

  const camera = new THREE.PerspectiveCamera(70, 1, 0.08, 120);
  const EYE = 1.62;
  const player = { x: 1.2, z: -9.8, yaw: 3.0, pitch: 0.06 };

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x0a1024, 1);

  /* ---------------------------------------------------------------- light */
  scene.add(new THREE.HemisphereLight(0xd6e6ff, 0x6a7288, 1.15));
  const sun = new THREE.DirectionalLight(0xfff0dc, 1.35);
  sun.position.set(-16, 24, -12);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0x9dc4ff, 0.4);
  fill.position.set(12, 8, 16);
  scene.add(fill);

  const lamp1 = new THREE.PointLight(0xffe4bd, 5, 17, 1.3);
  lamp1.position.set(-3, 2.6, 3.2);
  scene.add(lamp1);
  const lamp2 = new THREE.PointLight(0xeef4ff, 5.5, 19, 1.3);
  lamp2.position.set(-4.5, 2.6, 11.5);
  scene.add(lamp2);
  const lamp3 = new THREE.PointLight(0x8fe9ff, 4.5, 13, 1.3);
  lamp3.position.set(5.6, 2.4, 12.6);
  scene.add(lamp3);
  const lamp4 = new THREE.PointLight(0xffd9a0, 5, 22, 1.5);
  lamp4.position.set(0, 5.0, -4);
  scene.add(lamp4);

  /* -------------------------------------------------------------- textures */
  function tex(w, h, draw, repeat) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    draw(cv.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeat[0], repeat[1]);
      t.anisotropy = 4;
    }
    return t;
  }

  const tileTex = tex(128, 128, (g, w, h) => {
    g.fillStyle = '#3a4468'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#4c5880'; g.lineWidth = 3;
    g.strokeRect(1.5, 1.5, w - 3, h - 3);
    g.fillStyle = '#333c5c'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h);
  }, [9, 8]);

  const yardTex = tex(128, 128, (g, w, h) => {
    g.fillStyle = '#4a505e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = i % 3 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.07)';
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    g.strokeStyle = 'rgba(0,0,0,.13)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, h - 1); g.lineTo(w, h - 1); g.moveTo(w - 1, 0); g.lineTo(w - 1, h); g.stroke();
  }, [50, 50]);

  const rackTex = tex(128, 256, (g, w, h) => {
    g.fillStyle = '#12161f'; g.fillRect(0, 0, w, h);
    for (let y = 6; y < h - 6; y += 11) {
      g.fillStyle = '#1d2432'; g.fillRect(8, y, w - 16, 8);
      for (let x = 14; x < w - 14; x += 9) {
        const r = Math.random();
        g.fillStyle = r > 0.72 ? '#59f0a0' : r > 0.45 ? '#3fd0ff' : '#2a3446';
        g.fillRect(x, y + 2.5, 3.4, 3.4);
      }
    }
    g.strokeStyle = '#0a0d14'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
  });

  const signTex = tex(512, 160, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    g.font = '700 78px Poppins, Segoe UI, Arial, sans-serif';
    g.textBaseline = 'middle';
    g.fillText('TEN', 10, 70);
    g.fillStyle = '#ff640a';
    g.fillText('TEL', 200, 70);
    g.fillStyle = '#8f9ab8';
    g.font = '500 22px Poppins, Segoe UI, Arial, sans-serif';
    g.fillText('TELECOMMUNICATIONS  ·  CAIRO', 236, 118);
  });

  /* -------------------------------------------------------------- material */
  const M = {
    yard: new THREE.MeshLambertMaterial({ map: yardTex }),
    floor: new THREE.MeshLambertMaterial({ map: tileTex }),
    serverFloor: new THREE.MeshLambertMaterial({ color: 0x2b3350 }),
    wallOut: new THREE.MeshLambertMaterial({ color: 0x243458 }),
    wallIn: new THREE.MeshLambertMaterial({ color: 0xc6cee2 }),
    wallInDark: new THREE.MeshLambertMaterial({ color: 0x38456e }),
    pave: new THREE.MeshLambertMaterial({ color: 0x5d6575 }),
    trim: new THREE.MeshBasicMaterial({ color: 0xff640a }),
    metal: new THREE.MeshLambertMaterial({ color: 0x9aa3b6 }),
    dark: new THREE.MeshLambertMaterial({ color: 0x242b3d }),
    desk: new THREE.MeshLambertMaterial({ color: 0xe2e6f0 }),
    wood: new THREE.MeshLambertMaterial({ color: 0x6b5238 }),
    glass: new THREE.MeshBasicMaterial({ color: 0x9fe2ff, transparent: true, opacity: 0.22 }),
    screen: new THREE.MeshBasicMaterial({ color: 0x2fd0ff }),
    lamp: new THREE.MeshBasicMaterial({ color: 0xfff6e6 }),
    ceiling: new THREE.MeshLambertMaterial({ color: 0xdfe3ee }),
    rack: new THREE.MeshLambertMaterial({ map: rackTex }),
    red: new THREE.MeshBasicMaterial({ color: 0xff3b30 }),
    sign: new THREE.MeshBasicMaterial({ map: signTex, transparent: true })
  };

  const world = new THREE.Group();
  scene.add(world);

  /* sky gradient (one mesh, vertex colours, no textures) */
  const skyGeo = new THREE.SphereGeometry(70, 20, 12);
  const skyCol = [];
  const skyPos = skyGeo.attributes.position;
  const cLow = new THREE.Color(0x121a33), cHigh = new THREE.Color(0x2c4b8c), tmpC = new THREE.Color();
  for (let i = 0; i < skyPos.count; i++) {
    const t = Math.max(0, Math.min(1, (skyPos.getY(i) / 70 + 0.12) / 0.85));
    tmpC.copy(cLow).lerp(cHigh, t);
    skyCol.push(tmpC.r, tmpC.g, tmpC.b);
  }
  skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(skyCol, 3));
  const sky = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
  scene.add(sky);

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const colliders = [];

  function box(w, h, d, mat, x, y, z, opt) {
    const m = new THREE.Mesh(boxGeo, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    if (opt && opt.ry) m.rotation.y = opt.ry;
    world.add(m);
    if (opt && opt.collide) colliders.push({ x, z, hw: w / 2, hd: d / 2 });
    return m;
  }

  /* ------------------------------------------------------------- the site */
  const H = 3.9;   // wall height
  const T = 0.26;  // wall thickness

  box(120, 0.3, 120, M.yard, 0, -0.15, 0);
  box(18, 0.16, 16, M.floor, 0, 0.02, 8);
  box(7, 0.18, 10, M.serverFloor, 5.5, 0.03, 11);

  function wall(w, d, x, z, mat) {
    return box(w, H, d, mat || M.wallOut, x, H / 2, z, { collide: true });
  }

  // facade, door gap 2.6 x 2.4
  wall(7.7, T, -5.15, 0);
  wall(7.7, T, 5.15, 0);
  box(2.6, H - 2.4, T, M.wallOut, 0, 2.4 + (H - 2.4) / 2, 0);
  // sides and back
  wall(T, 16, -9, 8);
  wall(T, 16, 9, 8);
  wall(18, T, 0, 16);
  // interior wall at z=6 with two 1.8 m doorways
  wall(3.4, T, -7.3, 6, M.wallIn);
  wall(8.4, T, 0.4, 6, M.wallIn);
  wall(2.6, T, 7.7, 6, M.wallIn);
  box(1.8, H - 2.4, T, M.wallIn, -4.7, 2.4 + (H - 2.4) / 2, 6);
  box(1.8, H - 2.4, T, M.wallIn, 5.5, 2.4 + (H - 2.4) / 2, 6);
  for (const dx of [-4.7, 5.5]) {
    // door frames, so the openings read as doors and not as gaps in a wall
    box(0.09, 2.4, 0.34, M.metal, dx - 0.94, 1.2, 6);
    box(0.09, 2.4, 0.34, M.metal, dx + 0.94, 1.2, 6);
    box(1.97, 0.09, 0.34, M.metal, dx, 2.4, 6);
  }
  // wall between the offices and the server room, with a 1.8 m doorway at z=10.5
  wall(T, 3.6, 2, 7.8, M.wallIn);
  wall(T, 4.6, 2, 13.7, M.wallIn);
  box(T, H - 2.4, 1.8, M.wallIn, 2, 2.4 + (H - 2.4) / 2, 10.5);
  box(0.34, 2.4, 0.09, M.metal, 2, 1.2, 9.56);
  box(0.34, 2.4, 0.09, M.metal, 2, 1.2, 11.44);
  box(0.34, 0.09, 1.97, M.metal, 2, 2.4, 10.5);
  // interior lining on the inside faces of the shell
  box(7.7, H, 0.05, M.wallIn, -5.15, H / 2, 0.16);
  box(7.7, H, 0.05, M.wallIn, 5.15, H / 2, 0.16);
  box(0.05, H, 16, M.wallIn, -8.85, H / 2, 8);
  box(0.05, H, 16, M.wallIn, 8.85, H / 2, 8);
  box(18, H, 0.05, M.wallIn, 0, H / 2, 15.84);

  // ceiling + roof slab + parapet
  box(18, 0.22, 16, M.ceiling, 0, H + 0.11, 8);
  box(18.2, 0.5, 0.24, M.wallInDark, 0, H + 0.45, -0.02);
  box(18.2, 0.5, 0.24, M.wallInDark, 0, H + 0.45, 16.02);
  box(0.24, 0.5, 16.2, M.wallInDark, -9.05, H + 0.45, 8);
  box(0.24, 0.5, 16.2, M.wallInDark, 9.05, H + 0.45, 8);

  // ceiling light panels
  for (const p of [[-6, 2.6], [-0.6, 2.6], [-6, 9], [-1, 9], [-6, 13], [-1, 13], [5.5, 9], [5.5, 14]]) {
    box(1.8, 0.07, 0.5, M.lamp, p[0], H - 0.05, p[1]);
  }

  // facade detail: orange band, sign, windows, canopy, doors
  box(18.1, 0.15, 0.07, M.trim, 0, 2.66, -0.15);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.12), M.sign);
  sign.position.set(0, 3.15, -0.16);
  sign.rotation.y = Math.PI;
  world.add(sign);
  for (const wx of [-6.6, -3.4, 3.4, 6.6]) {
    box(1.9, 1.6, 0.05, M.glass, wx, 1.75, -0.15);
    box(2.0, 0.08, 0.09, M.metal, wx, 0.93, -0.16);
  }
  box(5.6, 0.14, 2.0, M.dark, 0, 2.6, -1.05);
  box(0.13, 0.13, 2.0, M.metal, -2.7, 2.53, -1.05);
  box(0.13, 0.13, 2.0, M.metal, 2.7, 2.53, -1.05);
  box(0.14, 2.4, 0.14, M.metal, -1.32, 1.2, -0.05);
  box(0.14, 2.4, 0.14, M.metal, 1.32, 1.2, -0.05);
  box(2.7, 0.14, 0.14, M.metal, 0, 2.4, -0.05);
  box(1.0, 2.3, 0.06, M.glass, -1.15, 1.15, -0.28, { ry: -0.9 });   // open door leaf
  box(1.0, 2.3, 0.06, M.glass, 1.15, 1.15, -0.28, { ry: 0.9 });
  box(2.5, 0.02, 1.7, M.wallInDark, 0, 0.11, -0.95);
  for (const px of [-3.4, 3.4]) {
    box(0.6, 0.6, 0.6, M.wallInDark, px, 0.32, -1.0, { collide: true });
    box(0.8, 0.8, 0.8, M.metal, px, 1.05, -1.0);
  }

  /* -------------------------------------------------------------- lobby */
  box(3.4, 1.0, 0.9, M.wood, -4, 0.52, 3.0, { collide: true });
  box(3.6, 0.09, 1.05, M.desk, -4, 1.06, 3.0);
  box(0.5, 0.34, 0.3, M.dark, -4.7, 1.27, 3.0);
  box(0.36, 0.06, 0.11, M.dark, -4.7, 1.47, 3.0);
  box(0.22, 0.5, 0.22, M.metal, -3.3, 1.35, 3.0);                  // desk lamp stem
  box(0.4, 0.22, 0.4, M.lamp, -3.3, 1.66, 3.0);
  const sign2 = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.81), M.sign);
  sign2.position.set(-4, 2.95, 5.84);
  sign2.rotation.y = Math.PI;
  world.add(sign2);
  box(2.4, 0.42, 0.65, M.wood, 3.6, 0.24, 2.2, { collide: true });
  for (const px of [7.4, 1.4]) {
    box(0.55, 0.55, 0.55, M.wallInDark, px, 0.3, 4.8, { collide: true });
    box(0.75, 0.75, 0.75, M.metal, px, 1.0, 4.8);
  }
  // glass partition detail behind reception
  box(5.0, 0.06, 0.06, M.metal, -4, 2.9, 5.8);

  /* ------------------------------------------------------------- offices */
  const deskSpots = [[-7, 8.6], [-4.4, 8.6], [-1.6, 8.6], [-7, 12.4], [-4.4, 12.4], [-1.6, 12.4]];
  for (const [dx, dz] of deskSpots) {
    box(1.7, 0.06, 0.85, M.desk, dx, 0.74, dz, { collide: true });
    for (const ox of [-0.75, 0.75]) for (const oz of [-0.34, 0.34]) {
      box(0.07, 0.72, 0.07, M.metal, dx + ox, 0.37, dz + oz);
    }
    box(0.64, 0.4, 0.05, M.dark, dx, 0.99, dz - 0.16);
    box(0.56, 0.32, 0.012, M.screen, dx, 0.99, dz - 0.132);
    box(0.15, 0.15, 0.15, M.dark, dx - 0.56, 0.83, dz + 0.22);
    box(0.5, 0.08, 0.5, M.dark, dx, 0.46, dz + 0.95, { collide: true });
    box(0.5, 0.5, 0.08, M.dark, dx, 0.72, dz + 1.18);
  }
  box(2.6, 0.07, 1.2, M.wood, -5.2, 0.75, 14.7, { collide: true });
  box(0.11, 0.75, 0.11, M.metal, -6.2, 0.37, 14.7);
  box(0.11, 0.75, 0.11, M.metal, -4.2, 0.37, 14.7);
  box(2.4, 1.2, 0.06, M.desk, -8.7, 1.75, 10.5, { ry: 0.02 });      // whiteboard

  /* ---------------------------------------------------------- server room */
  for (const rx of [3.7, 4.8, 5.9, 7.0]) {
    box(0.92, 2.15, 0.85, M.rack, rx, 1.1, 15.0, { collide: true });
    box(1.0, 0.07, 0.93, M.dark, rx, 2.2, 15.0);
  }
  box(0.16, 0.55, 1.7, M.dark, 2.2, 1.9, 13.4);
  box(0.06, 0.4, 1.6, M.rack, 2.3, 1.9, 13.4);
  box(0.9, 1.9, 0.7, M.metal, 8.2, 0.95, 9.6, { collide: true });
  box(0.86, 1.6, 0.03, M.dark, 7.82, 1.05, 9.6);
  box(0.12, 0.1, 8.6, M.metal, 3.4, 3.0, 11.2);
  box(0.12, 0.1, 8.6, M.metal, 7.4, 3.0, 11.2);
  box(0.9, 0.9, 0.5, M.dark, 2.7, 0.45, 8.0, { collide: true });

  /* --------------------------------------------------- antenna mast on roof */
  const MAST = [-6.0, 4.6];
  const roofY = H + 0.22;
  box(2.2, 0.18, 2.2, M.dark, MAST[0], roofY + 0.09, MAST[1]);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 8.4, 10), M.metal);
  pole.position.set(MAST[0], roofY + 4.3, MAST[1]);
  world.add(pole);
  for (const y of [roofY + 6.6, roofY + 7.7]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.4, 6), M.metal);
    arm.rotation.z = Math.PI / 2;
    arm.position.set(MAST[0], y, MAST[1]);
    world.add(arm);
    for (const ox of [-1.0, 1.0]) {
      box(0.16, 1.15, 0.44, M.desk, MAST[0] + ox, y + 0.2, MAST[1]);
    }
  }
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.12, 16), M.desk);
  dish.rotation.set(Math.PI / 2, 0, 0);
  dish.position.set(MAST[0] + 0.5, roofY + 4.6, MAST[1] - 0.55);
  world.add(dish);
  box(0.32, 0.32, 0.32, M.dark, MAST[0] - 0.45, roofY + 4.6, MAST[1]);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), M.red);
  beacon.position.set(MAST[0], roofY + 8.55, MAST[1]);
  world.add(beacon);
  // rooftop cabinet + ladder
  box(0.9, 1.1, 0.6, M.metal, MAST[0] + 1.6, roofY + 0.55, MAST[1] + 0.4);
  box(0.5, 0.06, 0.06, M.metal, MAST[0] + 1.6, roofY + 0.8, MAST[1] + 0.4);

  /* ---------------------------------------------------------------- yard */
  box(2.9, 0.02, 13.0, M.pave, 0.4, 0.1, -6.6);
  for (const fx of [-11.5, -8.5, -5.5, -2.5, 2.5, 5.5, 8.5, 11.5]) {
    box(0.12, 1.1, 0.12, M.metal, fx, 0.55, -14.4);
  }
  box(23, 0.06, 0.06, M.metal, 0, 1.0, -14.4);
  box(23, 0.06, 0.06, M.metal, 0, 0.55, -14.4);
  // fiber cabinet next to station 1
  box(1.0, 1.35, 0.65, M.metal, -8.3, 0.68, -3.0, { collide: true });
  box(0.96, 0.45, 0.03, M.rack, -8.3, 0.95, -2.66);
  box(1.2, 0.08, 0.85, M.dark, -8.3, 0.04, -3.0);

  /* ------------------------------------------------------ station markers */
  const markers = [];
  const ringGeo = new THREE.TorusGeometry(0.86, 0.05, 8, 36);
  const beamGeo = new THREE.CylinderGeometry(0.035, 0.035, 2.3, 8);
  const pillGeo = new THREE.PlaneGeometry(1.9, 0.5);

  for (const st of STATIONS) {
    const g = new THREE.Group();
    g.position.set(st.at[0], 0, st.at[1]);

    const ringMat = new THREE.MeshBasicMaterial({ color: st.color, transparent: true, opacity: 0.9, depthWrite: false });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.14;
    g.add(ring);

    const beamMat = new THREE.MeshBasicMaterial({ color: st.color, transparent: true, opacity: 0.1, depthWrite: false });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.y = 1.2;
    g.add(beam);

    const glowMat = new THREE.MeshBasicMaterial({ color: st.color, transparent: true, opacity: 0.8, depthWrite: false });
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), glowMat);
    glow.position.y = 2.4;
    g.add(glow);

    const hex = '#' + st.color.toString(16).padStart(6, '0');
    const pillTex = tex(320, 84, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.beginPath();
      const r = 26;
      c.moveTo(r, 4); c.lineTo(w - r, 4); c.quadraticCurveTo(w - 4, 4, w - 4, r);
      c.lineTo(w - 4, h - 4 - r); c.quadraticCurveTo(w - 4, h - 4, w - r, h - 4);
      c.lineTo(r, h - 4); c.quadraticCurveTo(4, h - 4, 4, h - 4 - r);
      c.lineTo(4, r); c.quadraticCurveTo(4, 4, r, 4); c.closePath();
      c.fillStyle = 'rgba(8,13,39,.86)'; c.fill();
      c.lineWidth = 4; c.strokeStyle = hex; c.stroke();
      c.beginPath(); c.arc(46, h / 2, 21, 0, Math.PI * 2);
      c.fillStyle = hex; c.fill();
      c.fillStyle = '#06101f';
      c.font = '700 26px Poppins, Segoe UI, Arial, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(String(st.step), 46, h / 2 + 1);
      c.fillStyle = '#ffffff';
      c.font = '600 30px Poppins, Segoe UI, Arial, sans-serif';
      c.textAlign = 'left';
      c.fillText(st.title, 78, h / 2 + 1);
    });
    const pill = new THREE.Mesh(pillGeo, new THREE.MeshBasicMaterial({ map: pillTex, transparent: true, depthWrite: false }));
    pill.position.y = 2.85;
    g.add(pill);

    world.add(g);
    markers.push({ st, ring, ringMat, beam, beamMat, glow, glowMat, pill, hit: [ring, beam, glow, pill] });
  }

  /* ------------------------------------------------------------- controls */
  const keys = new Set();
  const CODE = {
    ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b',
    ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r'
  };
  let firstInput = false;
  const touchMove = { x: 0, y: 0 };
  let joyId = null, joyOrigin = null, lookId = null, lookLast = null, downAt = null;
  const joyEl = document.getElementById('joy');
  const joyKnob = document.getElementById('joyKnob');

  const coarse = matchMedia('(pointer: coarse)').matches;
  const HINT_IDLE = coarse
    ? 'Joystick on the left to walk · drag to look around'
    : 'Arrow keys or W A S D to walk · drag to look around';
  hintEl.textContent = HINT_IDLE;

  function dismissHint() {
    if (firstInput) return;
    firstInput = true;
    hintEl.classList.add('off');
  }

  addEventListener('keydown', e => {
    if (e.code === 'Escape') { closeCard(); return; }
    if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') {
      if (focused && !openId) openCard(focused.st.id);
      else if (openId) closeCard();
      e.preventDefault();
      return;
    }
    const k = CODE[e.code];
    if (!k) return;
    keys.add(k);
    dismissHint();
    e.preventDefault();
  }, { passive: false });
  addEventListener('keyup', e => { const k = CODE[e.code]; if (k) keys.delete(k); });
  addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    dismissHint();
    downAt = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    const leftZone = e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.46;
    if (leftZone && joyId === null) {
      joyId = e.pointerId;
      joyOrigin = { x: e.clientX, y: e.clientY };
      joyEl.style.left = (e.clientX - 62) + 'px';
      joyEl.style.top = (e.clientY - 62) + 'px';
      joyEl.classList.add('on');
      joyKnob.style.transform = 'translate(0,0)';
    } else if (lookId === null) {
      lookId = e.pointerId;
      lookLast = { x: e.clientX, y: e.clientY };
    }
  });

  canvas.addEventListener('pointermove', e => {
    if (e.pointerId === joyId && joyOrigin) {
      const dx = e.clientX - joyOrigin.x, dy = e.clientY - joyOrigin.y;
      const max = 56, len = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, len / max);
      touchMove.x = (dx / len) * k;
      touchMove.y = (dy / len) * k;
      joyKnob.style.transform = `translate(${(dx / len) * max * k}px,${(dy / len) * max * k}px)`;
      return;
    }
    if (e.pointerId === lookId && lookLast) {
      player.yaw -= (e.clientX - lookLast.x) * 0.0034;
      player.pitch -= (e.clientY - lookLast.y) * 0.0028;
      player.pitch = Math.max(-1.1, Math.min(1.1, player.pitch));
      lookLast = { x: e.clientX, y: e.clientY };
    }
  });

  function endPointer(e) {
    if (e.pointerId === joyId) {
      joyId = null; joyOrigin = null; touchMove.x = 0; touchMove.y = 0;
      joyEl.classList.remove('on');
    }
    if (e.pointerId === lookId) { lookId = null; lookLast = null; }
    if (downAt && downAt.id === e.pointerId) {
      const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
      if (moved < 10 && performance.now() - downAt.t < 500) tapAt(e.clientX, e.clientY);
      downAt = null;
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  /* ---------------------------------------------------------------- cards */
  let openId = null;
  let focused = null;

  function openCard(id) {
    const st = STATIONS.find(s => s.id === id);
    if (!st) return;
    openId = id;
    document.getElementById('cardStep').textContent = `Stop ${st.step} of 3`;
    document.getElementById('cardTitle').textContent = st.title;
    document.getElementById('cardText').textContent = st.text;
    cardEl.hidden = false;
    requestAnimationFrame(() => cardEl.classList.add('in'));
    const d = dots[st.step - 1];
    if (d) d.classList.add('seen');
  }

  function closeCard() {
    if (!openId) return;
    openId = null;
    cardEl.classList.remove('in');
    cardEl.hidden = true;
  }

  document.getElementById('cardClose').addEventListener('click', closeCard);
  document.getElementById('cardNext').addEventListener('click', () => {
    const next = STATIONS.find(s => !dots[s.step - 1].classList.contains('seen'));
    closeCard();
    hintEl.classList.remove('off');
    hintEl.classList.add('active');
    hintEl.textContent = next ? `Next: ${next.title} — walk to the glowing marker` : 'All three stops seen. Ask for a quote below.';
  });

  /* ------------------------------------------------------------ raycasting */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function tapAt(cx, cy) {
    if (openId) return;
    ndc.x = (cx / innerWidth) * 2 - 1;
    ndc.y = -(cy / innerHeight) * 2 + 1;
    ray.setFromCamera(ndc, camera);
    const targets = [];
    for (const m of markers) targets.push(...m.hit);
    const hit = ray.intersectObjects(targets, false)[0];
    if (!hit) return;
    const owner = markers.find(m => m.hit.includes(hit.object));
    if (!owner) return;
    if (Math.hypot(player.x - owner.st.at[0], player.z - owner.st.at[1]) < 9) openCard(owner.st.id);
  }

  /* --------------------------------------------------------------- physics */
  /* The visitor is a circle of radius R and every wall is a box. Movement is
     applied in small sub-steps, then the circle is pushed out of any box it
     overlaps. That lets someone slide along a wall and round a door jamb
     instead of catching on a corner, and it makes a doorway of 1.8 m easy to
     walk through. */
  const R = 0.34;
  const LIMIT = { x0: -13, x1: 13, z0: -13.4, z1: 15.3 };

  function pushOut(p) {
    let hit = false;
    for (const c of colliders) {
      const minX = c.x - c.hw, maxX = c.x + c.hw;
      const minZ = c.z - c.hd, maxZ = c.z + c.hd;
      const qx = Math.max(minX, Math.min(p.x, maxX));
      const qz = Math.max(minZ, Math.min(p.z, maxZ));
      const dx = p.x - qx, dz = p.z - qz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= R * R) continue;
      hit = true;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2), k = (R - d) / d;
        p.x += dx * k;
        p.z += dz * k;
      } else {
        // centre inside the box: leave by the shortest way
        const pen = [p.x - minX, maxX - p.x, p.z - minZ, maxZ - p.z];
        const m = Math.min(pen[0], pen[1], pen[2], pen[3]);
        if (m === pen[0]) p.x = minX - R;
        else if (m === pen[1]) p.x = maxX + R;
        else if (m === pen[2]) p.z = minZ - R;
        else p.z = maxZ + R;
      }
    }
    return hit;
  }

  function blocked(x, z) {
    const p = { x, z };
    for (let i = 0; i < 3; i++) if (!pushOut(p)) break;
    return Math.abs(p.x - x) > 1e-6 || Math.abs(p.z - z) > 1e-6;
  }

  /* Nearest free spot within `reach`, used only when a position is already
     inside geometry. The search radius is capped so it can never jump a wall. */
  function freeSpot(x, z, reach) {
    if (!blocked(x, z)) return { x, z };
    const cap = reach || 1.4;
    for (let r = 0.15; r <= cap; r += 0.15) {
      for (let a = 0; a < 24; a++) {
        const ang = (a / 24) * Math.PI * 2;
        const nx = x + Math.cos(ang) * r, nz = z + Math.sin(ang) * r;
        if (!blocked(nx, nz)) return { x: nx, z: nz };
      }
    }
    return null;
  }

  /* stuck escape: the last position known to be clear, restored if the visitor
     ever ends up inside a wall */
  const safe = { x: player.x, z: player.z };
  let escapes = 0;

  function settle() {
    if (!blocked(player.x, player.z)) {
      safe.x = player.x;
      safe.z = player.z;
      return;
    }
    escapes++;
    const spot = freeSpot(player.x, player.z, 1.4);
    if (spot) {
      player.x = spot.x;
      player.z = spot.z;
    } else {
      player.x = safe.x;
      player.z = safe.z;
    }
  }

  let moving = 0;
  function step(dt) {
    let fx = 0, fz = 0;
    if (keys.has('f')) fz += 1;
    if (keys.has('b')) fz -= 1;
    if (keys.has('l')) fx -= 1;
    if (keys.has('r')) fx += 1;
    fx += touchMove.x;
    fz += -touchMove.y;
    const len = Math.hypot(fx, fz);
    if (len > 1) { fx /= len; fz /= len; }
    moving = Math.min(1, Math.hypot(fx, fz));

    const speed = 3.3 * dt;
    const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
    // forward = (-sin, -cos); right = (cos, -sin)
    const dx = (-sin * fz + cos * fx) * speed;
    const dz = (-cos * fz - sin * fx) * speed;

    // sub-steps: one frame of walking can never be longer than a wall is thick
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.08));
    for (let i = 0; i < steps; i++) {
      player.x += dx / steps;
      player.z += dz / steps;
      for (let k = 0; k < 3; k++) if (!pushOut(player)) break;
    }
    player.x = Math.max(LIMIT.x0, Math.min(LIMIT.x1, player.x));
    player.z = Math.max(LIMIT.z0, Math.min(LIMIT.z1, player.z));
    settle();
  }

  /* ------------------------------------------------------------------ loop */
  const clock = new THREE.Clock();
  let visible = true;
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; });

  function resize() {
    const w = stage.clientWidth || innerWidth, h = stage.clientHeight || innerHeight;
    const aspect = w / Math.max(1, h);
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    // portrait phones get a taller vertical fov so the width is not cropped
    camera.fov = aspect < 1.2 ? Math.min(88, 70 + (1.2 - aspect) * 34) : 70;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);

  let t = 0;
  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const dt = Math.min(0.05, clock.getDelta());
    t += dt;

    if (!openId) step(dt);
    else moving = 0;

    camera.position.set(player.x, EYE + Math.sin(t * 9) * 0.012 * moving, player.z);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
    sky.position.set(player.x, 0, player.z);

    let near = null, best = 1e9;
    for (const m of markers) {
      const d = Math.hypot(player.x - m.st.at[0], player.z - m.st.at[1]);
      const inside = d < m.st.radius;
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.1 + m.st.step);
      m.ringMat.opacity = inside ? 0.95 : 0.45 + 0.3 * pulse;
      m.beamMat.opacity = inside ? 0.16 : 0.05 + 0.04 * pulse;
      m.glowMat.opacity = inside ? 1 : 0.45 + 0.35 * pulse;
      m.ring.scale.setScalar(inside ? 1 + 0.05 * pulse : 1);
      m.pill.quaternion.copy(camera.quaternion);
      m.pill.position.y = 2.85 + Math.sin(t * 1.3 + m.st.step) * 0.04;
      if (d < best) { best = d; near = inside ? m : null; }
    }
    focused = near;
    beacon.material.color.setHex(Math.sin(t * 2.6) > 0.2 ? 0xff3b30 : 0x4a1410);

    if (openId) {
      hintEl.classList.add('off');
    } else {
      if (focused) {
        hintEl.classList.remove('off');
        hintEl.classList.add('active');
        hintEl.textContent = `${focused.st.title} — press E or tap the marker`;
      } else if (hintEl.classList.contains('active')) {
        hintEl.classList.remove('active');
        hintEl.classList.remove('off');
        hintEl.textContent = HINT_IDLE;
      }
    }

    renderer.render(scene, camera);
  }

  resize();
  requestAnimationFrame(frame);
  setTimeout(() => document.body.classList.add('ready'), 80);

  window.__visit = {
    player, STATIONS, openCard, closeCard, camera, renderer, scene,
    colliders, R, inside: blocked, escapes: () => escapes,
    focus: () => (focused ? focused.st.id : null),
    open: () => openId
  };
}
