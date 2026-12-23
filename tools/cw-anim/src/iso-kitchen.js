import * as THREE from "../../vendor/three.module.min.js";
const gl=document.createElement("canvas");cv.before(gl);const rn=new THREE.WebGLRenderer({canvas:gl,alpha:true,antialias:true,preserveDrawingBuffer:true});rn.setSize(W,H,false);rn.shadowMap.enabled=true;rn.shadowMap.type=THREE.PCFShadowMap;gl.style.cssText=cv.style.cssText="position:absolute;inset:0;width:1080px;height:1920px";
const sc=new THREE.Scene(),V=15.4,cam=new THREE.OrthographicCamera(-V/2,V/2,V/2*H/W,-V/2*H/W,.1,100);cam.position.set(20,17.5,20);cam.lookAt(0,.1,0);
const hemi=new THREE.HemisphereLight(0xffffff,0xd9b48f,2.1),sun=new THREE.DirectionalLight(0xfff1d8,2.4);sun.position.set(6,14,9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9});sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;sc.add(hemi,sun);
const M=(c,e)=>new THREE.MeshLambertMaterial({color:c,emissive:e||0,emissiveIntensity:0});
const parts=[],glow=[];
const add=(...m)=>{const g=new THREE.Group();m.forEach(o=>{o.traverse(q=>{if(q.isMesh)q.castShadow=q.receiveShadow=true});g.add(o)});sc.add(g);parts.push(g);return g};
const box=(w,h,d,X,Y,Z,c)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),c.isMaterial?c:M(c));m.position.set(X,Y,Z);return m};
const cyl=(r1,r2,h,X,Y,Z,c)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,28),c.isMaterial?c:M(c));m.position.set(X,Y,Z);return m};
const sph=(r,X,Y,Z,c)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,24,18),c.isMaterial?c:M(c));m.position.set(X,Y,Z);return m};
const label=(txt,bg,w=1.7,h=.62)=>{const c=document.createElement("canvas");c.width=340;c.height=124;const g=c.getContext("2d");g.fillStyle=bg;g.fillRect(0,0,340,124);g.fillStyle="#fff";g.font="800 66px 'Segoe UI'";g.textAlign="center";g.textBaseline="middle";g.fillText(txt,170,66);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const mt=new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:0});glow.push([mt,.8]);const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mt);return m};
/* room: back walls at z=-4.2 and x=-4.2 */
add(box(9.4,.9,9.4,0,-.75,0,0xc96f4a));add(box(9.4,.16,9.4,0,-.22,0,0xfff1d6));add(box(8.8,.14,8.8,0,-.08,0,0xe2b886));
add(box(8.8,4.6,.2,0,2.3,-4.4,0xfff3df));add(box(.2,4.6,8.8,-4.4,2.3,0,0xffecd2));add(box(8.8,1.3,.06,0,.65,-4.27,0xa9dcc6),box(.06,1.3,8.8,-4.27,.65,0,0xa9dcc6));
const ST=[["PIZZA",0xe2612f,"#d3521f",-2.75],["BURGER",0x3f9a4b,"#2f8a3c",.1],["NOODLE",0x3b78c9,"#2f68b8",2.95]],tickets=[],day=[],night=[];
const chef=(X,apron,hat)=>{const g=new THREE.Group();g.add(cyl(.27,.36,.95,0,.62,0,apron),box(.5,.5,.06,0,.62,.33,0xffffff),sph(.29,0,1.36,0,0xf0c39c),cyl(.24,.21,.24,0,1.67,0,hat),sph(.27,0,1.86,0,hat),sph(.035,-.1,1.4,.28,0x33241a),sph(.035,.1,1.4,.28,0x33241a));g.position.set(X,0,-1.35);return g};
for(const[n,c,cs,X]of ST){
 add(box(2.2,1,.95,X,.5,-3.7,0xf7efe2),box(2.3,.12,1.05,X,1.06,-3.7,0xa8683d));
 const s=label(n,cs);s.position.set(X,3.7,-4.25);add(box(1.84,.76,.08,X,3.7,-4.3,0x5a3a28),s)}
{const f=M(0xff7a22,0xff5a10);glow.push([f,1.6]);add(cyl(.62,.7,.75,-2.75,1.5,-3.7,0xd98a5e),sph(.6,-2.75,1.85,-3.7,0xd98a5e),box(.56,.42,.1,-2.75,1.4,-3.02,f))}
{const f=M(0xd9482b,0xff3300);glow.push([f,.9]);add(box(1.5,.2,.7,.1,1.22,-3.7,0x4a4a52),box(1.3,.04,.55,.1,1.34,-3.7,f));for(const d of[-.35,.35])parts.at(-1).add(cyl(.2,.2,.13,.1+d,1.43,-3.7,0x6b3a20))}
add(cyl(.42,.36,.6,2.95,1.45,-3.7,0xb9c2cc),cyl(.36,.36,.04,2.95,1.74,-3.7,0xf3d584));
for(const[n,c,cs,X]of ST){add(box(2.2,.86,.8,X,.43,.75,0xeac394),box(2.3,.1,.9,X,.9,.75,c));
 for(let i=0;i<3;i++){const m=box(.5,.62,.05,X-.66+i*.66,1.3,.75,0xfffbea),b=box(.5,.12,.06,X-.66+i*.66,1.56,.75,c);tickets.push(add(m,b))}}
for(const[n,c,cs,X]of ST){const g=add(chef(X,0xffffff,0xffffff));g.children[0].children[1].material=M(c);day.push(g)}
{const w=M(0xa8dcf5,0x1b2a63);window.win=w;add(box(.08,1.7,2.3,-4.25,2.9,1.7,0xffffff),box(.1,1.45,2.05,-4.23,2.9,1.7,w),box(.12,1.45,.08,-4.2,2.9,1.7,0xffffff))}
const hand=new THREE.Group();{const f=cyl(.5,.5,.08,0,0,0,0xffffff);f.rotation.z=-Math.PI/2;hand.add(cyl(.58,.58,.06,0,0,0,0x5a3a28));hand.children[0].rotation.z=-Math.PI/2;hand.add(f)}hand.position.set(-4.24,3.3,-1.6);const hh=box(.03,.42,.06,.07,.18,0,0x222222),hp=new THREE.Group();hp.add(hh);hand.add(hp);add(hand);
add(box(.95,2.3,.95,-3.7,1.15,-1.5,0xd8e6ea),box(.04,.7,.06,-3.2,1.5,-1.2,0x7f929b));
add(box(.7,.1,2.4,-3.95,1.7,1.7,0xa8683d));add(...[0,1,2].map(i=>cyl(.22,.22,.09+.05*i,-3.95,1.82,1+i*.7,[0xffffff,0xffe0b8,0xffffff][i])));
const lamps=[];for(const[,, ,X]of ST){const s=M(0xffe7ae,0xffc95c);glow.push([s,2]);add(box(.03,1.3,.03,X,4.5,.4,0x4a3a30),cyl(.12,.42,.36,X,3.75,.4,0x5a3a28),sph(.17,X,3.55,.4,s));const p=new THREE.PointLight(0xffb45a,0,8,1.6);p.position.set(X,3.3,.6);sc.add(p);lamps.push(p)}
add(cyl(.26,.2,.45,3.8,.22,3.7,0xc96f4a),sph(.46,3.8,.85,3.7,0x5fae6a),sph(.3,4,1.2,3.6,0x74c07d));
add(box(3.4,.05,1.4,-.2,.02,3,0xd86f5b),box(3,.06,1,-.2,.025,3,0xf6d9b0));
const NP=parts.length;for(const[n,c,,X]of ST){const g=new THREE.Group();g.add(chef(X,0x2b2f55,0xcfd6ff));g.children[0].children[1].material=M(c);g.traverse(q=>{if(q.isMesh)q.castShadow=q.receiveShadow=true});sc.add(g);night.push(g)}
const BG=[["#FFF3DD",0],["#FFC9CF",.33],["#7B5AA8",.66],["#141a3f",1]],col=(k)=>{let i=0;while(i<2&&k>BG[i+1][1])i++;return "#"+new THREE.Color(BG[i][0]).lerp(new THREE.Color(BG[i+1][0]),(k-BG[i][1])/(BG[i+1][1]-BG[i][1])).getHexString()};
start((t)=>{const k=eio(t,5.3,6.4);let shown=0;parts.forEach((g,i)=>{const a=i*(4.7/NP),b=back(t,a,a+.32);if(t>=a+.1)shown++;g.visible=b>.001;g.scale.setScalar(Math.max(.001,b));g.position.y=(1-lin(t,a,a+.28))*1.2});
 const sw=eio(t,5.5,5.95),sw2=eio(t,5.85,6.4);day.forEach(g=>{g.position.x=0;g.position.z=0;if(t>5.4){g.position.x=sw*7;g.scale.setScalar(Math.max(.001,1-sw));g.visible=sw<1}});night.forEach(g=>{g.visible=sw2>0;g.position.x=(1-sw2)*7;g.scale.setScalar(Math.max(.001,sw2))});
 hp.rotation.x=-lin(t,0,6.4)*Math.PI*2;gl.style.background=col(k);hemi.intensity=mix(2.1,.5,k);hemi.color.set(k>.5?0x8fa0ff:0xffffff);sun.intensity=mix(2.4,.12,k);glow.forEach(([m,e])=>m.emissiveIntensity=e*k);lamps.forEach(l=>l.intensity=26*k);win.color.set(0xa8dcf5).lerp(new THREE.Color(0x1a2358),k);win.emissiveIntensity=k*.5;
 rn.render(sc,cam);const ink=k>.5?"#fff":"#4a3326",sub=k>.5?"#b9c2ff":"#9a7a62";
 if(k>.3)for(let i=0;i<60;i++)C(rnd(i)*W,rnd(i+200)*560,1.5+rnd(i+3)*2,`rgba(255,255,255,${(k-.3)*rnd(i+8)})`);
 T("LATE PLATE KITCHEN / ISOMETRIC",60,190,36,ink,{f:MONO});
 T(k>.5?"Night shift takes over":"Day shift",60,1450,76,ink);T(k>.5?"New chefs, same queues. Still 9 orders waiting.":"One queue of order tickets per station.",60,1512,40,sub,{w:500});
 T(`PIECES ${String(shown).padStart(2,"0")} / ${NP}`,60,1600,34,ink,{f:MONO});for(let i=0;i<NP;i++)C(68+i*25.2,1645,7,i<shown?(k>.5?"#FFC95C":"#c96f4a"):(k>.5?"#39406e":"#ead9bf"));
});
