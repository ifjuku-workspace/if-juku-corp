// 実績: 「アプリの並木道」。道の両わきに、業種ごとの小さな店と、その上に浮かぶ大きなスマホ（実際の画面）。頭上では光のリボンが 1 点に集まる
// scene.js から kit（部品一式）を受け取って、場面のグループ g に立体を置く。g の中の座標は「道の進む向きが -z、右が +x、地面が y=0」。
export default function (g, kit) {
  const { THREE, mobile, M, Gl, put, box, rbox, cyl, cone, ball, torus, anim, rnd, pic, putSign, WOOD, ROCK, GRAN, PLAST, INK, WHITE, GLASS, DARK, STEEL, GOLDE, tree, boulder, scatter, mii, UP, lathe, heartG, rod, cv, glow, pillar, dais, flowers, pawn, stripe } = kit;
  const hex = (c) => '#' + c.toString(16).padStart(6, '0');
  const Y0 = 0.52;   // 台の天面の高さ
  const halos = [];
  // 小さな部品用の、面の少ない球と輪（描く量をおさえる）
  const sph = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b), tor = (r, t, seg = 32) => new THREE.TorusGeometry(r, t, 8, seg);

  // 丸い看板の絵（白い記号を canvas に描く）
  const ICON = {
    scissors(x) { x.lineWidth = 16; for (const s of [-1, 1]) { x.beginPath(); x.arc(128 + s * 44, 186, 26, 0, 7); x.stroke(); x.beginPath(); x.moveTo(128 + s * 30, 164); x.lineTo(128 - s * 46, 44); x.stroke(); } x.beginPath(); x.arc(128, 122, 9, 0, 7); x.fill(); },
    house(x) { x.beginPath(); x.moveTo(128, 40); x.lineTo(222, 124); x.lineTo(196, 124); x.lineTo(196, 212); x.lineTo(60, 212); x.lineTo(60, 124); x.lineTo(34, 124); x.closePath(); x.fill(); x.globalCompositeOperation = 'destination-out'; x.fillRect(108, 146, 40, 66); x.globalCompositeOperation = 'source-over'; },
    tooth(x) { x.beginPath(); x.moveTo(128, 76); x.bezierCurveTo(96, 44, 48, 52, 52, 106); x.bezierCurveTo(54, 150, 74, 214, 94, 214); x.bezierCurveTo(112, 214, 108, 160, 128, 160); x.bezierCurveTo(148, 160, 144, 214, 162, 214); x.bezierCurveTo(182, 214, 202, 150, 204, 106); x.bezierCurveTo(208, 52, 160, 44, 128, 76); x.fill(); },
    heart(x, c) { x.beginPath(); x.moveTo(128, 214); x.bezierCurveTo(16, 140, 40, 40, 128, 88); x.bezierCurveTo(216, 40, 240, 140, 128, 214); x.fill(); x.fillStyle = c; x.fillRect(114, 100, 28, 76); x.fillRect(90, 124, 76, 28); },
    pad(x, c) { x.beginPath(); x.roundRect(36, 84, 184, 100, 46); x.fill(); x.fillStyle = c; x.fillRect(70, 124, 48, 16); x.fillRect(86, 108, 16, 48); for (const [a, b] of [[160, 118], [186, 140]]) { x.beginPath(); x.arc(a, b, 12, 0, 7); x.fill(); } },
    sword(x) { x.translate(128, 128); x.rotate(Math.PI / 4); x.beginPath(); x.moveTo(0, -118); x.lineTo(17, -92); x.lineTo(17, 40); x.lineTo(-17, 40); x.lineTo(-17, -92); x.closePath(); x.fill(); x.beginPath(); x.roundRect(-52, 40, 104, 20, 8); x.fill(); x.fillRect(-9, 60, 18, 40); x.beginPath(); x.arc(0, 108, 15, 0, 7); x.fill(); },
  };
  const iconM = (name, c) => new THREE.MeshBasicMaterial({ toneMapped: false, map: cv(256, 256, (x) => { x.fillStyle = hex(c); x.fillRect(0, 0, 256, 256); x.fillStyle = x.strokeStyle = '#ffffff'; x.lineCap = 'round'; ICON[name](x, hex(c)); }) });

  // 業種ごとの小道具（店の前の台の上。手前が +z）
  const cardboard = M(0xc9a070, { tex: ['paper', 1, 1], roughness: 1 }), tape = M(0xe8d8b0, { roughness: 0.4 });
  const parcel = (p, x, y, z, s, ry = 0) => { put(p, rbox(s, s * 0.8, s, 0.05), cardboard, x, y + s * 0.4, z, [0, ry, 0]); put(p, box(s * 0.2, s * 0.81, s * 1.01), tape, x, y + s * 0.4, z, [0, ry, 0]); };
  const THEME = {
    salon(S, c) {   // 美容室: サインポール・椅子・鏡
      put(S, cyl(0.32, 0.4, 0.34, 16), STEEL, -2.35, Y0 + 0.17, 1.2); anim(put(S, cyl(0.25, 0.25, 1.7, 20), stripe('#ffffff', '#e8384a', 2, 3, true, '#2f6fd8'), -2.35, Y0 + 1.19, 1.2), { spinY: 1.6 }); put(S, cyl(0.32, 0.32, 0.22, 16), STEEL, -2.35, Y0 + 2.15, 1.2); put(S, sph(0.24), Gl(0xfff6e0), -2.35, Y0 + 2.42, 1.2);
      const C = new THREE.Group(); C.position.set(1.45, Y0, 1.45); C.rotation.y = -0.6; S.add(C); const lea = M(0xd8486a, { roughness: 0.45 });
      put(C, cyl(0.55, 0.65, 0.12, 20), STEEL, 0, 0.06, 0); put(C, cyl(0.11, 0.11, 0.7, 10), STEEL, 0, 0.45, 0); put(C, rbox(1.15, 0.3, 1.05, 0.13), lea, 0, 0.92, 0); put(C, rbox(1.05, 1.35, 0.26, 0.13), lea, 0, 1.7, -0.5, [-0.14, 0, 0]); put(C, rbox(0.7, 0.34, 0.2, 0.1), lea, 0, 2.5, -0.6, [-0.14, 0, 0]);
      for (const s of [-1, 1]) { put(C, rbox(0.14, 0.12, 0.9, 0.05), STEEL, s * 0.62, 1.3, 0); put(C, rbox(0.1, 0.36, 0.1, 0.03), STEEL, s * 0.62, 1.12, 0.36); } put(C, rbox(0.8, 0.08, 0.32, 0.03), STEEL, 0, 0.42, 0.72);
      // 店の窓に、金のふちの鏡
      put(S, cyl(0.62, 0.62, 0.06, 28), M(0xbfe6ff, { roughness: 0.05, metalness: 0.9 }), 0, 2.2, -0.02, [Math.PI / 2, 0, 0]).scale.set(1, 1, 1.25); put(S, tor(0.62, 0.07), GOLDE, 0, 2.2, 0).scale.set(1, 1.25, 1);
      flowers(S, -0.5, Y0, 2.5, 0.8, 0xff9ac0);
    },
    inn(S, c) {   // 宿: のれん・ふとん・ほうきとバケツ・ちょうちん
      const ind = M(0x2a3f8a, { tex: ['cloth', 1, 1], roughness: 0.95 }); for (let k = -1; k <= 1; k++) put(S, rbox(1.08, 0.85, 0.05, 0.02), ind, k * 1.14, 2.42, 0.02); put(S, cyl(0.05, 0.05, 3.8, 8), WOOD(2, 1, 0x6a4424), 0, 2.86, 0.03, [0, 0, Math.PI / 2]);
      const F = new THREE.Group(); F.position.set(1.4, Y0, 1.5); F.rotation.y = -0.5; S.add(F); const wh = M(0xfafafa, { tex: ['cloth', 2, 1], roughness: 0.95 });
      put(F, rbox(1.9, 0.36, 1.25, 0.16), wh, 0, 0.18, 0); put(F, rbox(1.84, 0.34, 1.2, 0.16), M(0x7fb0e8, { tex: ['cloth', 2, 1], roughness: 0.95 }), 0, 0.52, 0); put(F, rbox(1.78, 0.32, 1.16, 0.15), wh, 0, 0.84, 0); put(F, rbox(0.8, 0.26, 0.46, 0.12), M(0xffd9a0, { tex: ['cloth', 1, 1], roughness: 0.95 }), 0.2, 1.12, 0);
      const st = M(0xd8b060, { roughness: 0.9 }); rod(S, WOOD(1, 2, 0x8a5a34), [-2.3, Y0 + 0.7, 1.0], [-1.95, Y0 + 2.9, 0.1], 0.06); rod(S, st, [-2.42, Y0, 1.32], [-2.3, Y0 + 0.8, 1.0], 0.46, 0.11, 12); put(S, tor(0.13, 0.03, 12), INK, -2.3, Y0 + 0.78, 1.0, [1.2, 0, 0]);
      put(S, lathe([[0.01, 0], [0.34, 0], [0.44, 0.62], [0.4, 0.62], [0.31, 0.06]], 14), M(0x4a8ad8, { roughness: 0.4, side: THREE.DoubleSide }), -1.2, Y0, 2.1); put(S, torus(0.42, 0.03, Math.PI, 14), STEEL, -1.2, Y0 + 0.62, 2.1);
      for (const s of [-1, 1]) { put(S, sph(0.34), Gl(0xffe2a0), s * 2.3, 2.5, 0.75).scale.set(1, 1.25, 1); for (const yy of [2.94, 2.06]) put(S, cyl(0.18, 0.18, 0.08, 12), INK, s * 2.3, yy, 0.75); }
    },
    dental(S, c) {   // 歯科の材料: 大きな歯・棚に並ぶ箱・届いた荷物
      const en = M(0xffffff, { roughness: 0.12, metalness: 0.1 }); put(S, cyl(0.62, 0.72, 0.36, 20), GRAN(1, 1, 0xdfe6ea), -1.65, Y0 + 0.18, 1.5); put(S, tor(0.62, 0.05), Gl(c), -1.65, Y0 + 0.37, 1.5, [Math.PI / 2, 0, 0]);
      put(S, sph(0.72, 24, 16), en, -1.65, Y0 + 1.9, 1.5).scale.set(1, 0.78, 0.86); for (const s of [-1, 1]) { put(S, sph(0.36), en, -1.65 + s * 0.3, Y0 + 2.32, 1.5).scale.set(1, 0.7, 1.1); put(S, cone(0.36, 1.15, 16), en, -1.65 + s * 0.33, Y0 + 1.1, 1.5, [Math.PI, 0, s * 0.12]); }
      const R = new THREE.Group(); R.position.set(1.55, Y0, 1.25); R.rotation.y = -0.5; S.add(R); const wd = WOOD(1, 1, 0xe8d2b0);
      for (const s of [-1, 1]) put(R, box(0.1, 2.5, 0.85), wd, s * 0.98, 1.25, 0); put(R, box(2.0, 2.5, 0.06), wd, 0, 1.25, -0.4); for (let k = 0; k < 4; k++) put(R, box(1.9, 0.08, 0.85), wd, 0, 0.06 + k * 0.8, 0);
      const cols = [M(c, { roughness: 0.5 }), WHITE, M(0x2f6fb8, { roughness: 0.5 })]; for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) { const w = 0.44 + ((k + j) % 2) * 0.1; put(R, box(w, 0.42 + (j % 2) * 0.14, 0.5), cols[(k + j) % 3], -0.6 + j * 0.6, 0.31 + k * 0.8 + (j % 2) * 0.07, 0.08); }
      parcel(S, 0.1, Y0, 2.5, 0.8, 0.3); parcel(S, 0.15, Y0 + 0.64, 2.5, 0.5, -0.2);
    },
    care(S, c) {   // 訪問看護: 書類ばさみ・往診かばん・はずむハート
      const B = new THREE.Group(); B.position.set(-1.55, Y0 + 1.4, 1.35); B.rotation.set(-0.22, 0.4, 0); S.add(B);
      put(B, rbox(1.9, 2.6, 0.14, 0.1), WOOD(1, 1, 0xa87848)); put(B, box(1.56, 2.1, 0.04), M(0xffffff, { tex: ['paper', 1, 1], roughness: 0.9 }), 0, -0.12, 0.08); put(B, rbox(0.8, 0.3, 0.14, 0.06), STEEL, 0, 1.12, 0.1); put(B, tor(0.14, 0.04, 12), STEEL, 0, 1.3, 0.1);
      for (let k = 0; k < 5; k++) { put(B, box(0.95, 0.08, 0.02), M(0x8a93b0, { roughness: 0.7 }), 0.16, 0.6 - k * 0.38, 0.11); put(B, box(0.2, 0.2, 0.03), M(k < 3 ? 0x2fbf71 : 0xd8dce8, { roughness: 0.5 }), -0.55, 0.6 - k * 0.38, 0.11); }
      rod(S, WOOD(1, 1, 0x8a5a34), [-1.9, Y0, 0.6], [-1.75, Y0 + 2.2, 1.0], 0.06);
      const G = new THREE.Group(); G.position.set(1.5, Y0, 1.55); G.rotation.y = -0.45; S.add(G); const rd = M(0xe84a5a, { roughness: 0.45 });
      put(G, rbox(1.6, 1.05, 0.9, 0.22), rd, 0, 0.53, 0); put(G, rbox(1.64, 0.2, 0.94, 0.08), WHITE, 0, 0.9, 0); put(G, torus(0.36, 0.06, Math.PI, 14), INK, 0, 1.05, 0); put(G, rbox(0.56, 0.18, 0.06, 0.03), WHITE, 0, 0.45, 0.46); put(G, rbox(0.18, 0.56, 0.06, 0.03), WHITE, 0, 0.45, 0.46); put(G, rbox(0.2, 0.14, 0.08, 0.03), GOLDE, 0, 0.9, 0.48);
      anim(put(S, heartG(0.55, 0.3), M(0xff5a7a, { roughness: 0.25, emissive: 0xc81e44, emissiveIntensity: 0.5 }), 0, Y0 + 1.5, 2.45), { pulse: 1, bob: 0.4 });
    },
    coach(S, c) {   // eスポーツ: ゲーミング机と画面・椅子・ヘッドセット
      const bk = M(0x23262e, { roughness: 0.5, metalness: 0.4 }), D = new THREE.Group(); D.position.set(1.2, Y0, 1.0); D.rotation.y = -0.4; S.add(D);
      put(D, rbox(2.5, 0.1, 1.1, 0.04), bk, 0, 1.05, 0); for (const s of [-1, 1]) { put(D, rbox(0.12, 1.0, 0.9, 0.04), bk, s * 1.1, 0.5, 0); put(D, box(0.04, 0.9, 0.04), Gl(c), s * 1.17, 0.5, 0.44); } put(D, box(2.5, 0.05, 0.04), Gl(c), 0, 1.0, 0.56);
      put(D, rbox(1.8, 1.1, 0.1, 0.05), INK, 0, 1.95, -0.3); pic(D, 'esports-1.webp', 1.66, 0.96, 0, 1.95, -0.24); put(D, cyl(0.06, 0.06, 0.4, 8), STEEL, 0, 1.25, -0.36); put(D, rbox(0.7, 0.05, 0.36, 0.02), STEEL, 0, 1.12, -0.32);
      put(D, rbox(0.95, 0.05, 0.3, 0.02), INK, -0.15, 1.13, 0.2); put(D, box(0.9, 0.012, 0.25), Gl(0xff5ad8), -0.15, 1.16, 0.2); put(D, ball(0.09, 10), bk, 0.65, 1.14, 0.2).scale.set(1, 0.6, 1.5);
      const red = M(0xff3a4a, { roughness: 0.5 }); put(D, cyl(0.42, 0.5, 0.08, 16), bk, 0, 0.04, 1.25); put(D, cyl(0.07, 0.07, 0.6, 8), STEEL, 0, 0.36, 1.25); put(D, rbox(0.85, 0.2, 0.8, 0.08), bk, 0, 0.74, 1.25); put(D, rbox(0.8, 1.55, 0.18, 0.08), bk, 0, 1.6, 1.66, [0.14, 0, 0]); for (const s of [-1, 1]) put(D, rbox(0.14, 1.56, 0.2, 0.06), red, s * 0.34, 1.6, 1.66, [0.14, 0, 0]);
      put(S, cyl(0.42, 0.48, 0.1, 16), bk, -1.9, Y0 + 0.05, 1.5); put(S, cyl(0.06, 0.06, 1.5, 8), STEEL, -1.9, Y0 + 0.8, 1.5); put(S, torus(0.44, 0.07, Math.PI, 16), bk, -1.9, Y0 + 1.5, 1.5); for (const s of [-1, 1]) { put(S, cyl(0.25, 0.25, 0.18, 16), M(c, { roughness: 0.4 }), -1.9 + s * 0.46, Y0 + 1.45, 1.5, [0, 0, Math.PI / 2]); put(S, cyl(0.16, 0.16, 0.2, 12), Gl(0xb8a8ff), -1.9 + s * 0.47, Y0 + 1.45, 1.5, [0, 0, Math.PI / 2]); }
    },
    game(S, c) {   // 自社のRPG: ゲーム台・岩にささった剣・秋田杉
      const A = new THREE.Group(); A.position.set(1.5, Y0, 1.2); A.rotation.y = -0.5; S.add(A); const bl = M(0x2a3f8a, { roughness: 0.45 });
      put(A, rbox(1.4, 1.8, 1.2, 0.08), bl, 0, 0.9, 0); put(A, rbox(1.4, 1.5, 0.85, 0.08), bl, 0, 2.5, -0.17); put(A, rbox(1.46, 0.42, 1.0, 0.06), Gl(0xffd24a), 0, 3.42, -0.1); put(A, rbox(1.44, 0.14, 0.6, 0.04), INK, 0, 1.86, 0.36, [0.22, 0, 0]);
      put(A, rbox(1.16, 0.94, 0.06, 0.03), INK, 0, 2.52, 0.27, [-0.12, 0, 0]); pic(A, 'kitazuna-title.webp', 1.06, 0.8, 0, 2.52, 0.31, [-0.12, 0, 0]);
      put(A, cyl(0.03, 0.03, 0.3, 6), STEEL, -0.35, 2.08, 0.4); put(A, ball(0.1, 10), M(0xff3a4a, { roughness: 0.3 }), -0.35, 2.25, 0.4); [0xff5a5a, 0x39d0ff, 0xffd24a].forEach((q, k) => put(A, cyl(0.08, 0.08, 0.06, 12), M(q, { roughness: 0.3 }), 0.1 + k * 0.22, 1.97, 0.46 - (k % 2) * 0.08));
      for (const s of [-1, 1]) put(A, box(0.03, 3.1, 0.06), Gl(0x7fe3ff), s * 0.71, 1.65, 0.3);
      put(S, boulder(0.6, 0.7), ROCK(), -0.5, Y0 + 0.3, 2.3); put(S, rbox(0.24, 1.5, 0.07, 0.03), STEEL, -0.5, Y0 + 1.35, 2.3, [0, 0.4, 0]); put(S, rbox(0.85, 0.13, 0.16, 0.05), GOLDE, -0.5, Y0 + 2.12, 2.3, [0, 0.4, 0]); put(S, cyl(0.07, 0.07, 0.46, 8), WOOD(1, 1, 0x4a2c1c), -0.5, Y0 + 2.4, 2.3); put(S, ball(0.12, 10), GOLDE, -0.5, Y0 + 2.68, 2.3);
      tree(S, -2.2, 1.3, 0.3);
    },
  };

  // 1 軒ぶん: 円い台・しまのひさしの店・浮かぶ大きなスマホ・丸い看板・足もとの照明
  const ZO = mobile ? -10 : 0;   // スマホは画角がせまいので、全体を少し奥へ
  const HUB = [0, 21.5, -6 + ZO], RING = 3.3;
  const stand = (o, idx) => { const { x, ry, c, img, w, asp, icon, theme } = o, z = o.z + ZO, h = w / asp, S = new THREE.Group(); S.position.set(x, 0, z); S.rotation.y = ry; g.add(S);
    const cm = M(c, { roughness: 0.5 }), deep = new THREE.Color(c).multiplyScalar(0.55).getHex();
    dais(S, 0, 0, 3.4, 0.42, c);
    // 店
    put(S, rbox(5.0, 2.9, 2.0, 0.12), PLAST(2, 1), 0, Y0 + 1.45, -1.1); put(S, rbox(5.1, 0.6, 2.1, 0.1), cm, 0, Y0 + 0.3, -1.1); put(S, rbox(3.7, 1.5, 0.1, 0.05), M(0x1a2038, { roughness: 0.3 }), 0, 2.2, -0.1); put(S, rbox(4.0, 0.14, 0.6, 0.05), WOOD(2, 1, 0xc89a64), 0, 1.4, 0.08);
    for (const s of [-1, 1]) put(S, rbox(0.16, 1.7, 0.16, 0.04), WOOD(1, 1, 0xc89a64), s * 1.95, 2.2, -0.04);
    put(S, box(5.4, 0.08, 1.5), stripe('#ffffff', hex(c), 7, 1), 0, 3.42, 0.5, [0.42, 0, 0]); put(S, box(5.4, 0.34, 0.06), cm, 0, 2.98, 1.18);
    put(S, rbox(5.4, 0.34, 2.4, 0.1), M(deep, { roughness: 0.6 }), 0, Y0 + 3.05, -1.1); put(S, rbox(2.6, 0.5, 1.1, 0.16), DARK, 0, Y0 + 3.45, -1.1); put(S, tor(0.95, 0.08), Gl(c), 0, Y0 + 3.72, -1.1, [Math.PI / 2, 0, 0]).scale.set(1.25, 0.5, 1);
    // スマホ（ゆっくり上下して、かすかにかたむく）
    const cy = Y0 + 4.25 + h / 2 + 0.25, P = new THREE.Group(); P.position.set(0, cy, -1.1); P.rotation.x = -0.07; S.add(P); const Q = P, cas = M(c, { roughness: 0.3, metalness: 0.55 }); anim(P, { bob: 0.5, tilt: 0.035 });
    put(Q, rbox(w + 0.56, h + 0.56, 0.56, 0.5), cas); put(Q, rbox(w + 0.34, h + 0.34, 0.1, 0.4), GLASS, 0, 0, 0.26); pic(Q, img, w, h, 0, 0, 0.325);
    put(Q, sph(0.1, 10, 8), STEEL, 0, h / 2 + 0.09, 0.3); put(Q, rbox(0.12, 1.3, 0.24, 0.04), STEEL, w / 2 + 0.29, h * 0.2, 0); for (const yy of [0.3, 0.14]) put(Q, rbox(0.12, 0.8, 0.24, 0.04), STEEL, -w / 2 - 0.29, h * yy, 0);
    put(Q, rbox(1.9, 1.9, 0.16, 0.4), M(deep, { roughness: 0.25, metalness: 0.7 }), -w / 2 + 1.25, h / 2 - 1.3, -0.3); for (const [ax, ay] of [[-0.42, 0.42], [0.42, 0.42], [-0.42, -0.42]]) { put(Q, cyl(0.33, 0.33, 0.14, 18), STEEL, -w / 2 + 1.25 + ax, h / 2 - 1.3 + ay, -0.4, [Math.PI / 2, 0, 0]); put(Q, cyl(0.22, 0.22, 0.16, 16), GLASS, -w / 2 + 1.25 + ax, h / 2 - 1.3 + ay, -0.41, [Math.PI / 2, 0, 0]); }
    put(Q, rbox(w * 0.5, 0.5, 0.06, 0.2), STEEL, 0, -h * 0.2, -0.29);
    // 丸い看板（スマホといっしょに浮く）
    const iy = h / 2 + 1.75, im = iconM(icon, c); put(Q, cyl(1.22, 1.22, 0.3, 20), cas, 0, iy, 0, [Math.PI / 2, 0, 0]); put(Q, tor(1.22, 0.1, 40), GOLDE, 0, iy, 0);
    put(Q, new THREE.CircleGeometry(1.08, 40), im, 0, iy, 0.16); put(Q, new THREE.CircleGeometry(1.08, 40), im, 0, iy, -0.16, [0, Math.PI, 0]); put(Q, cyl(0.07, 0.07, 0.5, 8), GOLDE, 0, h / 2 + 0.45, 0);
    halos.push(glow(S, 0, cy, -2.2, 17, c, 0.42));
    // 足もとの照明と光のすじ
    for (const s of [-1, 1]) { const a = new THREE.Vector3(s * 2.75, Y0 + 0.3, 0.9), d = new THREE.Vector3(s * 0.9, cy + h * 0.1, -0.9).sub(a), L = d.length(); d.normalize();
      put(S, cyl(0.3, 0.36, 0.2, 12), DARK, a.x, Y0 + 0.1, a.z); const lamp = put(S, cyl(0.3, 0.2, 0.42, 14), DARK, a.x, a.y, a.z); lamp.quaternion.setFromUnitVectors(UP, d); const lens = put(S, cyl(0.24, 0.24, 0.04, 14), Gl(0xfff6d8), a.x + d.x * 0.22, a.y + d.y * 0.22, a.z + d.z * 0.22); lens.quaternion.copy(lamp.quaternion);
      const bl = L * 0.6, b = pillar(S, 0, 0, 0, 0.22, bl, 0xfff0c8, 0.26, 1.1); b.position.copy(a).addScaledVector(d, bl / 2); b.quaternion.copy(lamp.quaternion); }
    THEME[theme](S, c);
    // お客さん
    const px = idx % 2 ? 0.7 : -0.9; pawn(S, px, Y0, 2.75 - Math.abs(px) * 0.3, [0x4a8ad8, 0xff8a3c, 0x3fae6a, 0xd8486a, 0x8a6ae8, 0xe8b23a][idx], 0.62);
    // 頭上へのびる光のリボン（看板のてっぺんから、輪へ）
    const sn = Math.sin(ry), cs = Math.cos(ry), wx = x - 1.1 * sn, wz = z - 1.1 * cs, top = new THREE.Vector3(wx, cy + iy + 1.3, wz), dir = new THREE.Vector3(wx - HUB[0], 0, wz - HUB[2]).normalize(), end = new THREE.Vector3(HUB[0] + dir.x * RING, HUB[1], HUB[2] + dir.z * RING);
    const mid = top.clone().lerp(end, 0.5); mid.y = HUB[1] + 1.6; const q1 = top.clone().lerp(end, 0.14); q1.y = top.y + (HUB[1] - top.y) * 0.5;
    const curve = new THREE.CatmullRomCurve3([top, q1, mid, end]); put(g, new THREE.TubeGeometry(curve, 40, 0.13, 8), Gl(c));
    put(g, sph(0.3), Gl(c), top.x, top.y, top.z); put(g, cyl(0.05, 0.05, 1.0, 6), GOLDE, top.x, top.y - 0.6, top.z);
    anim(glow(g, 0, 0, 0, 2.6, 0xffffff, 0.9), { along: curve, sp: 0.11 + idx * 0.007 });
    // 輪から店へ、荷物が届く
    const back = new THREE.CatmullRomCurve3([end, mid, q1, top, new THREE.Vector3(wx + sn * 1.6, cy + 2, wz + cs * 1.6), new THREE.Vector3(x + sn * 1.4, 3.2, z + cs * 1.4)]);
    const bx = new THREE.Group(); put(bx, rbox(0.8, 0.66, 0.8, 0.06), cardboard); put(bx, box(0.18, 0.67, 0.81), tape); put(bx, box(0.81, 0.67, 0.18), Gl(c)); g.add(bx); anim(bx, { along: back, sp: 0.05 + idx * 0.004, spin: 0.7 });
    return S; };

  const AP = [
    { x: -8.5, z: 9, ry: 0.72, c: 0xff6f9c, img: 'wk_salon.webp', w: 4.6, asp: 780 / 1400, icon: 'scissors', theme: 'salon' },
    { x: 8.5, z: 3, ry: -0.72, c: 0x35b06a, img: 'wk_shift.webp', w: 4.6, asp: 780 / 1400, icon: 'house', theme: 'inn' },
    { x: -8.5, z: -4, ry: 0.66, c: 0x22b4c8, img: 'wk_order.webp', w: 4.6, asp: 780 / 1480, icon: 'tooth', theme: 'dental' },
    { x: 8.5, z: -10, ry: -0.66, c: 0xff7a4a, img: 'wk_care.webp', w: 5.7, asp: 780 / 930, icon: 'heart', theme: 'care' },
    { x: -8.8, z: -17, ry: 0.6, c: 0x7a5cff, img: 'wk_coach.webp', w: 4.6, asp: 780 / 1400, icon: 'pad', theme: 'coach' },
    { x: 9.2, z: -22, ry: -0.6, c: 0xe8a81c, img: 'kitazuna-play-1.webp', w: 4.6, asp: 506 / 900, icon: 'sword', theme: 'game' },
  ];
  { const HREF = { salon: 'demo/salon/index.html', inn: 'demo/shift/index.html', dental: 'demo/order/index.html', coach: 'https://e-bridge.if-juku.net/' }; AP.forEach((a, k) => { const S = stand(a, k); if (S && HREF[a.theme]) { S.userData.href = HREF[a.theme]; const t = putSign(S, 'タップでデモ', 0, a.w / a.asp + 3.4, 0.9, { h: 1.0, color: '#321805', bg: '#ffb04aee' }); anim(t, { bob: 0.12 }); } }); }

  // 頭上の輪と、まんなかのアプリのしるし（ゆっくり回る）
  { const [hx, hy, hz] = HUB; put(g, torus(RING, 0.2, Math.PI * 2, 48), GOLDE, hx, hy, hz, [Math.PI / 2, 0, 0]); put(g, torus(RING + 0.55, 0.07, Math.PI * 2, 48), Gl(0xfff3b0), hx, hy, hz, [Math.PI / 2, 0, 0]);
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; put(g, sph(0.2, 10, 8), Gl(0xfff6d8), hx + Math.cos(a) * RING, hy + 0.3, hz + Math.sin(a) * RING); }
    const H = new THREE.Group(); H.position.set(hx, hy, hz); g.add(H); anim(H, { spinY: 0.45, bob: 0.5 });
    put(H, rbox(3.3, 3.3, 0.9, 0.75), M(0xff8a3c, { roughness: 0.3, emissive: 0xff5a10, emissiveIntensity: 0.45 })); put(H, rbox(2.7, 2.7, 0.96, 0.6), M(0xffb24a, { roughness: 0.3, emissive: 0xff7a1c, emissiveIntensity: 0.5 }));
    for (const s of [-1, 1]) { const t = putSign(H, 'if', 0, 0.05, s * 0.5, { h: 2.3, color: '#ffffff', glow: '' }); if (s < 0) t.rotation.y = Math.PI; }
    halos.push(glow(g, hx, hy, hz, 15, 0xffc070, 0.5)); }

  // 道ぞいの光のふち・小さな灯り・店へつづく敷石
  for (const s of [-1, 1]) { put(g, rbox(0.22, 0.1, 44, 0.04), Gl(0xfff3b0), s * 4.75, 0.08, -3);
    scatter(g, cyl(0.1, 0.14, 0.9, 8), M(0x30364f, { roughness: 0.4, metalness: 0.7 }), Array.from({ length: 9 }, (_, k) => [s * 4.75, 0.45, 17 - k * 5]));
    scatter(g, ball(0.2, 10), Gl(0xffe9b0), Array.from({ length: 9 }, (_, k) => [s * 4.75, 1.0, 17 - k * 5]));
    for (let k = 0; k < 2; k++) anim(glow(g, 0, 0, 0, 1.9, 0xffffff, 0.85), { go: 0.07, a: [s * 4.75, 0.3, 19], b: [s * 4.75, 0.3, -25], ph: k * 7 + (s > 0 ? 3 : 0) }); }
  // 店と店のあいだ: 荷物の山・花・木
  [[-11.5, 3, 1.3], [-12.3, 2.2, 0.9], [11.6, -3.5, 1.2], [12.4, 9, 1.4], [11.6, 9.8, 0.9], [-12, -10.5, 1.2], [12.6, -16, 1.1], [-12.5, -23, 1.3]].forEach(([x, z, s], i) => { parcel(g, x, 0, z, s, i * 0.5); if (i % 2 === 0) parcel(g, x + 0.1, s * 0.8, z, s * 0.62, i * 0.5 + 0.4); });
  [[-6.2, 2.6, 0xff9ac0], [6.2, -3.4, 0xffd24a], [-6.3, -10.6, 0xffffff], [6.3, -16.2, 0xff9ac0], [6.2, 9.4, 0xffffff]].forEach(([x, z, c]) => flowers(g, x, 0, z, 1.15, c));
  [[-15.5, 4, 0.8], [15.5, -3, 0.9], [-16, -10, 1.0], [16, -15, 0.8], [-15, -26, 0.9], [17, 10, 1.0], [-17, 14, 0.9]].forEach(([x, z, s]) => tree(g, x, z, s));
  // 画面を見あげる人
  mii(g, -5.7, 5.4, { shirt: 0x4a8ad8, hair: 0x3a2a20, style: 'bob', ry: -2.0, s: 1.45, wave: 1 });
  mii(g, 5.8, -6.6, { shirt: 0xff8a3c, hair: 0x2a2018, style: 'spiky', ry: 2.2, s: 1.45 });
  mii(g, -5.9, -13.6, { shirt: 0x3fae6a, hair: 0x5a3a20, style: 'pony', ry: -2.3, s: 1.45, hop: 2.2 });

  // 画面のまわりの光を、ゆっくり明滅させる
  kit.onFrame(g, (s) => { for (let i = 0; i < halos.length; i++) halos[i].scale.setScalar((i === halos.length - 1 ? 15 : 17) * (1 + Math.sin(s * 1.7 + i * 1.1) * 0.07)); });
}
