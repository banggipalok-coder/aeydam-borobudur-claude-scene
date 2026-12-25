// pasca.js — oklusi sudut (SSAO), bloom, kedalaman bidang, tonemap ACES, grading, vinyet.
import * as T from './lib/three.module.js';
const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
export const PAJANAN = { value: .60 };
export function buatPasca(r, W, H) {
  const rt = (w, h, o = {}) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, depthBuffer: false, ...o }), dalam = new T.DepthTexture(W, H, T.UnsignedIntType);
  const A = rt(W, H, { depthBuffer: true, samples: +(new URLSearchParams(location.search).get('msaa') || 4) }); A.depthTexture = dalam; const hw = W >> 1, hh = H >> 1, qw = W >> 2, qh = H >> 2, O1 = rt(hw, hh), O2 = rt(hw, hh), L = rt(W, H), B1 = rt(qw, qh), B2 = rt(qw, qh);
  const adegan = new T.Scene(), kam = new T.Camera(), q = new T.Mesh(new T.PlaneGeometry(2, 2)); q.frustumCulled = false; adegan.add(q);
  const bh = (U, fs) => new T.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false }), jalan = (m, k) => { q.material = m; r.setRenderTarget(k); r.render(adegan, kam); }, V = v => ({ value: v }), N = V(.15), F = V(4000);
  const Z = 'uniform sampler2D D; uniform float N,F; float jz(vec2 p){ float d=texture2D(D,p).r; return N*F/(F-d*(F-N)); }';
  const ao = bh({ D: V(dalam), N, F, P: V(new T.Vector2()), S: V(new T.Vector2(hw, hh)) }, `varying vec2 u; uniform vec2 P,S; ${Z}
    vec3 ps(vec2 p){ float z=jz(p); return vec3((p*2.-1.)*P*z,-z); }
    void main(){ vec3 p=ps(u); if(-p.z>420.){ gl_FragColor=vec4(1.); return; } vec2 e=1./S; vec3 a=ps(u+vec2(e.x,0.))-p,b=p-ps(u-vec2(e.x,0.)),c=ps(u+vec2(0.,e.y))-p,d=p-ps(u-vec2(0.,e.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b, abs(c.z)<abs(d.z)?c:d));
      float rn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), s=0.; for(int k=0;k<2;k++){ float R=k==0?.30:1.3+(-p.z)*.006; float rs=min(R/(-p.z)/P.y*.5,.12); for(float i=0.;i<9.;i++){ float t=(i+.5+rn*.5)/9., g=i*2.39996+rn*6.283; vec2 o=vec2(cos(g)*P.y/P.x,sin(g))*rs*t; vec3 v=ps(u+o)-p; float l=length(v); s+=max(dot(v,n)/(l+.001)-.10,0.)*smoothstep(R*1.6,R*.5,l)*(k==0?.8:1.); } }
      gl_FragColor=vec4(clamp(1.-s/18.*2.9,0.,1.)); }`);
  const halusAO = bh({ m: V(null), D: V(dalam), N, F, d: V(new T.Vector2()) }, `varying vec2 u; uniform sampler2D m; uniform vec2 d; ${Z} void main(){ float z=jz(u),s=0.,w=0.; for(float i=-3.;i<=3.;i++){ vec2 p=u+d*i; float k=exp(-i*i*.13)*max(0.,1.-abs(jz(p)-z)/(z*.03+.05)); s+=texture2D(m,p).r*k; w+=k; } gl_FragColor=vec4(s/max(w,1e-4)); }`);
  // gabung: hasil linear HDR + topeng; bayangan AO didorong ke biru supaya hangat-dingin
  const gabung = bh({ c: V(A.texture), o: V(O1.texture), D: V(dalam), N, F, E: PAJANAN }, `varying vec2 u; uniform sampler2D c,o; uniform float E; ${Z} void main(){ vec4 k=texture2D(c,u); float a=texture2D(o,u).r; a=mix(1.,a,k.a*(1.-smoothstep(150.,420.,jz(u)))); vec3 x=k.rgb*mix(vec3(.10,.115,.17),vec3(1.),a);
      x*=E; vec3 y=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
      vec3 g=y; float l=dot(g,vec3(.2126,.7152,.0722)); g=mix(vec3(l),g,1.16); g=mix(g,g*g*(3.-2.*g),.20); g*=mix(vec3(.97,1.,1.05),vec3(1.035,1.0,.955),smoothstep(.05,.6,l)); y=mix(y,g,k.a); gl_FragColor=vec4(y,1.-k.a); }`);
  const terang = bh({ c: V(A.texture), E: PAJANAN }, 'varying vec2 u; uniform sampler2D c; uniform float E; void main(){ vec4 k=texture2D(c,u); vec3 x=min(k.rgb*E,6.)*k.a; float l=max(x.r,max(x.g,x.b)); gl_FragColor=vec4(x*smoothstep(.95,2.2,l),1.); }');
  const kabur = bh({ m: V(null), d: V(new T.Vector2()) }, 'varying vec2 u; uniform sampler2D m; uniform vec2 d; void main(){ vec3 s=vec3(0.); float w=0.; for(float i=-9.;i<=9.;i++){ float k=exp(-i*i*.035); s+=texture2D(m,u+d*i).rgb*k; w+=k; } gl_FragColor=vec4(s/w,1.); }');
  const akhir = bh({ c: V(L.texture), b: V(B1.texture), D: V(dalam), N, F, z0: V(8), kuat: V(0), px: V(new T.Vector2(1 / W, 1 / H)), kilat: V(0), W: V(W) }, `varying vec2 u; uniform sampler2D c,b; uniform vec2 px; uniform float z0,kuat,kilat,W; ${Z}
    float coc(float z){ return min(abs(1./z-1./z0)*z0*kuat, 1.)*W*.0072; }
    vec3 srgb(vec3 v){ return mix(v*12.92,1.055*pow(max(v,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,v)); }
    void main(){ float z=jz(u), r=coc(z); vec4 k=texture2D(c,u); vec3 s=k.rgb; if(kuat>0.){ float w=1.; float R=W*.0072; float rn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283; for(float i=0.;i<22.;i++){ float q=sqrt((i+.5)/22.)*R, g=i*2.39996+rn; vec2 p=u+vec2(cos(g),sin(g))*q*px; float zz=jz(p), cc=coc(zz); if(zz>z) cc=min(cc,r); float m=smoothstep(q-1.,q+.5,cc); s+=texture2D(c,p).rgb*m; w+=m; } s/=w; }
      else { vec3 n=texture2D(c,u+vec2(px.x,0.)).rgb+texture2D(c,u-vec2(px.x,0.)).rgb+texture2D(c,u+vec2(0.,px.y)).rgb+texture2D(c,u-vec2(0.,px.y)).rgb; s=max(s+(s*4.-n)*.10,0.); }
      s+=texture2D(b,u).rgb*.20*(1.-k.a*.85); vec2 v=(u-.5)*vec2(.85,1.); s*=1.-.42*dot(v,v)*(1.-.5*k.a); s=mix(s,vec3(1.,.97,.9),kilat); vec3 y=srgb(s); y+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; gl_FragColor=vec4(y,1.); }`);
  return (scene, cam, { fokus = 8, tajam = 0, kilat = 0 }) => {
    N.value = cam.near; F.value = cam.far; r.setRenderTarget(A); r.clear(); r.render(scene, cam); const ty = Math.tan(cam.fov * Math.PI / 360); ao.uniforms.P.value.set(ty * cam.aspect, ty); jalan(ao, O1);
    halusAO.uniforms.m.value = O1.texture; halusAO.uniforms.d.value.set(1 / hw, 0); jalan(halusAO, O2); halusAO.uniforms.m.value = O2.texture; halusAO.uniforms.d.value.set(0, 1 / hh); jalan(halusAO, O1);
    jalan(gabung, L); jalan(terang, B1); for (const s of [1, 2.4]) { kabur.uniforms.m.value = B1.texture; kabur.uniforms.d.value.set(s / qw, 0); jalan(kabur, B2); kabur.uniforms.m.value = B2.texture; kabur.uniforms.d.value.set(0, s / qh); jalan(kabur, B1); }
    akhir.uniforms.z0.value = fokus; akhir.uniforms.kuat.value = tajam; akhir.uniforms.kilat.value = kilat; jalan(akhir, null);
  };
}
