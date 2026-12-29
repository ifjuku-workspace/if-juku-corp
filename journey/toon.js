// イラスト調の塗り: 頂点の色に 2 段の影とふちの光を付け、裏返した面で黒い輪郭線を引く
import * as THREE from 'three';
// 元の絵を写したキャラ: 正面・背面・横の 3 枚を、面の向きに合わせて混ぜて貼る。色は絵のまま、立体の影と輪郭線だけを足す
function drawn(model, line, power) {
  const meshes = []; model.traverse((o) => { if (o.isMesh) meshes.push(o); }); const map = meshes[0].material.map; map.anisotropy = 4;
  for (const o of meshes) {
    const part = o.name !== 'body', m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: part ? THREE.DoubleSide : THREE.FrontSide });
    m.onBeforeCompile = (s) => { s.uniforms.uArt = { value: map }; s.uniforms.uPw = power ? POWER : NONE;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vN, vV; varying vec4 vU;').replace('#include <project_vertex>', '#include <project_vertex>\nvN = normalize(transformedNormal); vV = -mvPosition.xyz; vU = vec4(uv, uv1);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uArt; uniform float uPw; varying vec3 vN, vV; varying vec4 vU;\nvec3 art(float k, vec2 q){ return texture2D(uArt, vec2((clamp(q.x, .002, .998) + k) / 3., q.y)).rgb; }').replace('#include <color_fragment>', `vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
        vec3 c = mix(mix(art(1., vU.xy), art(0., vU.xy), vColor.r), art(2., vU.zw), vColor.g);
        float d = dot(n, normalize(vec3(-0.35, 0.62, 0.70)));
        diffuseColor.rgb = c * ${part ? 'mix(.74, 1.12, smoothstep(-.1, .95, d))' : 'mix(.80, 1.03, smoothstep(-.35, .45, d))'} * vColor.b * 2.; { float f = pow(1. - max(dot(n, normalize(vV)), 0.), 1.6); diffuseColor.rgb += uPw * (vec3(1., .62, .16) * f * 1.05 + vec3(.02, .01, 0.)); } diffuseColor.a = 1.;`); };
    const old = o.material; o.material = m; o.frustumCulled = false; if (part) continue;
    const k = new THREE.MeshBasicMaterial({ color: 0x17120f, side: THREE.BackSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 40 }); k.onBeforeCompile = (s) => { s.uniforms.uPw = power ? POWER : NONE; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uPw;').replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed += normal * (${(line * (0.36)).toFixed(5)} + uPw * .009);`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPw;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .74, .2), uPw);'); };
    const h = new THREE.SkinnedMesh(o.geometry, k); h.bind(o.skeleton, o.bindMatrix); h.frustumCulled = false; h.position.copy(o.position); h.quaternion.copy(o.quaternion); h.scale.copy(o.scale); o.parent.add(h);
  }
}
const NONE = { value: 0 }; export const POWER = { value: 0 }; // パワーアップの光（0〜1）
export function toonify(model, line = 0.0072, power = true) {
  let art = false; model.traverse((o) => { if (o.isMesh && o.geometry.attributes.uv1) art = true; }); if (art) return drawn(model, line, power);
  const meshes = []; model.traverse((o) => { if (o.isMesh) meshes.push(o); });
  for (const o of meshes) {
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vN, vV;').replace('#include <project_vertex>', '#include <project_vertex>\nvN = normalize(transformedNormal); vV = -mvPosition.xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vN, vV;').replace('#include <color_fragment>', `vec3 n = normalize(vN), e = normalize(vV), base = pow(vColor.rgb, vec3(2.2));
        float d = dot(n, normalize(vec3(-0.42, 0.62, 0.66))), a = smoothstep(-0.02, 0.10, d), b = smoothstep(0.80, 0.90, d), rim = smoothstep(0.62, 0.80, 1.0 - max(dot(n, e), 0.0)) * smoothstep(-0.1, 0.5, n.y);
        float dark = 1.0 - smoothstep(0.02, 0.16, dot(base, vec3(0.33)));
        vec3 sh = mix(vec3(0.80, 0.62, 0.55), vec3(0.50, 0.48, 0.60), dark);
        diffuseColor.rgb = base * mix(sh, vec3(1.0), a) * (1.0 + b * (0.06 + dark * 0.35)) + dark * rim * vec3(0.035, 0.038, 0.055);`);
    };
    o.material = m; o.frustumCulled = false;
    if (o.name !== 'body') continue;
    const k = new THREE.MeshBasicMaterial({ color: 0x141116, side: THREE.BackSide, toneMapped: false });
    k.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed += normal * ${line.toFixed(5)};`); };
    const h = new THREE.SkinnedMesh(o.geometry, k); h.bind(o.skeleton, o.bindMatrix); h.frustumCulled = false; h.position.copy(o.position); h.quaternion.copy(o.quaternion); h.scale.copy(o.scale); o.parent.add(h);
  }
}
