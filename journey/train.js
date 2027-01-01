// if塾 特別ラッピングの特急列車（赤い車体・黒い窓帯・大きな前面ガラス・金の線）。3両（先頭・中間・最後尾）。
// 座標: 各車両は「前 = -z」。長さ L、足もと（レールの上面）が y = 0。
import * as THREE from 'three';

const L = 14, NL = 6.2, W = 1.5, Y0 = 0.62, YS = 3.5, YT = 4.12, YB = 2.32;   // 車体長 / 先頭の長さ / 半幅 / 床下 / 肩 / 屋根 / 前面ガラスの下端

// ---- 側面のラッピング絵（窓帯・金の線・ロゴ・コード柄）----
function wrapTexture(kind) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const logo = new Image(); logo.src = new URL('./img/ifjuku-logo.webp', import.meta.url).href;
  const draw = () => {
    const Wc = c.width, H = c.height;
    const base = g.createLinearGradient(0, 0, 0, H); base.addColorStop(0, '#7d0c16'); base.addColorStop(0.45, '#c2141f'); base.addColorStop(1, '#8e0e18'); g.fillStyle = base; g.fillRect(0, 0, Wc, H);
    // 細い横じま（窓の下のよろい戸のような筋）
    g.strokeStyle = 'rgba(40,0,6,.5)'; g.lineWidth = 3; for (let y = 262; y < 330; y += 11) { g.beginPath(); g.moveTo(0, y); g.lineTo(Wc, y); g.stroke(); }
    if (kind !== 'nose') {
    // 黒い窓帯と窓
    g.fillStyle = '#12090b'; g.fillRect(0, 40, Wc, 212);
    const win = g.createLinearGradient(0, 60, 0, 236); win.addColorStop(0, '#2b4a66'); win.addColorStop(0.5, '#0c1a28'); win.addColorStop(1, '#1d3a50');
    const x0 = kind === 'mid' ? 150 : 330, x1 = Wc - 150, n = kind === 'mid' ? 11 : 10, pw = (x1 - x0) / n;
    for (let i = 0; i < n; i++) { g.fillStyle = win; g.fillRect(x0 + i * pw + 8, 60, pw - 16, 176); g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.moveTo(x0 + i * pw + 8, 60); g.lineTo(x0 + i * pw + pw * 0.5, 60); g.lineTo(x0 + i * pw + 8, 180); g.fill(); }
    // とびら（細い金のふち）
    g.strokeStyle = '#d9b25a'; g.lineWidth = 4; for (const dx of kind === 'mid' ? [60, Wc - 130] : [Wc - 130]) { g.fillStyle = '#a3111b'; g.fillRect(dx, 44, 70, 420); g.strokeRect(dx, 44, 70, 420); g.fillStyle = win; g.fillRect(dx + 14, 70, 42, 150); }
    }
    // 金の線
    g.fillStyle = '#e2bb62'; g.fillRect(0, 344, Wc, 7); g.fillStyle = 'rgba(226,187,98,.55)'; g.fillRect(0, 358, Wc, 3);
    // 炎のラッピング: 車体の下から炎が激しく舞い上がり、飛び散る火の粉は上へ行くほどデジタルな模様（四角い粒・0と1・回路の線）になる
    let seed = kind === 'mid' ? 7 : 3; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    g.save(); g.globalCompositeOperation = 'lighter';
    const glow = g.createLinearGradient(0, H, 0, 250); glow.addColorStop(0, 'rgba(255,110,0,.5)'); glow.addColorStop(0.5, 'rgba(255,70,0,.28)'); glow.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = glow; g.fillRect(0, 250, Wc, H - 250);
    for (const [n, hMin, hMax, wMin, wMax, c0, c1] of [[60, 220, 470, 70, 160, 'rgba(255,60,0,.85)', 'rgba(200,20,0,0)'], [52, 160, 360, 55, 130, 'rgba(255,140,10,.9)', 'rgba(255,80,0,0)'], [44, 100, 260, 40, 100, 'rgba(255,214,60,.95)', 'rgba(255,150,0,0)'], [26, 40, 120, 22, 54, 'rgba(255,250,200,.7)', 'rgba(255,220,80,0)']]) {
      for (let k = 0; k < n; k++) { const x = rnd() * (Wc + 100) - 50, w = wMin + rnd() * (wMax - wMin), h = hMin + rnd() * (hMax - hMin) * (0.55 + 0.45 * Math.sin(x / 190 + n) ** 2), lean = (rnd() - 0.5) * w * 1.3, wig = (rnd() - 0.5) * w * 0.9;
        const gr = g.createLinearGradient(0, H, 0, H - h); gr.addColorStop(0, c0); gr.addColorStop(0.55, c0.replace(/[\d.]+\)$/, '.6)')); gr.addColorStop(1, c1); g.fillStyle = gr;
        g.beginPath(); g.moveTo(x, H + 4); g.bezierCurveTo(x - w * 0.1, H - h * 0.35, x + w * 0.5 + wig, H - h * 0.6, x + w * 0.5 + lean, H - h); g.bezierCurveTo(x + w * 0.5 - wig * 0.4, H - h * 0.55, x + w * 1.1, H - h * 0.3, x + w, H + 4); g.fill(); } }
    g.restore();
    // 火の粉: 下のほうは丸い火の粒、上へ行くほど四角い粒・0と1・回路の線に変わる
    g.textBaseline = 'middle'; g.textAlign = 'center';
    for (let k = 0; k < 420; k++) { const x = rnd() * Wc, t = Math.pow(rnd(), 1.5), y = 300 - t * 285, sz = 4 + rnd() * 13 * (1 - t * 0.55), hot = rnd(), col = hot > 0.7 ? '#fff6c8' : hot > 0.35 ? '#ffd24a' : '#ff8a1e';
      g.globalAlpha = 0.95 - t * 0.5; g.fillStyle = col; g.strokeStyle = col;
      if (t < 0.18) { g.beginPath(); g.arc(x, y, sz * 0.45, 0, 7); g.fill(); }
      else { const m = rnd(); if (m < 0.5) g.fillRect(Math.round(x / 8) * 8, Math.round(y / 8) * 8, Math.round(sz), Math.round(sz));
        else if (m < 0.68) { g.lineWidth = 2; g.strokeRect(Math.round(x / 8) * 8, Math.round(y / 8) * 8, sz + 4, sz + 4); }
        else if (m < 0.86) { g.font = `400 ${Math.round(16 + sz)}px 'DotGothic16', monospace`; g.fillText(rnd() < 0.5 ? '0' : '1', x, y); }
        else { g.lineWidth = 2; const len = 30 + rnd() * 70, up = 14 + rnd() * 30; g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y); g.lineTo(x + len + up, y - up); g.stroke(); g.fillRect(x + len + up - 4, y - up - 4, 8, 8); g.fillRect(x - 4, y - 4, 8, 8); } } }
    g.globalAlpha = 1; g.textAlign = 'left';
    // ロゴ（白い板に金のふち）: 先頭車は窓のない黒い帯のところ、中間車は車体の中央
    if (kind === 'nose') { g.fillStyle = '#fff'; g.fillRect(0, 0, Wc, 212); }   // 先頭用: 窓帯より上は、形に塗った色（黒・ガラス）をそのまま見せる
    else if (logo.complete && logo.naturalWidth) { const lh = kind === 'mid' ? 150 : 132, lw = lh * logo.naturalWidth / logo.naturalHeight, lx = kind === 'mid' ? (Wc - lw) / 2 : 36, ly = kind === 'mid' ? 345 : 80;
      g.fillStyle = '#fff'; g.strokeStyle = '#e2bb62'; g.lineWidth = 7; g.beginPath(); g.roundRect(lx - 14, ly - 8, lw + 28, lh + 16, 18); g.fill(); g.stroke(); g.drawImage(logo, lx, ly, lw, lh); }
    tex.needsUpdate = true;
  };
  draw(); logo.onload = draw; if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => Promise.all([document.fonts.load("78px 'Dela Gothic One'"), document.fonts.load("46px 'DotGothic16'")]).then(draw, draw));
  return tex;
}

// ---- 先頭の形: 高さごとに「どこまで前に出るか」を決め、上から見た輪郭を回して面を張る ----
function noseGeometry() {
  const NJ = 64, NI = 120, pos = [], col = [], idx = [], uv = [], wht = [1, 1, 1];
  const red = [0.72, 0.05, 0.08], blk = [0.05, 0.035, 0.04], gls = [0.06, 0.13, 0.2], roof = [0.16, 0.15, 0.17], gold = [0.85, 0.68, 0.3];
  const hw = (y) => y < YS ? W - Math.max(0, 1.1 - y) * 0.12 : W * Math.sqrt(Math.max(0, 1 - Math.pow((y - YS) / (YT - YS), 1.7)) * 0.86 + 0.0001);
  const zf = (y) => y < YB ? NL - (YB - y) * 0.22 - Math.pow(Math.max(0, 1.25 - y) / 0.65, 2) * 0.5 : NL - (y - YB) / (YT - YB) * 2.9;
  for (let j = 0; j <= NJ; j++) {
    const y = Y0 + (YT - Y0) * (j / NJ), h = hw(y), f = zf(y), r = Math.min(0.85, h);   // r = 前の角の丸み
    for (let i = 0; i <= NI; i++) {
      const u = i / NI * 2 - 1, a = Math.abs(u); let x, z;
      if (a > 0.62) { x = Math.sign(u) * h; z = (1 - (a - 0.62) / 0.38) * (f - r); }
      else { const t = a / 0.62 * Math.PI / 2, e = 0.3; x = Math.sign(u) * h * Math.pow(Math.sin(t), e * 1.35); z = f - r + r * Math.pow(Math.cos(t), e); }
      pos.push(x, y, -z);
      const front = a < 0.5 && Math.abs(x) < h * 0.8, d = f - z;   // d = 先端からの距離
      let c = red;
      if (y > YT - 0.1) c = roof;
      else if (y > YB + 0.16 && front && y < YT - 0.3) c = gls;
      else if (y > YB - 0.02 && d < 4.6 + (y - YB) * 0.4) c = y > YS + 0.25 ? roof : blk;
      else if (y > YS + 0.22) c = roof;
      else if (Math.abs(y - 1.92) < 0.045 && !front) c = gold;
      if (c === red && y < YB) c = wht; if (c === gold) c = wht;   // 窓帯より下は、炎のラッピング絵を貼る
      uv.push(i / NI, (y - Y0) / (YS - Y0));
      col.push(c[0], c[1], c[2]);
    }
  }
  const row = NI + 1; for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) { const a = j * row + i, b = a + 1, c = a + row, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---- 胴体の断面（押し出し用）----
function sectionShape() {
  const s = new THREE.Shape(); s.moveTo(-W + 0.06, Y0); s.lineTo(W - 0.06, Y0); s.lineTo(W, 1.1); s.lineTo(W, YS);
  for (let k = 1; k <= 10; k++) { const y = YS + (YT - YS) * (k / 10); s.lineTo(W * Math.sqrt(Math.max(0, 1 - Math.pow((y - YS) / (YT - YS), 1.7)) * 0.86 + 0.0001), y); }
  for (let k = 9; k >= 0; k--) { const y = YS + (YT - YS) * (k / 10); s.lineTo(-W * Math.sqrt(Math.max(0, 1 - Math.pow((y - YS) / (YT - YS), 1.7)) * 0.86 + 0.0001), y); }
  s.lineTo(-W, 1.1); s.closePath(); return s;
}

export function makeTrain() {
  const mBody = new THREE.MeshStandardMaterial({ color: 0xb8121c, metalness: 0.55, roughness: 0.3 });
  const mNose = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.28, side: THREE.DoubleSide });
  const mRoof = new THREE.MeshStandardMaterial({ color: 0x2a282c, metalness: 0.3, roughness: 0.6 });
  const mDark = new THREE.MeshStandardMaterial({ color: 0x1a1a1e, metalness: 0.4, roughness: 0.6 });
  const mSteel = new THREE.MeshStandardMaterial({ color: 0x8d9299, metalness: 0.8, roughness: 0.35 });
  const mGold = new THREE.MeshStandardMaterial({ color: 0xe2bb62, metalness: 0.8, roughness: 0.3 });
  const mLed = new THREE.MeshBasicMaterial({ color: 0xffffff }), mTail = new THREE.MeshBasicMaterial({ color: 0xff3020 });
  const texs = { head: wrapTexture('head'), mid: wrapTexture('mid') }; mNose.map = wrapTexture('nose');
  const shape = sectionShape(), noseG = noseGeometry();
  const wheelG = new THREE.CylinderGeometry(0.43, 0.43, 0.16, 16).rotateZ(Math.PI / 2), box = new THREE.BoxGeometry(1, 1, 1);
  const B = (m, sx, sy, sz, x, y, z, par) => { const o = new THREE.Mesh(box, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); par.add(o); return o; };
  const logoTex = new THREE.TextureLoader().load(new URL('./img/ifjuku-logo.webp', import.meta.url).href); logoTex.colorSpace = THREE.SRGBColorSpace;

  function car(kind) {   // kind: 'head'（前に先頭の形） / 'mid'
    const g = new THREE.Group(), bodyLen = kind === 'head' ? L - NL : L, zBack = L / 2, zFront = zBack - bodyLen;   // 胴体は z = zFront..zBack（前 = -z）
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: bodyLen, bevelEnabled: false, steps: 1 }), mBody); body.position.z = zFront; g.add(body);
    // 屋根（濃い灰色）と冷房の箱・集電の腕
    const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: bodyLen, bevelEnabled: false, steps: 1 }), mRoof); roof.scale.set(0.93, 1, 1); roof.position.set(0, 0.035, zFront); g.add(roof);
    for (const z of [zFront + bodyLen * 0.3, zFront + bodyLen * 0.72]) B(mDark, 1.5, 0.22, 2.6, 0, YT + 0.1, z, g);
    if (kind === 'mid') { const p = new THREE.Group(); p.position.set(0, YT + 0.2, 0); for (const s of [-1, 1]) { const a = B(mSteel, 0.06, 0.06, 1.5, 0, 0.42, s * 0.5, p); a.rotation.x = s * 0.62; const b2 = B(mSteel, 0.06, 0.06, 1.5, 0, 1.12, s * 0.5, p); b2.rotation.x = -s * 0.62; } B(mSteel, 1.7, 0.07, 0.12, 0, 1.52, 0, p); g.add(p); }
    // 側面のラッピング（両側。文字が読める向きで貼る）
    const tex = texs[kind === 'head' ? 'head' : 'mid'], hgt = YS - Y0 + 0.02;
    for (const s of [-1, 1]) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(bodyLen, hgt), new THREE.MeshStandardMaterial({ map: tex, metalness: 0.45, roughness: 0.3 })); pl.position.set(s * (W + 0.012), Y0 + hgt / 2, zFront + bodyLen / 2); pl.rotation.y = s * Math.PI / 2; g.add(pl); }
    // 床下・台車・車輪
    B(mDark, 2.5, 0.42, bodyLen - 4.6, 0, 0.72, zFront + bodyLen / 2 + (kind === 'head' ? 0.6 : 0), g);
    for (const z of [L / 2 - 2.4, -L / 2 + (kind === 'head' ? 3.3 : 2.4)]) { B(mDark, 2.3, 0.34, 2.5, 0, 0.5, z, g); for (const dz of [-0.75, 0.75]) for (const s of [-1, 1]) { const w = new THREE.Mesh(wheelG, mSteel); w.position.set(s * 0.75, 0.43, z + dz); g.add(w); } }
    if (kind === 'head') {
      const nose = new THREE.Mesh(noseG, mNose); nose.position.z = zFront; g.add(nose);
      const zf = zFront - NL;   // 先端
      B(mLed, 1.5, 0.09, 0.06, 0, YB - 0.1, zf + 0.06, g);                                        // 前の白い光の帯
      for (const s of [-1, 1]) B(mGold, 0.07, 0.42, 0.05, s * 0.86, 3.2, zf + 1.92, g).rotation.x = 0.62;   // 前面ガラスの中の金の印
      // 前面のロゴ板: 前面は上へ行くほど前へせり出しているので、板をその傾きに合わせて寝かせ、面より少し前に出す（まっすぐ立てると上半分が車体にめりこんで隠れる）
      { const bg = new THREE.Group(), yc = 1.52; bg.position.set(0, yc, zf + (YB - yc) * 0.22 - 0.09); bg.rotation.x = -Math.atan(0.22); g.add(bg);
        B(mGold, 1.38, 0.78, 0.03, 0, 0, 0.035, bg); B(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }), 1.28, 0.68, 0.05, 0, 0, 0, bg);
        const badge = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.53), new THREE.MeshBasicMaterial({ map: logoTex, transparent: true })); badge.position.set(0, 0, -0.03); badge.rotation.y = Math.PI; bg.add(badge); }
      B(mDark, 1.2, 0.3, 0.5, 0, 0.72, zf + 0.5, g);                                              // 連結器まわり
      g.userData.lamp = B(mTail, 1.5, 0.09, 0.07, 0, YB - 0.1, zf + 0.05, g); g.userData.lamp.visible = false;
    }
    B(mDark, 2.3, 2.6, 0.5, 0, 2.1, zBack + 0.22, g);   // 連結のほろ
    return g;
  }
  const group = new THREE.Group(); const head = car('head'), mid = car('mid'), tail = car('head');
  const tailHolder = new THREE.Group(); tail.rotation.y = Math.PI; tailHolder.add(tail);   // 最後尾は向きを逆に
  tail.userData.lamp.visible = true;
  const cars = [head, mid, tailHolder]; cars.forEach((c) => group.add(c));
  group.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
  return { group, cars, L, gap: 0.9 };
}
