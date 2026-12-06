// CRONOS · gêmeo digital de uma fábrica virtual de cabos de alumínio (dados simulados).
// Fusão → lingotamento contínuo → laminação do vergalhão → trefilação → encordoamento → isolamento XLPE → ensaio e bobina.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { LOCALE, traduzirTags, traduzirCenas } from './textos.js';

const stage = document.getElementById('stage');
const canvas = document.getElementById('c');
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------ renderer, cena, luz
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07080a);
scene.fog = new THREE.Fog(0x07080a, 150, 320);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.34;

const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.5, 700);
scene.add(new THREE.HemisphereLight(0x9fb3c8, 0x0b0b0c, 0.6));
const sol = new THREE.DirectionalLight(0xfff1e0, 2.0);
sol.position.set(-40, 100, 60);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -110, right: 110, top: 60, bottom: -60, near: 10, far: 300 });
sol.shadow.bias = -0.0004;
scene.add(sol);
const contra = new THREE.DirectionalLight(0x6fa8d6, 0.55);
contra.position.set(80, 40, -70);
scene.add(contra);

// ------------------------------------------------------------------ materiais e ajudantes
const M = {
  aco: new THREE.MeshStandardMaterial({ color: 0x8c939c, metalness: 0.72, roughness: 0.36 }),
  aluminio: new THREE.MeshStandardMaterial({ color: 0xc3c8cf, metalness: 0.85, roughness: 0.3 }),
  acoEsc: new THREE.MeshStandardMaterial({ color: 0x3b4048, metalness: 0.6, roughness: 0.5 }),
  maquina: new THREE.MeshStandardMaterial({ color: 0x46525c, metalness: 0.45, roughness: 0.5 }),
  estrutura: new THREE.MeshStandardMaterial({ color: 0x59606a, metalness: 0.55, roughness: 0.55 }),
  piso: new THREE.MeshStandardMaterial({ color: 0x15171a, metalness: 0.1, roughness: 0.95 }),
  base: new THREE.MeshStandardMaterial({ color: 0x202328, metalness: 0.1, roughness: 0.9 }),
  amarelo: new THREE.MeshStandardMaterial({ color: 0xd8ad32, metalness: 0.3, roughness: 0.5 }),
  faixa: new THREE.MeshStandardMaterial({ color: 0xb8932a, emissive: 0x2a2005, roughness: 0.8 }),
  brasa: new THREE.MeshStandardMaterial({ color: 0xff7a2a, emissive: 0xff5a14, emissiveIntensity: 2.4 }),
  metalLiq: new THREE.MeshStandardMaterial({ color: 0xffc27a, emissive: 0xff8a2a, emissiveIntensity: 3.2 }),
  agua: new THREE.MeshStandardMaterial({ color: 0x0e2a3a, emissive: 0x2f8fd6, emissiveIntensity: 0.9, transparent: true, opacity: 0.85 }),
  janela: new THREE.MeshStandardMaterial({ color: 0x0e2a2e, emissive: 0x58c9d6, emissiveIntensity: 1.1 }),
  cabo: new THREE.MeshStandardMaterial({ color: 0x1b1d21, metalness: 0.2, roughness: 0.45 }),
  vinho: new THREE.MeshStandardMaterial({ color: 0x7a1f34, metalness: 0.4, roughness: 0.45 }),
  madeira: new THREE.MeshStandardMaterial({ color: 0x6b4a2e, metalness: 0.05, roughness: 0.85 }),
};

const unidades = {};
function unidade(nome) {
  const g = new THREE.Group();
  g.userData.bordas = new THREE.LineBasicMaterial({ color: 0x9fb3c8, transparent: true, opacity: 0.16 });
  unidades[nome] = g; scene.add(g); return g;
}
function sub(u, x = 0, y = 0, z = 0) {          // subconjunto que gira (roda, gaiola, bobinas)
  const g = new THREE.Group(); g.position.set(x, y, z); g.userData.bordas = u.userData.bordas; u.add(g); return g;
}
function poe(u, geo, mat, x = 0, y = 0, z = 0, opts = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.rz) m.rotation.z = opts.rz;
  if (opts.ry) m.rotation.y = opts.ry;
  m.castShadow = opts.sombra !== false; m.receiveShadow = true;
  u.add(m);
  if (opts.borda !== false) {
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), u.userData.bordas);
    e.position.copy(m.position); e.rotation.copy(m.rotation); u.add(e);
  }
  return m;
}
const cil = (r, h, s = 40, r2 = r) => new THREE.CylinderGeometry(r2, r, h, s);
const cxa = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const giram = [];   // [objeto, eixo, velocidade]

// ------------------------------------------------------------------ galpão
const chao = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), M.piso);
chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; scene.add(chao);
const grade = new THREE.GridHelper(360, 90, 0x2a3036, 0x171b20); grade.position.y = 0.02; scene.add(grade);
{
  const g = unidade('galpao');
  for (let x = -78; x <= 102; x += 12) for (const z of [-24, 24]) {
    poe(g, cxa(0.8, 12, 0.8), M.estrutura, x, 6, z, { borda: false });
  }
  for (const z of [-24, 24]) poe(g, cxa(182, 0.9, 0.9), M.estrutura, 12, 11.6, z, { borda: false });
  for (const z of [-13, 13]) poe(g, cxa(180, 0.03, 0.3), M.faixa, 12, 0.04, z, { borda: false, sombra: false });
}
const ponte = new THREE.Group();   // ponte rolante amarela
{
  ponte.add(new THREE.Mesh(cxa(1.4, 1.4, 47), M.amarelo));
  const trole = new THREE.Mesh(cxa(2.4, 1.2, 2.4), M.amarelo); trole.position.set(0, -0.9, 6); ponte.add(trole);
  const cabo = new THREE.Mesh(cil(0.05, 6), M.acoEsc); cabo.position.set(0, -4.4, 6); ponte.add(cabo);
  ponte.position.set(30, 10.9, 0); ponte.traverse(o => { o.castShadow = true; }); scene.add(ponte);
}

// ------------------------------------------------------------------ 1. fusão e forno de espera
{
  const u = unidade('fusao');
  poe(u, cxa(30, 0.4, 22), M.base, -60, 0.2, -3, { borda: false });
  poe(u, cxa(12, 7, 9), M.acoEsc, -68, 3.9, -9);
  poe(u, cil(0.9, 12, 24, 0.75), M.acoEsc, -71, 13.4, -12);
  poe(u, cxa(4.5, 2.6, 0.12), M.brasa, -68, 2.8, -4.45, { borda: false, sombra: false });
  poe(u, cil(3, 8, 40), M.acoEsc, -57, 3.8, 0, { rz: Math.PI / 2 });
  for (const x of [-60, -54]) poe(u, cxa(1, 2.2, 5), M.estrutura, x, 1.1, 0, { borda: false });
  poe(u, cil(0.5, 0.2, 20), M.brasa, -61.1, 3.8, 0, { rz: Math.PI / 2, borda: false, sombra: false });
  // calha (canal de metal líquido) até a roda
  poe(u, cxa(9.5, 0.7, 1.1), M.estrutura, -48.3, 3.4, 0);
  poe(u, cxa(9.5, 0.12, 0.7), M.metalLiq, -48.3, 3.8, 0, { borda: false, sombra: false });
  // lingotes aguardando carga
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) poe(u, cxa(1.4, 0.45, 0.7), M.aluminio, -74 + i * 1.6, 0.62 + k * 0.47, 3, { borda: false });
}
// ------------------------------------------------------------------ 2. roda de lingotamento
{
  const u = unidade('roda');
  poe(u, cxa(6, 0.4, 7), M.base, -41, 0.2, 0, { borda: false });
  poe(u, cxa(2.2, 8, 1.2), M.maquina, -41, 4, -2.2);
  const r = sub(u, -41, 4.6, 0);
  poe(r, cil(3.8, 0.9, 64), M.aco, 0, 0, 0, { rx: Math.PI / 2 });
  poe(r, new THREE.TorusGeometry(3.85, 0.22, 10, 64), M.brasa, 0, 0, 0, { borda: false, sombra: false });
  for (let k = 0; k < 6; k++) poe(r, cxa(0.25, 6.6, 0.3), M.acoEsc, 0, 0, 0.5, { rz: k * Math.PI / 6, borda: false });
  giram.push([r, 'z', -0.5]);
}
// ------------------------------------------------------------------ 3. laminador contínuo do vergalhão
const gradQuente = [];
{
  const u = unidade('laminador');
  poe(u, cxa(26, 0.4, 7), M.base, -21, 0.2, 0, { borda: false });
  for (let i = 0; i < 13; i++) {
    const x = -32 + i * 1.75;
    poe(u, cxa(1.15, 3 + (i % 2) * 0.4, 2.2), M.maquina, x, 1.6, 0);
    poe(u, cil(0.6, 1.8, 20), M.acoEsc, x, 1.5, -2.3, { rx: Math.PI / 2 });
    poe(u, cxa(1.6, 1.1, 1.6), M.estrutura, x, 0.75, -3.8, { borda: false });
  }
  // vergalhão saindo quente da roda e esfriando ao longo do laminador
  const n = 18, x0 = -37.2, x1 = -6.5;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), w = (x1 - x0) / n;
    const m = new THREE.MeshStandardMaterial({ color: 0x9aa1aa, metalness: 0.6, roughness: 0.4, emissive: 0xff5a14, emissiveIntensity: 2.6 * Math.pow(1 - t, 1.6) });
    poe(u, cxa(w + 0.02, 0.32, 0.32), m, x0 + w * (i + 0.5), 1.25, 0, { borda: false, sombra: false });
    gradQuente.push(m);
  }
  poe(u, cil(0.45, 4, 20), M.agua, -8.5, 1.25, 0, { rz: Math.PI / 2, borda: false });   // resfriamento do vergalhão
}
// ------------------------------------------------------------------ 4. bobinadeira do vergalhão 9,5 mm
{
  const u = unidade('bobinadeira');
  poe(u, cxa(14, 0.4, 14), M.base, 0, 0.2, 3, { borda: false });
  poe(u, cil(1.7, 3, 32), M.maquina, -3, 1.9, 0);
  const esp = sub(u, -3, 0, 0);
  for (let k = 0; k < 9; k++) poe(esp, new THREE.TorusGeometry(1.35, 0.1, 6, 40), M.aluminio, 0, 3.6 + k * 0.12, 0, { rx: Math.PI / 2, borda: false });
  giram.push([esp, 'y', 3.2]);
  for (const [x, z, n] of [[0.5, 6.5, 3], [4, 6.5, 2], [0.5, 10, 2], [4, 10, 3]])
    for (let k = 0; k < n; k++) poe(u, new THREE.TorusGeometry(1.25, 0.55, 12, 36), M.aluminio, x, 0.95 + k * 1.1, z, { rx: Math.PI / 2 });
}
// ------------------------------------------------------------------ 5. trefila (máquina de trefilação multipasse)
const capstans = [];
{
  const u = unidade('trefila');
  poe(u, cxa(24, 0.4, 9), M.base, 16, 0.2, 0, { borda: false });
  poe(u, new THREE.TorusGeometry(1.25, 0.55, 12, 36), M.aluminio, 6.5, 0.95, 0, { rx: Math.PI / 2 });
  poe(u, cxa(14, 2.6, 3.2), M.maquina, 16, 1.5, 0);
  poe(u, cxa(14.2, 0.15, 3.4), M.estrutura, 16, 2.85, 0, { borda: false });
  for (let i = 0; i < 9; i++) {
    const c = sub(u, 10 + i * 1.5, 3.1, 0);
    poe(c, cil(0.62 - i * 0.02, 0.38, 28), M.aco, 0, 0, 0);
    poe(c, cxa(1.1, 0.06, 0.12), M.acoEsc, 0, 0.21, 0, { borda: false, sombra: false });
    capstans.push(c); giram.push([c, 'y', 2.5 + i * 0.6]);
  }
  poe(u, cxa(1.4, 4.2, 2.2), M.maquina, 24.6, 2.1, -2.4);
  const bob = sub(u, 24.6, 2.4, 0);
  for (const z of [-0.95, 0.95]) poe(bob, cil(1.7, 0.12, 40), M.aco, 0, 0, z, { rx: Math.PI / 2 });
  poe(bob, cil(0.85, 1.8, 32), M.aluminio, 0, 0, 0, { rx: Math.PI / 2 });
  giram.push([bob, 'z', -2.2]);
}
// ------------------------------------------------------------------ 6. encordoadeira rígida
{
  const u = unidade('encord');
  poe(u, cxa(22, 0.4, 8), M.base, 39, 0.2, 0, { borda: false });
  poe(u, cxa(16, 1, 3), M.estrutura, 38, 0.9, 0, { borda: false });
  for (const x of [30.2, 45.8]) poe(u, cxa(1, 3.4, 3), M.maquina, x, 1.9, 0);
  const g = sub(u, 38, 2.6, 0);
  for (const dx of [-7, -2.4, 2.4, 7]) poe(g, cil(2.1, 0.18, 48), M.aco, dx, 0, 0, { rz: Math.PI / 2 });
  for (const dx of [-4.7, 0, 4.7]) for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2;
    poe(g, cil(0.42, 2.6, 18), M.aluminio, dx, Math.cos(a) * 1.35, Math.sin(a) * 1.35, { rz: Math.PI / 2, borda: false });
  }
  poe(g, cil(0.18, 14.4, 12), M.acoEsc, 0, 0, 0, { rz: Math.PI / 2, borda: false });
  giram.push([g, 'x', 1.6]);
  poe(u, cxa(1.2, 5.6, 2.2), M.maquina, 49.5, 2.8, -2.2);
  const cap = sub(u, 49.5, 4.2, 0);
  poe(cap, cil(2.3, 0.35, 48), M.aco, 0, 0, 0, { rx: Math.PI / 2 });
  giram.push([cap, 'z', -1.1]);
}
// ------------------------------------------------------------------ 7. extrusora de isolamento XLPE + raio-X + calha de resfriamento
{
  const u = unidade('extrusao');
  poe(u, cxa(8, 0.4, 16), M.base, 56, 0.2, -4, { borda: false });
  poe(u, cil(0.75, 7, 28), M.acoEsc, 55.5, 2.4, -4, { rx: Math.PI / 2 });
  for (let k = 0; k < 5; k++) poe(u, cil(0.85, 0.5, 28), M.brasa, 55.5, 2.4, -6.8 + k * 1.4, { rx: Math.PI / 2, borda: false, sombra: false }).material = M.estrutura;
  poe(u, cxa(2.8, 2.8, 3.2), M.maquina, 55.5, 1.6, -9.6);
  poe(u, new THREE.ConeGeometry(1.3, 2.2, 24, 1, true), M.aco, 55.5, 4.5, -6.2, { rx: Math.PI });
  poe(u, cxa(1.8, 1.8, 1.8), M.maquina, 55.5, 2.4, 0);
  poe(u, cxa(1.9, 2.6, 1.8), M.vinho, 60, 2.4, 0);
  poe(u, cxa(1.2, 0.35, 0.1), M.janela, 60, 3, 0.92, { borda: false, sombra: false });
  poe(u, cxa(22, 0.9, 1.3), M.estrutura, 73, 1.4, 0);
  poe(u, cxa(22, 0.1, 1), M.agua, 73, 1.86, 0, { borda: false, sombra: false });
}
// ------------------------------------------------------------------ 8. centelhador e bobina final
const faisca = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.6, 4), toneMapped: false });
{
  const u = unidade('final');
  poe(u, cxa(22, 0.4, 22), M.base, 93, 0.2, -1.5, { borda: false });
  poe(u, cxa(2.2, 2.4, 1.8), M.maquina, 86, 2.2, 0);
  poe(u, cxa(1.6, 0.4, 0.1), faisca, 86, 2.4, 0.92, { borda: false, sombra: false });
  for (const z of [-2.2, 2.2]) poe(u, cxa(1, 6, 0.8), M.estrutura, 94, 3, z);
  const r = sub(u, 94, 4, 0);
  for (const z of [-1.4, 1.4]) poe(r, cil(3.4, 0.25, 48), M.madeira, 0, 0, z, { rx: Math.PI / 2 });
  poe(r, cil(2.2, 2.6, 40), M.cabo, 0, 0, 0, { rx: Math.PI / 2 });
  giram.push([r, 'z', -0.9]);
  for (const [x, z] of [[88, -10], [95, -10], [102, -10]]) {
    for (const dz of [-1.4, 1.4]) poe(u, cil(3, 0.25, 40), M.madeira, x, 3.1, z + dz, { rx: Math.PI / 2 });
    poe(u, cil(2.4, 2.6, 36), M.cabo, x, 3.1, z, { rx: Math.PI / 2 });
  }
}

// ------------------------------------------------------------------ fluxos (metal líquido, fio, cabo)
const linhas = [];
function linha(pontos, r, mat, cor, vel = 6, passo = 6, rPonto = 1.2) {
  const path = new THREE.CurvePath();
  for (let i = 0; i < pontos.length - 1; i++) path.add(new THREE.LineCurve3(V(...pontos[i]), V(...pontos[i + 1])));
  if (mat) { const m = new THREE.Mesh(new THREE.TubeGeometry(path, pontos.length * 24, r, 8, false), mat); m.castShadow = true; scene.add(m); }
  const L = path.getLength(), n = Math.max(2, Math.round(L / passo));
  const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(r * rPonto, 10, 8), new THREE.MeshBasicMaterial({ color: cor, toneMapped: false }), n);
  scene.add(inst); linhas.push({ path, L, n, inst, vel });
}
const LIQ = new THREE.Color(3.4, 1.7, 0.6), FIO = new THREE.Color(1.5, 1.7, 1.9), CAB = new THREE.Color(0.25, 1.35, 1.25);
linha([[-53, 3.9, 0], [-43.6, 3.9, 0]], 0.14, null, LIQ, 2.2, 1.6, 1.6);                                            // calha
linha([[6.5, 1.5, 0], [9.4, 3.3, 0], [23.5, 3.3, 0], [24.6, 4.1, 0]], 0.06, M.aluminio, FIO, 9, 2.2, 2.2);           // fio na trefila
linha([[29.7, 2.6, 0], [47, 2.6, 0], [49.5, 6.5, 0], [52, 2.4, 0], [84.9, 2.4, 0], [94, 6.2, 0]], 0.26, M.cabo, CAB, 4.5, 5);   // cabo

// ------------------------------------------------------------------ tags (faceplates)
const TAGS = {
  'TI-101': { d: 'Temperatura do banho · forno de espera', un: '°C', v: 742, a: 0.8, dec: 0, p: V(-57, 6.8, 0), o: [40, -100], st: 'warn' },
  'AI-102': { d: 'Hidrogênio dissolvido', un: 'ml/100g', v: 0.11, a: 0.004, dec: 2, p: V(-50, 3.9, 0), o: [40, -10] },
  'FI-103': { d: 'Gás natural · forno de fusão', un: 'Nm³/h', v: 412, a: 3, dec: 0, p: V(-71, 19, -12), o: [-205, -30] },
  'SI-201': { d: 'Velocidade da roda de lingotamento', un: 'rpm', v: 2.15, a: 0.01, dec: 2, p: V(-41, 8.6, 0), o: [-70, -130] },
  'FI-203': { d: 'Água de refrigeração da roda', un: 'm³/h', v: 186, a: 3.5, dec: 0, p: V(-41, 1.2, 1.2), o: [-215, 30], st: 'warn' },
  'TI-202': { d: 'Temperatura entrada do laminador', un: '°C', v: 505, a: 9, dec: 0, p: V(-32, 1.4, 0), o: [-60, 60], st: 'warn' },
  'TI-301': { d: 'Temperatura do vergalhão na saída', un: '°C', v: 286, a: 1.5, dec: 0, p: V(-10.5, 1.4, 0), o: [30, -110] },
  'WI-401': { d: 'Produção de vergalhão 9,5 mm', un: 't/h', v: 11.8, a: 0.06, dec: 1, p: V(-3, 4.4, 0), o: [40, -60] },
  'SI-501': { d: 'Velocidade de saída da trefila', un: 'm/s', v: 22.5, a: 0.15, dec: 1, p: V(24.6, 4.3, 0), o: [40, -110] },
  'XI-502': { d: 'Diâmetro do fio · medidor laser', un: 'mm', v: 3.072, a: 0.002, dec: 3, p: V(23.5, 3.3, 0), o: [50, 10] },
  'YI-503': { d: 'Vida útil da fieira · passe 9', un: '%', v: 84, a: 0.05, dec: 0, p: V(22, 3.3, 0), o: [-40, -140], st: 'warn', nivel: true },
  'WT-504': { d: 'Tração no passe 9', un: 'kN', v: 1.86, a: 0.02, dec: 2, p: V(22, 3.1, 0), o: [-230, -60], st: 'alm', sobe: 0.02 },
  'TI-505': { d: 'Temperatura da emulsão', un: '°C', v: 41.6, a: 0.2, dec: 1, p: V(14, 0.6, 1.6), o: [-210, 40] },
  'TI-701': { d: 'Temperatura da massa XLPE', un: '°C', v: 128, a: 0.5, dec: 0, p: V(55.5, 2.4, -5), o: [-215, -70] },
  'PI-702': { d: 'Pressão no cabeçote', un: 'bar', v: 312, a: 2, dec: 0, p: V(55.5, 3.3, 0), o: [-220, 20] },
  'XI-703': { d: 'Espessura da isolação · raio-X', un: 'mm', v: 1.62, a: 0.006, dec: 2, p: V(60, 3.8, 0), o: [-20, -140], st: 'warn' },
  'EI-704': { d: 'Excentricidade da isolação', un: '%', v: 6.1, a: 0.15, dec: 1, p: V(60, 1.2, 0.9), o: [50, 30], st: 'warn' },
  'QI-801': { d: 'Falhas no centelhador · 18 km', un: 'falhas', v: 2, a: 0, dec: 0, p: V(86, 3.5, 0), o: [-215, -100], st: 'alm' },
  'LI-802': { d: 'Metragem da bobina · 2.000 m', un: '%', v: 82, a: 0.05, dec: 0, p: V(94, 7.6, 0), o: [40, -80], nivel: true, sobe: 0.6 },
  'SI-803': { d: 'Velocidade da linha de isolamento', un: 'm/min', v: 120, a: 0.6, dec: 0, p: V(78, 2.4, 0), o: [-120, 50] },
};
const COR = { ok: '#6fd6cb', warn: '#e3a64b', alm: '#c23a5a' };
const fpsEl = document.getElementById('fps'), svgL = document.getElementById('leaders');
traduzirTags('cabos', TAGS);
const nf = (v, d) => v.toLocaleString(LOCALE, { minimumFractionDigits: d, maximumFractionDigits: d });
for (const [tag, t] of Object.entries(TAGS)) {
  t.st = t.st || 'ok'; t.hist = Array.from({ length: 60 }, () => t.v + (Math.random() - 0.5) * t.a); t.fase = Math.random() * 6;
  const el = document.createElement('div');
  el.className = 'fp'; el.style.setProperty('--c', COR[t.st]);
  el.innerHTML = `<div class="t">${tag}<i></i></div><div class="d">${t.d}</div><div class="v"><span></span><small>${t.un}</small></div>${t.nivel ? '<div class="bar"><b></b></div>' : '<svg viewBox="0 0 60 20" preserveAspectRatio="none"><polyline fill="none" stroke-width="1.3"/></svg>'}`;
  fpsEl.appendChild(el);
  t.el = el; t.vEl = el.querySelector('.v span'); t.pl = el.querySelector('polyline'); t.bar = el.querySelector('.bar b');
  t.vEl.textContent = nf(t.v, t.dec); if (t.bar) t.bar.style.width = `${t.v}%`;
  if (t.pl) t.pl.setAttribute('stroke', COR[t.st]);
  const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  const ci = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  ln.setAttribute('stroke', COR[t.st]); ci.setAttribute('stroke', COR[t.st]); ci.setAttribute('r', 3.2);
  svgL.append(ln, ci); t.ln = ln; t.ci = ci;
}

// ------------------------------------------------------------------ roteiro: camadas do CRONOS
const CENAS = [
  { n: 'Visão geral', alvo: V(14, 0, 4), r: 150, h: 78, foco: [], tags: ['TI-101', 'WI-401', 'SI-501', 'XI-703'],
    txt: 'Projeção de fim de turno: 118,6 t contra meta de 124 t, faltando 2 h 40 min. O CRONOS cruzou os dados das cinco etapas e encontrou três ações que recuperam 4,9 t antes do fechamento do turno.' },
  { n: 'Fusão', alvo: V(-60, 4, -3), r: 44, h: 18, foco: ['fusao'], tags: ['TI-101', 'AI-102', 'FI-103'],
    txt: 'O banho está 22 °C acima do necessário para a roda. Baixar o setpoint para 720 °C reduz o gás em cerca de 1,2% por tonelada, sem risco de solidificação na calha. Hidrogênio dissolvido dentro do limite.' },
  { n: 'Lingotamento e laminação', alvo: V(-24, 2, 0), r: 42, h: 15, foco: ['roda', 'laminador', 'bobinadeira'], tags: ['SI-201', 'FI-203', 'TI-202', 'TI-301', 'WI-401'],
    txt: 'A temperatura de entrada do laminador oscila ±12 °C e acompanha a vazão de água da roda. Estabilizar o anel de refrigeração 3 reduz os defeitos de superfície do vergalhão e libera +0,4 t/h: 1,1 t até o fim do turno.' },
  { n: 'Trefilação', alvo: V(17, 2, 0), r: 27, h: 10, foco: ['trefila'], tags: ['SI-501', 'XI-502', 'YI-503', 'WT-504', 'TI-505'],
    txt: 'Fieira do passe 9 com 84% da vida útil e tração subindo 7% na última hora. Chance de ruptura do fio nas próximas 2 h: 38%. Trocar a fieira na próxima troca de bobina (6 min) evita uma parada de cerca de 35 min: +2,1 t no turno.' },
  { n: 'Isolamento XLPE', alvo: V(62, 2, -1), r: 32, h: 12, foco: ['extrusao', 'encord'], tags: ['TI-701', 'PI-702', 'XI-703', 'EI-704'],
    txt: 'O raio-X mostra isolação 0,12 mm acima do alvo e excentricidade de 6%. Centralizar a matriz e trabalhar no alvo economiza 3,8% de composto XLPE, cerca de 410 kg até o fim do turno, sem sair da norma.' },
  { n: 'Qualidade e expedição', alvo: V(91, 3, 0), r: 34, h: 12, foco: ['final'], tags: ['QI-801', 'LI-802', 'SI-803'],
    txt: 'O centelhador registrou 2 falhas em 18 km, as duas logo após a emenda do lote 2241. Segregar 600 m e liberar o restante evita retrabalho de 17,4 km (1,7 t) e garante a expedição de amanhã.' },
];
const DUR = 9;
traduzirCenas('cabos', CENAS);
const nav = document.getElementById('nav');
CENAS.forEach((c, i) => { const b = document.createElement('button'); b.innerHTML = `${c.n}<u></u>`; b.onclick = () => irPara(i, true); nav.appendChild(b); c.btn = b; });
const itEl = document.getElementById('it'), ihEl = document.getElementById('ih'), itags = document.getElementById('itags');
let cena = -1, tCena = 0, digitado = 0, pausaAte = 0;
function irPara(i, manual) {
  cena = i; tCena = 0; digitado = 0;
  CENAS.forEach((c, k) => c.btn.classList.toggle('on', k === i));
  ihEl.textContent = CENAS[i].n; itags.innerHTML = CENAS[i].tags.map(t => `<i>${t}</i>`).join('');
  for (const [tag, t] of Object.entries(TAGS)) t.el.classList.toggle('on', CENAS[i].tags.includes(tag));
  const foco = CENAS[i].foco;
  for (const [nome, u] of Object.entries(unidades)) {
    const f = foco.includes(nome);
    u.userData.bordas.color.set(f ? 0x8fe9ff : 0x9fb3c8);
    u.userData.bordas.opacity = nome === 'galpao' ? 0 : f ? 0.8 : (foco.length ? 0.07 : 0.16);
  }
  if (manual) pausaAte = performance.now() + 4000;
}

// ------------------------------------------------------------------ câmera e navegação por arraste
const cam = { alvo: V(14, 0, 4), r: 150, h: 78, ang: 1.1 };
let arrastando = false, x0 = 0;
stage.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; arrastando = true; x0 = e.clientX; stage.setPointerCapture(e.pointerId); });
stage.addEventListener('pointermove', e => { if (!arrastando) return; cam.ang -= (e.clientX - x0) * 0.006; x0 = e.clientX; pausaAte = performance.now() + 3000; });
stage.addEventListener('pointerup', () => { arrastando = false; });

// ------------------------------------------------------------------ pós-processamento (brilho)
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(16, 9), 0.55, 0.5, 0.9));
composer.addPass(new OutputPass());
function tamanho() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  svgL.setAttribute('viewBox', `0 0 ${w} ${h}`);
}
new ResizeObserver(tamanho).observe(stage); tamanho();

// ------------------------------------------------------------------ KPIs do turno
let fimTurno = 2 * 3600 + 40 * 60;   // segundos para o fechamento do turno (simulado)
const hms = s => `${Math.floor(s / 3600)}:${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const KP = [['k2', 118.6, 0.08, 1, 't'], ['k3', 81.4, 0.1, 1, '%'], ['k4', 412, 1.5, 0, 'kWh/t']];

// ------------------------------------------------------------------ laço
const relogio = new THREE.Clock();
const tmp = new THREE.Vector3(), mat4 = new THREE.Matrix4();
let acum = 0, visivel = true;
new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }).observe(stage);
// ?cena=N abre direto numa camada; ?fixo=1 congela o roteiro; r, h, ang fixam a câmera (revisão)
const qs = new URLSearchParams(location.search);
irPara(Math.min(CENAS.length - 1, +qs.get('cena') || 0));
if (qs.get('fixo')) pausaAte = Infinity;
for (const k of ['r', 'h']) if (qs.get(k)) CENAS[cena][k] = +qs.get(k);
if (qs.get('ang')) cam.ang = +qs.get('ang');
if (qs.get('cena')) { const c0 = CENAS[cena]; cam.alvo.copy(c0.alvo); cam.r = c0.r; cam.h = c0.h; }

function quadro() {
  requestAnimationFrame(quadro);
  const dt = Math.min(relogio.getDelta(), 0.05);
  if (!visivel) return;
  const t = relogio.elapsedTime;

  if (performance.now() > pausaAte) tCena += dt;
  if (tCena > DUR) irPara((cena + 1) % CENAS.length);
  CENAS[cena].btn.style.setProperty('--p', `${Math.min(100, tCena / DUR * 100)}%`);

  const c = CENAS[cena], k = 1 - Math.exp(-dt * 1.6);
  if (!arrastando && !qs.get('ang')) cam.ang += dt * 0.07;
  cam.alvo.lerp(c.alvo, k); cam.r += (c.r - cam.r) * k; cam.h += (c.h - cam.h) * k;
  camera.position.set(cam.alvo.x + Math.cos(cam.ang) * cam.r, cam.alvo.y + cam.h, cam.alvo.z + Math.sin(cam.ang) * cam.r);
  camera.lookAt(cam.alvo);
  // estrutura do galpão e ponte rolante só na visão aberta, para não tapar os close-ups
  const verGalpao = cam.r > 90; unidades.galpao.visible = verGalpao; ponte.visible = verGalpao;

  for (const l of linhas) {
    for (let i = 0; i < l.n; i++) {
      l.path.getPointAt(((i / l.n) + (t * l.vel / l.L)) % 1, tmp);
      mat4.makeTranslation(tmp.x, tmp.y, tmp.z); l.inst.setMatrixAt(i, mat4);
    }
    l.inst.instanceMatrix.needsUpdate = true;
  }
  for (const [o, eixo, v] of giram) o.rotation[eixo] += dt * v;
  ponte.position.x = 30 + Math.sin(t * 0.12) * 26; ponte.position.y = 10.9;
  faisca.color.setRGB(...(Math.random() > 0.82 ? [5, 5.5, 8] : [1.4, 1.7, 2.6]));

  acum += dt;
  if (acum > 0.25) {
    acum = 0;
    for (const t2 of Object.values(TAGS)) {
      if (t2.sobe) { t2.v += t2.sobe * Math.max(t2.a, 0.01); if (t2.nivel && t2.v > 99) t2.v = 4; }
      const val = t2.v + Math.sin(t * 0.7 + t2.fase) * t2.a * 0.6 + (Math.random() - 0.5) * t2.a * 0.8;
      t2.hist.push(val); t2.hist.shift();
      t2.vEl.textContent = nf(val, t2.dec);
      if (t2.bar) t2.bar.style.width = `${Math.max(0, Math.min(100, val))}%`;
      else if (t2.el.classList.contains('on')) {
        const mn = Math.min(...t2.hist), mx = Math.max(...t2.hist), sp = mx - mn || 1;
        t2.pl.setAttribute('points', t2.hist.map((h, i) => `${i},${(18 - (h - mn) / sp * 16).toFixed(1)}`).join(' '));
      }
    }
    for (const [id, base, a, d, un] of KP) document.getElementById(id).innerHTML = `${nf(base + (Math.random() - 0.5) * a, d)}<small>${un}</small>`;
  }
  fimTurno = Math.max(0, fimTurno - dt);
  document.getElementById('k1').textContent = hms(fimTurno);

  if (digitado < c.txt.length) { digitado = Math.min(c.txt.length, digitado + dt * 70); itEl.textContent = c.txt.slice(0, Math.floor(digitado)); }

  const w = stage.clientWidth, h = stage.clientHeight, esc = Math.min(1.25, w / 1200);
  for (const t2 of Object.values(TAGS)) {
    if (!t2.el.classList.contains('on')) { t2.ln.style.opacity = 0; t2.ci.style.opacity = 0; continue; }
    tmp.copy(t2.p).project(camera);
    const ax = (tmp.x + 1) / 2 * w, ay = (1 - tmp.y) / 2 * h, atras = tmp.z > 1;
    const fw = t2.el.offsetWidth, fh = t2.el.offsetHeight;
    let fx = ax + t2.o[0] * esc, fy = ay + t2.o[1] * esc;
    fx = Math.max(8, Math.min(w - fw - 8, fx)); fy = Math.max(8, Math.min(h - fh - 60, fy));
    t2.el.style.transform = `translate(${fx.toFixed(1)}px,${fy.toFixed(1)}px)`;
    t2.el.style.visibility = atras ? 'hidden' : 'visible';
    const lx = fx + (ax > fx + fw / 2 ? fw : 0), ly = fy + fh / 2;
    t2.ln.setAttribute('x1', lx); t2.ln.setAttribute('y1', ly); t2.ln.setAttribute('x2', ax); t2.ln.setAttribute('y2', ay);
    t2.ci.setAttribute('cx', ax); t2.ci.setAttribute('cy', ay);
    const op = atras ? 0 : 0.8; t2.ln.style.opacity = op; t2.ci.style.opacity = op;
  }
  composer.render();
}
quadro();
