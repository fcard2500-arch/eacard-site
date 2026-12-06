// CRONOS · gêmeo digital de uma refinaria virtual (dados simulados).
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
scene.fog = new THREE.Fog(0x07080a, 120, 260);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.32;

const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.5, 600);

scene.add(new THREE.HemisphereLight(0x9fb3c8, 0x0b0b0c, 0.55));
const sol = new THREE.DirectionalLight(0xfff1e0, 2.1);
sol.position.set(-60, 90, 40);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -95, right: 95, top: 95, bottom: -95, near: 10, far: 260 });
sol.shadow.bias = -0.0004;
scene.add(sol);
const contra = new THREE.DirectionalLight(0x6fa8d6, 0.6);
contra.position.set(70, 40, -60);
scene.add(contra);

// ------------------------------------------------------------------ materiais e ajudantes
const M = {
  aco: new THREE.MeshStandardMaterial({ color: 0x8c939c, metalness: 0.72, roughness: 0.36 }),
  acoEsc: new THREE.MeshStandardMaterial({ color: 0x3b4048, metalness: 0.6, roughness: 0.5 }),
  tanque: new THREE.MeshStandardMaterial({ color: 0x9a9fa7, metalness: 0.45, roughness: 0.48 }),
  estrutura: new THREE.MeshStandardMaterial({ color: 0x59606a, metalness: 0.55, roughness: 0.55 }),
  piso: new THREE.MeshStandardMaterial({ color: 0x15171a, metalness: 0.1, roughness: 0.95 }),
  base: new THREE.MeshStandardMaterial({ color: 0x202328, metalness: 0.1, roughness: 0.9 }),
  tubo: new THREE.MeshStandardMaterial({ color: 0x737b86, metalness: 0.7, roughness: 0.4 }),
  quente: new THREE.MeshStandardMaterial({ color: 0x5a4a44, metalness: 0.5, roughness: 0.5 }),
  brasa: new THREE.MeshStandardMaterial({ color: 0xff7a2a, emissive: 0xff5a14, emissiveIntensity: 2.2 }),
  janela: new THREE.MeshStandardMaterial({ color: 0x0e2a2e, emissive: 0x58c9d6, emissiveIntensity: 1.1 }),
  vinho: new THREE.MeshStandardMaterial({ color: 0x7a1f34, metalness: 0.4, roughness: 0.45 }),
  branco: new THREE.MeshStandardMaterial({ color: 0xd9dbde, metalness: 0.15, roughness: 0.55 }),
  tetoT: new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 0.2, roughness: 0.6 }),
  amarelo: new THREE.MeshStandardMaterial({ color: 0xd8ad32, metalness: 0.3, roughness: 0.5 }),
  grade: new THREE.MeshStandardMaterial({ color: 0x8a8f96, metalness: 0.5, roughness: 0.55 }),
  preto: new THREE.MeshStandardMaterial({ color: 0x141518, metalness: 0.2, roughness: 0.7 }),
  espuma: new THREE.MeshStandardMaterial({ color: 0xb3263c, metalness: 0.3, roughness: 0.5 }),
};

const unidades = {};
function unidade(nome) {
  const g = new THREE.Group();
  g.userData.bordas = new THREE.LineBasicMaterial({ color: 0x9fb3c8, transparent: true, opacity: 0.16 });
  unidades[nome] = g;
  scene.add(g);
  return g;
}
function poe(u, geo, mat, x = 0, y = 0, z = 0, opts = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.rz) m.rotation.z = opts.rz;
  if (opts.ry) m.rotation.y = opts.ry;
  m.castShadow = opts.sombra !== false;
  m.receiveShadow = true;
  u.add(m);
  if (opts.borda !== false) {
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), u.userData.bordas);
    e.position.copy(m.position); e.rotation.copy(m.rotation);
    u.add(e);
  }
  return m;
}
const cil = (r, h, s = 40, r2 = r) => new THREE.CylinderGeometry(r2, r, h, s);
const cxa = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// ------------------------------------------------------------------ chão
const chao = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), M.piso);
chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; scene.add(chao);
const grade = new THREE.GridHelper(300, 75, 0x2a3036, 0x171b20);
grade.position.y = 0.02; scene.add(grade);

// ------------------------------------------------------------------ equipamentos
// Forno F-101
{
  const u = unidade('forno');
  poe(u, cxa(16, 0.4, 11), M.base, -24, 0.2, -6, { borda: false });
  poe(u, cxa(12, 9, 7), M.acoEsc, -24, 4.9, -6);
  poe(u, cxa(8, 4, 5), M.estrutura, -24, 11.4, -6);
  poe(u, cil(0.9, 26, 24, 0.75), M.acoEsc, -24, 26.4, -6);
  for (let i = 0; i < 4; i++) poe(u, cxa(1.4, 0.9, 0.1), M.brasa, -28.2 + i * 2.8, 2.2, -2.45, { borda: false, sombra: false });
  for (let i = 0; i < 3; i++) poe(u, cxa(0.6, 6.5, 0.1), M.brasa, -26.5 + i * 2.5, 5.4, -2.46, { borda: false, sombra: false }).scale.set(1, 1, 1);
}
// Torre de destilação atmosférica T-101
{
  const u = unidade('torre');
  poe(u, cil(3.6, 0.5), M.base, 0, 0.25, 0, { borda: false });
  poe(u, cil(2.5, 3), M.acoEsc, 0, 1.75, 0);
  poe(u, cil(2.2, 34), M.aco, 0, 20.2, 0);
  poe(u, new THREE.SphereGeometry(2.2, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.aco, 0, 37.2, 0);
  for (let y = 8; y <= 36; y += 5) {
    poe(u, new THREE.TorusGeometry(2.75, 0.07, 6, 48), M.estrutura, 0, y, 0, { rx: Math.PI / 2, borda: false });
    poe(u, new THREE.TorusGeometry(2.95, 0.05, 6, 48), M.estrutura, 0, y + 1.1, 0, { rx: Math.PI / 2, borda: false });
    poe(u, new THREE.RingGeometry(2.2, 2.95, 48), M.estrutura, 0, y, 0, { rx: -Math.PI / 2, borda: false });
  }
  poe(u, cxa(0.5, 34, 0.12), M.estrutura, 0, 20, 2.5, { borda: false });
}
// Torre de vácuo T-102
{
  const u = unidade('vacuo');
  poe(u, cil(4, 0.5), M.base, 11, 0.25, -5, { borda: false });
  poe(u, cil(3.2, 12), M.aco, 11, 6.5, -5);
  poe(u, cil(3.2, 3, 40, 2), M.aco, 11, 14, -5);
  poe(u, cil(2, 9), M.aco, 11, 20, -5);
  poe(u, new THREE.SphereGeometry(2, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.aco, 11, 24.5, -5);
  for (let y = 6; y <= 22; y += 6) poe(u, new THREE.TorusGeometry(y < 13 ? 3.7 : 2.5, 0.07, 6, 48), M.estrutura, 11, y, -5, { rx: Math.PI / 2, borda: false });
}
// Trocadores de calor e condensadores
{
  const u = unidade('trocadores');
  poe(u, cxa(12, 0.4, 7), M.base, -8, 0.2, 9, { borda: false });
  for (let n = 0; n < 3; n++) for (let k = 0; k < 2; k++) {
    poe(u, cil(0.95, 8, 28), M.aco, -8, 1.6 + k * 2.3, 7 + n * 2.1, { rz: Math.PI / 2 });
    poe(u, cil(1.05, 0.4, 28), M.acoEsc, -12.1, 1.6 + k * 2.3, 7 + n * 2.1, { rz: Math.PI / 2, borda: false });
  }
}
// Bombas P-101 A/B
{
  const u = unidade('bombas');
  for (const [x, mat] of [[4, M.vinho], [7.5, M.acoEsc]]) {
    poe(u, cxa(2.6, 0.5, 1.2), M.base, x, 0.25, 6, { borda: false });
    poe(u, cil(0.42, 1.2, 24), M.acoEsc, x - 0.6, 0.95, 6, { rz: Math.PI / 2 });
    poe(u, cil(0.48, 1.4, 24), mat, x + 0.65, 0.95, 6, { rz: Math.PI / 2 });
  }
}
// Rack de tubulação
{
  const u = unidade('rack');
  for (let x = -34; x <= 46; x += 6) {
    poe(u, cxa(0.35, 7.6, 0.35), M.estrutura, x, 3.8, 12.4, { borda: false });
    poe(u, cxa(0.35, 7.6, 0.35), M.estrutura, x, 3.8, 15.6, { borda: false });
    poe(u, cxa(0.3, 0.35, 3.6), M.estrutura, x, 7.1, 14, { borda: false });
    poe(u, cxa(0.3, 0.3, 3.6), M.estrutura, x, 4.4, 14, { borda: false });
  }
  for (let i = 0; i < 5; i++) poe(u, cil(0.22, 80, 12), i === 2 ? M.quente : M.tubo, 6, 7.55, 12.8 + i * 0.6, { rz: Math.PI / 2, borda: false });
  for (let i = 0; i < 3; i++) poe(u, cil(0.18, 80, 12), M.tubo, 6, 4.8, 13.2 + i * 0.8, { rz: Math.PI / 2, borda: false });
}
// Tanque atmosférico de teto fixo em domo: anel preto na base, guarda-corpo amarelo na borda,
// escada helicoidal no costado, passarela radial no teto até a plataforma central e linha de espuma vermelha.
const degraus = [];
class Helice extends THREE.Curve {
  constructor(cx, cz, r, y0, y1, a0, span) { super(); Object.assign(this, { cx, cz, r, y0, y1, a0, span }); }
  getPoint(t, alvo = new THREE.Vector3()) {
    const a = this.a0 + this.span * t;
    return alvo.set(this.cx + Math.cos(a) * this.r, this.y0 + (this.y1 - this.y0) * t, this.cz + Math.sin(a) * this.r);
  }
}
function tubo(u, curva, r, mat, seg = 64) {
  const m = new THREE.Mesh(new THREE.TubeGeometry(curva, seg, r, 6, false), mat); m.castShadow = true; u.add(m); return m;
}
function reta(u, a, b, r, mat) { return tubo(u, new THREE.LineCurve3(a, b), r, mat, 1); }
function tanqueAtm(u, x, z, Rt, H, aEsc) {
  const y0 = 0.25, topo = y0 + H, hr = Rt * 0.17;               // flecha do domo
  const Rs = (Rt * Rt + hr * hr) / (2 * hr), th = Math.asin(Rt / Rs);
  poe(u, cil(Rt + 1.6, 0.25, 64), M.base, x, 0.125, z, { borda: false });
  poe(u, cil(Rt + 0.06, 0.9, 64), M.preto, x, y0 + 0.45, z, { borda: false });
  poe(u, cil(Rt, H - 0.9, 64), M.branco, x, y0 + 0.9 + (H - 0.9) / 2, z);
  poe(u, new THREE.SphereGeometry(Rs, 64, 10, 0, Math.PI * 2, 0, th), M.tetoT, x, topo - (Rs - hr), z, { borda: false });
  // guarda-corpo da borda
  for (const dy of [0.55, 1.1]) poe(u, new THREE.TorusGeometry(Rt - 0.2, 0.045, 5, 72), M.amarelo, x, topo + dy, z, { rx: Math.PI / 2, borda: false, sombra: false });
  const nP = Math.round(Rt * 4.2);
  for (let k = 0; k < nP; k++) {
    const a = k / nP * Math.PI * 2;
    poe(u, cil(0.04, 1.1, 5), M.amarelo, x + Math.cos(a) * (Rt - 0.2), topo + 0.55, z + Math.sin(a) * (Rt - 0.2), { borda: false, sombra: false });
  }
  // escada helicoidal no costado, chegando à borda do teto em aEsc
  const span = 1.15, a0 = aEsc - span, rE = Rt + 0.55;
  const hel = new Helice(x, z, rE, y0 + 0.2, topo, a0, span);
  const nD = Math.round(H / 0.3);
  for (let i = 0; i <= nD; i++) {
    const t = i / nD, p = hel.getPoint(t), a = a0 + span * t;
    const m = new THREE.Matrix4().makeRotationY(-a).setPosition(p.x, p.y, p.z);
    degraus.push(m);
  }
  tubo(u, new Helice(x, z, Rt + 0.08, y0 + 0.2, topo, a0, span), 0.06, M.grade);
  tubo(u, new Helice(x, z, Rt + 1.05, y0 + 0.2, topo, a0, span), 0.06, M.grade);
  tubo(u, new Helice(x, z, Rt + 1.08, y0 + 1.2, topo + 1.1, a0, span), 0.05, M.amarelo);
  tubo(u, new Helice(x, z, Rt + 1.08, y0 + 0.7, topo + 0.6, a0, span), 0.04, M.amarelo);
  for (let i = 0; i <= 6; i++) { const p = new Helice(x, z, Rt + 1.08, y0 + 0.2, topo, a0, span).getPoint(i / 6); reta(u, p, p.clone().setY(p.y + 1.0), 0.04, M.amarelo); }
  // patamar no topo da escada
  poe(u, cxa(1.6, 0.12, 1.6), M.grade, x + Math.cos(aEsc) * (Rt + 0.4), topo + 0.06, z + Math.sin(aEsc) * (Rt + 0.4), { ry: -aEsc, borda: false });
  // passarela radial no teto, da borda até a plataforma central, com corrimão dos dois lados
  const dir = new THREE.Vector3(Math.cos(aEsc), 0, Math.sin(aEsc)), lado = new THREE.Vector3(-dir.z, 0, dir.x);
  const ini = new THREE.Vector3(x, topo + 0.15, z).addScaledVector(dir, Rt - 0.3);
  const fim = new THREE.Vector3(x, topo + hr + 0.15, z).addScaledVector(dir, 1.2);
  const meio = ini.clone().add(fim).multiplyScalar(0.5), L = ini.distanceTo(fim);
  const pass = poe(u, cxa(L, 0.1, 0.9), M.grade, meio.x, meio.y, meio.z, { borda: false });
  pass.rotation.order = 'YXZ'; pass.rotation.set(0, -aEsc + Math.PI, Math.asin((fim.y - ini.y) / L));
  for (const sgn of [-1, 1]) {
    const a = ini.clone().addScaledVector(lado, sgn * 0.45), b = fim.clone().addScaledVector(lado, sgn * 0.45);
    reta(u, a.clone().setY(a.y + 1), b.clone().setY(b.y + 1), 0.04, M.amarelo);
    for (let i = 0; i <= 4; i++) { const p = a.clone().lerp(b, i / 4); reta(u, p, p.clone().setY(p.y + 1), 0.035, M.amarelo); }
  }
  // plataforma central com guarda-corpo
  poe(u, cil(1.3, 0.14, 24), M.grade, x, topo + hr + 0.1, z, { borda: false });
  poe(u, new THREE.TorusGeometry(1.25, 0.04, 5, 32), M.amarelo, x, topo + hr + 1.1, z, { rx: Math.PI / 2, borda: false, sombra: false });
  poe(u, cil(0.35, 0.8, 12), M.grade, x, topo + hr + 0.5, z, { borda: false });     // bocal / respiro
  // linha de espuma (vermelha) subindo o costado
  const ae = aEsc + 1.9, re = Rt + 0.35;
  const px = x + Math.cos(ae) * re, pz = z + Math.sin(ae) * re;
  const lin = new THREE.CurvePath();
  lin.add(new THREE.LineCurve3(V(px + Math.cos(ae) * 2.5, 0.35, pz + Math.sin(ae) * 2.5), V(px, 0.35, pz)));
  lin.add(new THREE.LineCurve3(V(px, 0.35, pz), V(px, topo - 0.4, pz)));
  lin.add(new THREE.LineCurve3(V(px, topo - 0.4, pz), V(x + Math.cos(ae) * (Rt - 0.3), topo + 0.3, z + Math.sin(ae) * (Rt - 0.3))));
  tubo(u, lin, 0.11, M.espuma, 48);
}

// Parque de tanques
const TANQUES = [[30, -22], [44, -22], [58, -22], [30, -6], [44, -6], [58, -6]];
{
  const u = unidade('tanques');
  poe(u, cxa(44, 0.25, 32), M.base, 44, 0.12, -14, { borda: false });
  for (const [x, z, w, d] of [[44, 2, 44, 0.5], [44, -30, 44, 0.5], [22, -14, 0.5, 32], [66, -14, 0.5, 32]])
    poe(u, cxa(w, 1.2, d), M.base, x, 0.6, z);
  TANQUES.forEach(([x, z], i) => tanqueAtm(u, x, z, 6, 11, [2.4, 1.9, 0.8, 3.6, 4.4, 5.5][i]));
}
// Esferas de GLP
{
  const u = unidade('esferas');
  for (const [x, z] of [[-42, -22], [-29, -26]]) {
    poe(u, new THREE.SphereGeometry(5, 48, 32), M.tanque, x, 7.5, z);
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2;
      poe(u, cil(0.22, 7.5, 10), M.estrutura, x + Math.cos(a) * 4.4, 3.75, z + Math.sin(a) * 4.4, { borda: false });
    }
  }
}
// Tocha
const chama = new THREE.Group();
{
  const u = unidade('tocha');
  poe(u, cil(1.6, 0.6), M.base, -52, 0.3, 24, { borda: false });
  poe(u, cil(0.55, 44, 16, 0.4), M.acoEsc, -52, 22.6, 24);
  const add = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 2.2, 0.5), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const add2 = add.clone(); add2.color = new THREE.Color(7, 5, 2.2);
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 5.5, 18, 1, true), add); c1.position.y = 2.6;
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3, 14, 1, true), add2); c2.position.y = 1.6;
  chama.add(c1, c2); chama.position.set(-52, 44.8, 24); scene.add(chama);
  const luz = new THREE.PointLight(0xff8a3a, 900, 90, 2); luz.position.set(-52, 47, 24); scene.add(luz);
  chama.userData.luz = luz;
}
// Subestação e sala elétrica
{
  const u = unidade('energia');
  poe(u, cxa(22, 0.3, 12), M.base, 24, 0.15, 30, { borda: false });
  for (const x of [17, 23]) {
    poe(u, cxa(3.4, 3.4, 2.6), M.acoEsc, x, 1.9, 28);
    for (let k = 0; k < 6; k++) poe(u, cxa(0.12, 2.8, 3.4), M.estrutura, x - 1.9, 1.8, 28, { borda: false }).position.z = 28 - 1.2 + k * 0.5;
    for (let k = 0; k < 3; k++) poe(u, cil(0.18, 1.6, 10), M.tanque, x - 0.9 + k * 0.9, 4.4, 28, { borda: false });
  }
  poe(u, cxa(9, 4.5, 6), M.estrutura, 30.5, 2.25, 31);
  poe(u, cxa(7, 0.7, 0.1), M.janela, 30.5, 3, 27.96, { borda: false, sombra: false });
}
// Sala de controle
{
  const u = unidade('controle');
  poe(u, cxa(16, 5, 9), M.estrutura, -16, 2.5, 30);
  poe(u, cxa(13, 1.1, 0.1), M.janela, -16, 3, 25.46, { borda: false, sombra: false });
}

// Unidade de hidrotratamento: reator, separador e estabilizadora
{
  const u = unidade('hdt');
  poe(u, cxa(26, 0.4, 14), M.base, 2, 0.2, -26, { borda: false });
  poe(u, cil(2.8, 15), M.aco, -6, 8.5, -26);
  poe(u, new THREE.SphereGeometry(2.8, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.aco, -6, 16, -26);
  poe(u, cil(3.2, 1), M.acoEsc, -6, 0.9, -26);
  poe(u, cil(1.4, 9, 32), M.aco, 2, 2.6, -28, { rz: Math.PI / 2 });
  for (const x of [-1.5, 5.5]) poe(u, cxa(0.8, 1.4, 2.2), M.estrutura, x, 0.9, -28, { borda: false });
  poe(u, cil(1.6, 24), M.aco, 10, 12.4, -24);
  poe(u, new THREE.SphereGeometry(1.6, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.aco, 10, 24.4, -24);
  for (let y = 8; y <= 22; y += 7) poe(u, new THREE.TorusGeometry(2.1, 0.06, 6, 40), M.estrutura, 10, y, -24, { rx: Math.PI / 2, borda: false });
}
// Torre de resfriamento com ventiladores
const helices = [];
{
  const u = unidade('resfriamento');
  poe(u, cxa(24, 0.4, 10), M.base, -42, 0.2, 2, { borda: false });
  poe(u, cxa(22, 7, 8), M.estrutura, -42, 3.9, 2);
  for (let i = 0; i < 3; i++) {
    const x = -49 + i * 7;
    poe(u, cil(3, 2.2, 40), M.acoEsc, x, 8.5, 2);
    const h = new THREE.Group(); h.position.set(x, 9.2, 2);
    for (let k = 0; k < 4; k++) { const p = new THREE.Mesh(cxa(5.2, 0.08, 0.5), M.estrutura); p.rotation.y = k * Math.PI / 4; h.add(p); }
    scene.add(h); helices.push(h);
  }
}
// Mais tanques de produto
{
  const u = unidades['tanques'];
  tanqueAtm(u, 76, -22, 5, 9, 0.3);
  tanqueAtm(u, 76, -6, 5, 9, 5.9);
  const dg = new THREE.InstancedMesh(cxa(0.95, 0.07, 0.32), M.grade, degraus.length);
  degraus.forEach((m, i) => dg.setMatrixAt(i, m)); dg.castShadow = true; u.add(dg);
  poe(u, cxa(0.5, 1.2, 32), M.base, 84, 0.6, -14);
}
// Luzes de sinalização (balizamento) no topo das estruturas altas
const balizas = [];
for (const [x, y, z] of [[-24, 39.6, -6], [0, 39.6, 0], [-52, 44.9, 24], [10, 26.2, -24]]) {
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.3, 0.4), toneMapped: false }));
  b.position.set(x, y, z); scene.add(b); balizas.push(b);
}

// ------------------------------------------------------------------ tubulações com fluxo
const linhas = [];
function linha(pontos, r, mat, cor, vel = 6) {
  const path = new THREE.CurvePath();
  for (let i = 0; i < pontos.length - 1; i++) path.add(new THREE.LineCurve3(V(...pontos[i]), V(...pontos[i + 1])));
  const geo = new THREE.TubeGeometry(path, pontos.length * 24, r, 10, false);
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; scene.add(m);
  const L = path.getLength();
  const n = Math.max(2, Math.round(L / 9));
  const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(r * 0.9, 10, 8),
    new THREE.MeshBasicMaterial({ color: cor, toneMapped: false }), n);
  scene.add(inst);
  linhas.push({ path, L, n, inst, vel });
}
const AZ = new THREE.Color(0.25, 1.35, 1.25), BR = new THREE.Color(2.0, 0.7, 0.22);
linha([[30, 1.2, -0.2], [30, 7.55, 13.4], [-24, 7.55, 13.4], [-24, 7.55, -1.6], [-24, 3.5, -2.5]], 0.32, M.tubo, AZ);       // petróleo → forno
linha([[-18, 5, -6], [-8, 5, -6], [-8, 9, -1], [-2.25, 9, -1]], 0.42, M.quente, BR, 9);                                 // forno → torre
linha([[0, 39, 0], [0, 40.5, 0], [-6, 40.5, 0], [-6, 40.5, 8], [-6, 5.4, 8]], 0.36, M.tubo, AZ, 8);                     // topo → condensadores
linha([[2.25, 4, 0], [8, 4, 0], [8, 4, -5], [7.8, 4, -5]], 0.38, M.quente, BR, 5);                                      // fundo → vácuo
linha([[-3.4, 1.6, 11.2], [-3.4, 7.55, 14.6], [44, 7.55, 14.6], [44, 7.55, 0.6], [44, 2.5, 0.6]], 0.28, M.tubo, AZ, 7); // produtos → tanques
linha([[2.25, 2, 1], [3, 0.95, 6]], 0.22, M.tubo, AZ, 3);
linha([[11, 3, -8.2], [11, 3, -18], [2, 3, -18], [2, 3, -26.6]], 0.3, M.quente, BR, 5);                                  // vácuo → HDT
linha([[-34, 7.55, 13.2], [-34, 7.55, -16], [-29, 7.55, -16], [-29, 3, -21]], 0.26, M.tubo, AZ, 6);                      // rack → esferas
linha([[-30.5, 3, 2], [-20, 3, 2], [-20, 3, 6], [-12.2, 3, 6]], 0.34, M.tubo, new THREE.Color(0.4, 0.9, 1.6), 6);        // água de resfriamento                                                                // torre → bomba

// ------------------------------------------------------------------ tags (faceplates)
const TAGS = {
  'TI-101': { u: 'forno', d: 'Temperatura saída do forno', un: '°C', v: 365.2, a: 0.9, dec: 1, p: V(-18, 5, -6), o: [40, -90] },
  'AI-103': { u: 'forno', d: 'O₂ nos gases de combustão', un: '%', v: 4.1, a: 0.08, dec: 2, p: V(-24, 24, -6), o: [-190, -40], st: 'warn' },
  'FI-104': { u: 'forno', d: 'Vazão gás combustível', un: 'Nm³/h', v: 7840, a: 30, dec: 0, p: V(-28, 1.5, -2.6), o: [-200, 20] },
  'TI-111': { u: 'torre', d: 'Temperatura topo T-101', un: '°C', v: 121.6, a: 0.25, dec: 1, p: V(0, 37, 0), o: [50, -60], st: 'warn', sobe: 0.02 },
  'PI-112': { u: 'torre', d: 'Pressão topo T-101', un: 'kgf/cm²', v: 1.42, a: 0.01, dec: 2, p: V(2.2, 31, 0), o: [60, 10] },
  'FI-113': { u: 'torre', d: 'Vazão de refluxo', un: 'm³/h', v: 178, a: 0.8, dec: 1, p: V(-6, 30, 4), o: [-210, -30] },
  'LI-114': { u: 'torre', d: 'Nível fundo T-101', un: '%', v: 54, a: 0.6, dec: 1, p: V(0, 5, 2.2), o: [70, 30], nivel: true },
  'DI-115': { u: 'torre', d: 'Densidade da nafta a 20 °C', un: 'g/cm³', v: 0.738, a: 0.0006, dec: 3, p: V(-8, 4, 11), o: [-210, 30] },
  'LI-201': { u: 'tanques', d: 'Nível TQ-201 · petróleo', un: '%', v: 63, a: 0.15, dec: 1, p: V(30, 12.6, -22), o: [-200, -70], nivel: true },
  'LI-202': { u: 'tanques', d: 'Nível TQ-202 · diesel', un: '%', v: 78.4, a: 0.1, dec: 1, p: V(44, 12.6, -6), o: [30, -110], nivel: true, st: 'warn', sobe: 0.01 },
  'DI-203': { u: 'tanques', d: 'Densidade diesel a 20 °C', un: 'g/cm³', v: 0.846, a: 0.0004, dec: 3, p: V(58, 12.6, -6), o: [40, -40] },
  'FI-204': { u: 'tanques', d: 'Vazão de expedição', un: 'm³/h', v: 410, a: 4, dec: 0, p: V(58, 2, -22), o: [40, -20] },
  'JI-401': { u: 'energia', d: 'Demanda ativa · VILI', un: 'MW', v: 18.4, a: 0.12, dec: 2, p: V(17, 5, 28), o: [-200, -80] },
  'PF-402': { u: 'energia', d: 'Fator de potência · VILI', un: '', v: 0.962, a: 0.002, dec: 3, p: V(23, 5, 28), o: [40, -100] },
  'EI-403': { u: 'energia', d: 'Energia por m³ processado', un: 'kWh/m³', v: 11.8, a: 0.05, dec: 2, p: V(30.5, 4.6, 31), o: [50, 0] },
  'VI-501': { u: 'bombas', d: 'Vibração bomba P-101A', un: 'mm/s', v: 6.9, a: 0.25, dec: 2, p: V(4.6, 1.5, 6), o: [-210, -90], st: 'alm', sobe: 0.004 },
  'TI-502': { u: 'bombas', d: 'Temperatura mancal P-101A', un: '°C', v: 78.2, a: 0.3, dec: 1, p: V(3.4, 1.4, 6), o: [-200, 30], st: 'warn' },
};
const COR = { ok: '#6fd6cb', warn: '#e3a64b', alm: '#c23a5a' };
const fpsEl = document.getElementById('fps'), svgL = document.getElementById('leaders');
traduzirTags('refinaria', TAGS);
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
  { n: 'Visão geral', alvo: V(4, 4, 0), r: 150, h: 82, foco: null, tags: ['TI-101', 'TI-111', 'LI-202', 'JI-401'],
    txt: 'Carga de 52.300 m³/dia, 97,8% da capacidade. Rendimento de destilados 1,4 ponto acima da meta do turno. Nenhuma restrição operacional ativa.' },
  { n: 'Forno', alvo: V(-22, 9, -5), r: 40, h: 15, foco: 'forno', tags: ['TI-101', 'AI-103', 'FI-104'],
    txt: 'Excesso de O₂ no forno em 4,1% (faixa ideal 2,5 a 3%). Reduzir o ar de combustão economiza cerca de 3,2% de gás combustível sem alterar a temperatura de saída.' },
  { n: 'Destilação', alvo: V(0, 19, 3), r: 50, h: 18, foco: 'torre', tags: ['TI-111', 'PI-112', 'FI-113', 'LI-114', 'DI-115'],
    txt: 'Temperatura de topo subiu 2,6 °C em 20 min e a densidade da nafta acompanhou. Ajustar o refluxo para 186 m³/h mantém a nafta dentro da especificação.' },
  { n: 'Tanques', alvo: V(44, 4, -14), r: 78, h: 40, foco: 'tanques', tags: ['LI-201', 'LI-202', 'DI-203', 'FI-204'],
    txt: 'No ritmo atual, o TQ-202 (diesel) chega a 85% em 6 horas. Programar expedição de 4.800 m³ no próximo turno para não limitar a carga da unidade.' },
  { n: 'Energia · VILI', alvo: V(23, 3, 29), r: 34, h: 13, foco: 'energia', tags: ['JI-401', 'PF-402', 'EI-403'],
    txt: 'Demanda em 18,4 MW, 92% da contratada, com fator de potência 0,96. Energia específica de 11,8 kWh por m³ processado, 4% abaixo da média do mês.' },
  { n: 'Manutenção', alvo: V(5, 1.2, 6), r: 17, h: 6.5, foco: 'bombas', tags: ['VI-501', 'TI-502'],
    txt: 'Vibração da bomba P-101A subiu 38% em 7 dias e a temperatura do mancal acompanha. Falha provável do rolamento em 12 dias: abrir ordem de serviço e transferir para a P-101B.' },
];
const DUR = 8.5;
traduzirCenas('refinaria', CENAS);
const nav = document.getElementById('nav');
CENAS.forEach((c, i) => {
  const b = document.createElement('button'); b.innerHTML = `${c.n}<u></u>`; b.onclick = () => irPara(i, true); nav.appendChild(b); c.btn = b;
});
const itEl = document.getElementById('it'), ihEl = document.getElementById('ih'), itags = document.getElementById('itags');
let cena = -1, tCena = 0, digitado = 0, pausaAte = 0;
function irPara(i, manual) {
  cena = i; tCena = 0; digitado = 0;
  CENAS.forEach((c, k) => c.btn.classList.toggle('on', k === i));
  ihEl.textContent = CENAS[i].n; itags.innerHTML = CENAS[i].tags.map(t => `<i>${t}</i>`).join('');
  for (const [tag, t] of Object.entries(TAGS)) t.el.classList.toggle('on', CENAS[i].tags.includes(tag));
  for (const [nome, u] of Object.entries(unidades)) {
    const f = CENAS[i].foco === nome;
    u.userData.bordas.color.set(f ? (nome === 'bombas' ? 0xe0607e : 0x8fe9ff) : 0x9fb3c8);
    u.userData.bordas.opacity = f ? 0.85 : (CENAS[i].foco ? 0.08 : 0.16);
  }
  if (manual) pausaAte = performance.now() + 4000;
}

// ------------------------------------------------------------------ câmera e navegação por arraste
const cam = { alvo: V(4, 4, 0), r: 150, h: 82, ang: 0.6 };
let arrastando = false, x0 = 0;
stage.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; arrastando = true; x0 = e.clientX; stage.setPointerCapture(e.pointerId); });
stage.addEventListener('pointermove', e => { if (!arrastando) return; cam.ang -= (e.clientX - x0) * 0.006; x0 = e.clientX; pausaAte = performance.now() + 3000; });
stage.addEventListener('pointerup', () => { arrastando = false; });

// ------------------------------------------------------------------ pós-processamento (brilho)
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(16, 9), 0.55, 0.5, 0.9);
composer.addPass(bloom);
composer.addPass(new OutputPass());

function tamanho() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  svgL.setAttribute('viewBox', `0 0 ${w} ${h}`);
}
new ResizeObserver(tamanho).observe(stage); tamanho();

// ------------------------------------------------------------------ KPIs
const KP = [['k1', 52300, 60, 0, 'm³/d'], ['k2', 71.4, 0.05, 1, '%'], ['k3', 11.8, 0.03, 1, 'kWh/m³'], ['k4', 99.2, 0.01, 1, '%']];

// ------------------------------------------------------------------ laço
const relogio = new THREE.Clock();
const tmp = new THREE.Vector3(), mat4 = new THREE.Matrix4();
let acum = 0, visivel = true;
new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }).observe(stage);
// ?cena=N abre direto numa camada; ?fixo=1 congela o roteiro (útil para revisar)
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

  // roteiro
  if (performance.now() > pausaAte) tCena += dt;
  if (tCena > DUR) irPara((cena + 1) % CENAS.length);
  CENAS[cena].btn.style.setProperty('--p', `${Math.min(100, tCena / DUR * 100)}%`);

  // câmera: órbita contínua + aproximação suave do alvo da camada
  const c = CENAS[cena], k = 1 - Math.exp(-dt * 1.6);
  if (!arrastando && !qs.get('ang')) cam.ang += dt * 0.075;
  cam.alvo.lerp(c.alvo, k); cam.r += (c.r - cam.r) * k; cam.h += (c.h - cam.h) * k;
  camera.position.set(cam.alvo.x + Math.cos(cam.ang) * cam.r, cam.alvo.y + cam.h, cam.alvo.z + Math.sin(cam.ang) * cam.r);
  camera.lookAt(cam.alvo);

  // fluxo nas tubulações
  for (const l of linhas) {
    for (let i = 0; i < l.n; i++) {
      const u = ((i / l.n) + (t * l.vel / l.L)) % 1;
      l.path.getPointAt(u, tmp);
      mat4.makeTranslation(tmp.x, tmp.y, tmp.z); l.inst.setMatrixAt(i, mat4);
    }
    l.inst.instanceMatrix.needsUpdate = true;
  }
  for (const h of helices) h.rotation.y += dt * 2.4;
  const bz = (Math.sin(t * 3) > 0.6) ? 1 : 0.15; for (const b of balizas) b.material.color.setRGB(4 * bz, 0.3 * bz, 0.4 * bz);
  // chama da tocha
  const fl = 1 + Math.sin(t * 13) * 0.08 + Math.sin(t * 29) * 0.05 + (Math.random() - 0.5) * 0.06;
  chama.scale.set(1 + (fl - 1) * 0.5, fl, 1 + (fl - 1) * 0.5); chama.userData.luz.intensity = 800 * fl;

  // dados simulados (4 vezes por segundo)
  acum += dt;
  if (acum > 0.25) {
    acum = 0;
    for (const t2 of Object.values(TAGS)) {
      if (t2.sobe) t2.v += t2.sobe * t2.a;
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

  // análise inteligente digitada
  if (digitado < c.txt.length) { digitado = Math.min(c.txt.length, digitado + dt * 70); itEl.textContent = c.txt.slice(0, Math.floor(digitado)); }

  // faceplates presos aos equipamentos
  const w = stage.clientWidth, h = stage.clientHeight, esc = Math.min(1.25, w / 1200);
  for (const t2 of Object.values(TAGS)) {
    const on = t2.el.classList.contains('on');
    if (!on) { t2.ln.style.opacity = 0; t2.ci.style.opacity = 0; continue; }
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
