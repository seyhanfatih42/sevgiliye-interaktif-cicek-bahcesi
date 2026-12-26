import * as T from './three.module.min.js';
import * as D from './dunya.js';
import * as G from './golge.js';

const AYAR = window.BAHCE, $ = id => document.getElementById(id);
const { TUR, grup, YER, yukseklik, yumusak, goletIci, patikaUzak } = D;
const dokunmatik = matchMedia('(pointer:coarse)').matches, sakin = matchMedia('(prefers-reduced-motion:reduce)').matches;
const hafif = dokunmatik || location.hash === '#hafif';
const depo = { al(k, v) { try { return JSON.parse(localStorage.getItem('bahce.' + k)) ?? v; } catch { return v; } }, yaz(k, v) { try { localStorage.setItem('bahce.' + k, JSON.stringify(v)); } catch {} } };
const bekle = ms => new Promise(r => setTimeout(r, ms));
T.ColorManagement.enabled = false;

// ------------------------------------------------------------ çizici
const cizici = new T.WebGLRenderer({ canvas: $('sahne'), antialias: false, powerPreference: 'high-performance' });
cizici.outputColorSpace = T.LinearSRGBColorSpace; cizici.autoClear = false;
const sahne = new T.Scene(), kam = new T.PerspectiveCamera(62, 1, .08, 900);
kam.rotation.order = 'YXZ';
const V = (...a) => new T.Vector3(...a), hex = s => { const n = parseInt(s, 16); return V((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
const U = {
  uZaman: { value: 0 }, uGece: { value: 0 }, uGorunur: { value: 1 }, uIsik: { value: V(1, 1, 1) }, uSis: { value: V(1, 1, 1) }, uKam: { value: V() },
  uDokun: { value: new T.Vector4(0, 0, 0, 1) }, uDalga: { value: new T.Vector4(0, 0, -99, 0) }, uGunes: { value: new T.Vector2() },
  uUst: { value: V() }, uOrta: { value: V() }, uUfuk: { value: V() }, uGunYon: { value: V(0, 1, 0) }, uAyYon: { value: V(0, 1, 0) }, uGunRenk: { value: V() }, uGunduz: { value: 1 },
  uKay: { value: new T.Vector4(0, 1, 0, -99) }, uKayB: { value: V() }, uOlcek: { value: 900 },
  tGun: { value: null }, tGec: { value: null }, tMas: { value: null }, tHar: { value: null }, uAlan: { value: hafif ? 20 : 30 },
};
const mat = (v, f, ek = {}, u = {}) => new T.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: { ...U, ...u }, side: T.DoubleSide, ...ek });
const isikli = { transparent: true, depthWrite: false, blending: T.AdditiveBlending };
const ekle = (geo, m, sira = 0) => { const o = new T.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = sira; sahne.add(o); return o; };

// ------------------------------------------------------------ fotoğraf dokuları
const BOYUT = { gunduz: 1642120, gece: 2250334, maske: 321954 };
let inen = 0; const toplam = Object.values(BOYUT).reduce((a, b) => a + b);
async function resim(ad) {
  const r = await fetch(`img/${ad}.webp`); if (!r.ok) throw Error(ad);
  const ok = r.body.getReader(), par = [];
  for (;;) { const { done, value } = await ok.read(); if (done) break; par.push(value); inen += value.length; $('dolu').style.transform = `scaleX(${Math.min(1, inen / toplam)})`; }
  return createImageBitmap(new Blob(par, { type: 'image/webp' }));
}
const kucuk = {};                       // arayüz (buket) için küçük kopyalar
function dokuYap(bmp, ad) {
  const enb = cizici.capabilities.maxTextureSize, w = Math.min(enb, hafif ? 3072 : 4096), c = document.createElement('canvas');
  c.width = w; c.height = w * .75; c.getContext('2d').drawImage(bmp, 0, 0, w, w * .75);
  const t = new T.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = Math.min(4, cizici.capabilities.getMaxAnisotropy());
  t.onUpdate = () => { c.width = c.height = 1; t.onUpdate = null; };
  if (ad === 'maske') { t.format = T.RedFormat; }
  const k = document.createElement('canvas'); k.width = 1600; k.height = 1200; k.getContext('2d', { willReadFrequently: ad !== 'gece' }).drawImage(bmp, 0, 0, 1600, 1200); kucuk[ad] = k; bmp.close?.();
  return t;
}
const renk = [];                        // her türün ortalama rengi
function kucukHazirla() {
  const m = kucuk.maske.getContext('2d').getImageData(0, 0, 1600, 1200).data;
  for (const ad of ['gunduz', 'gece']) {
    const x = kucuk[ad].getContext('2d'), v = x.getImageData(0, 0, 1600, 1200);
    if (ad === 'gunduz') for (let i = 0; i < 48; i++) {
      let r = 0, g = 0, b = 0, n = 0; const ox = i % 8 * 200, oy = (i >> 3) * 200;
      for (let y = 30; y < 170; y += 5) for (let q = 30; q < 170; q += 5) { const k = ((oy + y) * 1600 + ox + q) * 4; if (m[k] > 200) { r += v.data[k]; g += v.data[k + 1]; b += v.data[k + 2]; n++; } }
      renk[i] = [r / n / 255, g / n / 255, b / n / 255];
    }
    for (let k = 0; k < m.length; k += 4) v.data[k + 3] = m[k];
    x.putImageData(v, 0, 0);
  }
}

// ------------------------------------------------------------ çiçekler
const parcalar = [], cicekM = mat(G.cicekV, G.cicekF, { alphaToCoverage: true }), sapM = mat(G.sapV, G.sapF);
const kare = new T.PlaneGeometry(1, 1, hafif ? 2 : 3, hafif ? 2 : 3), sapGeo = new T.PlaneGeometry(1, 1, 1, 4);
let cicekSayisi = 0;
function parca(liste, saplar = true, bos = 0) {
  const n = liste.length, k = n + bos, P = new Float32Array(k * 3), A = new Float32Array(k * 4), Z = new Float32Array(k).fill(-9), kutu = new T.Box3(), p = V();
  liste.forEach((c, i) => { P.set([c.x, c.y, c.z], i * 3); A.set([c.boy, c.sap, c.t, c.tohum], i * 4); kutu.expandByPoint(p.set(c.x, c.y + Math.max(0, c.sap), c.z)); if (!['yesil', 'x'].includes(TUR[c.t][3])) cicekSayisi++; });
  const iP = new T.InstancedBufferAttribute(P, 3), iA = new T.InstancedBufferAttribute(A, 4), iT = new T.InstancedBufferAttribute(Z, 1);
  const kur = (g, m) => {
    const b = new T.InstancedBufferGeometry(); b.index = g.index; b.attributes.position = g.attributes.position; b.attributes.uv = g.attributes.uv;
    b.setAttribute('iP', iP); b.setAttribute('iA', iA); b.setAttribute('iT', iT); b.instanceCount = n;
    const s = kutu.getBoundingSphere(new T.Sphere()); s.radius += 1.5; b.boundingSphere = bos ? new T.Sphere(V(), 1e4) : s;
    const o = new T.Mesh(b, m); sahne.add(o); return o;
  };
  const q = { liste, iP, iA, iT, bas: kur(kare, cicekM), sap: saplar ? kur(sapGeo, sapM) : null, m: kutu.getCenter(V()), yari: kutu.getSize(V()).length() / 2 };
  parcalar.push(q); return q;
}
let dikilen;
function bahceyiKur() {
  const L = D.cicekleriDik(hafif ? .68 : .56), hucre = new Map();
  for (const c of L) { const r = Math.hypot(c.x, c.z), b = r < 62 ? 11 : r < 105 ? 26 : 60, k = `${b}:${Math.floor(c.x / b)}:${Math.floor(c.z / b)}`; (hucre.get(k) ?? hucre.set(k, []).get(k)).push(c); }
  for (const [k, l] of hucre) parca(l, k.startsWith('11:'));
  const oz = D.ozelCicekler(); for (const e of ['kemer', 'kalp', 'nilufer']) parca(oz.filter(c => c.etiket === e), e === 'nilufer');
  agaciKur();
  const eski = depo.al('dikilen', []).slice(-300).map(a => ({ x: a[0], y: yukseklik(a[0], a[1]), z: a[1], boy: TUR[a[2]][1] * 1.15, sap: TUR[a[2]][2] * 1.1, t: a[2], tohum: a[3], etiket: 'dikilen' }));
  dikilen = parca(eski, true, 700 - eski.length);
}
function cicekDik(x, z, t) {
  if (dikilen.liste.length >= 700) return;
  const c = { x, y: yukseklik(x, z), z, boy: TUR[t][1] * 1.15, sap: TUR[t][2] * 1.1, t, tohum: Math.random(), etiket: 'dikilen' }, i = dikilen.liste.push(c) - 1;
  dikilen.iP.array.set([c.x, c.y, c.z], i * 3); dikilen.iA.array.set([c.boy, c.sap, c.t, c.tohum], i * 4); dikilen.iT.array[i] = U.uZaman.value;
  for (const a of ['iP', 'iA', 'iT']) dikilen[a].needsUpdate = true;
  dikilen.bas.geometry.instanceCount = dikilen.sap.geometry.instanceCount = i + 1; cicekSayisi++;
  depo.yaz('dikilen', dikilen.liste.map(c => [+c.x.toFixed(2), +c.z.toFixed(2), c.t, +c.tohum.toFixed(3)]));
}

// ------------------------------------------------------------ çim, zemin, gök, su
let cimGeo;
function dogayiKur() {
  const har = new T.DataTexture(D.HARITA.veri, D.HARITA.n, D.HARITA.n); har.minFilter = har.magFilter = T.LinearFilter; har.needsUpdate = true; U.tHar.value = har;
  const n = hafif ? 60000 : 150000, R = D.rasgele(3), r = new Float32Array(n * 4), k = new Float32Array(n * 2);
  for (let i = 0; i < n;) { const tx = R(), tz = R(), h = .55 + R() * .6; for (let j = 0; j < 9 && i < n; j++, i++) { r.set([(tx + (R() - .5) * .022 + 1) % 1, (tz + (R() - .5) * .022 + 1) % 1, h * (.6 + R() * .4), R()], i * 4); k.set([R(), R()], i * 2); } }
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, .4, 0, 1, .4, 0, -1, .75, 0, 1, .75, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]);
  g.setAttribute('iR', new T.InstancedBufferAttribute(r, 4)); g.setAttribute('iK', new T.InstancedBufferAttribute(k, 2)); g.instanceCount = n; cimGeo = g; ekle(g, mat(G.cimV, G.cimF), 300);

  const N = 150, p = new Float32Array((N + 1) ** 2 * 3), id = []; // merkeze doğru sıklaşan zemin
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const e = q => { const u = q / N * 2 - 1; return Math.sign(u) * (Math.abs(u) * 60 + Math.abs(u) ** 4 * 200); }, x = e(i), z = e(j); p.set([x, yukseklik(x, z), z], (j * (N + 1) + i) * 3); if (i < N && j < N) { const a = j * (N + 1) + i; id.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } }
  const y = new T.BufferGeometry(); y.setAttribute('position', new T.BufferAttribute(p, 3)); y.setIndex(id); ekle(y, mat(G.yerV, G.yerF), 400);
  ekle(new T.SphereGeometry(10, 32, 24), mat(G.gokV, G.gokF, { depthWrite: false }), 500);

  // kalp gölet
  const uc = [], ix = [], M = 96; uc.push(YER.golet.x, .035, YER.golet.z + 1);
  for (let i = 0; i < M; i++) { const a = i / M * 6.2832; let q = .3; while (q < 15 && goletIci(uc[0] + Math.sin(a) * q, uc[2] + Math.cos(a) * q) < 1.05) q += .05; uc.push(uc[0] + Math.sin(a) * q, .035, uc[2] + Math.cos(a) * q); ix.push(0, i + 1, (i + 1) % M + 1); }
  const s = new T.BufferGeometry(); s.setAttribute('position', new T.BufferAttribute(new Float32Array(uc), 3)); s.setIndex(ix); ekle(s, mat(G.yerV, G.suF), 299);
  // nilüfer yaprakları
  const yp = [], yr = [], yn = [], R2 = D.rasgele(8);
  for (let i = 0, k = 0; k < 2500 && i < 120; k++) { const x = YER.golet.x + (R2() - .5) * 26, z = YER.golet.z + (R2() - .5) * 26; if (goletIci(x, z) > .93) continue; i++; const b = .22 + R2() * .3, a0 = R2() * 6.28, c = [.10 + R2() * .08, .30 + R2() * .14, .10]; for (let j = 0; j < 14; j++) { const A = a0 + j / 14 * 5.9, B = a0 + (j + 1) / 14 * 5.9, h = .05 + i * .00015; yp.push(x, h, z, x + Math.cos(B) * b, h + .012, z + Math.sin(B) * b, x + Math.cos(A) * b, h + .012, z + Math.sin(A) * b); for (let q = 0; q < 3; q++) { yn.push(0, 1, 0); const o = q ? 1.25 : .7; yr.push(c[0] * o, c[1] * o, c[2] * o); } } }
  ekle(tri(yp, yn, yr), govdeM, 298);
}
const govdeM = mat(G.govdeV, G.govdeF);
function tri(p, n, c) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; }

// ------------------------------------------------------------ kiraz ağacı ve salıncak
const salincak = { pivot: V(), boy: 2.75, aci: 0, hiz: 0, binili: false, grup: new T.Group() };
const fenerler = [];
function silindir(o, a, b, r1, r2, c, N = 7) {
  const d = b.clone().sub(a).normalize(), u = Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0), s = V().crossVectors(d, u).normalize(), t = V().crossVectors(d, s);
  for (let i = 0; i < N; i++) { const q = [i, i + 1].map(k => s.clone().multiplyScalar(Math.cos(k / N * 6.2832)).addScaledVector(t, Math.sin(k / N * 6.2832))); const P = (m, z, r) => [m.x + z.x * r, m.y + z.y * r, m.z + z.z * r]; const K = [[a, q[0], r1], [a, q[1], r1], [b, q[1], r2], [a, q[0], r1], [b, q[1], r2], [b, q[0], r2]]; for (const [m, z, r] of K) { o.p.push(...P(m, z, r)); o.n.push(z.x, z.y, z.z); o.c.push(...c); } }
}
function agaciKur() {
  const o = { p: [], n: [], c: [] }, R = D.rasgele(21), kok = V(YER.agac.x, yukseklik(YER.agac.x, YER.agac.z) - .2, YER.agac.z), uc = [], kabuk = [.36, .25, .21];
  const dal = (a, y, uz, r, de) => {
    let p = a.clone(), d = y.clone(); const N = de < 2 ? 5 : 3;
    for (let i = 0; i < N; i++) { d.add(V((R() - .5) * .34, (R() - .42) * .22, (R() - .5) * .34)).normalize(); const q = p.clone().addScaledVector(d, uz / N), r0 = r * (1 - i / N * .4), r1 = r * (1 - (i + 1) / N * .4); silindir(o, p, q, r0, r1, kabuk, de < 2 ? 9 : 5); p = q; if (de >= 2) uc.push(p.clone()); }
    if (de < 4) { const n = de === 0 ? 6 : 3; for (let k = 0; k < n; k++) { const a2 = (k + R() * .6) / n * 6.2832, e = de === 0 ? .85 : .75; dal(p, d.clone().multiplyScalar(de === 0 ? .55 : .8).add(V(Math.cos(a2) * e, .1 + R() * .28, Math.sin(a2) * e)).normalize(), uz * (.72 + R() * .16), r * .56, de + 1); } }
  };
  dal(kok, V(.05, 1, .02), 2.7, .36, 0);
  const da = kok.clone().add(V(0, 3.15, 0)), db = kok.clone().add(V(-3.5, 3.45, 2.3)); silindir(o, da, db, .17, .09, kabuk, 8); for (let i = 3; i < 9; i++) uc.push(da.clone().lerp(db, i / 8).add(V(0, .18, 0)));
  ekle(tri(o.p, o.n, o.c), govdeM, 5);
  const cic = [], tek = hafif ? 5 : 8;
  for (const u of uc) for (let k = 0; k < tek; k++) { const a = R() * 6.283, b = Math.acos(2 * R() - 1), q = .18 + R() * .5; D.ek(cic, u.x + Math.cos(a) * Math.sin(b) * q, u.y + Math.cos(b) * q * .8, u.z + Math.sin(a) * Math.sin(b) * q, .34 + R() * .3, -1, 41, R(), 'agac'); }
  parca(cic, false);
  for (let i = 0; i < 90; i++) { const u = uc[Math.floor(R() * uc.length)]; fenerler.push(u.x + (R() - .5) * .8, u.y - .3 - R() * .9, u.z + (R() - .5) * .8); }
  // salıncak
  const s = { p: [], n: [], c: [] }, B = salincak.boy, ip = [.75, .62, .45], th = [.62, .40, .24];
  for (const x of [-.36, .36]) silindir(s, V(x, 0, 0), V(x, -B, 0), .014, .014, ip, 5);
  silindir(s, V(-.46, -B, 0), V(.46, -B, 0), .03, .03, th, 6); for (const z of [-.12, -.06, .06, .12]) silindir(s, V(-.46, -B, z), V(.46, -B, z), .034, .034, th, 6);
  salincak.pivot.copy(kok).add(V(-2.75, 3.32, 1.8)); salincak.geo = tri(s.p, s.n, s.c); salincak.ham = new Float32Array(s.p); salincak.o = ekle(salincak.geo, govdeM, 4); salincak.yon = Math.atan2(-2.75, 1.8) + Math.PI / 2;
  salincakCiz();
  for (let k = 0; k < 5; k++) { const z = YER.kemer.z + 3.6 - k * 1.8; for (let i = 0; i < 12; i++) { const a = Math.PI * (i + .5) / 12; fenerler.push(-Math.cos(a) * 1.5, yukseklik(0, z) + Math.pow(Math.sin(a), .7) * 2.5, z + .9); } }
}
function salincakCiz() {
  const h = salincak.ham, p = salincak.geo.attributes.position.array, ca = Math.cos(salincak.aci), sa = Math.sin(salincak.aci), cy = Math.cos(salincak.yon), sy = Math.sin(salincak.yon), v = salincak.pivot;
  for (let i = 0; i < h.length; i += 3) { const x = h[i], y = h[i + 1] * ca - h[i + 2] * sa, z = h[i + 1] * sa + h[i + 2] * ca; p[i] = v.x + x * cy + z * sy; p[i + 1] = v.y + y; p[i + 2] = v.z - x * sy + z * cy; }
  salincak.geo.attributes.position.needsUpdate = true;
}

// ------------------------------------------------------------ ateş böcekleri, kelebekler, taç yaprakları, dilek fenerleri
const yazi = { n: hafif ? 1900 : 3000, u: { uBas: { value: -99 }, uBit: { value: -50 }, uMerkez: { value: V() } } };
let tacA, tacSira = 0, dilekG, dilekSira = 0;
const R4 = n => { const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); return a; };
function canlilariKur() {
  const nokta = (n, v, ekstra = {}, u = {}) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('iR', new T.BufferAttribute(R4(n), 4)); for (const k in ekstra) g.setAttribute(k, ekstra[k]); const o = new T.Points(g, mat(v, G.noktaF, isikli, u)); o.frustumCulled = false; o.renderOrder = 600; sahne.add(o); return o; };
  nokta(hafif ? 1700 : 2800, G.bocekV);
  yazi.h = new T.BufferAttribute(new Float32Array(yazi.n * 4), 4); const yo = nokta(yazi.n, G.yaziV, { iH: yazi.h }, yazi.u); yo.material.depthTest = false; yo.renderOrder = 602;
  const f = nokta(fenerler.length / 3, G.fenerV); f.geometry.setAttribute('position', new T.Float32BufferAttribute(fenerler, 3)); const fr = f.geometry.attributes.iR; for (let i = 0; i < fr.count; i++) { const c = [[1, .78, .42], [1, .6, .75], [1, .88, .62]][i % 3]; fr.setXYZW(i, ...c, Math.random()); }

  const orn = (g, n, a, m, s) => { const b = new T.InstancedBufferGeometry(); b.index = g.index; b.attributes.position = g.attributes.position; if (g.attributes.uv) b.attributes.uv = g.attributes.uv; for (const k in a) b.setAttribute(k, a[k]); b.instanceCount = n; return ekle(b, m, s); };
  const kg = new T.BufferGeometry(); kg.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 0, -1, 0, 0, 1, 0, -1, 1, 0, 1, -1, 0, 1, 1, 0], 3)); kg.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2]);
  const kn = hafif ? 26 : 44; orn(kg, kn, { iR: new T.InstancedBufferAttribute(R4(kn), 4) }, mat(G.kelebekV, G.kelebekF), 10);

  const n = 520, sb = 200, B = new Float32Array(n * 4), H = new Float32Array(n * 4), C = new Float32Array(n * 4), dallar = parcalar.find(p => p.liste[0]?.etiket === 'agac').liste;
  for (let i = 0; i < n; i++) if (i < sb) { const d = dallar[Math.floor(Math.random() * dallar.length)], yy = d.y - .2; B.set([d.x, yy, d.z, Math.random()], i * 4); H.set([0, yy - yukseklik(d.x, d.z), (Math.random() - .5) * 2, 7 + Math.random() * 6], i * 4); C.set([1, .72 + Math.random() * .2, .84, 0], i * 4); } else { B[i * 4 + 3] = -999; H[i * 4 + 3] = 1; C[i * 4 + 3] = 1; }
  tacA = { n, sb, iB: new T.InstancedBufferAttribute(B, 4), iV: new T.InstancedBufferAttribute(H, 4), iC: new T.InstancedBufferAttribute(C, 4) }; orn(kare, n, { iB: tacA.iB, iV: tacA.iV, iC: tacA.iC }, mat(G.tacV, G.tacF), 11);
  dilekG = new T.InstancedBufferAttribute(new Float32Array(24 * 4).fill(-999), 4); orn(new T.PlaneGeometry(1, 1), 24, { iR: dilekG }, mat(G.dilekV, G.dilekF, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }), 601);
}
function yaprakSac(p, t, adet = 22, guc = 1) {
  for (let i = 0; i < adet; i++) { const k = tacA.sb + tacSira++ % (tacA.n - tacA.sb), c = renk[t], a = Math.random() * 6.283, q = guc * (.5 + Math.random()), w = .85 + Math.random() * .35; tacA.iB.setXYZW(k, p.x + (Math.random() - .5) * .25, p.y + (Math.random() - .5) * .2, p.z + (Math.random() - .5) * .25, U.uZaman.value - Math.random() * .1); tacA.iV.setXYZW(k, Math.cos(a) * q, .7 + Math.random() * 1.3 * guc, Math.sin(a) * q, 2.6 + Math.random() * 2); tacA.iC.setXYZW(k, c[0] * w, c[1] * w, c[2] * w, 1); }
  for (const a of ['iB', 'iV', 'iC']) tacA[a].needsUpdate = true;
}
function dilekUcur() {
  const a = Math.random() * 6.283, x = YER.golet.x + Math.cos(a) * 2, z = YER.golet.z + Math.sin(a) * 2; dilekG.setXYZW(dilekSira++ % 24, x, .1, z, U.uZaman.value); dilekG.needsUpdate = true; dalgaYap(x, z, .8);
}
const dalgaYap = (x, z, g = 1) => U.uDalga.value.set(x, z, U.uZaman.value, g);

// Ateş böcekleri havaya yazı yazar
let yaziSuresi = 0;
async function yaziYaz(metin) {
  metin = metin.trim().slice(0, 60); if (!metin) return;
  const gece = zaman.t > .84; if (!gece) { zaman.hedef = 1; await bekle(3200); }
  const yanal = 2 * 13 * Math.tan(kam.fov * Math.PI / 360) * kam.aspect, dar = kam.aspect < .8, satir = [''];
  for (const s of metin.split(/\s+/)) { const l = satir.at(-1); if (l && (l + ' ' + s).length > (dar ? 11 : 20)) satir.push(s); else satir[satir.length - 1] = l ? l + ' ' + s : s; }
  await document.fonts.load('200px "Great Vibes"', metin + 'ğşıİ').catch(() => {});
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), f = 170; x.font = `${f}px "Great Vibes", cursive`;
  c.width = Math.ceil(Math.max(...satir.map(s => x.measureText(s).width)) + 90); c.height = Math.ceil(satir.length * f * 1.05 + 70);
  x.font = `${f}px "Great Vibes", cursive`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineWidth = 2.5; satir.forEach((s, i) => { x.fillText(s, c.width / 2, 35 + (i + .5) * f * 1.05); x.strokeText(s, c.width / 2, 35 + (i + .5) * f * 1.05); });
  const v = x.getImageData(0, 0, c.width, c.height).data, nk = []; for (let j = 0; j < c.height; j += 2) for (let i = 0; i < c.width; i += 2) if (v[(j * c.width + i) * 4 + 3] > 130) nk.push([i, j]);
  for (let i = nk.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[nk[i], nk[j]] = [nk[j], nk[i]]; }
  const gen = Math.min(dar ? yanal * .84 : yanal * .62, c.width / f * 2.3), ol = gen / c.width, boy = c.height * ol, on = V(-Math.sin(bak.y), 0, -Math.cos(bak.y)), sag = V(Math.cos(bak.y), 0, -Math.sin(bak.y));
  const m = kam.position.clone().addScaledVector(on, 13); m.y = kam.position.y + (dar ? 3.4 : 2.7) + boy / 2; yazi.u.uMerkez.value.copy(m).y -= 1;
  const kalpler = 7, kn = 46, ky = [[-.56, .62], [.57, .55], [-.6, -.42], [.6, -.5], [-.22, .95], [.25, 1.02], [0, -.95]], uyg = yazi.n - kalpler * kn;
  for (let i = 0; i < yazi.n; i++) {
    let a, b, o; if (i < uyg) { const q = nk[i % nk.length] ?? [0, 0]; a = (q[0] - c.width / 2 + Math.random() * 2) * ol; b = -(q[1] - c.height / 2 + Math.random() * 2) * ol; o = q[0] / c.width; }
    else { const k = Math.floor((i - uyg) / kn), t = (i - uyg) % kn / kn * 6.2832, s = (.021 + .006 * (k % 3)) * Math.min(1, gen / 7); a = ky[k][0] * gen + 16 * Math.sin(t) ** 3 * s; b = ky[k][1] * (boy / 2 + 1) + (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s; o = -.001 - (6 - k) * .12; }
    yazi.h.setXYZW(i, m.x + sag.x * a, m.y + b, m.z + sag.z * a, o);
  }
  yazi.h.needsUpdate = true; yazi.u.uBas.value = U.uZaman.value; yazi.u.uBit.value = U.uZaman.value + 15; if (!surukleme) bak.hx = .2 + (dar ? .08 : 0); bipla(12);
}
const bipla = ms => { try { navigator.vibrate?.(ms); } catch {} };

// ------------------------------------------------------------ gün akışı
const zaman = { t: AYAR.baslangic ?? .3, hedef: null, akis: true };
const EVRE = [ // t, tepe, orta, ufuk, ışık, güneş rengi
  [0, '3f97e6', '9ad3f7', 'fdf3e4', [1.12, 1.10, 1.06], [.5, .45, .35]], [.32, '5fa9e4', 'cfe0ea', 'ffe2b0', [1.15, 1.07, .97], [.75, .5, .22]],
  [.52, '7a6da0', 'f0a08a', 'ffb466', [1.12, .92, .79], [.9, .42, .12]], [.66, '3d2347', 'b83c5c', 'fb5f42', [.92, .62, .62], [.8, .2, .1]],
  [.80, '171838', '4a3566', 'a55d84', [.46, .40, .56], [.1, .02, .05]], [1, '070a1d', '151c3e', '3a4474', [.17, .21, .36], [0, 0, 0]]].map(e => [e[0], ...e.slice(1, 4).map(hex), V(...e[4]), V(...e[5])]);
function gunuUygula(t) {
  let i = 0; while (i < EVRE.length - 2 && t > EVRE[i + 1][0]) i++; const a = EVRE[i], b = EVRE[i + 1], k = yumusak(0, 1, (t - a[0]) / (b[0] - a[0]));
  ['uUst', 'uOrta', 'uUfuk', 'uIsik', 'uGunRenk'].forEach((u, j) => U[u].value.copy(a[j + 1]).lerp(b[j + 1], k));
  U.uSis.value.copy(U.uUfuk.value).lerp(U.uOrta.value, .3); U.uGece.value = yumusak(.68, .97, t); U.uGunduz.value = 1 - yumusak(.2, .55, t);
  const g = 1 - t / .7, az = -.45; U.uGunYon.value.set(Math.sin(az) * Math.cos(g), Math.sin(g * .95) - .02, -Math.cos(az) * Math.cos(g)).normalize();
  const m = -.35 + yumusak(.66, 1, t) * .87; U.uAyYon.value.set(Math.sin(.42) * Math.cos(m), Math.sin(m), -Math.cos(.42) * Math.cos(m)).normalize();
  const dk = Math.round((13 + t * 8) * 60); $('saat').textContent = `${String(Math.floor(dk / 60)).padStart(2, '0')}:${String(dk % 60).padStart(2, '0')}`;
  if (document.activeElement !== $('gun') || !zaman.elde) $('gun').value = t; document.body.classList.toggle('gece', t > .74);
}

// ------------------------------------------------------------ yürüyüş ve bakış
const yer = V(YER.basla.x, 0, YER.basla.z), hiz = V(), bak = { x: -.05, y: 0, hx: null, hy: null }, tus = {}, kol = { x: 0, y: 0 };
let surukleme = null, hedefYer = null, giris = null, dikMod = false, adim = 0;
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return; tus[e.code] = 1; if (/Arrow|Space/.test(e.code) && e.target.type !== 'range') e.preventDefault(); if (e.code === 'Escape') kapat(); });
addEventListener('keyup', e => tus[e.code] = 0); addEventListener('blur', () => { for (const k in tus) tus[k] = 0; });
function engel(x, z) { return Math.hypot(x, z) > YER.sinir || goletIci(x, z) < 1.07 || Math.hypot(x - YER.agac.x, z - YER.agac.z) < .75; }
function yuru(dt) {
  let ix = (tus.KeyD || tus.ArrowRight ? 1 : 0) - (tus.KeyA || tus.ArrowLeft ? 1 : 0) + kol.x, iz = (tus.KeyW || tus.ArrowUp ? 1 : 0) - (tus.KeyS || tus.ArrowDown ? 1 : 0) - kol.y;
  const u = Math.hypot(ix, iz); if (u > 1) { ix /= u; iz /= u; }
  if (u > .1) { hedefYer = null; if (salincak.binili) salincaktanIn(); }
  let vx = (Math.cos(bak.y) * ix - Math.sin(bak.y) * iz), vz = (-Math.sin(bak.y) * ix - Math.cos(bak.y) * iz);
  if (hedefYer) { const dx = hedefYer.x - yer.x, dz = hedefYer.z - yer.z, l = Math.hypot(dx, dz); if (l < .3) hedefYer = null; else { vx = dx / l * Math.min(1, l); vz = dz / l * Math.min(1, l); } }
  const h = (tus.ShiftLeft || tus.ShiftRight ? 5.2 : 2.9), k = 1 - Math.exp(-dt * 6); hiz.x += (vx * h - hiz.x) * k; hiz.z += (vz * h - hiz.z) * k;
  const nx = yer.x + hiz.x * dt, nz = yer.z + hiz.z * dt;
  if (!engel(nx, nz)) { yer.x = nx; yer.z = nz; } else if (!engel(nx, yer.z)) { yer.x = nx; hiz.z = 0; } else if (!engel(yer.x, nz)) { yer.z = nz; hiz.x = 0; } else { hiz.set(0, 0, 0); hedefYer = null; }
  const s = Math.hypot(hiz.x, hiz.z); adim += s * dt * 2.1; return sakin ? 0 : Math.sin(adim * 1.9) * .028 * Math.min(1, s / 2);
}
const goz = 1.52, yumusakGiris = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
function kamera(dt) {
  if (bak.hx !== null) { bak.x += (bak.hx - bak.x) * (1 - Math.exp(-dt * 1.4)); if (Math.abs(bak.hx - bak.x) < .004) bak.hx = null; }
  if (giris !== null && giris < 1) {                       // gökten sarmal inişle bahçeye giriş
    giris = Math.min(1, giris + dt / (sakin ? .01 : 7)); const k = 1 - yumusakGiris(giris), a = 1.5 * k * k, y = yukseklik(yer.x, yer.z) + goz, uz = 34 * k;
    kam.position.set(yer.x + Math.sin(a) * uz, y + 21 * k, yer.z + Math.cos(a) * uz); kam.rotation.set(-.05 - .52 * Math.sin(Math.min(1, k * 1.25) * 1.57) * (k > 0 ? 1 : 0), a, 0); bak.x = -.05; bak.y = 0;
    if (giris === 1) document.body.classList.add('icerde'); return;
  }
  if (giris === null) { const a = .5 + Math.sin(U.uZaman.value * .05) * .15; kam.position.set(yer.x + Math.sin(1.5) * 34, yukseklik(yer.x, yer.z) + goz + 21, yer.z + Math.cos(1.5) * 34); kam.rotation.set(-.57, 1.5 + (a - .5) * .3, 0); return; }
  if (salincak.binili) {
    const a = salincak.aci, y = salincak.yon, L = salincak.boy - .75, v = salincak.pivot; kam.position.set(v.x - Math.sin(a) * L * Math.sin(y), v.y - Math.cos(a) * L, v.z - Math.sin(a) * L * Math.cos(y)); kam.rotation.set(bak.x + a * .22, bak.y, 0); yuru(0); return;
  }
  const s = yuru(dt); kam.position.set(yer.x, yukseklik(yer.x, yer.z) + goz + s, yer.z); kam.rotation.set(bak.x, bak.y, 0);
}
function salincagaBin() { salincak.binili = true; hedefYer = null; hiz.set(0, 0, 0); bak.hx = null; bak.x = -.02; bak.y = salincak.yon + Math.PI; }
function salincaktanIn() { salincak.binili = false; const v = salincak.pivot; yer.set(v.x + Math.sin(salincak.yon + Math.PI) * 1.4, 0, v.z + Math.cos(salincak.yon + Math.PI) * 1.4); }

// ------------------------------------------------------------ dokunuş: çiçek topla, dik, yürü, kayan yıldız
const isin = new T.Raycaster(), p2 = new T.Vector2(), tv = V();
function isinla(x, y) { p2.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); isin.setFromCamera(p2, kam); return isin.ray; }
function yereCarp(r) { for (let d = .4, o = 0; d < 70; o = d, d += .08 + d * .03) { r.at(d, tv); if (tv.y < yukseklik(tv.x, tv.z)) { let a = o, b = d; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; r.at(m, tv); tv.y < yukseklik(tv.x, tv.z) ? b = m : a = m; } return { p: r.at(b, V()), d: b }; } } return null; }
function cicekBul(r, enUzak) {
  let en = null, ed = enUzak; const o = r.origin, d = r.direction, z = U.uZaman.value;
  for (const q of parcalar) {
    if (q.m.distanceTo(o) > q.yari + 16 && q !== dikilen) continue;
    q.liste.forEach((c, i) => {
      if (c.t > 41 || z - q.iT.array[i] < .8) return; const dip = c.t === 40, x = c.x - o.x, y = c.y + (dip ? c.boy * .5 : Math.max(0, c.sap)) - o.y, w = c.z - o.z, a = x * d.x + y * d.y + w * d.z;
      if (a < .3 || a > ed || a > 15) return; const m = x * x + y * y + w * w - a * a, k = c.boy * (dip ? .25 : .43) + (dokunmatik ? a * .012 : 0); if (m < k * k) { ed = a; en = { q, i, c, p: V(c.x, c.y + (dip ? c.boy * .5 : Math.max(0, c.sap)), c.z) }; }
    });
  }
  return en;
}
let mesajNo = 0;
function dokun(x, y) {
  const r = isinla(x, y).clone(), zemin = yereCarp(r), c = cicekBul(r, zemin ? zemin.d + .6 : 15);
  if (dikMod && zemin) {
    const { x: a, z: b } = zemin.p; if (goletIci(a, b) < 1.08) return bildir('Gölet zaten nilüfer dolu');
    if (zemin.d > 18) return bildir('Biraz daha yakına dik'); const t = secili ?? AYAR.dikilecek[Math.floor(Math.random() * AYAR.dikilecek.length)];
    cicekDik(a, b, t); dalgaYap(a, b, .7); bipla(8); return;
  }
  if (c) {
    if (c.c.etiket === 'kalp') { dalgaYap(0, 0, 1.4); yaprakSac(c.p, c.c.t, 40, 1.5); return yaziYaz(AYAR.kalpYazilari[mesajNo++ % AYAR.kalpYazilari.length]); }
    return topla(c, x, y);
  }
  if (zemin) { dalgaYap(zemin.p.x, zemin.p.z, .8); if (goletIci(zemin.p.x, zemin.p.z) > 1.05) { if (salincak.binili) salincaktanIn(); hedefYer = zemin.p; } return; }
  if (U.uGece.value > .3) { const d = r.direction; U.uKay.value.set(d.x, d.y + .08, d.z, U.uZaman.value); const sa = V(Math.cos(bak.y), 0, -Math.sin(bak.y)).multiplyScalar(Math.random() < .5 ? 1 : -1); U.uKayB.value.set(sa.x * .8, -.32, sa.z * .8); bildir(AYAR.yildiz); }
  else for (let i = 0; i < 6; i++) yaprakSac(r.at(3.5 + Math.random() * 2, V()).add(V(Math.random() - .5, .6 + Math.random(), Math.random() - .5)), [4, 8, 10, 12, 15, 6][i], 12, .7);
}

// ------------------------------------------------------------ buket
let buket = depo.al('buket', []), secili = null;
const sprite = (t, gece = document.body.classList.contains('gece')) => { const c = document.createElement('canvas'); c.width = c.height = 200; c.getContext('2d').drawImage(kucuk[gece ? 'gece' : 'gunduz'], t % 8 * 200, (t >> 3) * 200, 200, 200, 0, 0, 200, 200); return c; };
function topla({ q, i, c, p }, x, y) {
  q.iT.array[i] = U.uZaman.value + 14; q.iT.needsUpdate = true;       // yerinde yenisi açar: bahçe hiç solmaz
  yaprakSac(p, c.t); dalgaYap(c.x, c.z, 1); bipla(10);
  buket.push(c.t); if (buket.length > 60) buket.shift(); depo.yaz('buket', buket); buketSayi();
  const s = sprite(c.t), h = $('bBuket').getBoundingClientRect(); s.className = 'ucan'; document.body.append(s);
  s.animate([{ transform: `translate(${x - 60}px,${y - 60}px) scale(.8)`, opacity: 1 }, { transform: `translate(${(x + h.left) / 2 - 60}px,${Math.min(y, h.top) - 130}px) scale(1.05) rotate(20deg)`, opacity: 1, offset: .45 }, { transform: `translate(${h.left + h.width / 2 - 60}px,${h.top + h.height / 2 - 60}px) scale(.16) rotate(70deg)`, opacity: .7 }], { duration: sakin ? 1 : 950, easing: 'cubic-bezier(.5,0,.4,1)' }).onfinish = () => s.remove();
  const n = AYAR.notlar[Math.floor(Math.random() * AYAR.notlar.length)]; bildir(TUR[c.t][0], buket.length % 4 === 1 ? n : '');
}
const buketSayi = () => { $('say').textContent = buket.length || ''; $('say').hidden = !buket.length; };
function buketCiz() {
  const c = $('buketTuval'), x = c.getContext('2d'), W = c.width, Hh = c.height, gece = document.body.classList.contains('gece'), R = D.rasgele(12), n = buket.length; x.clearRect(0, 0, W, Hh);
  const cx = W / 2, cy = Hh * .37, r = W * (.17 + .15 * Math.min(1, n / 24)), koy = (t, px, py, b, a) => { x.save(); x.translate(px, py); x.rotate(a); x.drawImage(kucuk[gece ? 'gece' : 'gunduz'], t % 8 * 200, (t >> 3) * 200, 200, 200, -b / 2, -b / 2, b, b); x.restore(); };
  x.lineCap = 'round'; for (let i = 0; i < Math.min(16, n + 3); i++) { x.strokeStyle = ['#4c7a35', '#5f8f41', '#3d6a2e'][i % 3]; x.lineWidth = 7; const k = (i / 15 - .5); x.beginPath(); x.moveTo(cx + k * r * 1.2, cy); x.quadraticCurveTo(cx + k * 30, Hh * .68, cx - k * 150, Hh * .95); x.stroke(); }
  for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283; koy([42, 46, 43, 47][i % 4], cx + Math.cos(a) * r * 1.12, cy + Math.sin(a) * r * .92, r * 1.05, a + 1.57); }
  const s = buket.map((t, i) => { const q = Math.sqrt((i + .5) / Math.max(n, 5)), a = i * 2.39996; return [t, cx + Math.cos(a) * q * r * 1.05, cy + Math.sin(a) * q * r * .92, q]; }).sort((a, b) => b[3] - a[3]);
  const b = Math.min(W * .34, r * 3.1 / Math.sqrt(Math.max(3, n)) + W * .10); x.shadowColor = gece ? 'rgba(255,90,190,.55)' : 'rgba(30,10,20,.4)'; x.shadowBlur = gece ? 26 : 16; x.shadowOffsetY = gece ? 0 : 6; for (const [t, px, py] of s) koy(t, px, py, b * (.9 + R() * .25), (R() - .5) * .9); x.shadowColor = 'transparent';
  const g = x.createLinearGradient(cx - 140, 0, cx + 140, 0); g.addColorStop(0, '#e7b7c4'); g.addColorStop(.45, '#fff1f0'); g.addColorStop(1, '#d999ad'); x.fillStyle = g; // kağıt sarım
  x.beginPath(); x.moveTo(cx - r * .98, cy + r * .72); x.quadraticCurveTo(cx - r * .3, cy + r * 1.12, cx, cy + r * 1.02); x.quadraticCurveTo(cx + r * .3, cy + r * 1.12, cx + r * .98, cy + r * .72); x.lineTo(cx + 40, Hh * .80); x.lineTo(cx - 40, Hh * .80); x.fill(); x.fillStyle = 'rgba(190,90,120,.16)'; x.beginPath(); x.moveTo(cx, cy + r * 1.02); x.lineTo(cx + r * .98, cy + r * .72); x.lineTo(cx + 40, Hh * .8); x.lineTo(cx - 6, Hh * .8); x.fill();
  x.fillStyle = '#c2264f'; x.fillRect(cx - 44, Hh * .755, 88, 24); for (const k of [-1, 1]) { x.beginPath(); x.moveTo(cx, Hh * .767); x.bezierCurveTo(cx + k * 40, Hh * .69, cx + k * 120, Hh * .72, cx + k * 96, Hh * .775); x.bezierCurveTo(cx + k * 80, Hh * .81, cx + k * 30, Hh * .80, cx, Hh * .767); x.fill(); x.beginPath(); x.moveTo(cx, Hh * .77); x.lineTo(cx + k * 72, Hh * .9); x.lineTo(cx + k * 44, Hh * .905); x.lineTo(cx, Hh * .79); x.fill(); } x.fillStyle = '#e24a72'; x.beginPath(); x.arc(cx, Hh * .768, 15, 0, 7); x.fill();
}

// ------------------------------------------------------------ arayüz
let bz; function bildir(a, b = '') { $('bAd').textContent = a; $('bNot').textContent = b; $('bildirim').classList.add('ac'); clearTimeout(bz); bz = setTimeout(() => $('bildirim').classList.remove('ac'), b ? 4200 : 2000); }
function kapat() { for (const d of document.querySelectorAll('.panel.ac')) d.classList.remove('ac'); dikAc(false); }
function ac(id) { const v = !$(id).classList.contains('ac'); kapat(); $(id).classList.toggle('ac', v); return v; }
function dikAc(v) { dikMod = v; $('bDik').setAttribute('aria-pressed', v); $('tohumlar').classList.toggle('ac', v); }
$('bBuket').onclick = () => { if (ac('buket')) { $('buketBos').hidden = !!buket.length; $('buketTuval').hidden = !buket.length; $('buketBosalt').hidden = !buket.length; $('buketNot').textContent = buket.length ? `${buket.length} çiçek, hepsi senin` : ''; if (buket.length) buketCiz(); } };
$('buketBosalt').onclick = () => { buket = []; depo.yaz('buket', buket); buketSayi(); kapat(); bildir('Yeni bir buket', 'Çiçekler bahçede yeniden açtı'); };
$('bDik').onclick = () => { const v = !dikMod; kapat(); dikAc(v); if (v) bildir('Çiçek dik', 'Dokunduğun yerde bir çiçek açar'); };
$('bYaz').onclick = () => { if (ac('yaz')) $('metin').focus({ preventScroll: true }); };
$('yazForm').onsubmit = e => { e.preventDefault(); const m = $('metin').value || AYAR.kalpYazilari[0]; $('metin').blur(); $('metin').value = ''; kapat(); yaziYaz(m); };
$('bBilgi').onclick = () => ac('bilgi');
for (const k of document.querySelectorAll('[data-kapat]')) k.onclick = kapat;
$('gun').oninput = e => { zaman.t = +e.target.value; zaman.hedef = null; zaman.akis = false; };
$('gun').onchange = e => e.target.blur();
$('gunes').onclick = () => { zaman.hedef = .12; zaman.akis = false; }; $('ayDugme').onclick = () => { zaman.hedef = 1; zaman.akis = false; };
let yakinda = null;
$('bYakin').onclick = () => { if (yakinda === 'salincak') salincagaBin(); else if (yakinda === 'in') salincaktanIn(); else if (yakinda === 'golet') { dilekUcur(); if (zaman.t < .7) { zaman.hedef = .9; zaman.akis = false; } bildir(AYAR.dilek); } };
function yakinBak() {
  const g = goletIci(yer.x, yer.z), s = Math.hypot(yer.x - salincak.pivot.x, yer.z - salincak.pivot.z), y = salincak.binili ? 'in' : s < 3.2 ? 'salincak' : g < 1.6 ? 'golet' : null;
  if (y !== yakinda) { yakinda = y; $('bYakin').textContent = { salincak: 'Salıncağa bin', in: 'Salıncaktan in', golet: 'Dilek feneri uçur' }[y] ?? ''; $('bYakin').classList.toggle('ac', !!y); }
}

// işaretçi: sürükle = bak, dokun = etkileşim
const tuval = $('sahne');
tuval.addEventListener('pointerdown', e => { if (giris === null || giris < 1 || surukleme) return; surukleme = { id: e.pointerId, x: e.clientX, y: e.clientY, bx: e.clientX, by: e.clientY, t: performance.now(), yol: 0 }; tuval.setPointerCapture(e.pointerId); bak.hx = null; isaret(e, 1); if (!dikMod) for (const d of document.querySelectorAll('.panel.ac')) d.classList.remove('ac'); document.activeElement?.blur?.(); });
tuval.addEventListener('pointermove', e => { if (surukleme?.id === e.pointerId) { const s = surukleme, dx = e.clientX - s.x, dy = e.clientY - s.y; s.yol += Math.abs(dx) + Math.abs(dy); s.x = e.clientX; s.y = e.clientY; if (s.yol > 6) { const k = (dokunmatik ? .0052 : .0036); bak.y += dx * k; bak.x = Math.max(-1.25, Math.min(1.2, bak.x + dy * k)); } } isaret(e, surukleme ? 1 : .7); });
const birak = e => { if (surukleme?.id !== e.pointerId) return; const s = surukleme; surukleme = null; if (e.type === 'pointerup' && s.yol < 9 && performance.now() - s.t < 450) dokun(e.clientX, e.clientY); if (e.pointerType !== 'mouse') dokunG = 0; };
tuval.addEventListener('pointerup', birak); tuval.addEventListener('pointercancel', birak); tuval.addEventListener('pointerleave', () => { if (!surukleme) dokunG = 0; }); tuval.addEventListener('contextmenu', e => e.preventDefault());
let dokunG = 0, sonIsaret = 0;
function isaret(e, g) { const n = performance.now(); if (n - sonIsaret < 30 || !(giris >= 1)) return; sonIsaret = n; const y = yereCarp(isinla(e.clientX, e.clientY)); if (y && y.d < 16) { U.uDokun.value.x = y.p.x; U.uDokun.value.y = y.p.z; dokunG = g; } else dokunG = 0; }
// dokunmatik yürüme kolu
const K = $('kol'), KT = $('kolTopu'); let kolId = null;
const kolOyna = e => { const r = K.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width * .36), y = (e.clientY - r.top - r.height / 2) / (r.height * .36); const u = Math.hypot(x, y); if (u > 1) { x /= u; y /= u; } kol.x = x; kol.y = y; KT.style.transform = `translate(${x * 36}%,${y * 36}%)`.replaceAll('%', 'px'); };
K.addEventListener('pointerdown', e => { kolId = e.pointerId; K.setPointerCapture(kolId); kolOyna(e); }); K.addEventListener('pointermove', e => { if (e.pointerId === kolId) kolOyna(e); });
for (const t of ['pointerup', 'pointercancel']) K.addEventListener(t, () => { kolId = null; kol.x = kol.y = 0; KT.style.transform = ''; });

// ------------------------------------------------------------ parıltı (bloom) ve kare döngüsü
const eSahne = new T.Scene(), eKam = new T.Camera(), eTab = new T.Mesh(new T.PlaneGeometry(2, 2)); eTab.frustumCulled = false; eSahne.add(eTab);
const eM = (f, u) => new T.ShaderMaterial({ vertexShader: G.ekranV, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
const mK = eM(G.kucultF, { tK: { value: null }, uP: { value: new T.Vector2() }, uEsik: { value: 0 } }), mB = eM(G.buyutF, { tK: { value: null }, uP: { value: new T.Vector2() } }); mB.blending = T.AdditiveBlending; mB.transparent = true;
const mS = eM(G.sonF, { tK: { value: null }, tB: { value: null }, uGuc: { value: 0 }, uZaman: U.uZaman, uGece: U.uGece });
let ana, zincir = [], oran = Math.min(devicePixelRatio, hafif ? 1.5 : 1.75);
function boyutla() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return; cizici.setPixelRatio(oran); cizici.setSize(w, h, false); kam.aspect = w / h; kam.fov = kam.aspect < .8 ? 68 : 58; kam.updateProjectionMatrix();
  const W = Math.floor(w * oran), Hh = Math.floor(h * oran); U.uOlcek.value = Hh; ana?.dispose(); zincir.forEach(z => z.dispose());
  ana = new T.WebGLRenderTarget(W, Hh, { type: T.HalfFloatType, samples: hafif ? 2 : 4 }); zincir = []; for (let i = 1; i <= 6; i++) zincir.push(new T.WebGLRenderTarget(Math.max(2, W >> i), Math.max(2, Hh >> i), { type: T.HalfFloatType, depthBuffer: false }));
}
const gec = (m, hd) => { eTab.material = m; cizici.setRenderTarget(hd); cizici.render(eSahne, eKam); };
function ciz() {
  cizici.setRenderTarget(ana); cizici.clear(); cizici.render(sahne, kam);
  let k = ana; zincir.forEach((z, i) => { mK.uniforms.tK.value = k.texture; mK.uniforms.uP.value.set(1 / k.width, 1 / k.height); mK.uniforms.uEsik.value = i ? 0 : .78 - .10 * U.uGece.value; gec(mK, z); k = z; });
  for (let i = zincir.length - 1; i > 0; i--) { mB.uniforms.tK.value = zincir[i].texture; mB.uniforms.uP.value.set(1 / zincir[i].width, 1 / zincir[i].height); gec(mB, zincir[i - 1]); }
  mS.uniforms.tK.value = ana.texture; mS.uniforms.tB.value = zincir[0].texture; mS.uniforms.uGuc.value = .03 + .25 * U.uGece.value; gec(mS, null);
}
let son = 0, kareNo = 0, olcum = 0, olcN = 0;
function guncelle(dt) {
  U.uZaman.value += dt;
  if (zaman.hedef !== null) { const d = zaman.hedef - zaman.t; zaman.t += Math.sign(d) * Math.min(Math.abs(d), dt * .17); if (Math.abs(d) < .001) zaman.hedef = null; }
  else if (zaman.akis && giris >= 1) { zaman.t += dt / 150; if (zaman.t >= 1) { zaman.t = 1; zaman.akis = false; } }
  gunuUygula(zaman.t); kamera(dt); kam.updateMatrixWorld(); U.uKam.value.copy(kam.position);
  U.uDokun.value.z += (dokunG - U.uDokun.value.z) * (1 - Math.exp(-dt * 7));
  const ge = salincak.binili ? .52 : .05, w = Math.sqrt(9.8 / salincak.boy); salincak.faz = (salincak.faz ?? 0) + dt * w; salincak.gen = (salincak.gen ?? .05) + (ge - (salincak.gen ?? .05)) * (1 - Math.exp(-dt * .5)); salincak.aci = Math.sin(salincak.faz) * salincak.gen; salincakCiz();
  if (kareNo++ % 12 === 0) { for (const q of parcalar) { const d = Math.max(0, q.m.distanceTo(kam.position) - q.yari); q.bas.renderOrder = 20 + Math.min(200, d | 0); if (q.sap) { q.sap.renderOrder = q.bas.renderOrder; q.sap.visible = d < 30; } } if (giris >= 1) yakinBak(); }
}
function dongu(ms) {
  requestAnimationFrame(dongu); const g = Math.min(.25, (ms - son) / 1000); son = ms; const dt = Math.min(.1, g); if (document.hidden || window.__dur) return;
  guncelle(dt); ciz();
  if (g < .2) { olcum += g; if (++olcN === 50) { const o = olcum / 50; if (o > 1 / 34 && oran > .8) { oran = Math.max(.8, oran * .85); boyutla(); } else if (o > 1 / 26 && cimGeo.instanceCount > 15000) cimGeo.instanceCount = Math.floor(cimGeo.instanceCount * .6); olcum = olcN = 0; } }
}

// ------------------------------------------------------------ başlangıç
async function basla() {
  const [a, b, c] = await Promise.all(['gunduz', 'gece', 'maske'].map(resim)); U.tGun.value = dokuYap(a, 'gunduz'); U.tGec.value = dokuYap(b, 'gece'); U.tMas.value = dokuYap(c, 'maske');
  kucukHazirla(); await bekle(0); bahceyiKur(); dogayiKur(); canlilariKur(); boyutla(); buketSayi();
  $('kacCicek').textContent = `${(Math.floor(cicekSayisi / 1000) * 1000).toLocaleString('tr-TR')}’den fazla çiçek, hepsi senin için`;
  $('tohumlar').replaceChildren(...[null, ...AYAR.dikilecek].map(t => { const d = document.createElement('button'); d.type = 'button'; d.setAttribute('aria-pressed', t === null); if (t === null) d.textContent = 'Karışık'; else { d.append(sprite(t, false)); d.setAttribute('aria-label', TUR[t][0]); } d.onclick = () => { secili = t; for (const k of $('tohumlar').children) k.setAttribute('aria-pressed', k === d); }; return d; }));
  addEventListener('resize', () => { clearTimeout(boyutla.z); boyutla.z = setTimeout(boyutla, 120); });
  cizici.compile(sahne, kam); requestAnimationFrame(t => { son = t; dongu(t); });
  await bekle(60); document.body.classList.add('hazir'); $('gir').disabled = false; $('gir').textContent = AYAR.dugme;
}
$('gir').onclick = () => { giris = 0; document.body.classList.add('girdi'); setTimeout(() => bildir(dokunmatik ? 'Hoş geldin' : 'Hoş geldin', dokunmatik ? 'Soldaki çemberle yürü, kaydırarak bak, çiçeklere dokun' : 'W A S D ile yürü, sürükleyerek bak, çiçeklere tıkla'), sakin ? 300 : 7400); };
basla().catch(e => { console.error(e); $('gir').textContent = 'Bahçe açılamadı'; $('hata').textContent = 'Sayfayı yenilemeyi dene. Tarayıcı 3B görüntüyü desteklemiyor olabilir.'; });

window.bahce = { // sınama ve ince ayar için
  git(x, z, yaw = 0, pitch = -.05) { giris = 1; document.body.classList.add('hazir', 'girdi', 'icerde'); yer.set(x, 0, z); bak.y = yaw; bak.x = pitch; hedefYer = null; hiz.set(0, 0, 0); }, saat(t) { zaman.t = t; zaman.hedef = null; zaman.akis = false; }, ilerlet(s, n = 1) { for (let i = 0; i < n; i++) guncelle(s / n); ciz(); }, yaziYaz, dokun, dilekUcur, salincagaBin, zaman, yer, bak, get bilgi() { return { cicekSayisi, parca: parcalar.length, cagri: cizici.info.render, buket: buket.length, dikilen: dikilen?.liste.length, oran, salincak: salincak.binili, giris }; },
};
