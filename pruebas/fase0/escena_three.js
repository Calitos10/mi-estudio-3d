import * as T from 'three';import{GLTFLoader}from'three/examples/jsm/loaders/GLTFLoader.js';import{RectAreaLightUniformsLib}from'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
window.go=async()=>{const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(1080,1920);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.toneMapping=T.AgXToneMapping;r.toneMappingExposure=1.3;document.body.append(r.domElement);
const g=r.getContext(),x=g.getExtension('WEBGL_debug_renderer_info');
const s=new T.Scene();s.background=new T.Color(0x05060f);
const b=Uint8Array.from(atob(window.GLB),c=>c.charCodeAt(0)).buffer;const m=await new GLTFLoader().parseAsync(b,'');m.scene.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});s.add(m.scene);
const sp=(p,t,c,i,a)=>{const l=new T.SpotLight(c,i,8,a,.7,1.5);l.position.set(...p);l.target.position.set(...t);l.castShadow=true;l.shadow.mapSize.set(2048,2048);l.shadow.bias=-.0005;l.shadow.radius=6;s.add(l,l.target)};
sp([-.8,2.5,2.6],[.2,.9,0],0x7088ff,22,.6);sp([0,.12,-.5],[0,-.1,1.6],0xff7a22,60,1.1);s.add(new T.HemisphereLight(0x5560c0,0x3a1c10,.9));
const pl=new T.PointLight(0xff7a22,1.2,2);pl.position.set(0,.12,.25);s.add(pl);
const c=new T.PerspectiveCamera(62,1080/1920,.05,30);c.position.set(.02,1.38,2.15);c.lookAt(.02,.95,0);
const px=new Uint8Array(4);const f=()=>{r.render(s,c);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px)};f();const t=performance.now();for(let i=0;i<10;i++){c.position.x=.02+i*.0001;f()}return{gpu:x&&g.getParameter(x.UNMASKED_RENDERER_WEBGL),ms:(performance.now()-t)/10}}
