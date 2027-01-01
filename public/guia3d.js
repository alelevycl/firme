// Guía 3D para la foto de progreso: postura, teléfono apoyado a la altura del ombligo y a 2 metros.
// Usa three.js desde jsDelivr (se carga solo al abrir la guía).
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.182.0/build/three.module.min.js';

export async function mountGuide(host, opts = {}) {
  const T = await import(THREE_URL);
  const W = () => host.clientWidth, H = () => host.clientHeight;
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(W(), H());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  host.appendChild(renderer.domElement);

  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(38, W() / H(), 0.1, 50);

  // Luces suaves
  scene.add(new T.HemisphereLight(0xdfe6f0, 0x1a1d22, 1.1));
  const key = new T.DirectionalLight(0xffffff, 2.2);
  key.position.set(2.5, 4.5, 3.5); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -3; key.shadow.camera.right = 3; key.shadow.camera.top = 3; key.shadow.camera.bottom = -3; key.shadow.radius = 4;
  scene.add(key);
  const rim = new T.DirectionalLight(0xff8a50, 0.8); rim.position.set(-3, 2.5, -2.5); scene.add(rim);

  // Piso
  const floor = new T.Mesh(new T.CircleGeometry(4.2, 64), new T.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const grid = new T.GridHelper(8, 16, 0x2c3038, 0x2c3038); grid.position.y = 0.002; scene.add(grid);

  // Figura: maniquí de pie, brazos un poco separados, pies al ancho de caderas
  const skin = new T.MeshStandardMaterial({ color: 0xb9bec6, roughness: 0.55, metalness: 0.05 });
  const short = new T.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.8 });
  const body = new T.Group(); scene.add(body);
  const part = (geo, mat, x, y, z, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.scale.set(sx, sy, sz); m.castShadow = true; body.add(m); return m; };
  const cap = (r, l) => new T.CapsuleGeometry(r, l, 8, 20);
  // Miembro entre dos puntos
  const limb = (a, b, r, mat = skin) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), m = new T.Mesh(cap(r, Math.max(0.01, d.length() - r * 2 + r * 0.6)), mat);
    m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); m.castShadow = true; body.add(m); return m; };
  part(new T.SphereGeometry(0.105, 32, 24), skin, 0, 1.63, 0, 0, 0, 0.92, 1.08, 1);       // cabeza
  part(cap(0.05, 0.06), skin, 0, 1.5, 0);                                                 // cuello
  part(cap(0.15, 0.26), skin, 0, 1.27, 0, 0, 0, 1.32, 1, 0.72);                           // tórax
  part(cap(0.14, 0.08), skin, 0, 1.03, 0.005, 0, 0, 1.18, 1, 0.78);                       // abdomen
  part(cap(0.15, 0.06), short, 0, 0.9, 0, 0, 0, 1.22, 1, 0.8);                            // cadera con short
  part(new T.SphereGeometry(0.06, 20, 16), skin, -0.215, 1.41, 0);                         // hombros
  part(new T.SphereGeometry(0.06, 20, 16), skin, 0.215, 1.41, 0);
  for (const s of [-1, 1]) {
    limb([s * 0.225, 1.39, 0], [s * 0.3, 1.13, 0.0], 0.047);                              // brazo, un poco separado
    limb([s * 0.3, 1.13, 0.0], [s * 0.35, 0.89, 0.03], 0.04);                             // antebrazo
    part(new T.SphereGeometry(0.045, 16, 12), skin, s * 0.36, 0.84, 0.035, 0, 0, 0.8, 1.2, 0.6); // mano
    limb([s * 0.1, 0.86, 0], [s * 0.12, 0.84, 0], 0.078, short);                          // pierna del short
    limb([s * 0.1, 0.84, 0], [s * 0.115, 0.47, 0.01], 0.068);                             // muslo
    limb([s * 0.115, 0.47, 0.01], [s * 0.12, 0.09, -0.01], 0.052);                         // pierna
    part(new T.BoxGeometry(0.09, 0.06, 0.24), skin, s * 0.12, 0.03, 0.05);                // pie
  }
  // Ombligo, para mostrar la altura del teléfono
  const NAVEL = 1.04;
  part(new T.SphereGeometry(0.012, 10, 8), new T.MeshStandardMaterial({ color: 0xff5a1f, emissive: 0xff5a1f, emissiveIntensity: 0.6 }), 0, NAVEL, 0.11);

  // Teléfono sobre trípode, a 2 m, a la altura del ombligo
  const DIST = 2;
  const rig = new T.Group(); rig.position.set(0, 0, DIST); scene.add(rig);
  const dark = new T.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.6, metalness: 0.4 });
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; const leg = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, NAVEL * 1.02, 8), dark); leg.position.set(Math.sin(a) * 0.14, NAVEL / 2 - 0.04, Math.cos(a) * 0.14); leg.lookAt(0, NAVEL, 0); leg.rotateX(Math.PI / 2); leg.castShadow = true; rig.add(leg); }
  const phone = new T.Mesh(new T.BoxGeometry(0.075, 0.155, 0.009), new T.MeshStandardMaterial({ color: 0x111317, roughness: 0.3, metalness: 0.6 }));
  phone.position.set(0, NAVEL, 0); phone.castShadow = true; rig.add(phone);
  const lens = new T.Mesh(new T.CircleGeometry(0.009, 16), new T.MeshStandardMaterial({ color: 0x000000, emissive: 0xff5a1f, emissiveIntensity: 0.8 }));
  lens.position.set(0.02, NAVEL + 0.055, -0.0051); lens.rotation.y = Math.PI; rig.add(lens);

  // Lo que ve la cámara: una pirámide desde el teléfono hasta un rectángulo que cubre el cuerpo completo
  const apex = [0, NAVEL, DIST - 0.01], base = [[-0.62, 0, 0], [0.62, 0, 0], [0.62, 1.95, 0], [-0.62, 1.95, 0]];
  const pv = []; for (let k = 0; k < 4; k++) pv.push(...apex, ...base[k], ...base[(k + 1) % 4]);
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pv, 3));
  const cone = new T.Mesh(pg, new T.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.06, side: T.DoubleSide, depthWrite: false })); scene.add(cone);
  const edges = []; base.forEach(b => edges.push(new T.Vector3(...apex), new T.Vector3(...b))); base.forEach((b, k) => edges.push(new T.Vector3(...b), new T.Vector3(...base[(k + 1) % 4])));
  const edgeL = new T.LineSegments(new T.BufferGeometry().setFromPoints(edges), new T.LineBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.35 })); scene.add(edgeL);

  // Líneas: distancia en el piso y altura del teléfono
  const dashed = (pts, color = 0xff5a1f) => { const g = new T.BufferGeometry().setFromPoints(pts.map(p => new T.Vector3(...p))); const l = new T.Line(g, new T.LineDashedMaterial({ color, dashSize: 0.06, gapSize: 0.04 })); l.computeLineDistances(); scene.add(l); return l; };
  dashed([[0.42, 0.01, 0.15], [0.42, 0.01, DIST]]);
  dashed([[0.2, 0, DIST], [0.2, NAVEL, DIST]], 0xffffff);
  dashed([[0, NAVEL, 0.12], [0, NAVEL, DIST - 0.02]], 0xffffff);

  // Etiquetas HTML que siguen a los puntos 3D
  const labels = [
    { p: new T.Vector3(0.42, 0.02, DIST / 2 + 0.1), t: '2 metros' },
    { p: new T.Vector3(0.22, NAVEL * 0.55, DIST), t: 'Altura del ombligo' },
    { p: new T.Vector3(0, NAVEL + 0.13, DIST), t: 'Teléfono apoyado, con temporizador' },
  ].map(l => { const d = document.createElement('div'); d.className = 'g3lab'; d.textContent = l.t; host.appendChild(d); return { ...l, d }; });

  // Vista: de frente o de perfil (el cuerpo gira, el teléfono queda fijo)
  let target = 0, auto = true, yaw = 1.25, pitch = 0.3, phoneMode = false, dragging = false, lx = 0, ly = 0;
  const setView = v => { phoneMode = false; rig.visible = true; cone.visible = true; edgeL.visible = true; cam.fov = 38; cam.updateProjectionMatrix(); target = v === 'perfil' ? Math.PI / 2 : 0; };
  setView(opts.view || 'frente');

  const el = renderer.domElement;
  el.style.touchAction = 'none';
  el.addEventListener('pointerdown', e => { if (phoneMode) return; dragging = true; auto = false; lx = e.clientX; ly = e.clientY; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!dragging) return; yaw -= (e.clientX - lx) * 0.008; pitch = Math.max(0.05, Math.min(1.2, pitch + (e.clientY - ly) * 0.005)); lx = e.clientX; ly = e.clientY; });
  el.addEventListener('pointerup', () => { dragging = false; });
  el.addEventListener('pointercancel', () => { dragging = false; });

  const center = new T.Vector3(0, 0.85, DIST / 2), v = new T.Vector3();
  let raf = 0, last = performance.now(), alive = true;
  const frame = now => {
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (auto) yaw += dt * 0.25;
    body.rotation.y += (target - body.rotation.y) * Math.min(1, dt * 6);
    const R = 4.6;
    if (phoneMode) { cam.position.set(0, NAVEL, DIST + 0.35); cam.lookAt(0, 0.92, 0); }
    else { cam.position.set(center.x + Math.sin(yaw) * Math.cos(pitch) * R, center.y + Math.sin(pitch) * R, center.z + Math.cos(yaw) * Math.cos(pitch) * R); cam.lookAt(center); }
    renderer.render(scene, cam);
    const w = W(), h = H();
    for (const l of labels) { v.copy(l.p).project(cam); const vis = v.z < 1 && !phoneMode; l.d.style.transform = `translate(-50%,-50%) translate(${(v.x * 0.5 + 0.5) * w}px,${(-v.y * 0.5 + 0.5) * h}px)`; l.d.style.opacity = vis ? 1 : 0; }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  const onResize = () => { renderer.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); };
  addEventListener('resize', onResize);

  return {
    setView,
    // Para mostrar el ángulo de la foto real: la cámara se pone donde está el teléfono
    phoneView() { phoneMode = true; rig.visible = false; cone.visible = false; edgeL.visible = false; cam.fov = 52; cam.updateProjectionMatrix(); },
    destroy() { alive = false; cancelAnimationFrame(raf); removeEventListener('resize', onResize); renderer.dispose(); host.innerHTML = ''; },
  };
}
