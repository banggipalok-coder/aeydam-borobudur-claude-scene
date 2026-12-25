// bahan.js — material bersama: batu lapuk, daun berangin, rumput, dan kabut udara.
import * as T from './lib/three.module.js';
export const U = { waktu: { value: 0 }, derau: { value: null }, abu: { value: 0 }, bukit: { value: 0 } };
export const KABUT = new T.Color('#a9c9e6');

// Kabut eksponensial + makin tipis ke atas -> gunung jauh tampak berlapis, bukan ditutup putih.
T.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  float kF = 1.0 - exp( - pow( max( vFogDepth - fogNear, 0.0 ) / fogFar, 1.05 ) );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, min( kF, .93 ) );
#endif`;

const POS_DUNIA = `#ifdef USE_INSTANCING
  vec4 wP0 = modelMatrix * instanceMatrix * vec4( transformed, 1.0 );
#else
  vec4 wP0 = modelMatrix * vec4( transformed, 1.0 );
#endif`;

export function batu(t, { lumut = 1, uv = .25, normal = 1.2, rough = .92 } = {}) {
  const m = new T.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, normalScale: new T.Vector2(normal, normal), roughness: rough, vertexColors: true });
  m.onBeforeCompile = s => {
    s.uniforms.uN = U.derau; s.uniforms.uAbu = U.abu;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>\n${POS_DUNIA}\nvW = wP0.xyz; vec3 oN = objectNormal;\n#ifdef USE_INSTANCING\n oN = mat3(instanceMatrix)*oN;\n#endif\nvWN = normalize(mat3(modelMatrix)*oN);`);
    if (uv !== 1) s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv *= ${uv.toFixed(4)};\n#endif\n#ifdef USE_NORMALMAP\nvNormalMapUv *= ${uv.toFixed(4)};\n#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN; uniform sampler2D uN; uniform float uAbu;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float jk = length(vW - cameraPosition); diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(map, vMapUv, 4.5).rgb*vColor*1.05, .72*smoothstep(12.,55.,jk));   // dari jauh pola balok melebur, siluet teras yang bicara
        vec2 q = abs(vWN.y) > .6 ? vW.xz : vec2(vW.x + vW.z, vW.y);
        float a = texture2D(uN, q*.021).r, b = texture2D(uN, q*.11+.3).g, c = texture2D(uN, vec2((vW.x+vW.z)*.16, vW.y*.016)).r;
        diffuseColor.rgb *= .78 + .5*a;                                             // variasi besar antar bidang
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.16,1.0,.78), smoothstep(.45,.75,b)*.7);  // bercak hangat
        if (vWN.y < .5) diffuseColor.rgb *= 1. - .42*smoothstep(.52,.72,c);          // aliran air hujan
        float l = smoothstep(.56,.74, a*.55 + b*.45 + (vWN.y>.5 ? .07 : -.03) + (vColor.r<.8 ? .09 : 0.));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.115,.15,.035)*(.6+b), l*${(.62 * lumut).toFixed(2)});
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27,.26,.255)*(.8+.4*b), uAbu*smoothstep(-.1,.75, vWN.y + (a-.5)*.6)*.9); }`)   // abu vulkanik mengendap di sisi atas;
  };
  m.customProgramCacheKey = () => `batu|${uv}|${lumut}`;   // WAJIB: tanpa ini three.js memakai ulang shader material lain
  return m;
}

// Daun: normal mengikuti bentuk rumpun (bukan arah kartu), jadi rimbun lembut dan tidak terbaca "kartu".
export function dedaunan(map, { angin = .1, tembus = .35, terang = 1.4, alphaTest = .42 } = {}) {
  const m = new T.MeshLambertMaterial({ map, side: T.DoubleSide, alphaTest, vertexColors: true, color: new T.Color(terang, terang, terang * .9), shadowSide: T.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.waktu;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${POS_DUNIA}\n{ float f = wP0.x*.35 + wP0.z*.28; transformed += ${angin.toFixed(3)}*vec3(sin(uT*1.7+f)+.5*sin(uT*3.9+f*2.7+position.y), .5*sin(uT*2.6+f*1.9+position.x*2.), cos(uT*1.4+f*1.3)) * min(1., position.y*.12); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        { float t = pow(saturate(dot(geometryViewDir, -directionalLights[0].direction)*.5+.5), 2.); reflectedLight.directDiffuse += ${tembus.toFixed(2)}*t*directionalLights[0].color*diffuseColor.rgb*vec3(1.1,1.15,.4)*RECIPROCAL_PI; }
      #endif`);
  };
  m.customProgramCacheKey = () => `daun|${angin}|${tembus}`; return m;
}
export function rumputBahan() {
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.waktu; s.uniforms.uN = U.derau;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; uniform sampler2D uN;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${POS_DUNIA}\n{ float g = texture2D(uN, wP0.xz*.02 - uT*.05).r - .45; float h = position.y*position.y; transformed.x += h*(g*1.5 + .10*sin(uT*3.1+wP0.x*1.7+wP0.z)); transformed.z += h*g*.8; }`)
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  m.customProgramCacheKey = () => 'rumput'; return m;
}
