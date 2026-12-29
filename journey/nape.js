// ちび高崎の襟足を短くする: はちまきの下から首のうしろへ下がっている髪を、はちまきのすぐ下までたたむ。
// 髪だけを動かすため、「頭の骨に付いた・耳よりうしろ・はちまきより下・頂点の色が髪の黒」の頂点だけを選ぶ（はちまき・肌・服は動かさない）
import * as THREE from 'three';
export function trimNape(model, top = 0.648, keep = 0.28) {
  model.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(model.matrixWorld).invert(), m = new THREE.Matrix4(), mi = new THREE.Matrix4(), v = new THREE.Vector3();
  model.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const head = o.skeleton.bones.findIndex((b) => b.name === 'head'), g = o.geometry, P = g.attributes.position, C = g.attributes.color, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight; if (head < 0 || !C) return;
    const isHair = (i) => { const r = C.getX(i), gg = C.getY(i), b = C.getZ(i); return Math.max(r, gg, b) < 0.2 && b - gg < 0.035; };
    // 肌つきの部品は「骨の今の位置 × 骨の逆行列 × 取り付けの行列」で頂点が置かれるので、頭の骨のその行列で実際の位置を出す
    o.skeleton.bones[head].updateWorldMatrix(true, false); m.copy(inv).multiply(o.skeleton.bones[head].matrixWorld).multiply(o.skeleton.boneInverses[head]).multiply(o.bindMatrix); mi.copy(m).invert();
    for (let i = 0; i < P.count; i++) {
      let w = 0; for (let k = 0; k < 4; k++) if (SI.getComponent(i, k) === head) w += SW.getComponent(i, k);
      if (w < 0.6) continue;
      v.fromBufferAttribute(P, i).applyMatrix4(m);
      if (v.z > -0.035) continue;
      const hair = o.name === 'fine' || isHair(i);   // 細い線（毛すじ）の部品は、うしろ側にあれば髪として扱う
      if (!hair || v.y >= top) continue;
      const f = Math.min(1, (-0.035 - v.z) / 0.05);
      v.y = top - (top - v.y) * (1 - (1 - keep) * f);
      v.applyMatrix4(mi); P.setXYZ(i, v.x, v.y, v.z);
    }
    P.needsUpdate = true; g.computeBoundingSphere();
  });
}
