// Bahçenin haritası: arazi, patika, gölet, tür bilgileri ve çiçeklerin yerleşimi.
export const COLS = 8, ROWS = 6;

// Dokudaki sıra ile aynı: [ad, boy(m), sap(m), grup]
export const TUR = [
  ['Kırmızı gül', .5, .62, 'gul'], ['Kadife gül', .48, .6, 'gul'], ['Kırmızı gül', .5, .6, 'gul'], ['Fuşya gül', .48, .62, 'gul'],
  ['Pembe gül', .5, .64, 'gul'], ['Gün batımı gülü', .48, .62, 'gul'], ['Pudra gül', .46, .58, 'gul'], ['Beyaz gül', .46, .62, 'gul'],
  ['Bahçe gülü', .46, .56, 'gul'], ['Krem gül', .46, .64, 'gul'], ['Şakayık', .58, .56, 'sakayik'], ['Mor şakayık', .56, .54, 'sakayik'],
  ['Şeftali gülü', .46, .5, 'dugun'], ['Düğün çiçeği', .4, .48, 'dugun'], ['Pembe düğün çiçeği', .42, .5, 'dugun'], ['Pembe dalya', .54, .66, 'dalya'],
  ['Ponpon dalya', .48, .66, 'dalya'], ['Mor dalya', .54, .68, 'dalya'], ['Yıldız dalya', .54, .66, 'dalya'], ['Kozmos', .42, .7, 'kir'],
  ['Beyaz kozmos', .4, .7, 'kir'], ['Beyaz zambak', .56, .74, 'zambak'], ['Turuncu zambak', .52, .72, 'zambak'], ['Gün zambağı', .52, .7, 'zambak'],
  ['Mavi ortanca', .66, .5, 'ortanca'], ['Fuşya ortanca', .64, .5, 'ortanca'], ['Lale', .36, .56, 'lale'], ['Turuncu lale', .38, .52, 'lale'],
  ['Kadife çiçeği', .4, .42, 'kadife'], ['Alacalı kadife', .38, .4, 'kadife'], ['Ayçiçeği', .7, 1.12, 'aycicegi'], ['Papatya', .34, .5, 'kir'],
  ['Gerbera', .42, .56, 'kir'], ['Orkide', .42, .56, 'egzotik'], ['Hibiskus', .5, .56, 'egzotik'], ['Kaliforniya gelinciği', .34, .46, 'kadife'],
  ['Nilüfer', .62, .16, 'su'], ['Mor nilüfer', .56, .12, 'su'], ['Manolya', .48, .72, 'egzotik'], ['Plumeria', .36, .48, 'egzotik'],
  ['Acı bakla', .95, 0, 'lavanta'], ['Kiraz çiçeği', .7, 0, 'agac'], ['Eğrelti', .8, 0, 'yesil'], ['Eğrelti', .8, 0, 'yesil'],
  ['Kelebek', .3, 0, 'x'], ['Kırlangıçkuyruk', .3, 0, 'x'], ['Yaprak', .62, 0, 'yesil'], ['Yaprak', .7, 0, 'yesil'],
];
export const grup = {};
TUR.forEach((t, i) => (grup[t[3]] ??= []).push(i));

export function rasgele(seed) {           // küçük, tekrarlanabilir rastgele sayı üreteci
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export const yumusak = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- Yer işaretleri
export const YER = {
  basla: { x: 0, z: 40 }, kemer: { x: 0, z: 27 }, kalp: { x: 0, z: 0 },
  golet: { x: -25, z: -17, r: 8.4 }, agac: { x: 25, z: -14 }, sinir: 64,
};

// ---- Arazi (GLSL eşi: YUKSEKLIK_GLSL)
export function yukseklik(x, z) {
  const r = Math.hypot(x, z), g = Math.hypot(x - YER.golet.x, z - YER.golet.z);
  let h = .5 * Math.sin(x * .06 + 1) * Math.cos(z * .05) + .3 * Math.sin(x * .11 - z * .09);
  h *= yumusak(12, 21, g);
  return h + yumusak(56, 170, r) * (7 + 3 * Math.sin(x * .03) + 3 * Math.cos(z * .027));
}
export const YUKSEKLIK_GLSL = `
float yukseklik(vec2 p){
  float r=length(p), g=length(p-vec2(${YER.golet.x.toFixed(1)},${YER.golet.z.toFixed(1)}));
  float h=.5*sin(p.x*.06+1.)*cos(p.y*.05)+.3*sin(p.x*.11-p.y*.09);
  h*=smoothstep(12.,21.,g);
  return h+smoothstep(56.,170.,r)*(7.+3.*sin(p.x*.03)+3.*cos(p.y*.027));
}`;

// ---- Kalp biçimli gölet: <1 içerisi
export function goletIci(x, z) {
  const u = (x - YER.golet.x) / YER.golet.r, v = -(z - YER.golet.z) / YER.golet.r + .12;
  const a = Math.atan2(u, v), r = Math.hypot(u, v), s = Math.abs(a) / Math.PI;
  const sinir = (13 * s - 22 * s * s + 10 * s * s * s) / (6 - 5 * s);     // kutupsal kalp
  return r / Math.max(.05, sinir * 1.28 + .16);
}

// ---- Patika: kapalı bir gezinti yolu
const DUGUM = [[0, 46], [0, 34], [0, 22], [4, 11], [6.2, 1], [13, -5], [20, -6.5], [24, -8.5], [17, -17], [7, -25], [-5, -28], [-13, -23.5], [-15.5, -14], [-13, -6], [-6.2, 0], [-4, 11], [0, 22]];
export const PATIKA = [];
for (let i = 0; i < DUGUM.length - 1; i++) {
  const P = k => DUGUM[Math.min(DUGUM.length - 1, Math.max(0, k))], a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2);
  for (let k = 0; k < 14; k++) {
    const t = k / 14, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
    PATIKA.push([f(0), f(1)]);
  }
}
// Uzaklıkları bir ızgarada önceden hesapla
const H = 256, G = 150;                      // hücre sayısı, metre
export const HARITA = { n: H, g: G, veri: new Uint8Array(H * H * 4) };
const uz = new Float32Array(H * H);
for (let j = 0; j < H; j++) for (let i = 0; i < H; i++) {
  const x = (i + .5) / H * G - G / 2, z = (j + .5) / H * G - G / 2; let m = 1e9;
  for (const p of PATIKA) { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < m) m = d; }
  m = Math.sqrt(m);
  m = Math.min(m, Math.max(0, Math.hypot(x - YER.agac.x, z - YER.agac.z) - 3.6), Math.max(0, Math.hypot(x, z) - 2.3)); // ağaç altı ve kalp çevresi açık
  uz[j * H + i] = m;
  const k = (j * H + i) * 4;
  HARITA.veri[k] = Math.min(255, m * 60);
  HARITA.veri[k + 1] = Math.min(255, goletIci(x, z) * 128); HARITA.veri[k + 3] = 255;
}
export function patikaUzak(x, z) {
  const i = Math.floor((x + G / 2) / G * H), j = Math.floor((z + G / 2) / G * H);
  return i < 0 || j < 0 || i >= H || j >= H ? 99 : uz[j * H + i];
}

// ---- Çiçek tarhları: her tarhın ağırlıklı bir türü var
const R = rasgele(2024);
const sirali = ['gul', 'sakayik', 'dugun', 'dalya', 'kir', 'zambak', 'ortanca', 'lale', 'kadife', 'aycicegi', 'egzotik', 'gul', 'sakayik', 'kir', 'lavanta', 'dalya'];
const tarh = [];
for (let i = 0; i < 230; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 215; tarh.push([Math.cos(a) * r, Math.sin(a) * r, sirali[i % sirali.length], Math.floor(R() * 99)]); }
tarh.push([-5, 37, 'gul', 0], [5, 38, 'sakayik', 0], [-8, 30, 'dugun', 0], [8, 30, 'gul', 4], [-9, 44, 'zambak', 0], [10, 44, 'dalya', 1], [-5, 14, 'lale', 0], [9, 14, 'ortanca', 0], [0, 7, 'kir', 3], [16, -13, 'sakayik', 1], [30, -20, 'lavanta', 0], [-17, -10, 'gul', 0]);
const HEPSI = ['gul', 'gul', 'sakayik', 'dugun', 'dalya', 'kir', 'zambak', 'ortanca', 'lale', 'kadife', 'egzotik'].flatMap(g => grup[g]);
function tur(x, z, rnd) {
  const wx = x + 3 * Math.sin(z * .21), wz = z + 3 * Math.sin(x * .17); let b = 1e9, t;
  for (const s of tarh) { const d = (s[0] - wx) ** 2 + (s[1] - wz) ** 2; if (d < b) { b = d; t = s; } }
  const uzak = Math.hypot(x, z) > 60;
  if (rnd() < (uzak ? .12 : .42)) return HEPSI[Math.floor(rnd() * HEPSI.length)];
  const g = grup[t[2]]; return g[(t[3] + (rnd() < .65 ? 0 : Math.floor(rnd() * g.length))) % g.length];
}

// Yerleşim: {x,y,z,boy,sap,tur,tohum} listesi
export function ek(L, x, y, z, boy, sap, t, tohum, etiket) { L.push({ x, y, z, boy, sap, t, tohum, etiket }); }
export function cicekleriDik(aralik) {
  const rnd = rasgele(77), L = [];
  const halka = (ic, dis, a, buyut) => {
    for (let x = -dis; x < dis; x += a) for (let z = -dis; z < dis; z += a) {
      const px = x + (rnd() - .5) * a * 1.1, pz = z + (rnd() - .5) * a * 1.1, r = Math.hypot(px, pz);
      if (r < ic || r >= dis) { continue; }
      const p = patikaUzak(px, pz), g = goletIci(px, pz);
      if (p < 1.12 + rnd() * .25 || g < 1.1) continue;
      const y = yukseklik(px, pz), yakin = yumusak(3.4, 1.1, p), t = tur(px, pz, rnd), T = TUR[t], b = (.82 + rnd() * .42) * buyut;
      const alcak = 1 - .3 * yakin;                             // patika kenarı alçak, arkası yüksek
      if (rnd() < .86) ek(L, px, y, pz, T[1] * b, T[2] * (.75 + rnd() * .55) * alcak * (buyut > 1 ? 1.3 : 1), t, rnd());
      if (buyut === 1 && rnd() < .42) { const f = grup.yesil[Math.floor(rnd() * 4)]; ek(L, px + (rnd() - .5) * .4, y - .05, pz + (rnd() - .5) * .4, TUR[f][1] * (.7 + rnd() * .5), 0, f, rnd()); }
    }
  };
  halka(0, 62, aralik, 1); halka(62, 105, aralik * 1.9, 1.55); halka(105, 210, aralik * 4.1, 3);
  return L;
}

// Güllerden kemerler, kalp ve göletin nilüferleri
export function ozelCicekler() {
  const rnd = rasgele(5), L = [], gul = [0, 1, 3, 4, 6, 7, 8, 9, 12, 14], yaprak = [42, 46, 46];
  const tup = (cx, cy, cz, r, n, turler, boy, etiket, yap = .3) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, b = Math.acos(2 * rnd() - 1), q = r * (.75 + rnd() * .4), ye = rnd() < yap;
      const t = ye ? yaprak[Math.floor(rnd() * 3)] : turler[Math.floor(rnd() * turler.length)];
      ek(L, cx + Math.cos(a) * Math.sin(b) * q, cy + Math.cos(b) * q - (ye ? boy * .5 : 0), cz + Math.sin(a) * Math.sin(b) * q, boy * (.75 + rnd() * .5) * (ye ? 1.15 : 1), -1, t, rnd(), etiket);
    }
  };
  for (let k = 0; k < 5; k++) {                         // kemer tüneli
    const z = YER.kemer.z + 3.6 - k * 1.8, y = yukseklik(0, z), renk = [[4, 6, 12, 8], [7, 9, 6], [0, 3, 4], [7, 9, 12], [4, 8, 10]][k];
    for (let i = 0; i <= 40; i++) { const a = Math.PI * i / 40, x = -Math.cos(a) * 1.75, h = Math.pow(Math.sin(a), .7) * 2.75; tup(x, y + h + .1, z, .2, i % 2 ? 4 : 5, renk, .38, 'kemer'); }
  }
  const s = .185, y0 = yukseklik(0, 0) + 3.25;            // kalp anıtı
  for (let i = 0; i < 120; i++) {
    const a = i / 120 * 6.283, x = 16 * Math.sin(a) ** 3, y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
    tup(x * s, y0 + y * s, 0, .26, 6, [0, 1, 3, 4, 0, 6], .42, 'kalp', .18);
  }
  for (let i = 0, n = 0; i < 900 && n < 46; i++) {          // nilüferler
    const x = YER.golet.x + (rnd() - .5) * 2.6 * YER.golet.r, z = YER.golet.z + (rnd() - .5) * 2.6 * YER.golet.r;
    if (goletIci(x, z) > .86) continue; n++;
    const t = grup.su[rnd() < .6 ? 0 : 1]; ek(L, x, .06, z, TUR[t][1] * (.8 + rnd() * .5), TUR[t][2], t, rnd(), 'nilufer');
  }
  return L;
}
