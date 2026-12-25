// langit.js — kubah langit, awan volumetrik (dihitung sekali lalu disimpan), matahari, asap kawah.
import * as T from './lib/three.module.js';
import { KABUT } from './bahan.js';
export const UB = +(new URLSearchParams(location.search).get('bayangan') || 4096);   // resolusi peta bayangan
export const ARAH_MATAHARI = new T.Vector3(-.50, .62, .60).normalize();
const VS = 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';

// Panorama awan: ray-march kepadatan 3D, alas rata, puncak bergumpal, sisi gelap abu kebiruan.
function panggangAwan(r, W = 3072, H = 768) {
  const rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, wrapS: T.RepeatWrapping, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, depthBuffer: false });
  const m = new T.ShaderMaterial({ vertexShader: VS, depthTest: false, uniforms: { S: { value: ARAH_MATAHARI } }, fragmentShader: `
    varying vec2 vU; uniform vec3 S;
    float h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }
    float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
    const float A=1.0, B=1.52;
    float d(vec3 p, bool rinci){ float h=(p.y-A)/(B-A); if(h<0.||h>1.) return 0.;
      float c = n3(vec3(p.x*1.35+7., 3., p.z*1.35)) *.68 + n3(vec3(p.x*3.6, 9., p.z*3.6+4.))*.32;
      c = smoothstep(.535,.72,c); float atap = c; float b = c*smoothstep(0.,.07,h)*(1.-smoothstep(atap*.55,atap+.08,h));
      if(b<=0.) return 0.; float e = n3(p*7.5)*.55+n3(p*17.+3.)*.31; if(rinci) e += n3(p*37.)*.17+n3(p*80.)*.09; else e+=.13;
      return clamp(b*1.35 - e*(.62+.25*h), 0., 1.)*2.2; }
    void main(){ float az=vU.x*6.2831853, el=mix(-.02,1.25,vU.y*vU.y); vec3 D=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));
      // tepi panorama disambung halus dengan geser asal
      vec3 col=vec3(0.); float Tn=1.; if(D.y>.012){ float t0=A/D.y, t1=min(B/D.y, t0+7.); float n=44., st=(t1-t0)/n; float t=t0+st*h3(vec3(gl_FragCoord.xy,1.)); float jarak=0., w=0.;
        for(float i=0.;i<n;i++){ vec3 p=D*t; float q=d(p,true); if(q>.01){ float s=0.; for(float k=1.;k<5.;k++) s+=d(p+S*k*.055,false)*.055; float h=(p.y-A)/(B-A);
              float sinar=exp(-s*12.), bubuk=1.-exp(-q*3.5); vec3 L=vec3(1.0,.93,.80)*2.7*sinar*(.45+.55*bubuk) + mix(vec3(.52,.60,.74),vec3(.74,.85,1.0),h)*1.02;
              float a=1.-exp(-q*st*20.); col+=Tn*a*L; jarak+=Tn*a*t; w+=Tn*a; Tn*=1.-a; if(Tn<.02) break; } t+=st; }
        if(w>0.){ float k=1.-exp(-pow(jarak/w/11.,1.5)); col=mix(col, vec3(${KABUT.r.toFixed(3)},${KABUT.g.toFixed(3)},${KABUT.b.toFixed(3)})*1.25*(1.-Tn), k); } }
      gl_FragColor=vec4(col,1.-Tn); }` });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), m), s = new T.Scene(), c = new T.Camera(); q.frustumCulled = false; s.add(q);
  r.setRenderTarget(rt); r.autoClear = false; r.setScissorTest(true);
  for (let i = 0; i < 24; i++) { rt.scissor.set(i * W / 24, 0, W / 24, H); rt.scissorTest = true; r.setRenderTarget(rt); r.render(s, c); }
  rt.scissorTest = false; r.setScissorTest(false); r.autoClear = true; r.setRenderTarget(null); m.dispose(); return rt.texture;
}
export function buatLangit(r, adegan) {
  const awan = panggangAwan(r);
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { A: { value: awan }, S: { value: ARAH_MATAHARI }, geser: { value: 0 }, K: { value: KABUT } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position,1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform sampler2D A; uniform vec3 S,K; uniform float geser;
      void main(){ vec3 D=normalize(vD); float e=max(D.y,0.);
        vec3 c = mix(K*1.22, vec3(.20,.46,.90), smoothstep(0.,.34,e)); c = mix(c, vec3(.055,.20,.62), smoothstep(.22,.95,e));
        c = mix(c, vec3(1.05,.95,.80), exp(-e*13.)*.35);
        float s=max(dot(D,S),0.); c += vec3(1.,.78,.5)*(pow(s,6.)*.18+pow(s,90.)*.8)+vec3(1.,.9,.7)*smoothstep(.9994,.9997,s)*9.;
        float az=atan(D.x,-D.z)/6.2831853, el=asin(clamp(D.y,-1.,1.)); vec2 u=vec2(fract(az+1.+geser), sqrt(clamp((el+.02)/1.27,0.,1.)));
        vec4 a=textureLod(A,u,0.); c = c*(1.-a.a)+a.rgb; gl_FragColor=vec4(c,1.); }` });
  const o = new T.Mesh(new T.SphereGeometry(1000, 48, 24), m); o.frustumCulled = false; o.renderOrder = -10; adegan.add(o);
  return { set: t => { m.uniforms.geser.value = .085 + t * .00045; } };
}
export function buatCahaya(adegan) {
  const m = new T.DirectionalLight('#ffdcaa', 5.4), h = new T.HemisphereLight('#a8cbff', '#97966a', 1.75);
  m.castShadow = true; m.shadow.mapSize.set(UB, UB); m.shadow.bias = -.0004; m.shadow.normalBias = .035; m.shadow.radius = 2.2; adegan.add(m, m.target, h);
  // kotak bayangan mengikuti fokus tiap shot, dikunci ke texel supaya bayangan tidak bergetar
  return { fokus: (p, R) => { const c = m.shadow.camera, k = 2 * R / UB; const L = new T.Vector3(...p), q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(ARAH_MATAHARI, new T.Vector3(), new T.Vector3(0, 1, 0))); const v = L.clone().applyQuaternion(q.clone().invert()); v.x = Math.round(v.x / k) * k; v.y = Math.round(v.y / k) * k; L.copy(v.applyQuaternion(q));
      m.target.position.copy(L); m.position.copy(L).addScaledVector(ARAH_MATAHARI, 140); Object.assign(c, { left: -R, right: R, top: R, bottom: -R, near: 5, far: 300 }); c.updateProjectionMatrix(); m.shadow.normalBias = k * 1.6; } };
}
