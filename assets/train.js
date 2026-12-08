/* AmpWay · the RB 89 train
   A stylised regional EMU in the spirit of the Stadler FLIRT units that run the RB 89
   (sloped nose, wrap-around windscreen, articulated cars). No operator logo or livery:
   white body, graphite glazing, an AmpWay orange line.
   Built along +x: the leading nose sits at x = 0 and the train trails towards +x.
   Units: centimetres, at roughly half real size so it sits behind the station like a model railway. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const H0 = 16;            // floor of the body above the rail
const BODY_H = 138;       // body height
const WD = 92;            // body width
const CAR_L = 470;        // one car
const GAP = 16;           // bellows between cars
const NOSE = 74;          // length of each nose
export const TRAIN_LEN = NOSE * 2 + CAR_L * 3 + GAP * 2;

function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
// amber dot-matrix destination display
function displayTex(text, w = 1024, h = 128) {
  return tex(w, h, (g) => {
    g.fillStyle = '#0b0b0c'; g.fillRect(0, 0, w, h);
    const off = document.createElement('canvas'); off.width = w; off.height = h; const o = off.getContext('2d');
    o.fillStyle = '#fff'; o.font = `700 ${h * 0.62}px "JetBrains Mono", ui-monospace, monospace`; o.textBaseline = 'middle';
    o.fillText(text, h * 0.3, h * 0.54);
    const px = o.getImageData(0, 0, w, h).data; const step = h / 16;
    for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) {
      const lit = px[(Math.floor(y) * w + Math.floor(x)) * 4] > 90;
      g.fillStyle = lit ? '#ffb02e' : 'rgba(255,176,46,0.07)';
      g.beginPath(); g.arc(x, y, step * 0.36, 0, Math.PI * 2); g.fill();
    }
  });
}

export function buildRail(len = 7000) {
  const g = new THREE.Group();
  const fade = [];
  const mat = (o) => { const m = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0, depthWrite: true, ...o }); fade.push(m); return m; };
  const bed = new THREE.Mesh(new THREE.BoxGeometry(len, 5, 170), mat({ color: 0xcfc8ba, roughness: 1 }));
  bed.position.y = 2.5; g.add(bed);
  const sleeperGeo = new THREE.BoxGeometry(9, 3, 128);
  const n = Math.floor(len / 30);
  const sleepers = new THREE.InstancedMesh(sleeperGeo, mat({ color: 0x8d877c, roughness: 0.9 }), n);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { m4.makeTranslation(-len / 2 + i * 30, 6.5, 0); sleepers.setMatrixAt(i, m4); }
  g.add(sleepers);
  const railMat = mat({ color: 0x9b9a96, roughness: 0.3, metalness: 0.9 });
  [-36, 36].forEach((z) => { const r = new THREE.Mesh(new THREE.BoxGeometry(len, 4, 3), railMat); r.position.set(0, 10, z); g.add(r); });
  // overhead line: masts on the far side, a contact wire above the track
  const mastMat = mat({ color: 0x77736b, roughness: 0.6, metalness: 0.5 });
  for (let x = -len / 2 + 250; x < len / 2; x += 560) {
    const pole = new THREE.Mesh(new THREE.BoxGeometry(5, 236, 5), mastMat); pole.position.set(x, 118, -96); g.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 104), mastMat); arm.position.set(x, 222, -46); g.add(arm);
    const drop = new THREE.Mesh(new THREE.BoxGeometry(1.4, 22, 1.4), mastMat); drop.position.set(x, 210, 4); g.add(drop);
  }
  const wire = new THREE.Mesh(new THREE.BoxGeometry(len, 1.1, 1.1), mat({ color: 0x3a3a3a, roughness: 0.5 }));
  wire.position.set(0, 199, 4); g.add(wire);
  const carrier = new THREE.Mesh(new THREE.BoxGeometry(len, 0.9, 0.9), mat({ color: 0x3a3a3a, roughness: 0.5 }));
  carrier.position.set(0, 220, 4); g.add(carrier);
  g.userData.setOpacity = (a) => fade.forEach((m) => { m.opacity = a; m.depthWrite = a > 0.98; });
  g.userData.setOpacity(0);
  g.visible = false;
  return g;
}

export function buildTrain() {
  const train = new THREE.Group();
  const M = {
    white: new THREE.MeshPhysicalMaterial({ color: 0xf4f2ee, roughness: 0.32, metalness: 0.05, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x15171a, roughness: 0.08, metalness: 0.3, clearcoat: 1, envMapIntensity: 1.6 }),
    skirt: new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: 0.55, metalness: 0.3 }),
    under: new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: 0.8, metalness: 0.2 }),
    signal: new THREE.MeshStandardMaterial({ color: 0xf6c400, emissive: 0xf6c400, emissiveIntensity: 0.25, roughness: 0.35 }), // white-and-yellow, as on the RB 89 units
    door: new THREE.MeshStandardMaterial({ color: 0xd9d6cf, roughness: 0.4, metalness: 0.2 }),
    roof: new THREE.MeshStandardMaterial({ color: 0xbdbab3, roughness: 0.5, metalness: 0.4 }),
    head: new THREE.MeshBasicMaterial({ color: 0xfff6dc, toneMapped: false }),
    tail: new THREE.MeshBasicMaterial({ color: 0xff2a14, toneMapped: false }),
    bellows: new THREE.MeshStandardMaterial({ color: 0x232426, roughness: 0.9 }),
  };
  const add = (geo, mat, x, y, z, parent = train) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };

  // ---- nose: side profile extruded across the width, then the wrap-around windscreen on top
  const noseShape = new THREE.Shape();
  noseShape.moveTo(NOSE, H0); noseShape.lineTo(10, H0);
  noseShape.quadraticCurveTo(0, H0, 0, H0 + 18);
  noseShape.lineTo(1.5, H0 + 44);
  noseShape.quadraticCurveTo(3, H0 + 52, 7, H0 + 56);
  noseShape.quadraticCurveTo(30, H0 + 118, 58, H0 + BODY_H - 4);
  noseShape.quadraticCurveTo(64, H0 + BODY_H, NOSE, H0 + BODY_H);
  noseShape.lineTo(NOSE, H0);
  const noseGeo = new THREE.ExtrudeGeometry(noseShape, { depth: WD - 16, bevelEnabled: true, bevelThickness: 8, bevelSize: 6, bevelSegments: 6, curveSegments: 18 });
  noseGeo.translate(0, 0, -(WD - 16) / 2);
  const winShape = new THREE.Shape();
  winShape.moveTo(6.5, H0 + 58);
  winShape.quadraticCurveTo(28, H0 + 114, 52, H0 + BODY_H - 10);
  winShape.lineTo(62, H0 + BODY_H - 13);
  winShape.quadraticCurveTo(46, H0 + 96, 24, H0 + 64);
  winShape.closePath();
  const winGeo = new THREE.ExtrudeGeometry(winShape, { depth: WD - 15, bevelEnabled: true, bevelThickness: 8.6, bevelSize: 6.2, bevelSegments: 6, curveSegments: 18 });
  winGeo.translate(0, 0, -(WD - 15) / 2);
  const skirtShape = new THREE.Shape();
  skirtShape.moveTo(NOSE, H0 - 2); skirtShape.lineTo(8, H0 - 2); skirtShape.quadraticCurveTo(-1, H0, -1, H0 + 16); skirtShape.lineTo(4, H0 + 16); skirtShape.lineTo(NOSE, H0 + 14); skirtShape.closePath();
  const skirtGeo = new THREE.ExtrudeGeometry(skirtShape, { depth: WD - 16, bevelEnabled: true, bevelThickness: 8.4, bevelSize: 6.2, bevelSegments: 4 });
  skirtGeo.translate(0, 0, -(WD - 16) / 2);

  const frontDisplay = displayTex('RB 89  Münster Hbf');
  const sideDisplay = displayTex('RB 89 Münster', 640, 112);

  function nose(x0, flip) {
    const g = new THREE.Group(); g.position.x = x0; if (flip) { g.scale.x = -1; }
    add(noseGeo, M.white, 0, 0, 0, g);
    add(winGeo, M.glass, 0, 0, 0, g);
    add(skirtGeo, M.skirt, 0, 0, 0, g);
    // headlights (front) or tail lights (rear)
    [-30, 30].forEach((z) => {
      const l = add(new THREE.BoxGeometry(2, 4.4, 12), flip ? M.tail : M.head, 0.4, H0 + 34, z, g);
      l.userData.light = true;
    });
    add(new THREE.BoxGeometry(2, 3, 9), flip ? M.tail : M.head, 7.2, H0 + 138 - 22, 0, g).visible = !flip;
    // destination display, leaning back behind the windscreen
    const d = add(new THREE.PlaneGeometry(52, 6.5), new THREE.MeshBasicMaterial({ map: frontDisplay, toneMapped: false }), 0, 0, 0, g);
    d.position.set(45.5, H0 + BODY_H - 21, 0);
    d.lookAt(d.position.x - 0.92, d.position.y + 0.39, 0); d.position.x -= 2.2;
    d.visible = !flip;
    // orange line wraps the nose
    add(new THREE.BoxGeometry(NOSE - 8, 7, WD + 0.4), M.signal, NOSE / 2 + 4, H0 + 22, 0, g);
    train.add(g); return g;
  }

  function car(x0, i) {
    const g = new THREE.Group(); g.position.x = x0 + CAR_L / 2;
    add(new RoundedBoxGeometry(CAR_L, BODY_H, WD, 4, 9), M.white, 0, H0 + BODY_H / 2, 0, g);
    add(new RoundedBoxGeometry(CAR_L - 4, 14, WD + 1, 2, 5), M.skirt, 0, H0 + 6, 0, g);
    // window band, with doors cut through it
    add(new RoundedBoxGeometry(CAR_L - 30, 40, WD + 1.4, 3, 4), M.glass, 0, H0 + 92, 0, g);
    add(new THREE.BoxGeometry(CAR_L - 2, 7, WD + 0.6), M.signal, 0, H0 + 22, 0, g);
    [-CAR_L * 0.27, CAR_L * 0.27].forEach((dx) => {
      const door = new THREE.Group(); door.position.set(dx, 0, 0); g.add(door);
      [1, -1].forEach((s) => {
        add(new RoundedBoxGeometry(46, 104, 2, 2, 1), M.door, 0, H0 + 66, s * (WD / 2 + 0.6), door);
        add(new RoundedBoxGeometry(17, 56, 2.6, 2, 1), M.glass, -11.5, H0 + 80, s * (WD / 2 + 0.6), door);
        add(new RoundedBoxGeometry(17, 56, 2.6, 2, 1), M.glass, 11.5, H0 + 80, s * (WD / 2 + 0.6), door);
        add(new THREE.BoxGeometry(0.8, 100, 2.8), M.skirt, 0, H0 + 66, s * (WD / 2 + 0.6), door);
        add(new RoundedBoxGeometry(46, 104, 1.6, 2, 0.7), M.signal, 0, H0 + 66, s * (WD / 2 + 0.1), door).scale.set(1.08, 1.04, 1);
      });
    });
    // side destination display
    const sd = add(new THREE.PlaneGeometry(34, 6), new THREE.MeshBasicMaterial({ map: sideDisplay, toneMapped: false }), CAR_L * 0.08, H0 + 122, WD / 2 + 0.8, g);
    // roof fairing, and a pantograph on the middle car
    add(new RoundedBoxGeometry(CAR_L * 0.62, 10, WD * 0.7, 2, 4), M.roof, 0, H0 + BODY_H + 4, 0, g);
    if (i === 1) {
      const p = new THREE.Group(); p.position.set(0, H0 + BODY_H + 9, 0); g.add(p);
      add(new THREE.BoxGeometry(26, 3, 30), M.under, 0, 0, 0, p);
      const arm1 = add(new THREE.BoxGeometry(2, 30, 2), M.roof, -6, 13, 0, p); arm1.rotation.z = -0.75;
      const arm2 = add(new THREE.BoxGeometry(2, 30, 2), M.roof, 6, 33, 0, p); arm2.rotation.z = 0.75;
      add(new THREE.BoxGeometry(6, 1.6, 52), M.under, 0, 44, 0, p);
    }
    // bogies under the car joints
    [-CAR_L / 2 + 40, CAR_L / 2 - 40].forEach((bx) => {
      add(new THREE.BoxGeometry(62, 10, WD - 24), M.under, bx, 10, 0, g);
      [-17, 17].forEach((wx) => [-34, 34].forEach((wz) => {
        const w = add(new THREE.CylinderGeometry(9, 9, 4, 20), M.under, bx + wx, 9, wz, g); w.rotation.x = Math.PI / 2;
      }));
    });
    // AmpWay decal by the first door, facing the platform
    if (i === 1) {
      const decal = tex(720, 240, (c, w, h) => {
        c.fillStyle = '#121212'; c.beginPath(); c.roundRect(0, 0, w, h, 26); c.fill();
        c.fillStyle = '#FF4D1A'; c.fillRect(34, 40, 10, h - 80);
        c.fillStyle = '#F8F5EF'; c.font = `800 74px "Schibsted", "Inter Tight", sans-serif`; c.fillText('AmpWay', 70, 112);
        c.fillStyle = '#bdb8ae'; c.font = `500 34px "Inter Tight", sans-serif`; c.fillText('Power bank on board · 20 W', 72, 172);
      });
      add(new THREE.PlaneGeometry(54, 18), new THREE.MeshBasicMaterial({ map: decal, toneMapped: false }), -CAR_L * 0.06, H0 + 66, WD / 2 + 0.9, g);
    }
    train.add(g); return g;
  }

  let x = NOSE;
  nose(0, false);                 // leading nose: x 0..NOSE
  for (let i = 0; i < 3; i++) {
    car(x, i); x += CAR_L;
    if (i < 2) { add(new RoundedBoxGeometry(GAP + 6, BODY_H - 12, WD - 10, 2, 4), M.bellows, x + GAP / 2, H0 + BODY_H / 2, 0); x += GAP; }
  }
  nose(x + NOSE, true);           // trailing nose, mirrored
  // soft contact shadow under the whole train
  const sh = tex(512, 64, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(TRAIN_LEN + 40, 150), new THREE.MeshBasicMaterial({ map: sh, transparent: true, depthWrite: false, opacity: 0.5 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.set(TRAIN_LEN / 2, 5.6, 0); train.add(shadow);

  // headlight glow sprites (additive), shown only at the front
  const glowTex = tex(128, 128, (c, w) => {
    const gr = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,246,220,1)'); gr.addColorStop(0.25, 'rgba(255,236,200,0.45)'); gr.addColorStop(1, 'rgba(255,236,200,0)');
    c.fillStyle = gr; c.fillRect(0, 0, w, w);
  });
  const glows = [-30, 30].map((z) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.85 }));
    s.scale.set(34, 34, 1); s.position.set(-2, H0 + 34, z); train.add(s); return s;
  });
  train.userData.glows = glows;
  train.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  train.visible = false;
  return train;
}
