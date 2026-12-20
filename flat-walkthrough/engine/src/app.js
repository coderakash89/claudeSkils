import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {CEILS,KIDS,LEDS,buildCeiling,dropCeiling,thumb as ceilThumb} from './decor.js';
import {FANS,ACS,FCOL,WALL,ceilingFan,wallFan,wallAC,cassette} from './cool.js';
import {STUDY,studyParts,kidChair,swivelChair,lightMat,addLights} from './study.js';
import {U as LU,lightRig} from './light.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import VIEW from './view.jpg';import {KITCHEN,KGROUPS,KSETS} from './kitchenware.js';import DECK from './deck.jpg';import CREAM from './cream.jpg';import PANDA from './panda.jpg';import PATAGONIA from './patagonia.jpg';import SMOKE from './smoke.jpg';import FOREST from './forest.jpg';
import {glossy,mirror,glasses} from './mirror.js';
import {relief,joints,woody,fabric,onPaint,painting} from './relief.js';
import {shell} from './shell.js';import {fittings,spots,taken,frame as wallFrame,PITCH,OFF} from './fit.js';
import {F,SH,HT,X,Z,bx,by,EXT,NR,typeOf,is,wet,airy,bedroom,living,first} from './flat.js';
import {explicit,auto,lounge,turnTo,opposite} from './furnish.js';
import D from './kinds.json';
import {DINING,TOPS,SEATS,diningBoxes,build as dineBuild} from './dining.js';
import {plan} from './tour.js';
import {hallLamps,lobby,hallFree,ROUTE,lifted} from './entry.js';
import {DOORS_,SEE,CUPS,cupboard} from './cupboard.js';
const $=i=>document.getElementById(i), MARK=$('app').outerHTML, EXTRA=JSON.parse($('extra')?.textContent||'null');
// name, size, rect in plan metres [x0,x1,y0,y1], standing point, look point. All of it comes from the flat file
const dim=v=>(+v.toFixed(3)).toString().replace(/^(\d+)$/,'$1.0').replace(/^(\d+\.\d)$/,'$10'),ROOMS=F.rooms.map(q=>{const [a,b,c,d]=q.rect;return[q.name,q.size||q.plan_size||`${dim(b-a)} × ${dim(d-c)} m`,q.rect,q.stand||null,q.look||null]});
const KI=first('kitchen'),DRY=first('utility'),LIV=Math.max(0,first('living','dining')),FIN=F.finish||{};
// The names on screen. Saved designs use the names in ROOMS.
const LABEL=Object.fromEntries(F.rooms.filter(q=>q.label).map(q=>[q.name,q.label])),label=n=>LABEL[n]||n;
const PAINT=[['Ivory','#f5f2eb'],['Warm white','#fffdf6'],['Sand','#dcc9a8'],['Clay','#c98d6c'],['Sage','#a9b79c'],['Sky','#b4cbd9'],['Navy','#35486b'],['Grey','#bdbcb8'],['Blush','#e3c1b4'],['Mustard','#d0a34a'],['Olive','#78805a'],['Charcoal','#4b4d50'],['Warm grey','#d3cec3']];
const FLOOR={oak:['Oak',['#b98a58','#c69a68','#ad7d4c','#bf9160']],walnut:['Walnut',['#6b452c','#7a5136','#5d3a24','#704a30']],ash:['Pale ash',['#d8c4a2','#e0ceb0','#cfb993','#dac8a8']],grey:['Grey oak',['#9a9389','#a69f95','#8d867c','#a09a8f']],herring:['Herringbone',['#b98a58','#c69a68','#a87848','#c29463']],ivory:['Ivory tile',['#eae6df']],marble:['White marble',['#f1f0ee']],slate:['Dark tile',['#54575a']],cream:['Cream marble',['#e1d6c9']],deck:['Balcony wood',['#77583b']],stone:['Pale grey tile',['#d2cfc9']]};
// marble wall slabs: name, picture, average colour
const SLAB={panda:['Pearl Panda',PANDA,'#cfcdc8'],patagonia:['Patagonia',PATAGONIA,'#c5bbb2'],smoke:['Dark grey',SMOKE,'#76797b'],forest:['Green and white',FOREST,'#4f665c']};
const FABRIC=[['Stone','#8e8a83'],['Cream','#d9cfbd'],['Navy','#34466a'],['Forest','#4c6350'],['Rust','#a85a38'],['Mustard','#c2963e'],['Blush','#cfa396'],['Charcoal','#46474a']];
const M=x=>x*Math.PI/180;

// ---------- scene
let gl;try{gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})}catch(e){$('msg').textContent='This browser cannot show 3D graphics. Try Chrome, Edge, Safari or Firefox with hardware acceleration on.';throw e}
const stage=$('stage'),scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.05,300);
stage.prepend(gl.domElement);gl.domElement.tabIndex=0;gl.domElement.setAttribute('aria-label','3D model of the flat');
gl.setPixelRatio(Math.min(devicePixelRatio,2));gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=.82;gl.localClippingEnabled=true;
const pm=new T.PMREMGenerator(gl);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.55;
const sun=new T.DirectionalLight('#fff1dc',2.6);sun.position.set(9,17,-15);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);Object.assign(sun.shadow.camera,(q=>({left:-q,right:q,top:q,bottom:-q,near:1,far:26+2*q}))(Math.hypot(EXT.w,EXT.d)/2+1.5));sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;scene.add(sun,new T.HemisphereLight('#ffffff','#d8c8b0',.45));
const lamps=ROOMS.map((q,i)=>[q[2],i]).filter(([q])=>(q[1]-q[0])*(q[3]-q[2])>2.4).sort((a,b)=>(b[0][1]-b[0][0])*(b[0][3]-b[0][2])-(a[0][1]-a[0][0])*(a[0][3]-a[0][2])).slice(0,10).map(([q,i])=>{const l=new T.PointLight('#ffe3c0',0,5.5,1.6);l.position.set(X((q[0]+q[1])/2),1.75,Z((q[2]+q[3])/2));scene.add(l);l.userData.room=i;return l});
const clip=new T.Plane(new T.Vector3(0,-1,0),1.1);
let dirty=3,shade=3;const touch=()=>{dirty=shade=3};onPaint(()=>{dirty=Math.max(dirty,2)});

// ---------- textures
function canvas(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
// pictures start as their average colour and are painted in as soon as the browser has read them
const photo=(url,avg,n)=>{const c=canvas(n,n,g=>{g.fillStyle=avg;g.fillRect(0,0,n,n)}),i=new Image();i.onload=()=>{c.getContext('2d').drawImage(i,0,0,n,n);c.t&&(c.t.needsUpdate=true);c.loaded=1;c.after?.();touch()};i.src=url;return c};
const tex=c=>{const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
function grain(g,x,y,w,h,col,along){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.fillStyle=col;g.fillRect(x,y,w,h);for(let i=0;i<(along?h:w)/2.2;i++){g.strokeStyle=rnd()<.6?`rgba(40,20,5,${rnd()*.13})`:`rgba(255,240,215,${rnd()*.1})`;g.lineWidth=.5+rnd()*1.6;g.beginPath();if(along){const q=y+rnd()*h;g.moveTo(x,q);g.bezierCurveTo(x+w*.3,q+rnd()*6-3,x+w*.7,q+rnd()*6-3,x+w,q+rnd()*4-2)}else{const q=x+rnd()*w;g.moveTo(q,y);g.bezierCurveTo(q+rnd()*6-3,y+h*.3,q+rnd()*6-3,y+h*.7,q+rnd()*4-2,y+h)}g.stroke()}g.strokeStyle='rgba(30,15,5,.42)';g.lineWidth=1.3;g.strokeRect(x,y,w,h);g.restore()}
function marble(g,w,h,base,v){g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<26;i++){let x=rnd()*w,y=rnd()*h;g.strokeStyle=v;g.globalAlpha=.08+rnd()*.25;g.lineWidth=.6+rnd()*2.4;g.beginPath();g.moveTo(x,y);for(let k=0;k<9;k++){x+=rnd()*70-12;y+=rnd()*56-20;g.lineTo(x,y)}g.stroke()}g.globalAlpha=1}
const size={};const FC={};
for(const [k,[,c]] of Object.entries(FLOOR)){
 if(k=='cream'){size[k]=[4.8,4.8];FC[k]=photo(CREAM,c[0],2048);continue}
 if(k=='deck'){size[k]=[2.4,2.4];FC[k]=photo(DECK,c[0],1536);continue}
 if(k=='herring'){size[k]=[1.2,1.2];FC[k]=canvas(1024,1024,(g,w)=>{g.fillStyle=c[0];g.fillRect(0,0,w,w);const b=w/12,l=b*3; // 10 cm × 30 cm blocks, pattern repeats every 12 blocks
   for(let d=-12;d<24;d++)for(let s=-6;s<12;s++){const x=(d+s*3)*b,y=(d-s*3)*b;if(x>-l&&x<w+l&&y>-l&&y<w+l){grain(g,x,y,l,b,c[(d*7+s*3+84)%4],true);grain(g,x,y+b,b,l,c[(d*5+s+63)%4],false)}}})}
 else if(c.length>1){size[k]=[2.4,1.2];FC[k]=canvas(2048,1024,(g,w,h)=>{for(let r=0;r<8;r++){const o=[0,.37,.7,.18,.55,.83,.28,.62][r]*w;for(let s=-1;s<3;s++)grain(g,o+(s-1)*w/2*1,r*h/8,w/2,h/8,c[(r*3+((s+4)%2)*2+r%3)%4],true)}})}
 else{size[k]=[1.2,1.2];FC[k]=canvas(1024,1024,(g,w,h)=>{if(k=='marble')marble(g,w,h,c[0],'#7d7f86');else{g.fillStyle=c[0];g.fillRect(0,0,w,h);for(let i=0;i<500;i++){g.fillStyle=`rgba(${k=='slate'?'255,255,255':'120,100,70'},${rnd()*.025})`;g.beginPath();g.arc(rnd()*w,rnd()*h,rnd()*60,0,7);g.fill()}}g.strokeStyle=k=='slate'?'#3a3c3f':'#c3bdb2';g.lineWidth=3;g.strokeRect(0,0,w,h);g.beginPath();g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke()})}
}
const SHINY={cream:.1,ivory:.16,marble:.12},FM={};const floorMat=k=>FM[k]||(FM[k]=(()=>{const t=FC[k].t=tex(FC[k]);t.repeat.set(1/size[k][0],1/size[k][1]);const rel=m=>{if(SHINY[k])return glossy(m);if(k=='stone'||k=='slate')m.normalMap=joints(1.2,1,2);else if(k=='deck')FC[k].after=()=>{woody(m,.5);m.needsUpdate=true};else if(FLOOR[k][1].length>1)woody(m,.45);return m};if(k=='deck'&&FC[k].loaded)setTimeout(()=>FC[k].after());return rel(new T.MeshStandardMaterial({color:k=='cream'?'#e4e5e5':k=='deck'?'#fff1de':'#ffffff',map:t,roughness:SHINY[k]||{slate:.3,stone:.42,deck:.5}[k]||.48,envMapIntensity:FLOOR[k][1].length>1?.8:1.2}))})());
const wood=(c,n)=>{const t=tex(canvas(512,512,(g,w,h)=>grain(g,-4,-4,w+8,h+8,c,n)));return t};
const weave=tex(canvas(128,128,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let i=0;i<w;i+=4)for(let j=0;j<h;j+=4){g.fillStyle=`rgba(0,0,0,${((i+j)/4%2?.1:.02)+rnd()*.07})`;g.fillRect(i,j,4,4)}}));weave.repeat.set(7,7);

// ---------- materials
const mats={};
function mat(n){if(mats[n])return mats[n];const c=D.mats[n]||[.9,.85,.7,.6,0];let m=new T.MeshStandardMaterial({roughness:Math.max(.06,c[3]),metalness:c[4]});m.color.setRGB(c[0],c[1],c[2]);
 const set=(o)=>{if(o.color)o.color=new T.Color(o.color);Object.assign(m,o)};
 if(n=='Walnut_Wood')set({color:'#ffffff',map:wood('#6f4830',true),roughness:.5});
 else if(n=='Door_Teak')set({color:'#ffffff',map:wood('#96673f',false),roughness:.45});
 else if(n=='Marble_Top')set({color:'#ffffff',map:tex(canvas(512,512,(g,w,h)=>marble(g,w,h,'#f0eeea','#77747a'))),roughness:.12});
 else if(n=='Granite_Black')set({color:'#26272a',roughness:.2});
 else if(n=='Porcelain_Tile_Matte'){const t=tex(canvas(512,512,(g,w,h)=>{g.fillStyle='#d5d1c9';g.fillRect(0,0,w,h);g.strokeStyle='#a9a49b';g.lineWidth=4;g.strokeRect(0,0,w,h)}));t.repeat.set(1/.6,1/.6);set({color:'#ffffff',map:t,roughness:.6})}
 else if(n=='Clear_Glass')m=new T.MeshStandardMaterial({color:'#cfe4e6',transparent:true,opacity:.16,roughness:.03,depthWrite:false});
 else if(n=='Frosted_Glass')m=new T.MeshStandardMaterial({color:'#e4eeee',transparent:true,opacity:.6,roughness:.5});
 else if(n=='LED_Strip')set({color:'#fff0d8',emissive:new T.Color('#ffdca8'),emissiveIntensity:1.5});
 else if(/Wool/.test(n))fabric(m,'rug',1,.2);else if(/Knit/.test(n))fabric(m,'knit',1,.35);else if(/Duvet|Linen/.test(n))fabric(m,'linen',1,.22);else if(/Fabric/.test(n))fabric(m,'sofa',n=='Sofa_Fabric'?1:.85,.35);
 if(/^(Walnut_Wood|Door_Teak)$/.test(n))woody(m);if(n=='Porcelain_Tile_Matte')m.normalMap=joints(.6,1,1);
 if(n=='Tent')set({color:'#f3d3de',roughness:.9,side:T.DoubleSide});
 return mats[n]=m}
const INNER_=q=>[...q[2]];
const INNER=ROOMS.map(INNER_);
// walls: the paint colour is looked up per room inside the shader, so one mesh can hold every room's colour
const uR=ROOMS.map(r=>new T.Vector4(X(r[2][0]),X(r[2][1]),Z(r[2][3]),Z(r[2][2]))),uC=ROOMS.map(()=>new T.Color()),uF=ROOMS.map(()=>new T.Vector2()),uG=ROOMS.map(()=>new T.Color()),uW=ROOMS.map(()=>0),uSp={value:0},uSr={value:Array(NR).fill(1)},uSt={value:new T.Color(1,.9,.76)},SLABS=Object.keys(SLAB),slabT=SLABS.map(k=>{const c=photo(SLAB[k][1],SLAB[k][2],1024);return c.t=tex(c)});
const wallMat=new T.MeshStandardMaterial({roughness:.88,color:'#eee9df',normalMap:relief('paint').n});wallMat.normalScale.set(.1,.1);
wallMat.onBeforeCompile=s=>{T.MeshStandardMaterial.prototype.onBeforeCompile.call(wallMat,s);s.fragmentShader='#define LIGHT_WALL\n'+s.fragmentShader;s.uniforms.uR={value:uR};s.uniforms.uC={value:uC};s.uniforms.uF={value:uF};s.uniforms.uG={value:uG};s.uniforms.uW={value:uW};s.uniforms.uSp=uSp;s.uniforms.uSr=uSr;s.uniforms.uSt=uSt;slabT.forEach((t,i)=>s.uniforms['uT'+i]={value:t});
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wP;varying vec3 wN;').replace('#include <begin_vertex>','#include <begin_vertex>\nwP=(modelMatrix*vec4(position,1.)).xyz;wN=mat3(modelMatrix)*normal;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 wP;varying vec3 wN;uniform vec4 uR[${ROOMS.length}];uniform vec3 uC[${ROOMS.length}];uniform vec2 uF[${ROOMS.length}];uniform vec3 uG[${ROOMS.length}];uniform float uW[${ROOMS.length}],uSp,uSr[${NR}];uniform vec3 uSt;uniform sampler2D ${SLABS.map((_,i)=>'uT'+i)};
float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}
vec3 hue(int i){if(i==0)return vec3(.86,.15,.15);if(i==1)return vec3(.92,.36,.11);if(i==2)return vec3(.94,.69,.13);if(i==3)return vec3(.24,.62,.27);if(i==4)return vec3(.17,.46,.82);return vec3(.4,.26,.75);}
vec3 feat(float p,vec3 c,vec3 g,float u,float v){
 if(p<1.5)return g;
 if(p<2.5)return mod(u+10.,.5)<.25?g:c;
 if(p<3.5)return v<1.15?g:(v<1.19?vec3(.92):c);
 if(p<4.5){float r=length(vec2(u,v-.25));int k=int(floor((1.85-r)/.17));if(v>.11&&r<1.85&&k>=0&&k<6)return hue(k);return c;}
 if(p<5.5){vec2 q=vec2(u+10.,v)/.42,id=floor(q);q=fract(q)-.5-.3*(vec2(h2(id),h2(id+7.))-.5);float a=atan(q.y,q.x),z=.1+.12*h2(id+3.);return length(q)<z*(.62+.38*cos(5.*(a-1.57)))?g:c;}
 if(p<6.5){vec2 q=vec2(u+10.,v),id=floor(q/vec2(1.1,.75));q=mod(q,vec2(1.1,.75))-vec2(.55,.37)-.2*(vec2(h2(id),h2(id+5.))-.5);float s=.7+.5*h2(id+2.);q/=s;float d=min(min(length(q-vec2(-.17,0.))-.1,length(q-vec2(0.,.05))-.15),length(q-vec2(.17,0.))-.11);d=max(d,-.07-q.y);return d<0.?vec3(.95):g;}
 if(p<7.5){float m=mod(u+10.,.09);return g*(m<.016?.28:.85+.2*h2(vec2(floor((u+10.)/.09),1.)));}
 if(p<8.5){float m1=1.15+.55*abs(fract(u*.42+.2)*2.-1.),m2=.65+.6*abs(fract(u*.55+.65)*2.-1.);return v<m2?g*.62:v<m1?g:c;}
 vec3 lt=mix(g,vec3(1.),.55);float z=p<9.5?.42:p<10.5?.6:p<13.5?.34:p<15.5?.52:.46;
 if(p>10.5&&p<11.5){float R=.16;vec3 o=g;for(int k=1;k>=0;k--){float rw=floor(v/R)+float(k),x=(u+10.)/(2.*R)+.5*mod(rw,2.),n=floor(x);vec2 e=vec2((x-n-.5)*2.*R,v-rw*R);float d=length(e);if(d<R||k==0){o=mix(g,lt,h2(vec2(n,rw))*.75);if(d>R*.86)o=mix(o,vec3(1.),.55);break;}}return o;}
 if(p>11.5&&p<12.5){float n=floor((u+10.)/.62),x=(fract((u+10.)/.62)-.5)*.62,t=1.05+.6*h2(vec2(n,3.)),w=.15+.05*h2(vec2(n,5.));
  if(v<.62+(fract((u+10.)/.16)<.5?.07:0.))return abs(x)<.09&&v<.36+sqrt(max(0.,.0081-x*x))?g*.6:lt;
  if(abs(x)<w&&v<t)return length(vec2(x,(v-t+.2)*.7))<.045?g*.6:mix(lt,g,.35);
  if(v>=t&&v<t+w*2.3&&abs(x)<(w+.04)*(1.-(v-t)/(w*2.3)))return g;return c;}
 vec2 q=vec2(u+10.,v)/z;q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q);q=(fract(q)-.5)*z;float k=h2(id);vec3 f=k<.5?g:lt;
 if(p<9.5){q=(q+vec2(0.,.012))/(.075+.045*h2(id+2.));float a=dot(q,q)-1.;return a*a*a-q.x*q.x*q.y*q.y*q.y<0.?f:c;}
 if(p<10.5){float a=(k-.5)*1.1;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q/(.85+.5*h2(id+4.));q.x=abs(q.x);if(length(q/vec2(.011,.07))<1.)return vec3(.27,.24,.36);return length((q-vec2(.085,.045))/vec2(.085,.06))<1.||length((q-vec2(.06,-.045))/vec2(.055,.045))<1.?f:c;}
 if(p<13.5)return length(q)<.055+.03*h2(id+6.)?f:c;
 float r=length(q),a=atan(q.y,q.x);
 if(p<14.5){float s=.1+.06*h2(id+3.);return r<s*.3?vec3(.97,.78,.28):r<s*(.55+.45*abs(cos(2.5*a+k*6.)))?f:c;}
 if(p<15.5){float s=.11+.08*h2(id+3.);a=abs(mod(a,1.0472)-.5236);vec2 e=r*vec2(cos(a),sin(a));vec2 b=e-vec2(s*.5,0.);float m=dot(b,vec2(.62,.785));return (e.y<.007&&e.x<s)||(abs(dot(b,vec2(-.785,.62)))<.006&&m>0.&&m<s*.38)||r<s*.16?f:c;}
 a=(k-.5)*1.4;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;q.x=abs(q.x);return length((q+vec2(0.,.022))/vec2(.055,.045))<1.||length((q-vec2(.022,.056))/vec2(.018,.025))<1.||length((q-vec2(.06,.026))/vec2(.018,.025))<1.?f:c;}`).replace('#include <color_fragment>',`#include <color_fragment>\nvec3 wdx=dFdx(wP)/2.7,wdy=dFdy(wP)/2.7;float slab=0.;vec3 q=wP+normalize(wN)*.07;if(abs(wN.y)<.5)for(int i=0;i<${ROOMS.length};i++)if(q.x>uR[i].x&&q.x<uR[i].y&&q.z>uR[i].z&&q.z<uR[i].w){float sd=wN.z>.5?1.:wN.z<-.5?2.:wN.x>.5?3.:4.;float u=sd<2.5?q.x-(uR[i].x+uR[i].y)*.5:q.z-(uR[i].z+uR[i].w)*.5;diffuseColor.rgb=uF[i].x==sd?feat(uF[i].y,uC[i],uG[i],u,wP.y):uC[i];if(uW[i]>.5){slab=uW[i];bool ax=sd<2.5;vec2 t=vec2(ax?wP.x:wP.z+.7,wP.y)/2.7,a=vec2(ax?wdx.x:wdx.z,wdx.y),b=vec2(ax?wdy.x:wdy.z,wdy.y);${SLABS.map((_,i)=>`${i?'else ':''}if(slab<${i+1}.5)diffuseColor.rgb=textureGrad(uT${i},t,a,b).rgb;`).join('')}}}if(wN.y>.5&&wP.y>1.)diffuseColor.rgb=vec3(.09,.1,.15);`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(slab>.5)roughnessFactor=.13;').replace('#include <normal_fragment_maps>','vec3 flatN=normal;\n#include <normal_fragment_maps>\nif(slab>.5||abs(wN.y)>.5)normal=flatN;').replace('#include <lights_fragment_end>',`if(uSp>0.&&uLon>.5&&abs(wN.y)<.5&&wP.y<${HT.toFixed(3)}){vec2 a=wP.xz+wN.xz*.08;for(int i=0;i<${NR};i++){vec4 b=uLq[i];if(a.x>b.x&&a.x<b.y&&a.y>b.z&&a.y<b.w){bool ax=abs(wN.z)>.5;float L=ax?b.y-b.x:b.w-b.z,c=ax?a.x-b.x:a.y-b.z,p=L/max(1.,floor(L/${PITCH}+.5)),d=mod(c,p)-p*.5,h=${HT.toFixed(3)}-wP.y,r2=d*d+h*h+${(OFF*OFF).toFixed(4)},r=sqrt(r2);vec3 toL=vec3(ax?-d:0.,h,ax?0.:-d)+wN*${OFF},nW=normalize((vec4(normal,0.)*viewMatrix).xyz);float rake=clamp(dot(nW,toL)/${OFF},.55,1.5);irradiance+=rake*uSp*uSr[i]*uSt*smoothstep(.80,.985,h/r)*${OFF}/(r*(r2+.12));break;}}}\n#include <lights_fragment_end>`)};

// ---------- geometry
const raw=b=>{const s=atob(b),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a.buffer};
function boxUV(g,k=1){const P=g.attributes.position,n=P.count,u=new Float32Array(n*2),flat=a=>a.isInterleavedBufferAttribute||a.normalized||a.itemSize!=3?Float32Array.from({length:a.count*3},(_,i)=>[a.getX,a.getY,a.getZ][i%3].call(a,i/3|0)):a.array,p=flat(P),N=flat(g.attributes.normal),F=!g.index;for(let i=0;i<n;i++){let x=N[3*i],y=N[3*i+1],z=N[3*i+2];if(F){const j=(i-i%3)*3;x=N[j]+N[j+3]+N[j+6];y=N[j+1]+N[j+4]+N[j+7];z=N[j+2]+N[j+5]+N[j+8]}x=Math.abs(x);y=Math.abs(y);z=Math.abs(z);let s,t;if(y>=x&&y>=z){s=p[3*i];t=p[3*i+2]}else if(x>=z){s=p[3*i+2];t=p[3*i+1]}else{s=p[3*i];t=p[3*i+1]}u[2*i]=s*k;u[2*i+1]=t*k}g.setAttribute('uv',new T.BufferAttribute(u,2));return g}
function geo(e){const q=new Int16Array(raw(e.p)),f=new Float32Array(q.length);for(let i=0;i<q.length;i+=3){f[i]=X(q[i]/1000);f[i+1]=q[i+2]/1000;f[i+2]=Z(q[i+1]/1000)}let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(f,3));g.setIndex(new T.BufferAttribute(e.w?new Uint32Array(raw(e.i)):new Uint16Array(raw(e.i)),1));return boxUV(toCreasedNormals(g,.65))}
function mesh(g,m,sh=true){const o=new T.Mesh(g,m);o.castShadow=sh&&!m.transparent;o.receiveShadow=true;return o}
for(const n of ['Cabinet_Matte_Sage','Cabinet_Matte_White','Granite_Black','Rail_Steel','Brushed_Steel'])mats['fix:fit'+n]=mat(n).clone();
for(const n of ['Door_Teak','Walnut_Wood','Window_Frame_Alu','Skirting_Satin','Brushed_Aluminium','Clear_Glass','Frosted_Glass','Marble_Threshold'])mats['fix:joinery'+n]=mat(n).clone();
const SM=(c,ro,o)=>new T.MeshStandardMaterial({color:c,roughness:ro,...o}),J=n=>mats['fix:joinery'+n],redwood=tex(canvas(512,512,(g,w,h)=>grain(g,-4,-4,w+8,h+8,'#7c452a',false)));
const railM=SM('#4d443a',.4,{metalness:.3}),curbM=SM('#d6d0c5',.8),clothM=fabric(SM('#efe9dc',.95,{side:T.DoubleSide}),'curtain',.9,.15),slatM=woody(SM('#ffffff',.5,{map:redwood}));
const fixed=new T.Group(),ceiling=new T.Group(),floors={},wallMeshes=[],joinery=[J('Door_Teak'),J('Walnut_Wood'),J('Window_Frame_Alu'),J('Skirting_Satin'),J('Brushed_Aluminium'),J('Clear_Glass'),J('Frosted_Glass'),J('Marble_Threshold'),railM,clothM,slatM,...Object.keys(mats).filter(k=>k.startsWith('fix:fit')).map(k=>mats[k])];scene.add(fixed,ceiling);
const BUILT=shell({boxUV,M:{wall:wallMat,ceil:mat('Ceiling_White'),floor:mat('Porcelain_Tile_Matte'),base:new T.MeshStandardMaterial({color:'#cfc9bd',roughness:.9}),frame:J('Walnut_Wood'),leaf:J('Door_Teak'),handle:J('Brushed_Aluminium'),alu:J('Window_Frame_Alu'),glass:J('Clear_Glass'),frost:J('Frosted_Glass'),stone:J('Marble_Threshold'),skirt:J('Skirting_Satin'),curb:curbM,rail:railM,cloth:clothM,slat:slatM}});
const wallsHi=BUILT.hi,wallsLo=BUILT.lo,under=BUILT.under;wallsLo.visible=false;wallMeshes.push(wallsHi,wallsLo);ceiling.add(...BUILT.ceil);for(const n in BUILT.floors){floors[n]=BUILT.floors[n];floors[n].userData.was=floors[n].material}fixed.add(wallsHi,wallsLo,...Object.values(floors),...under,...BUILT.parts);
// ---------- furniture kinds
const KIND={},NAME=Object.fromEntries(D.items);
for(const [id] of D.items){const g=new T.Group();for(const e of D.g[id]){const m=id=='sofa'&&e.m=='Sofa_Fabric'?(mats.sofa||(mats.sofa=mat(e.m).clone())):mat(e.m),o=mesh(geo(e),m);o.userData.m=e.m;g.add(o)}
 const b=new T.Box3().setFromObject(g),c=b.getCenter(new T.Vector3());g.children.forEach(o=>o.geometry.translate(-c.x,0,-c.z));KIND[id]={g,w:b.max.x-b.min.x,d:b.max.z-b.min.z,y0:b.min.y,y1:b.max.y,x:c.x,z:c.z,name:NAME[id],flat:/^rug/.test(id)}}
function made(id,name,parts){const g=new T.Group();for(const [w,h,d,x,y,z,m,r] of parts){const q=typeof w=='object'?w.clone():new RoundedBoxGeometry(w,h,d,3,Math.min(r??.02,w/2.1,h/2.1,d/2.1));q.translate(x,y,z);const o=mesh(boxUV(q),typeof m=='string'?mat(m):m);o.userData.m=m===mats.sofa?'Sofa_Fabric':m;g.add(o)}const b=new T.Box3().setFromObject(g);KIND[id]={g,w:b.max.x-b.min.x,d:b.max.z-b.min.z,y0:0,y1:b.max.y,name}}
const OWN=[];for(const q of EXTRA?.pieces||[]){const g=new T.Group();for(const e of q.parts){const f=new T.BufferGeometry(),n=`own_${q.id}_${e.m.name}`,m=mats[n]||=new T.MeshStandardMaterial({color:new T.Color(...e.m.color),roughness:e.m.rough??.6,metalness:e.m.metal??0,transparent:(e.m.alpha??1)<1,opacity:e.m.alpha??1,side:T.DoubleSide});f.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(raw(e.p)),v=>v/1000),3));f.setIndex(new T.BufferAttribute(e.w?new Uint32Array(raw(e.i)):new Uint16Array(raw(e.i)),1));const o=mesh(boxUV(toCreasedNormals(f,.65)),m);o.userData.m=n;g.add(o)}const b=new T.Box3().setFromObject(g);KIND[q.id]={g,w:b.max.x-b.min.x,d:b.max.z-b.min.z,y0:b.min.y,y1:b.max.y,name:q.name,flat:b.max.y<.05};OWN.push(q.id)}
mat('Sofa_Fabric');const sf=mats.sofa,W='Walnut_Wood',legs=(w,d,h,m=W)=>[-1,1].flatMap(a=>[-1,1].map(b=>[.05,h,.05,a*(w/2-.06),h/2,b*(d/2-.06),m,.01]));
made('arm','Armchair',[[.8,.28,.8,0,.28,0,sf,.06],[.8,.5,.2,0,.6,.3,sf,.07],[.16,.3,.75,-.32,.5,0,sf,.05],[.16,.3,.75,.32,.5,0,sf,.05],[.46,.14,.56,0,.46,-.08,sf,.05],...legs(.8,.8,.15)]);
made('two','Two-seat sofa',[[1.6,.3,.88,0,.28,0,sf,.06],[1.6,.5,.22,0,.62,.33,sf,.07],[.18,.3,.85,-.71,.52,0,sf,.05],[.18,.3,.85,.71,.52,0,sf,.05],[.61,.14,.62,-.31,.48,-.1,sf,.05],[.61,.14,.62,.31,.48,-.1,sf,.05],...legs(1.6,.88,.14)]);
made('shelf','Bookshelf',[[.03,1.9,.32,-.435,.95,0,W,.005],[.03,1.9,.32,.435,.95,0,W,.005],...[.05,.5,.95,1.4,1.87].map(y=>[.87,.03,.32,0,y,0,W,.005]),...Array.from({length:30},(_,i)=>{const r=i%3,h=.2+rnd()*.1;return[.035,h,.2,-.37+(i/3|0)*.045+(r==1?.3:0),[.52,.97,1.42][r]+h/2,.02,['Book_Cover','Bed_Linen','Throw_Knit','Cushion_Fabric'][i*7%4],.004]})]);
made('side','Side table',[[new T.CylinderGeometry(.24,.24,.025,40),0,0,0,.5,0,'Marble_Top'],[new T.CylinderGeometry(.02,.02,.48,16),0,0,0,.25,0,'Rail_Steel'],[new T.CylinderGeometry(.15,.15,.015,32),0,0,0,.01,0,'Rail_Steel']]);
made('lamp','Floor lamp',[[new T.CylinderGeometry(.14,.14,.02,32),0,0,0,.01,0,'Rail_Steel'],[new T.CylinderGeometry(.012,.012,1.4,12),0,0,0,.7,0,'Rail_Steel'],[new T.CylinderGeometry(.15,.21,.28,32,1,false),0,0,0,1.5,0,new T.MeshStandardMaterial({color:'#f6e8cc',emissive:'#ffcf8a',emissiveIntensity:.35})]]);
{const leaf=new T.MeshStandardMaterial({color:'#4c7a3c',roughness:.55,side:T.DoubleSide}),pot=new T.MeshStandardMaterial({color:'#b06a43',roughness:.8}),soil=new T.MeshStandardMaterial({color:'#3a2a1e',roughness:1});
 for(const [id,n,s] of [['plant','Plant',1],['plantS','Small plant',.55]]){const P=[[new T.CylinderGeometry(.19*s,.14*s,.34*s,32),0,0,0,.17*s,0,pot],[new T.CylinderGeometry(.17*s,.17*s,.02,24),0,0,0,.335*s,0,soil]];
  for(let i=0;i<30;i++){const L=(.35+rnd()*.4)*s,q=new T.PlaneGeometry(.12*s,L,2,8),p=q.attributes.position;for(let k=0;k<p.count;k++){const t=p.getY(k)/L+.5,wd=Math.sin(Math.PI*Math.min(1,t*.93+.05));p.setXYZ(k,p.getX(k)*wd,t*L*Math.cos(t*.9),t*t*L*.5+Math.abs(p.getX(k))*.3)}q.rotateY(i*2.399);q.translate(0,(.34+rnd()*.42)*s,0);q.computeVertexNormals();P.push([q,0,0,0,0,0,leaf])}
  made(id,n,P);KIND[id].w=KIND[id].d=.5*s}}
KIND.sofa.parts=[[-.45,0,.9,2.75],[.125,1,1.55,.75]];
{const bag=new T.SphereGeometry(.42,40,24),p=bag.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setY(i,y<-.2?-.2-(y+.2)*-.1:y*.95+(p.getZ(i)>0?p.getZ(i)*.35:0))}bag.computeVertexNormals();made('bag','Bean bag',[[bag,0,0,0,.235,0,'Cushion_Fabric']]);
 const tent=new T.CylinderGeometry(.03,.62,1.35,6,1,true,.55,5.2);made('tent','Play tent',[[tent,0,0,0,.68,0,'Tent'],...[0,1,2,3,4,5].map(i=>{const q=new T.CylinderGeometry(.014,.014,1.66,8);q.translate(0,.83,0);q.rotateX(-.42);q.translate(0,0,.64);q.rotateY(i*1.0472+.55);return[q,0,0,0,0,0,W]}),[new T.CylinderGeometry(.55,.55,.04,6),0,0,0,.02,0,'Bed_Linen']]);
 made('ktable','Kids table',[[new T.CylinderGeometry(.4,.4,.03,40),0,0,0,.5,0,'Bed_Linen'],...legs(.62,.62,.49),...[[-.62,0,'Duvet_Terracotta'],[.62,0,'Duvet_Sage']].flatMap(([x,z,c])=>[[new T.CylinderGeometry(.15,.15,.05,28),0,0,x,.3,z,c],[new T.CylinderGeometry(.12,.14,.28,20),0,0,x,.14,z,W]])])}
// study corner
mat('Study_Front').color.set('#f7f4ee');mat('Study_Seat').color.set('#8cc6ea');
{const oak=woody(new T.MeshStandardMaterial({map:wood('#d9b483',true),roughness:.5})),white=new T.MeshStandardMaterial({color:'#f4f2ec',roughness:.5}),C={},colour=c=>C[c]||(C[c]=new T.MeshStandardMaterial({color:c,roughness:.7}));
 for(const k in STUDY){const [n,w,h,two]=STUDY[k],pw=w<1?.34:.4;made(k,n,studyParts(w,h,two,oak,white,colour));addLights(KIND[k].g,w,h);KIND[k].lit=1;KIND[k].h=h;KIND[k].parts=[[0,.13,w,.34],[two==2?0:w/2-pw/2,0,pw,.6]]}
 made('kchair','Kids chair',kidChair(oak));made('schair','Turning study chair',swivelChair(white))}
const WOODS={oak:woody(new T.MeshStandardMaterial({map:wood('#d0a470',false),roughness:.5})),walnut:woody(new T.MeshStandardMaterial({map:wood('#6f4830',false),roughness:.5})),teak:woody(new T.MeshStandardMaterial({map:wood('#9c6738',false),roughness:.45})),glass:new T.MeshStandardMaterial({color:'#dff0f0',transparent:true,opacity:.13,roughness:.04,depthWrite:false}),frost:new T.MeshStandardMaterial({color:'#e9f1f1',transparent:true,opacity:.66,roughness:.55,depthWrite:false}),mirror:new T.MeshStandardMaterial({color:'#f2f7fa',metalness:1,roughness:.06,envMap:scene.environment,envMapIntensity:2.6,emissive:'#9fb0ba',emissiveIntensity:.22})};
const CUP={},cupOf=(t,door,c)=>CUP[t+door+c]||=cupboard(KIND[t].cup,door,c,WOODS);
for(const k in CUPS){const [name,w,d,h,door]=CUPS[k];KIND[k]={w,d:d+.03,y0:0,y1:h,name,cup:{w,d,h,door}};KIND[k].g=cupOf(k,door,undefined)}
for(const [k,rot] of [['ward2',Math.PI/2],['ward3',0],['wardW',-Math.PI/2]]){const q=KIND[k];q.cup={w:rot?q.d:q.w,d:(rot?q.w:q.d)-.025,h:q.y1,rot}}
const doorOf=s=>s.door||KIND[s.t].cup?.door,isLit=s=>KIND[s.t].lit||KIND[s.t].cup&&SEE.test(doorOf(s));
const ADD=['studyc','studyk','study','study2','kchair','schair','arm','two','side','lamp','shelf','plant','chair1','desk','bag','tent','ktable','rug3',...OWN];

// ---------- kitchen
const FINS={white:['White','#f1eee7'],cream:['Cream','#e3d6bd'],sage:['Sage','#8f9b89'],forest:['Forest','#3f5646'],navy:['Navy','#2f4263'],blue:['Powder blue','#9db7c6'],blush:['Blush','#d8b0a4'],grey:['Grey','#a7a8a6'],charcoal:['Charcoal','#424549'],red:['Gloss red','#a12a28',.12],glossw:['Gloss white','#fbfaf7',.08],oak:['Oak','#c79b69'],walnut:['Walnut','#6f4830'],taupe:['Warm beige','#b0a08c',.42]};
const COUNTS={taupe:['Grey-brown quartz','#80786c'],granite:['Black granite','#232427'],quartz:['White quartz','#f2f1ee'],marble:['White marble','#f0eeea'],grey:['Grey quartz','#9b9a97'],terrazzo:['Terrazzo','#e8e3d9'],brown:['Brown granite','#5a4536'],wood:['Wood block','#b98a58']};
const TILES={none:['Painted wall','#ece7dc'],taupe:['Grey-brown panel','#746c5f'],subway:['White subway','#f5f3ee'],green:['Green subway','#5f8a78'],blue:['Blue subway','#5f86a8'],marble:['Marble slab','#f0eeea'],moroccan:['Moroccan','#f3eee2'],terrazzo:['Terrazzo','#e8e3d9'],black:['Black tile','#2c2e31']};
const HANDS={black:['Black','#2a2b2e',.4],steel:['Steel','#c3c6c9',.28],brass:['Brass','#c59a4a',.25],copper:['Copper','#b9714a',.28]};
const terr=(g,w,h,b)=>{g.fillStyle=b;g.fillRect(0,0,w,h);for(let i=0;i<520;i++){g.fillStyle=['#b8a79a','#7e7f82','#c98f6f','#8fa39a','#d8b98a'][i%5];g.beginPath();const x=rnd()*w,y=rnd()*h,q=2+rnd()*7;for(let k=0;k<5;k++)g[k?'lineTo':'moveTo'](x+Math.cos(k*1.257+rnd()*.5)*q,y+Math.sin(k*1.257+rnd()*.5)*q*.7);g.fill()}};
const KC={};const kcan=(t,k)=>KC[t+k]||(KC[t+k]=canvas(512,512,(g,w,h)=>{const L=t=='c'?COUNTS:t=='t'?TILES:FINS,c=L[k][1];g.fillStyle=c;g.fillRect(0,0,w,h);
 if(k=='marble')marble(g,w,h,c,'#75757c');else if(k=='terrazzo')terr(g,w,h,c);else if(k=='oak'||k=='walnut')grain(g,-4,-4,w+8,h+8,c,false);else if(k=='wood')for(let i=0;i<8;i++)grain(g,-4,i*64,w+8,64,['#b98a58','#c69a68','#a97a4b','#bf9160'][i%4],true);
 else if(k=='taupe'){if(t=='c')for(let i=0;i<700;i++){g.fillStyle=`rgba(${rnd()<.75?'240,232,220':'70,60,50'},${.15+rnd()*.5})`;g.beginPath();g.arc(rnd()*w,rnd()*h,.5+rnd()*rnd()*3,0,7);g.fill()}}
 else if(k=='granite'||k=='brown'||t=='c'&&k=='grey')for(let i=0;i<5200;i++){g.fillStyle=`rgba(${k=='grey'?'255,255,255':k=='brown'?'214,170,130':'190,195,205'},${rnd()*.4})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2)}
 else if(t=='t'&&k!='none'&&k!='moroccan'){g.fillStyle=k=='black'?'#55585c':'#d6d2c8';g.fillRect(0,0,w,h);for(let y=0;y<8;y++)for(let x=-1;x<3;x++){g.fillStyle=c;g.fillRect(x*256+(y%2)*128+3,y*64+3,250,58);g.fillStyle=`rgba(${rnd()<.5?'255,255,255':'0,0,0'},${rnd()*.09})`;g.fillRect(x*256+(y%2)*128+3,y*64+3,250,58)}}
 else if(k=='moroccan')for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.save();g.translate(x*128+64,y*128+64);g.fillStyle='#2f5d7c';for(let q=0;q<4;q++){g.rotate(Math.PI/2);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(26,-12,52,-52);g.quadraticCurveTo(12,-26,0,0);g.fill();g.fillStyle='#c98a4b';g.beginPath();g.arc(0,-46,8,0,7);g.fill();g.fillStyle='#2f5d7c'}g.fillStyle='#f3eee2';g.beginPath();g.arc(0,0,9,0,7);g.fill();g.strokeStyle='#cfc7b5';g.lineWidth=2;g.strokeRect(-64,-64,128,128);g.restore()}}));
const KT={};const ktex=(t,k,q)=>KT[t+k]||(KT[t+k]=(()=>{const x=tex(kcan(t,k));x.repeat.set(q,q);return x})());
function dress(m,t,k,L,q,ro){const tx=!(t=='f'&&k!='oak'&&k!='walnut');m.map=tx?ktex(t,k,q):null;m.color.set(tx?'#ffffff':L[k][1]);m.roughness=ro;m.normalMap=m.roughnessMap=null;if(k=='oak'||k=='walnut'||k=='wood')woody(m,.45);else if(t=='t'&&/^(subway|green|blue|black)$/.test(k)){m.normalMap=joints(1/q,2,8,true,.004);m.normalScale.set(1,1)}m.needsUpdate=true}
// kitchen and dry balcony pieces: cabinet and counter colours follow the Kitchen tab
const KM=(()=>{const q=(c,r,o)=>new T.MeshStandardMaterial({color:c,roughness:r,...o}),f=n=>mats['fix:fit'+n];return{top:f('Cabinet_Matte_White'),base:f('Cabinet_Matte_Sage'),count:f('Granite_Black'),gap:q('#0c0c0d',.9),steel:q('#c9cbcc',.28,{metalness:.85}),sink:q('#a3a6a8',.35,{metalness:.7}),chrome:q('#dfe2e4',.12,{metalness:1}),white:q('#f4f3ef',.2),body:q('#f1f1ef',.25),bodyS:q('#a9adb0',.32,{metalness:.55}),grey:q('#b9bcbf',.35),glossb:q('#0e0f11',.08),blackm:q('#1b1c1e',.5),mesh:q('#6d7073',.5,{metalness:.5}),glass:WOODS.glass,inner:q('#f5f2ea',.7),wood:WOODS.oak,marble:q('#ffffff',.15,{map:ktex('c','marble',1.1)}),groove:q('#c9c7c2',.3),dish:q('#f7f5ef',.2),dishB:q('#6f93ad',.3),jarA:q('#c98f4a',.3),jarB:q('#8a4a2c',.3),jarC:q('#d8c48a',.3),lid:q('#3a3c3f',.4),pot:q('#e9e4d8',.6),leaf:q('#4f7d3d',.6),blue:new T.MeshBasicMaterial({color:'#4db5ff'}),lamp:new T.MeshBasicMaterial({color:'#fff1d6'}),gas:q('#b5342b',.4),bucket:q('#3f7fb3',.4)}})();
for(const k in KITCHEN){const [name,P,kind]=KITCHEN[k],g=new T.Group(),lit=/^kt\d|^kglass/.test(k);for(const [w,h,d,x,y,z,m,r] of P){const q=typeof w=='object'?w.clone():r?new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2.1,h/2.1,d/2.1)):new T.BoxGeometry(w,h,d);q.translate(x,y,z);const o=mesh(boxUV(q),KM[m]);o.userData.m='Kit_'+m;g.add(o)}
 const b=new T.Box3().setFromObject(g),c=(b.min.z+b.max.z)/2;g.children.forEach(o=>o.geometry.translate(0,0,-c));
 if(lit){const q=new T.Mesh(new T.BoxGeometry(b.max.x-b.min.x-.06,.008,.014),lightMat('strip','#ffd9a0'));q.position.set(0,1.495,.06);q.userData.glow='strip';g.add(q)}
 KIND[k]={g,w:b.max.x-b.min.x,d:b.max.z-b.min.z,y0:b.min.y,y1:b.max.y,name,kit:kind,top:kind=='top',slab:/^k(base|slab|open)$/.test(k),lit:lit?1:0}}
KIND.kopen.y0=.866; // machines slide in below it
// dining sets: table and chairs are one piece; top and chairs can be changed
const DM={room:mat('Walnut_Wood'),oak:WOODS.oak,walnut:WOODS.walnut,teak:WOODS.teak,white:new T.MeshStandardMaterial({color:'#f3f1ec',roughness:.35}),marble:KM.marble,granite:new T.MeshStandardMaterial({color:'#ffffff',roughness:.14,map:ktex('c','granite',1.1)}),glass:new T.MeshStandardMaterial({color:'#bfe0da',transparent:true,opacity:.34,roughness:.04,depthWrite:false}),black:KM.blackm,shell:new T.MeshStandardMaterial({color:'#f4f2ee',roughness:.4,side:T.DoubleSide}),
 cane:new T.MeshStandardMaterial({roughness:.8,map:(()=>{const t=tex(canvas(128,128,(g,w)=>{g.fillStyle='#8f6a3c';g.fillRect(0,0,w,w);g.strokeStyle='#e0bd85';g.lineWidth=7;for(let i=-w;i<=w*2;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i+w,w);g.moveTo(i,0);g.lineTo(i-w,w);g.stroke()}g.lineWidth=5;for(let i=0;i<=w;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i,w);g.moveTo(0,i);g.lineTo(w,i);g.stroke()}}));t.repeat.set(16,16);return t})()})};
const DSET={},dineOf=(t,top,ch)=>DSET[t+top+ch]||=dineBuild(t,top,ch,DM,mat,mesh,boxUV),topOf=s=>TOPS[s.top]?s.top:'room',seatOf=s=>SEATS[s.seat]?s.seat:'wood';
for(const k in DINING){const B=diningBoxes(k),w=2*Math.max(...B.map(b=>Math.abs(b[0])+b[2]/2)),d=2*Math.max(...B.map(b=>Math.abs(b[1])+b[3]/2));KIND[k]={w,d,y0:0,y1:.86,name:DINING[k][0],dine:1,size:DINING[k][1],parts:B,get g(){return dineOf(k,'room','wood')}}}
const splashM=new T.MeshStandardMaterial({roughness:.2});
// ---------- the real sample flat's fittings, on the approved plan
const LK={spot:.55};
const slabM=SLABS.map((k,i)=>{const t=slabT[i].clone();t.repeat.set(1/2.7,1/2.7);slabT[i].image.t2=t;return SM('#ffffff',.13,{map:t})}),
 FITR=F.rooms.filter(q=>q.type=='toilet').map((q,i)=>[q.name,FIN.slab?.[q.name]||['panda','smoke','forest','patagonia'][i%4]]),FITM={};
// the ledge behind the WC and the front of the bathtub wear the same marble as the walls of their bathroom
const layoutOf=k=>F.kitchen?.layouts.find(l=>l.id==k)||F.kitchen?.layouts[0],LAY=(F.kitchen?.layouts||[]).map(l=>l.id),TAKEN=taken();
const BF=fittings({boxUV,M:{base:mats['fix:fitCabinet_Matte_Sage'],top:mats['fix:fitCabinet_Matte_White'],count:mats['fix:fitGranite_Black'],hand:mats['fix:fitRail_Steel'],hood:mats['fix:fitBrushed_Steel'],strip:mat('LED_Strip'),splash:splashM,gap:SM('#0c0c0d',.9,{envMapIntensity:.2}),steel:SM('#c9cbcc',.28,{metalness:.9}),sink:SM('#85888a',.35,{metalness:.8}),white:SM('#f4f3ef',.1,{side:T.DoubleSide}),chrome:SM('#dfe2e4',.1,{metalness:1}),glass:J('Clear_Glass'),granite:SM('#ffffff',.14,{map:ktex('c','granite',1.1)}),shade:SM('#2c2b2a',.45,{side:T.DoubleSide,metalness:.4}),ledge:q=>FITM[q]||=slabM[SLABS.indexOf(FITR.find(k=>k[0]==q)?.[1]||'panda')].clone()}});
fixed.add(BF.bath,BF.dry);for(const L of [BF.layouts,BF.splash,BF.isl])for(const k in L)fixed.add(L[k]);const spotG=spots(ROOMS.flatMap(q=>airy(q[0])?[]:[INNER_(q)].map(r=>[X(r[0]),X(r[1]),Z(r[3]),Z(r[2])])));ceiling.add(spotG);
const hall=lobby({X,Z,boxUV,floorMap:floorMat('cream').map,wood:redwood});ceiling.add(hall);
const teak0=J('Door_Teak').map,wal0=J('Walnut_Wood').map,frame0=J('Window_Frame_Alu').color.clone(),skirt0=J('Skirting_Satin').color.clone();let looked=null;const roomAt=(x,z)=>ROOMS.find(q=>bx(x)>q[2][0]&&bx(x)<q[2][1]&&by(z)>q[2][2]&&by(z)<q[2][3])?.[0]||'';
function lampPower(){const b=S.look=='builder',own=new Set(time=='night'?lampsIn().map(l=>roomAt(l[0],l[2])):[]);ROOMS.forEach((q,i)=>uSr.value[i]=own.has(q[0])?living(q[0])?.5:0:1);LAMPS?.forEach(l=>{const n=roomAt(l[0],l[2]),o=airy(n);l[3]=tone=='off'?0:time=='night'?(o?0:living(n)?.42:own.has(n)?0:wet(n)?1:.8):time=='evening'?(o?1.1:wet(n)?3:2.4):o?(is(n,'utility')?1:0):b?wet(n)?3:1.6:1.1})}
function dressFlat(){const b=S.look=='builder';spotG.visible=b;ROOMS.forEach((q,i)=>uW[i]=SLABS.indexOf(S.wall.slab[q[0]])+1);for(const [n,k] of FITR)if(FITM[n]){FITM[n].map=b||S.wall.slab[n]?slabM[SLABS.indexOf(S.wall.slab[n]||k)].map:null;FITM[n].color.set(FITM[n].map?'#ffffff':'#d9d5cd');FITM[n].needsUpdate=true}if(looked===b)return;looked=b;lampPower();
 
 mats['fix:joineryDoor_Teak'].map=b?redwood:teak0;mats['fix:joineryWalnut_Wood'].map=b?redwood:wal0;woody(mats['fix:joineryDoor_Teak']);woody(mats['fix:joineryWalnut_Wood']);mats['fix:joineryWindow_Frame_Alu'].color.copy(b?new T.Color('#40382f'):frame0);mats['fix:joinerySkirting_Satin'].color.copy(b?new T.Color('#b7a996'):skirt0)}
function kitchen(){const k=S.kit,m=n=>mats['fix:fit'+n];dress(m('Cabinet_Matte_Sage'),'f',k.base,FINS,1.4,FINS[k.base][2]??.5);dress(m('Cabinet_Matte_White'),'f',k.top,FINS,1.4,FINS[k.top][2]??.5);dress(m('Granite_Black'),'c',k.count,COUNTS,1.1,k.count=='wood'?.5:.16);const h=m('Rail_Steel');h.color.set(HANDS[k.hand][1]);h.metalness=.9;h.roughness=HANDS[k.hand][2];for(const n of LAY){BF.layouts[n].visible=k.style==n;BF.splash[n].visible=k.style==n&&k.splash!='none';BF.isl[n].visible=k.style==n&&hasIsl()}BF.dry.visible=hasDry();if(k.splash!='none')dress(splashM,'t',k.splash,TILES,1/.6,.18)}

// ---------- false ceilings
const beamM=woody(new T.MeshStandardMaterial({map:wood('#8a5a34',true),roughness:.55})),fc={};
const COVERED=ROOMS.map((q,i)=>i).filter(i=>{const r=ROOMS[i][2];return !F.rooms[i].open&&Math.min(r[1]-r[0],r[3]-r[2])>.95});
function ceilings(){for(const i of COVERED){const c=S.ceil[ROOMS[i][0]]||{s:'none',l:'#ffc98a'},k=c.s+c.l;if(fc[i]?.k!=k){if(fc[i]){ceiling.remove(fc[i].g);dropCeiling(fc[i].g)}const r=INNER[i];fc[i]={k,g:buildCeiling({x0:X(r[0]),x1:X(r[1]),z0:Z(r[3]),z1:Z(r[2])},c.s,c.l,beamM)};ceiling.add(fc[i].g)}}
 const w=new T.Color('#ffe3c0');for(const l of lamps){const c=S.ceil[ROOMS[l.userData.room]?.[0]];l.color.copy(w);if(c&&c.s!='none'&&c.l!='off')l.color.lerp(new T.Color(c.l),.45)}}

// ---------- fans and air conditioners
const hung=new T.Group(),onWall=new T.Group(),cl={},wray=new T.Raycaster();ceiling.add(hung);scene.add(onWall);
const SIDE=['','front wall','back wall','left wall','right wall'],headOf=n=>{const h=F.rooms.find(q=>q.name==n)?.head,s=S.items.find(s=>/^bed/.test(s.t)&&roomAt(s.x,s.z)==n);return h?{front:1,back:2,left:3,right:4}[h]:s?[1,2,3,4].find(k=>turnTo(s.t,k)==(Math.round(s.r/90)*90+360)%360)||3:3};
// a clear stretch of wall: real wall behind every corner of the unit, no cabinet, tall furniture or other unit in front
function wallSpot(i,side,[w,lo,hi],taken,test,memo){const r=INNER[i],x0=X(r[0]),x1=X(r[1]),z0=Z(r[3]),z1=Z(r[2]),al=side<3,len=al?x1-x0:z1-z0,c=al?(x0+x1)/2:(z0+z1)/2,n=side==1?[0,1]:side==2?[0,-1]:side==3?[1,0]:[-1,0],base=side==1?z0:side==2?z1:side==3?x0:x1;
 const things=[wallsHi,...fixed.children.filter(o=>o!=wallsHi&&o!=wallsLo&&o.isMesh)];
 const end=(len-w)/2-.04,stp=test?.05:.1,T0=[];for(let t=0;t<end;t+=stp)T0.push(t);if(test&&end>0)T0.push(end);for(const t of T0)for(const q of t?[t,-t]:[0]){const u=c+q;if(taken.some(k=>k.side==side&&Math.abs(k.u-u)<(k.w+w)/2+.15&&lo<k.hi&&k.lo<hi))continue;const key=side+'/'+u.toFixed(3);let at=memo?.[key];if(at===null)continue;
  const mkP=at=>({side,u,w,lo,hi,x:al?u:at,z:al?at:u,n,ry:[0,0,Math.PI,Math.PI/2,-Math.PI/2][side]});if(test&&at===undefined&&!test(mkP(base)))continue;
  if(at===undefined){let d0=9,d1=0,ok=true;for(const e of [-.5,0,.5])for(const y of [lo,(lo+hi)/2,hi]){if(!ok)break;const a=u+e*w,o=new T.Vector3(al?a:base+n[0]*.45,y,al?base+n[1]*.45:a);wray.set(o,new T.Vector3(-n[0],0,-n[1]));wray.far=.7;const h=wray.intersectObjects(things,false)[0];if(!h||h.object!=wallsHi)ok=false;else{d0=Math.min(d0,h.distance);d1=Math.max(d1,h.distance)}}
   at=ok&&d1-d0<=.02?base+n[al?1:0]*(.45-d0):null;if(memo)memo[key]=at;if(at===null)continue}
  const b={x:al?u:at+n[0]*.16,z:al?at+n[1]*.16:u,w:al?w:.3,d:al?.3:w,r:0};if(S.items.some(t=>KIND[t.t].y1>lo&&KIND[t.t].y0<hi&&parts(t).some(p=>hit(b,p))))continue;
  const P=mkP(at);if(test&&!test(P))continue;return P}return null}
function place2(i,kind,want,taken){const h=headOf(ROOMS[i][0]),L=[want,...(kind=='exhaust'?SH.ops.filter(o=>o.kind=='window'&&o.rooms.includes(ROOMS[i][0])).map(o=>{const q=ROOMS[i][2];return o.al?(o.mid[1]>q[3]?1:2):o.mid[0]>q[1]?4:3}):[]),1,opposite(h),2,h,3,4].filter((v,j,a)=>v&&a.indexOf(v)==j);for(const q of L){const p=wallSpot(i,q,WALL[kind],taken);if(p){taken.push(p);return p}}return null}
function cooling(){for(const i of COVERED){const c=S.cool[ROOMS[i][0]]||{},kid=KIDS.some(k=>k[0]==S.ceil[ROOMS[i][0]]?.s),key=JSON.stringify([c,kid,c.fan||c.ac?S.items.filter(t=>KIND[t.t].y1>1.6).map(t=>[t.t,t.x,t.z,t.r]):0]);if(cl[i]?.key==key)continue;
  if(cl[i])for(const g of [cl[i].a,cl[i].b]){g.removeFromParent();g.traverse(o=>o.geometry?.dispose())}
  const a=new T.Group(),b=new T.Group(),o=cl[i]={key,a,b,spin:[],fan:null,ac:null,R:0},r=INNER[i],x0=X(r[0]),x1=X(r[1]),z0=Z(r[3]),z1=Z(r[2]),w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,H0=HT+.003,taken=[],col=c.fcol||'#f4f3ef',roof=c.fan&&c.fan!='none'&&!WALL[c.fan];hung.add(a);onWall.add(b);
  const set=(g,p,y)=>{g.position.set(p.x,y,p.z);g.rotation.y=p.ry;b.add(g);return new T.Vector3(p.x,y,p.z)};
  let R=Math.max(.3,Math.min(.6,(Math.min(w,d)-.7)/2)),twin=Math.max(w,d)>5.5;
  if(c.ac=='cassette'){const s=Math.min(w,d)<2.6?.6:.84,g=cassette(s),al=d>=w,L=al?d:w;let off=roof&&!twin||kid?L/2-s/2-.14:0;if(roof&&!twin)R=Math.max(.3,Math.min(R,off-s/2-.06));const q=new T.Vector3(cx+(al?0:off),H0,cz+(al?off:0));g.position.copy(q);a.add(g);o.ac=q.setY(HT-.16)}
  else if(WALL[c.ac]){const p=place2(i,c.ac,c.side,taken);if(p){o.acSide=p.side;o.ac=set(wallAC(c.ac),p,(p.lo+p.hi)/2)}else o.noAC=1}
  if(roof){for(const t of twin?[-.25,.25]:[0]){const g=ceilingFan(c.fan,col,R,beamM);g.position.set(cx+(w>=d?t*w:0),H0,cz+(w<d?t*d:0));a.add(g);o.fan||=new T.Vector3(g.position.x,HT-.34,g.position.z)}o.R=R;o.n=twin?2:1}
  else if(WALL[c.fan]){const p=place2(i,c.fan,c.fside,taken);if(p){o.fanSide=p.side;o.fan=set(wallFan(c.fan,col),p,(p.lo+p.hi)/2+(c.fan=='wall'?.03:0))}else o.noFan=1}
  for(const g of [a,b])g.traverse(m=>{if(m.name=='spin')o.spin.push(m)})}}
// stand where the unit can be seen well, clear of walls and furniture
function seeUnit(i,p){const r=INNER[i],C=[ROOMS[i][3],ROOMS[i][4]].filter(Boolean);for(let a=0;a<5;a++)for(let b=0;b<5;b++)C.push([r[0]+.4+(r[1]-r[0]-.8)*a/4,r[2]+.4+(r[3]-r[2]-.8)*b/4]);let best=null,bs=1e9;
 for(const [u,v] of C){const x=X(u),z=Z(v),d=Math.hypot(x-p.x,z-p.z);if(d<.5||[0,1,2,3,4,5,6,7].some(a=>cell(x+Math.cos(a*.785)*.2,z+Math.sin(a*.785)*.2))||S.items.some(t=>KIND[t.t].y1>1.2&&parts(t).some(b=>hit({x,z,w:.5,d:.5,r:0},b))))continue;const k=(S.items.some(t=>KIND[t.t].y0<.1&&KIND[t.t].y1>.3&&parts(t).some(b=>hit({x,z,w:.4,d:.4,r:0},b)))?1.2:0)+Math.abs(d-2.6)+(here()==i?.1*Math.hypot(x-eye.x,z-eye.z):0);if(k<bs){bs=k;best=[x,z]}}
 if(!best)return enter(i);[eye.x,eye.z]=best;const dx=p.x-eye.x,dz=p.z-eye.z;eye.yaw=Math.atan2(-dx,-dz);eye.pitch=Math.atan2(p.y-1.58,Math.hypot(dx,dz))*.85;setMode('walk')}

// ---------- colour of one piece of furniture
const TINT=['Duvet_Terracotta','Duvet_Sage','Sofa_Fabric','Wardrobe_Laminate','Rug_Wool','Tent','Study_Front','Study_Seat','Cushion_Fabric','Kit_top','Kit_base','Kit_bodyS','Kit_body'];const tints={};
const main=t=>KIND[t].cup?'Wardrobe_Laminate':TINT.find(n=>KIND[t].g.children.some(o=>o.userData.m==n));
const tinted=(n,c)=>tints[n+c]||(tints[n+c]=(()=>{const kt=n.startsWith('Kit_'),m=(n=='Sofa_Fabric'?sf:kt?KM[n.slice(4)]:mat(n)).clone();if(kt)m.map=m.normalMap=m.roughnessMap=null;m.color.set(c);return m})());

// ---------- state
const key=(F.key||F.title.toLowerCase().replace(/[^a-z0-9]+/g,'-'))+'-design-v1',copy=o=>JSON.parse(JSON.stringify(o));
const start0={wall:{all:'#f5f2eb',rooms:{},feat:{},slab:{}},floor:{bed:'oak',liv:'ivory',rooms:{}},ceil:{},cool:{},look:'',kit:{style:LAY[0]||'L',base:'sage',top:'white',count:'granite',splash:'none',hand:'black'},sofa:'#8e8a83',items:[]};
let S=copy(start0);
const valid=s=>s&&s.wall&&s.floor&&FLOOR[s.floor.bed]&&FLOOR[s.floor.liv]&&Array.isArray(s.items)&&s.items.every(i=>KIND[i.t]&&isFinite(i.x)&&isFinite(i.z));
// designs saved before rooms, ceilings and the kitchen were added still load
function full(s){if(!valid(s))return null;s.wall.feat||={};s.wall.slab||={};for(const n in s.wall.slab)if(!SLAB[s.wall.slab[n]])delete s.wall.slab[n];s.look=s.look=='builder'?'builder':'';if(s.before&&!(s.look&&full(s.before)))delete s.before;s.floor.rooms||={};s.ceil||={};s.cool||={};for(const i of s.items)if(i.door&&!DOORS_.some(d=>d[0]==i.door))delete i.door;for(const i of s.items){if(i.top&&!(KIND[i.t].dine&&TOPS[i.top]))delete i.top;if(i.seat&&!(KIND[i.t].dine&&SEATS[i.seat]))delete i.seat}for(const n in s.cool){const c=s.cool[n];if(!FANS.some(f=>f[0]==c.fan))c.fan='none';if(!ACS.some(f=>f[0]==c.ac))c.ac='none'}s.kit={...start0.kit,...s.kit};const k=s.kit;if(!FINS[k.base]||!FINS[k.top]||!COUNTS[k.count]||!TILES[k.splash]||!HANDS[k.hand]||!(LAY.includes(k.style)||!LAY.length))s.kit={...start0.kit};for(const r in s.floor.rooms)if(!FLOOR[s.floor.rooms[r]])delete s.floor.rooms[r];return s}
let carried=null;try{carried=JSON.parse($('state').textContent)}catch(e){}
// automatic furniture must leave the way free: from the main door to both sides of every doorway
let ways=null;function walkable(L){const n=G.nx*G.ny,at=(u,v)=>Math.floor((v-G.y0)/G.cell)*G.nx+Math.floor((u-G.x0)/G.cell),rad=.3,k_=Math.round(rad/G.cell);
 if(!ways){for(const n of LAY)BF.layouts[n].visible=n==LAY[0];const stop=inTheWay(),raw=new Uint8Array(n),base=new Uint8Array(n);for(let k=0;k<n;k++)raw[k]=cells[k]||stop.has(k)?1:0;for(let j=0;j<G.ny;j++)for(let i=0;i<G.nx;i++)if(raw[j*G.nx+i])for(let b=-k_;b<=k_;b++)for(let a=-k_;a<=k_;a++)if(a*a+b*b<k_*k_&&i+a>=0&&i+a<G.nx&&j+b>=0&&j+b<G.ny)base[(j+b)*G.nx+i+a]=1;
  const near=(u,v)=>{for(let d=0;d<.5;d+=.05)for(let a=0;a<6.28;a+=.39){const k=at(u+d*Math.cos(a),v+d*Math.sin(a));if(!base[k])return k}return-1},T_=SH.ops.filter(o=>o.sill<.05&&o.kind!='window').flatMap(o=>[-1,1].map(q=>{const e=o.thick/2+.5,u=o.mid[0]+(o.al?0:q*e),v=o.mid[1]+(o.al?q*e:0);return ROOMS.some(r=>u>r[2][0]&&u<r[2][1]&&v>r[2][2]&&v<r[2][3])?near(u,v):-1})).filter(k=>k>=0);ways={base,T:T_};ways.T=reach(base).map((k,i)=>k?T_[i]:-1).filter(k=>k>=0)}
 const M_=ways.base.slice();for(const s of L){const k=KIND[s.t];if(s.t=='_air'||k.flat||k.y0>1.7)continue;const e=s.t=='_d'?.1:rad-.02;for(const p of parts(s)){const c=Math.cos(M(p.r)),q=Math.sin(M(p.r)),R=Math.hypot(p.w,p.d)/2+e,u0=bx(p.x),v0=by(p.z);for(let v=v0-R;v<=v0+R;v+=G.cell)for(let u=u0-R;u<=u0+R;u+=G.cell){const x=X(u)-p.x,z=Z(v)-p.z;if(Math.abs(x*c-z*q)<p.w/2+e&&Math.abs(x*q+z*c)<p.d/2+e){const k=at(u,v);if(k>=0&&k<n)M_[k]=1}}}}
 // a doorway counts as open when any free spot close to it can be reached
 return reach(M_).every(Boolean)}
function reach(B){const T_=ways.T,n=B.length,seen=new Uint8Array(n),Q=[];if(!T_.length)return[];const round=k=>{const L=[k];for(let j=-5;j<6;j++)for(let i=-5;i<6;i++)L.push(k+j*G.nx+i);return L.filter(k=>k>=0&&k<n&&!B[k])};const s=round(T_[0])[0];if(s==null)return T_.map(()=>false);Q.push(s);seen[s]=1;while(Q.length){const k=Q.pop();for(const d of[1,-1,G.nx,-G.nx]){const m=k+d;if(m>=0&&m<n&&!B[m]&&!seen[m]){seen[m]=1;Q.push(m)}}}return T_.map(k=>round(k).some(q=>seen[q]))}
function begin(){start0.items=explicit(KIND);if(!F.furniture||F.furniture=='auto'){zones();start0.items=auto(KIND,L=>{const was=S.items;S.items=L;const b=problems(L.length-1).length;S.items=was;return b||!walkable(L)})}S=copy(start0);try{const v=JSON.parse(localStorage.getItem(key+(carried?.id||'')));S=full(v)||full(carried)||S}catch(e){S=full(carried)||S}}
let past=[],next=[],sel=-1,objs=[],mode='orbit',tab='room',sub='theme',low=false,dims=true;
const commit=f=>{past.push(copy(S));if(past.length>80)past.shift();next=[];f();apply()};
const furn=new T.Group();scene.add(furn);
function place(i){const s=S.items[i],o=objs[i];o.position.set(s.x,0,s.z);o.rotation.y=M(s.r);o.scale.z=s.f?-1:1;o.visible=!(low&&KIND[s.t].y0>1.1)}
const floorOf=n=>S.floor.rooms[n]||(bedroom(n)||is(n,'wardrobe')?S.floor.bed:is(n,'living','dining','kitchen','entry','passage','store','pooja')?S.floor.liv:null);
function apply(){furn.clear();objs=S.items.map((s,i)=>{const D_=KIND[s.t].cup&&doorOf(s),o=(D_?cupOf(s.t,D_,s.c):KIND[s.t].dine?dineOf(s.t,topOf(s),seatOf(s)):KIND[s.t].g).clone();o.userData.i=i;const q=!D_&&s.c&&main(s.t);if(q)for(const m of o.children)if(m.userData.m==q)m.material=tinted(q,s.c);else if(q=='Duvet_Terracotta'&&m.userData.m=='Duvet_Sage')m.material=tinted('Duvet_Sage','#'+new T.Color(s.c).lerp(new T.Color('#fff'),.5).getHexString());if(isLit(s)){const c=s.l||'#ffd9a0';for(const m of o.children)if(m.userData.glow){m.visible=c!='off';if(m.visible)m.material=lightMat(m.userData.glow,c)}}furn.add(o);return o});S.items.forEach((_,i)=>place(i));relight();if(sel>=S.items.length)sel=-1;
 ROOMS.forEach((r,i)=>{uC[i].set(S.wall.rooms[r[0]]||S.wall.all);const f=S.wall.feat[r[0]];uF[i].set(f?f.side:0,f?f.pat:0);uG[i].set(f?f.c:'#ffffff')});for(const n in floors){const k=floorOf(n);floors[n].material=k?floorMat(k):floors[n].userData.was}ceilings();cooling();zones();dressFlat();kitchen();sf.color.set(S.sofa);
 try{localStorage.setItem(key+(carried?.id||''),JSON.stringify(S))}catch(e){}ui();mark();touch()}

// ---------- fit checks
const G=SH.grid,cells=G.cells;
const bare=cells.slice();let zoned='';
// floor taken up by kitchen and bathroom fittings
const hasDry=()=>!!F.utility&&S.kit.dry!='off',hasIsl=()=>!!layoutOf(S.kit.style)?.island&&S.kit.isl!='off';
function zones(){const k=S.kit.style+hasDry()+hasIsl();if(zoned==k)return;zoned=k;cells.set(bare);const L=TAKEN.K[S.kit.style],fill=([a,b,c,d],v)=>{for(let y=c+.025;y<d;y+=.05)for(let x=a+.025;x<b;x+=.05){const q=Math.floor((y-G.y0)/.05)*G.nx+Math.floor((x-G.x0)/.05);cells[q]||=v}};for(const q of [...(L?.runs||[]),...(hasIsl()?[L.isl]:[]),...TAKEN.B])fill(q,2);
 // 5 = the utility counter: low things fit under it, people do not
 if(hasDry())fill(TAKEN.U,5)}
const cell=(x,z)=>{const i=Math.floor((bx(x)-G.x0)/G.cell),j=Math.floor((by(z)-G.y0)/G.cell);return i<0||j<0||i>=G.nx||j>=G.ny?3:cells[j*G.nx+i]};
const DOORS=SH.ops.filter(o=>o.kind!='window'&&o.sill<.05).map(o=>{const q=o.rect,g=o.kind=='opening'&&o.w>1.5?.12:o.w>1.5?.25:.45;return o.al?[q[0],q[1],q[2]-g,q[3]+g]:[q[0]-g,q[1]+g,q[2],q[3]]}).concat(BUILT.doors.map(d=>d.leaf)).map(([a,b,c,d])=>({x:(X(a)+X(b))/2,z:(Z(c)+Z(d))/2,w:b-a,d:d-c,r:0}));
const ax=s=>{const c=Math.cos(M(s.r)),n=Math.sin(M(s.r));return[[c,-n],[n,c]]};
const box=s=>({x:s.x,z:s.z,r:s.r,w:KIND[s.t].w,d:KIND[s.t].d});
function hit(a,b,pad=.025){const A=ax(a),B=ax(b),dx=b.x-a.x,dz=b.z-a.z;for(const u of [...A,...B]){const h=(q,Q)=>(q.w/2-pad/2)*Math.abs(u[0]*Q[0][0]+u[1]*Q[0][1])+(q.d/2-pad/2)*Math.abs(u[0]*Q[1][0]+u[1]*Q[1][1]);if(Math.abs(dx*u[0]+dz*u[1])>=h(a,A)+h(b,B))return false}return true}
const parts=s=>{const p=KIND[s.t].parts;if(!p)return[box(s)];const [u,v]=ax(s),f=s.f?-1:1;return p.map(([a,b,w,d])=>({x:s.x+u[0]*a+v[0]*b*f,z:s.z+u[1]*a+v[1]*b*f,r:s.r,w,d}))};
const touchs=(a,b,p)=>parts(a).some(q=>parts(b).some(t=>hit(q,t,p)));
// built-in upper units of the present kitchen layout: plan box, then bottom and top
const UP=()=>TAKEN.K[S.kit.style]?.up||[];
// is there a worktop under the middle of this piece?
const onTop=s=>{const e=cell(s.x,s.z);if(e==5||e==2&&KI>=0&&inRoom(s,ROOMS[KI][0]))return true;return S.items.some(t=>t!=s&&KIND[t.t].slab&&hit({x:s.x,z:s.z,w:.1,d:.1,r:0},box(t)))};
const SINK=F.utility?.sink!=null?(([u,v])=>({x:X(u),z:Z(v),w:.12,d:.12,r:0}))(wallFrame(F.utility.room,F.utility.side).at(F.utility.sink,.31)):null;
function problems(i){const s=S.items[i],k=KIND[s.t],out=[];if(k.flat)return out;const [u,v]=ax(s);let w=0,fx=0,n=0;
 for(const b of parts(s))for(let p=-1;p<=1.001;p+=.1)for(let q=-1;q<=1.001;q+=.1){const a=p*Math.max(0,b.w/2-.06),c=q*Math.max(0,b.d/2-.06),e=cell(b.x+u[0]*a+v[0]*c,b.z+u[1]*a+v[1]*c);if(e==1)w++;if(e==2||e==5&&k.y1>.87)fx++;if(e==3)n++}
 if(w)out.push('Runs into a wall');if(k.y1>HT+.01)out.push('Too tall for this ceiling');if(n)out.push('Stands outside the flat');if(fx&&k.y0<.9)out.push('Overlaps a kitchen or bathroom fitting');
 S.items.forEach((t,j)=>{const K=KIND[t.t];if(j!=i&&!K.flat&&k.y0<K.y1&&K.y0<k.y1&&touchs(s,t))out.push('Overlaps the '+(/^[A-Z][a-z]/.test(K.name)?K.name[0].toLowerCase()+K.name.slice(1):K.name))});
 if(SINK&&k.y0<.5&&k.y1>.4&&hasDry()&&parts(s).some(q=>hit(q,SINK)))out.push('The sink pipe is here');if(k.top&&!onTop(s))out.push('Needs a counter under it');if(k.y0>.85&&UP().some(([a,b,c,d,lo,hi])=>k.y0<hi&&lo<k.y1&&parts(s).some(q=>hit(q,{x:(X(a)+X(b))/2,z:(Z(c)+Z(d))/2,w:b-a,d:d-c,r:0}))))out.push('Overlaps a built-in cabinet');
 if(k.y0<.5&&DOORS.some(d=>parts(s).some(b=>hit(b,d))))out.push('Blocks a doorway');return[...new Set(out)]}
begin();
function gaps(i){const s=S.items[i],k=KIND[s.t],c=Math.abs(Math.cos(M(s.r))),n=Math.abs(Math.sin(M(s.r))),hx=(k.w*c+k.d*n)/2,hz=(k.w*n+k.d*c)/2,R=[];
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=s.x+dx*hx,z=s.z+dz*hz;let t=.0;for(;t<7;t+=.01){const p={x:x+dx*t,z:z+dz*t,w:.02,d:.02,r:0};if(cell(p.x,p.z)||S.items.some((o,j)=>j!=i&&!KIND[o.t].flat&&KIND[o.t].y0<.9&&parts(o).some(q=>hit(p,q,0))))break}if(t>.04&&t<7)R.push([x,z,x+dx*t,z+dz*t,t])}return R}
const lm=new T.LineBasicMaterial({color:'#2438a6',depthTest:false}),gm=new T.LineBasicMaterial({color:'#d3321d',depthTest:false}),frame=new T.LineSegments(new T.BufferGeometry(),lm),gapL=new T.LineSegments(new T.BufferGeometry(),gm);frame.renderOrder=gapL.renderOrder=9;frame.frustumCulled=gapL.frustumCulled=false;scene.add(frame,gapL);
const gl4=[0,1,2,3].map(()=>{const e=document.createElement('div');e.className='lab gap';e.hidden=true;stage.append(e);return e});let gp=[];
function mark(){const on=sel>=0&&S.items[sel];frame.visible=gapL.visible=!!on;gp=[];gl4.forEach(e=>e.hidden=true);if(!on)return;
 const s=S.items[sel],k=KIND[s.t],[u,v]=ax(s),P=(a,b,y)=>[s.x+u[0]*a*k.w/2+v[0]*b*k.d/2,y,s.z+u[1]*a*k.w/2+v[1]*b*k.d/2],q=[[-1,-1],[1,-1],[1,1],[-1,1]],f=[];
 q.forEach((a,i)=>{const b=q[(i+1)%4];for(const y of [k.y0+.012,k.y1+.01])f.push(...P(...a,y),...P(...b,y));f.push(...P(...a,k.y0+.012),...P(...a,k.y1+.01))});
 frame.geometry.dispose();frame.geometry=new T.BufferGeometry();frame.geometry.setAttribute('position',new T.Float32BufferAttribute(f,3));
 const bad=problems(sel);lm.color.set(bad.length?'#e0301a':'#2438a6');if(!k.flat&&k.y0<.5)gp=gaps(sel);gapL.geometry.dispose();gapL.geometry=new T.BufferGeometry();gapL.geometry.setAttribute('position',new T.Float32BufferAttribute(gp.flatMap(g=>[g[0],.05,g[1],g[2],.05,g[3]]),3));
 gp.forEach((g,i)=>{gl4[i].textContent=Math.round(g[4]*100)+' cm'});
 $('sel-n').textContent=k.name;$('sel-d').textContent=k.dine?`Table ${k.size}. With the chairs: ${Math.round(k.w*100)} × ${Math.round(k.d*100)} cm`:`${Math.round(k.w*100)} × ${Math.round(k.d*100)} cm, ${Math.round((k.y1-k.y0)*100)} cm high`;$('warn').textContent=bad.length?bad.join('. ')+'.':'Fits here. Red lines show the clear gaps.';$('warn').className=bad.length?'':'ok';touch()}

// ---------- cameras
const SPAN=Math.max(EXT.w/19.3,EXT.d/12.3),orb=new OrbitControls(cam,gl.domElement);Object.assign(orb,{enableDamping:true,dampingFactor:.09,zoomToCursor:true,minDistance:.35,maxDistance:48*Math.max(1,SPAN),maxPolarAngle:M(87),screenSpacePanning:false});orb.addEventListener('change',touch);
const [U0_,V0_]=ROUTE.at(-1),eye={x:X(U0_),z:Z(V0_),yaw:0,pitch:0};let fly=null;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const fit=()=>SPAN*Math.max(1,1.62/cam.aspect);
function home(now){const k=fit();go(new T.Vector3(1,17.2*k,11.2*k),new T.Vector3(-.2,0,.2),now)}
function go(p,t,now){if(now||still){cam.position.copy(p);orb.target.copy(t);fly=null;orb.update()}else fly={p0:cam.position.clone(),t0:orb.target.clone(),p,t,s:performance.now()};touch()}
function look(){cam.position.set(eye.x,1.58,eye.z);cam.rotation.set(eye.pitch,eye.yaw,0,'YXZ');const k=shade;touch();shade=k;moved=performance.now()}
function setMode(m,now){mode=m;stage.classList.toggle('walk',m=='walk');for(const v of ['orbit','plan','walk'])$('v-'+v).setAttribute('aria-pressed',v==m);fly=null;ceiling.visible=m=='walk';sun.castShadow=true;orb.enabled=m!='walk';walkLight();
 cam.fov=m=='walk'?66:m=='plan'?20:38;cam.up.set(0,1,0);cam.updateProjectionMatrix();orb.enableRotate=m!='plan';orb.mouseButtons.LEFT=m=='plan'?T.MOUSE.PAN:T.MOUSE.ROTATE;orb.touches.ONE=m=='plan'?T.TOUCH.PAN:T.TOUCH.ROTATE;
 if(m=='walk'){if(low)setLow(false);look()}else if(m=='plan'){const h=Math.max(EXT.d*1.36,EXT.w*1.09/cam.aspect)/2/Math.tan(M(10));orb.maxDistance=120*Math.max(1,SPAN);go(new T.Vector3(0,h,.02),new T.Vector3(0,0,0),true)}else{orb.maxDistance=48*Math.max(1,SPAN);home(now)}
 hint();touch()}
// bedside and floor lamps get a shade that can light up, and the dining pendant a bulb
const GLOW={lamp:[1.5,.8]},shadeM=new T.MeshStandardMaterial({color:'#f4ecdd',roughness:.9,emissive:'#000000'});shadeM.userData.thin=true;for(const k in KIND)if(/^bs/.test(k))GLOW[k]=[.9,.42];
for(const k in GLOW)for(const o of KIND[k].g.children)if(o.userData.m=='Bed_Linen'||o.material.emissiveIntensity==.35)o.material=shadeM;
const PENDAT=F.pendant||(s=>s?[bx(s.x),by(s.z)]:null)(start0.items.find(s=>s.t=='dining'||KIND[s.t].dine));if(PENDAT)fixed.add(BF.pend(...PENDAT));
const bulb=new T.Mesh(new T.SphereGeometry(.045,20,14),new T.MeshBasicMaterial({color:'#8d8a84'}));bulb.material.userData.thin=true;if(PENDAT){bulb.position.set(X(PENDAT[0]),1.575,Z(PENDAT[1]));fixed.add(bulb)}
function glowing(on){const c=toneAt(shown,shownTone),dark=on&&TIMES[shown].dark&&shownTone!='off',col=new T.Color(1,c[1]*.86,c[2]*.72),d=new T.Color(),L=spotG.userData;shadeM.emissive.copy(dark?col:d.set('#000'));shadeM.emissiveIntensity=dark?.8:0;bulb.material.color.copy(dark?col.clone().multiplyScalar(3):new T.Color('#8d8a84'));
 L.at.forEach(([x,z],i)=>{const r=ROOMS.findIndex(q=>bx(x)>q[2][0]&&bx(x)<q[2][1]&&by(z)>q[2][2]&&by(z)<q[2][3]);L.lit.setColorAt(i,shownTone=='off'?d.set('#4a4844'):on&&r>=0&&!uSr.value[r]?d.set('#4a4844'):d.setRGB(1,c[1],c[2]))});L.lit.instanceColor.needsUpdate=true}
// ---------- real light (walking only): daylight from the windows, bounced; see light.js
const sunOld=sun.position.clone(),sunNew=new T.Vector3(.41,.574,-.709).normalize();let real=true,lit=false,comp=null,ao=null;
const viewTex=new T.TextureLoader().load(VIEW,touch);viewTex.colorSpace=T.SRGBColorSpace;viewTex.mapping=T.EquirectangularReflectionMapping;
// where the sun stands: from the direction the front of the flat faces and the place on the map. 21 December, the lowest sun of the year
const FACE=F.facing??null,sunAt=h=>{if(FACE==null)return null;const R=Math.PI/180,la=(F.lat??18.5)*R,n=355,B=2*Math.PI*(n-81)/364,eq=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B),tz=F.tz??5.5,H=15*R*(h+(4*((F.lon??73.8)-15*tz)+eq)/60-12),de=23.45*R*Math.sin(2*Math.PI*(284+n)/365),el=Math.asin(Math.sin(la)*Math.sin(de)+Math.cos(la)*Math.cos(de)*Math.cos(H)),az=Math.atan2(-Math.cos(de)*Math.sin(H),Math.sin(de)*Math.cos(la)-Math.cos(de)*Math.sin(la)*Math.cos(H)),a=az-FACE*R;return el<.04?null:new T.Vector3(Math.cos(el)*Math.sin(a),Math.sin(el),-Math.cos(el)*Math.cos(a))};
// on which sides the sun shines through a window or a balcony door of a living room, bedroom or kitchen
const sideOf=(o,q)=>o.al?(o.mid[1]>q[3]?1:2):o.mid[0]>q[1]?4:3,GLASS=new Set(SH.ops.filter(o=>o.glass&&!o.wet).flatMap(o=>ROOMS.filter(q=>o.rooms.includes(q[0])&&!airy(q[0])).map(q=>sideOf(o,q[2]))));
const sunny=v=>{if(!v)return['',[]];const N=[0,[0,-1],[0,1],[-1,0],[1,0]],L=[1,2,3,4].filter(k=>v.x*N[k][0]+v.z*N[k][1]>.15&&GLASS.has(k));return[L.length?`Direct sun comes in from the ${['','front','back','left','right'].filter((_,k)=>L.includes(k)).join(' and ')} side.`:'The sun is on a side without windows, so the light is soft.',L]};
const AM=sunAt(9.75),PM=sunAt(15.5),tAM=FACE==null?['Morning sun. Its direction is an example, because it is not known which way this flat faces.',[1]]:(q=>['Winter morning, about 9:45. '+q[0],q[1]])(sunny(AM)),tPM=FACE==null?['Afternoon, with soft light.',[]]:(q=>['Winter afternoon, about 3:30. '+q[0],q[1]])(sunny(PM));
const TIMES={morning:{n:'Morning',dir:AM||sunNew,sunE:tAM[1].length?[11,10,8.4]:[0,0,0],sky:[1.1,1.13,1.17],ground:[.46,.46,.44],wb:[.95,1,1.09],bg:2,spot:1,t:tAM[0]},
 afternoon:{n:'Afternoon',dir:PM||sunNew,sunE:tPM[1].length?[11,9.7,7.6]:[0,0,0],sky:[.95,1.02,1.13],ground:[.62,.59,.52],wb:[.97,1,1.05],bg:1.35,spot:1,t:tPM[0]},
 evening:{n:'Evening',dir:sunNew,sunE:[0,0,0],sky:[.1,.1,.16],ground:[.05,.042,.04],wb:[1,1,1.04],bg:1,spot:1.5,dark:1,t:'Just after sunset, with the lamps on.'},
 night:{n:'Night',dir:sunNew,sunE:[0,0,0],sky:[.012,.018,.035],ground:[.012,.012,.012],wb:[1,1,1.04],bg:1,spot:.7,dark:1,t:'Pendant and bedside lamps, with the ceiling lights dimmed in the other rooms.'}};
const TONES={off:[0,0,0],warm:[1,.9,.74],white:[1,.985,.95]},toneAt=(t,c)=>c=='warm'&&TIMES[t].dark?[1,.83,.58]:TONES[c];
let time='morning',tone='warm',shown='morning',shownTone='warm',noteTill=0;
const viewAt={};
// the flat's own pictures of the view: one for each time of day, and a second set for the rooms at the back. They load after the page, from the folder "views" or from the page itself
const VIEWS=window.VIEWS||={},asked={},SEEN=F.view?.pictures||{},REAR=F.view?.rear||{};let rearOn=false;
for(const[k,v]of Object.entries({morning:1.35,night:1.1}))if(SEEN[k])TIMES[k].bg=v;
function ownView(n){if(asked[n])return asked[n].tex;const o=asked[n]={tex:null},go=()=>{if(VIEWS[n]){const t=new T.TextureLoader().load(VIEWS[n],()=>{t.colorSpace=T.SRGBColorSpace;t.mapping=T.EquirectangularReflectionMapping;t.anisotropy=4;o.tex=t;sky()})}};if(VIEWS[n])go();else{const s=document.createElement('script');s.src='views/'+n+'.js';s.onload=go;document.head.append(s)}return null}
const outside=k=>(rearOn&&REAR.pictures?.[k]&&ownView('rear-'+k))||(k!='morning'&&SEEN[k]&&ownView(k))||drawn(k);
// the same view after sunset, with some windows lit
const drawn=k=>k=='morning'||!viewTex.image?viewTex:viewAt[k]||=(()=>{const i=viewTex.image,w=2048,h=1024,c=canvas(w,h,g=>{g.drawImage(i,0,0,w,h);const d=g.getImageData(0,0,w,h),a=d.data,I=new Uint32Array((w+1)*(h+1));
 // a lit window has pale wall around it; trees and roads do not
 for(let y=0;y<h;y++)for(let x=0,s=0;x<w;x++){const q=(y*w+x)*4;s+=a[q]+a[q+1]+a[q+2]>545&&a[q+2]>=a[q]?1:0;I[(y+1)*(w+1)+x+1]=I[y*(w+1)+x+1]+s}
 const pale=(x,y)=>{const A=Math.max(0,x-11),B=Math.min(w,x+12),C=y-11,D=y+12,W=w+1;return(I[D*W+B]-I[C*W+B]-I[D*W+A]+I[C*W+A])/((B-A)*23)>.42};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const q=(y*w+x)*4,R=a[q],G_=a[q+1],B=a[q+2],l=(R+G_+B)/765,win=y>h*.43&&y<h*.66&&B>R+10&&B>G_+3&&l>.17&&l<.5,s=Math.sin((x/6|0)*12.9898+(y/7|0)*78.233)*43758.5453,f=s-Math.floor(s),sky_=Math.max(0,1-y/(h*.5));if(k!='afternoon'&&win&&f<.24&&pale(x,y)){const k=.45+f*1.6;a[q]=255*k;a[q+1]=190*k;a[q+2]=105*k}else{const air=y<h*.5&&B>238&&B>=R,u=Math.min(1,y/(h*.49));
   if(k=='afternoon'){if(air){const v=u**2.2;a[q]=118+112*v;a[q+1]=166+74*v;a[q+2]=226+22*v}else{a[q]=Math.min(255,R*1.05);a[q+2]=B*.93}}
   else if(k=='evening'){if(air){const v=u**3;a[q]=44+166*v;a[q+1]=66+86*v;a[q+2]=122+20*v}else{a[q]=12+R*.3;a[q+1]=14+G_*.3;a[q+2]=24+B*.35}}
   else{a[q]=8+R*(.12-.06*sky_);a[q+1]=12+G_*(.14-.06*sky_);a[q+2]=20+B*(.19-.07*sky_)}}}g.putImageData(d,0,0)}),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.mapping=T.EquirectangularReflectionMapping;return t})();
// lamps that stand or hang in the rooms: [x, y, z, power, shines all round]
const PEND=PENDAT?[X(PENDAT[0]),1.5,Z(PENDAT[1])]:null,lampsIn=()=>tone=='off'||!TIMES[time].dark?[]:[...(PEND?[[...PEND,1.7,0],[PEND[0],1.65,PEND[2],.12,1]]:[]),...S.items.filter(s=>GLOW[s.t]).map(s=>[s.x,GLOW[s.t][0],s.z,GLOW[s.t][1],1])];
function setTime(t,c=tone){time=t;tone=c;const q=TIMES[t];rig.sunE=q.sunE;rig.sunDir=q.dir.toArray();rig.sky=q.sky;rig.ground=q.ground;rig.tint=toneAt(t,c);noteTill=performance.now()+9000;lampPower();timeUi();if(mode!='walk')enter(Math.max(0,at()));rig.run();hint()}
const timeUi=()=>{$('times').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==time));$('tones').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==tone))},setNight=v=>setTime(v?'evening':'morning');
Object.assign(LK,{k:1.95,spot:.55,wb:[.95,1,1.09],sun:11,env:.7,expo:1.3,bg:2,mid:.58});wallMat.shadowSide=T.DoubleSide;ceiling.traverse(o=>{if(o.isMesh)o.material.shadowSide=T.DoubleSide});
const look_=glasses(scene,BF.mirrors);
let LAMPS;const SLABC=SLABS.map(k=>new T.Color(SLAB[k][2]));
const rig=lightRig({still:[fixed,ceiling],moving:furn,key:()=>JSON.stringify([S.wall,S.ceil,S.floor,S.kit,S.cool,S.look]),wallMat,paint:(x,z,n)=>{for(let i=0;i<uR.length;i++){const q=uR[i];if(x>q.x&&x<q.y&&z>q.z&&z<q.w){const sd=n.z>.5?1:n.z<-.5?2:n.x>.5?3:4,f=uF[i],c=uW[i]?SLABC[uW[i]-1]:uC[i],g=uG[i];return f.x==sd?(f.y<1.5?[g.r,g.g,g.b]:[(g.r+c.r)/2,(g.g+c.g)/2,(g.b+c.b)/2]):[c.r,c.g,c.b]}}return[.8,.78,.74]},
 rooms:ROOMS.map(q=>[X(q[2][0]),X(q[2][1]),Z(q[2][3]),Z(q[2][2])]),inner:INNER.map(q=>[X(q[0]),X(q[1]),Z(q[3]),Z(q[2])]),sunDir:TIMES.morning.dir.toArray(),
 all:LAMPS=[...COVERED,...ROOMS.map((q,i)=>i).filter(i=>airy(ROOMS[i][0])&&!F.rooms[i].open&&!COVERED.includes(i))].flatMap(i=>{const r=INNER[i],w=r[1]-r[0],d=r[3]-r[2],a=Math.max(1,Math.round(w/1.9)),b=Math.max(1,Math.round(d/1.9)),o=[];for(let x=0;x<a;x++)for(let y=0;y<b;y++)o.push([X(r[0]+w*(x+.5)/a),HT-.34,Z(r[2]+d*(y+.5)/b),1.1]);return o}),lamps:()=>(lampPower(),LAMPS.concat(lampsIn())),
 tag:()=>[time,tone],full:()=>JSON.stringify([time,tone,low,S]),onReady(t){[shown,shownTone]=t;lit=!!TIMES[shown].dark;walkLight();hint();touch()}});
const relight=()=>{if(!low&&real){rig.sunE=TIMES[time].sunE;rig.later(rig.ready?350:60)}};
function walkLight(){const w=mode=='walk',on=w&&real&&rig.ready;LU.uLon.value=on?1:0;const q=TIMES[shown],c=toneAt(shown,shownTone);uSp.value=S.look&&shownTone!='off'?LK.spot*q.spot:0;uSt.value.setRGB(1,c[1],c[2]*1.03);glowing(on);LU.uLk.value.fromArray(q.wb).multiplyScalar(LK.k);LU.uLs.value=LK.env;lamps.forEach(l=>l.intensity=w&&!on?2.4:0);sun.position.copy(on?q.dir:sunOld);if(on)sun.position.multiplyScalar(26);sun.intensity=on?q.sunE[0]:2.6;if(on)meter(true);else gl.toneMappingExposure=w?1.05:.82;scene.environmentIntensity=on?1:w?.5:.55;scene.backgroundRotation.y=Math.PI/2;scene.backgroundIntensity=on?q.bg:1;hall.userData.evening(on&&lit);sky()}
function draw(){const back=mode=='walk'&&!!REAR.rooms?.includes(ROOMS[here()]?.[0]);if(back!=rearOn){rearOn=back;sky()}if(!LU.uLon.value){mirror(gl,scene,cam,[],false);look_(gl,scene,cam,false);gl.render(scene,cam);return}
 if(!comp){comp=new EffectComposer(gl,new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4}));comp.addPass(new RenderPass(scene,cam));ao=new GTAOPass(scene,cam,4,4);ao.updateGtaoMaterial({radius:.4,distanceExponent:1.5,thickness:.4,scale:1,samples:12,distanceFallOff:1,screenSpaceRadius:false});ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:6,radiusExponent:1.5,rings:2,samples:12});ao.blendIntensity=1;
  const hide=ao._overrideVisibility.bind(ao);ao._overrideVisibility=()=>{hide();scene.traverse(o=>{if(o.isMesh&&o.visible&&o.material.transparent){ao._visibilityCache.push?ao._visibilityCache.push(o):ao._visibilityCache.set(o,true);o.visible=false}})};comp.addPass(ao);comp.addPass(new OutputPass())}
 const z=gl.getSize(new T.Vector2()),k=gl.getPixelRatio();if(comp.w_!=z.x||comp.h_!=z.y||comp.k_!=k){comp.setPixelRatio(k);comp.setSize(z.x,z.y);comp.w_=z.x;comp.h_=z.y;comp.k_=k}
 // on a slow device the corner shadows wait until you stop moving
 const going=slow&&!film&&performance.now()-moved<160,au=gl.shadowMap.autoUpdate;ao.enabled=!going;mirror(gl,scene,cam,[...Object.values(floors),...under],Object.entries(floors).some(([n,o])=>SHINY[floorOf(n)]),going);gl.shadowMap.autoUpdate=false;look_(gl,scene,cam,true,going,p=>{const i=here();return i>=0&&(r=>p.x>r[0]-.3&&p.x<r[1]+.3&&p.z>r[2]-.3&&p.z<r[3]+.3)([X(ROOMS[i][2][0]),X(ROOMS[i][2][1]),Z(ROOMS[i][2][3]),Z(ROOMS[i][2][2])])});comp.render();gl.shadowMap.autoUpdate=au}
// the exposure follows the room you are in, as a phone camera does
function meter(now){const i=here();if(i<0||!LU.uLon.value)return false;const t=LK.expo*Math.min(1.45,Math.max(.6,Math.pow(LK.mid/rig.meter(i),.6))),e=gl.toneMappingExposure;gl.toneMappingExposure=now||still?t:e+(t-e)*.07;return Math.abs(t-gl.toneMappingExposure)>.004}
let slow=false,moved=-1e9,lag=0,rest;const pace=dt=>{if(film||painting()||!LU.uLon.value||performance.now()-moved>120){lag=0;return}lag=lag?lag*.9+dt*.1:dt;if(lag>.045)slow=true;clearTimeout(rest);if(slow)rest=setTimeout(touch,200)};
$('real').onclick=()=>{real=!real;$('real').setAttribute('aria-pressed',real);walkLight();if(real)relight();touch()};
$('times').onclick=$('tones').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(!real)$('real').click();b.parentNode.id=='times'?setTime(b.dataset.v):setTime(time,b.dataset.v)};
function hint(){$('hint').textContent=mode=='walk'&&real&&!rig.ready?'Working out the light. A few seconds.':mode=='walk'&&real&&rig.busy&&performance.now()<noteTill?'Working out the light for this time. A few seconds.':tour?'Walking in. Press any arrow or drag to take over.':mode=='walk'&&performance.now()<noteTill?TIMES[time].t:mode=='walk'?'Drag to look. W A S D or the arrows to walk.':sel>=0?'Drag the piece to move it. Arrow keys nudge 5 cm, R turns it.':mode=='plan'?'Drag to pan, scroll to zoom. Tap furniture to select it.':'Drag to turn, scroll to zoom, right-drag to pan. Tap furniture to select it.'}
// a good place to stand in a room: far from what there is to see, clear of walls, doors and furniture
function viewIn(i){const q=ROOMS[i];if(q[3]&&q[4])return[q[3],q[4]];const r=q[2],W=r[1]-r[0],D_=r[3]-r[2],c=[(r[0]+r[1])/2,(r[2]+r[3])/2],ix=Math.min(.45,W/3),iy=Math.min(.45,D_/3),size_=s=>KIND[s.t].w*KIND[s.t].d,big=S.items.filter(s=>KIND[s.t].y1>.5&&!KIND[s.t].flat&&roomAt(s.x,s.z)==q[0]).sort((a,b)=>size_(b)-size_(a)),wc=F.bath?.find(b=>b.room==q[0])?.wc,rail=SH.rails.find(k=>{const m=[(k.a[0]+k.b[0])/2,(k.a[1]+k.b[1])/2];return m[0]>r[0]-.1&&m[0]<r[1]+.1&&m[1]>r[2]-.1&&m[1]<r[3]+.1}),goal=rail?[(rail.a[0]+rail.b[0])/2,(rail.a[1]+rail.b[1])/2]:wet(q[0])&&wc?wallFrame(q[0],wc.side).at(wc.at,.3):big.length&&!is(q[0],'kitchen')?[bx(big[0].x),by(big[0].z)]:c;let best=null,bs=-1e9;
 for(let a=0;a<9;a++)for(let b=0;b<9;b++){const u=r[0]+ix+(W-2*ix)*a/8,v=r[2]+iy+(D_-2*iy)*b/8,x=X(u),z=Z(v);if([0,1,2,3,4,5,6,7].some(k=>cell(x+Math.cos(k*.785)*.22,z+Math.sin(k*.785)*.22))||cell(x,z))continue;const B={x,z,w:.55,d:.55,r:0};if(S.items.some(t=>!KIND[t.t].flat&&KIND[t.t].y0<1.5&&parts(t).some(p=>hit(B,p)))||BUILT.doors.some(d=>{const [e,f,g,h]=d.leaf;return u>e-.5&&u<f+.5&&v>g-.5&&v<h+.5}))continue;
  const far=2*Math.hypot(c[0]-u,c[1]-v),sc=Math.min(far,5)+.5*Math.min(4,Math.hypot(goal[0]-u,goal[1]-v))-(SH.ops.some(o=>o.glass&&o.rooms.includes(q[0])&&Math.hypot(o.mid[0]-u,o.mid[1]-v)<1.2)?.8:0);if(sc>bs){bs=sc;best=[u,v]}}
 best||=c;const f=[2*c[0]-best[0],2*c[1]-best[1]];return[q[3]||best,q[4]||[f[0]*.55+goal[0]*.45,f[1]*.55+goal[1]*.45,wet(q[0])?.75:.85]]}
function enter(i){const [p,t]=viewIn(i);eye.x=X(p[0]);eye.z=Z(p[1]);const dx=X(t[0])-eye.x,dz=Z(t[1])-eye.z;eye.yaw=Math.atan2(-dx,-dz);eye.pitch=Math.atan2(t[2]-1.58,Math.hypot(dx,dz))*.8;setMode('walk')}
const here=()=>ROOMS.findIndex((q,i)=>{const r=INNER[i],x=bx(eye.x),y=by(eye.z);return x>r[0]&&x<r[1]&&y>r[2]&&y<r[3]});
// stand at the back of the room, facing the window side, so ceiling pictures read the right way up
function lookUp(i){const r=INNER[i];if(mode=='walk'&&here()==i&&eye.pitch>.4)return;eye.x=X((r[0]+r[1])/2);eye.z=Z(r[2])-.32;const mid=(Z(r[2])+Z(r[3]))/2;while(eye.z>mid+.4&&S.items.some(t=>KIND[t.t].y1>1.2&&parts(t).some(b=>hit({x:eye.x,z:eye.z,w:.5,d:.5,r:0},b))))eye.z-=.1;eye.yaw=0;eye.pitch=Math.min(.95,Math.atan2(HT-1.62,Math.max(.3,eye.z-mid)));setMode('walk')}
function flyRoom(i){const r=ROOMS[i][2],w=Math.max(r[1]-r[0],(r[3]-r[2])*1.1),t=new T.Vector3(X((r[0]+r[1])/2),.4,Z((r[2]+r[3])/2)),q=w*1.5*Math.max(1,1.25/cam.aspect)+1.6;go(new T.Vector3(t.x+.2*q,q*1.05,t.z+q*.62),t)}
const at=()=>{const w=$('where').value;return w=='*'?-1:ROOMS.findIndex(r=>r[0]==w)};
const visit=up=>{const i=Math.max(0,at());if(up&&COVERED.includes(i))lookUp(i);else if(mode=='walk'&&here()!=i)enter(i)};
function setLow(v){low=v;onWall.visible=!v;wallsHi.visible=!v;wallsLo.visible=v;joinery.forEach(m=>{m.clippingPlanes=v?[clip]:null;m.needsUpdate=true});S.items.forEach((_,i)=>objs[i]&&place(i));$('low').setAttribute('aria-pressed',v);touch();if(!v)relight()}
gl.domElement.addEventListener('blur',()=>gl.domElement.classList.remove('ptr'));const keys=new Set();
// the walk from the lift into the flat. Any key, arrow button or drag takes over
let tour=null;function walkIn(on){const p=on?planTour(true):null;tour=null;$('lift').setAttribute('aria-pressed',!!on);if(!on)return hint();choose(-1);const [u,v,a,q]=p.at(0);eye.x=X(u);eye.z=Z(v);eye.yaw=a;eye.pitch=q;setMode('walk');if(!still)tour={s:1.3,p};$('lift').setAttribute('aria-pressed',!still);hint()}
function ride(dt){tour.s+=Math.min(dt,.15);if(tour.s>tour.p.end-2.2)return walkIn(false);const q=tour.p.at(tour.s);eye.x=X(q[0]);eye.z=Z(q[1]);eye.yaw=q[2];eye.pitch=q[3];look()}
$('lift').textContent=lifted?'Walk in from the lift':'Walk in from the door';$('lift').hidden=!SH.main;
$('lift').onclick=()=>walkIn(!tour);
// the full tour: every room in one go, on a clear screen that is ready for a screen recorder
let film=null;const TOUR_OUT=.28;
// open doors, glass and fittings: where they cut through the air between knee and eye height
function inTheWay(){const K=new Set(),p=[new T.Vector3(),new T.Vector3(),new T.Vector3()],m=new T.Matrix4();fixed.updateMatrixWorld(true);fixed.traverseVisible(o=>{if(!o.isMesh||wallMeshes.includes(o)||!o.geometry.attributes.position)return;const A=o.geometry.attributes.position,I=o.geometry.index,n=I?I.count:A.count;for(let c=0;c<(o.isInstancedMesh?o.count:1);c++){if(o.isInstancedMesh){o.getMatrixAt(c,m);m.premultiply(o.matrixWorld)}else m.copy(o.matrixWorld);
 for(let i=0;i<n;i+=3){for(let k=0;k<3;k++)p[k].fromBufferAttribute(A,I?I.getX(i+k):i+k).applyMatrix4(m);const lo=Math.min(p[0].y,p[1].y,p[2].y),hi=Math.max(p[0].y,p[1].y,p[2].y);for(const h of [.45,.8,1.15,1.5])if(lo<h&&hi>h){const q=[];for(let k=0;k<3;k++){const a=p[k],b=p[(k+1)%3];if(a.y<h!=b.y<h){const t=(h-a.y)/(b.y-a.y);q.push([a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t])}}if(q.length>1){const L=Math.ceil(Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1])/.02)||1;for(let t=0;t<=L;t++){const x=q[0][0]+(q[1][0]-q[0][0])*t/L,z=q[0][1]+(q[1][1]-q[0][1])*t/L;K.add(Math.floor((by(z)-G.y0)/G.cell)*G.nx+Math.floor((bx(x)-G.x0)/G.cell))}}}}}});return K}
function planTour(short){const stop_=inTheWay();const solid_=S.items.filter(s=>!KIND[s.t].flat&&KIND[s.t].y0<1.7).flatMap(parts).map(b=>{const c=Math.cos(M(b.r)),n=Math.sin(M(b.r));return[b.x,b.z,b.w/2,b.d/2,c,n]});
 const Z_=ROOMS.filter(r=>Math.min(r[2][1]-r[2][0],r[2][3]-r[2][2])>.7).map(r=>{const q=r[2];return[q[0]-TOUR_OUT,q[1]+TOUR_OUT,q[2]-TOUR_OUT,q[3]+TOUR_OUT]});
 const free=(u,v)=>{if(!Z_.some(q=>u>q[0]&&u<q[1]&&v>q[2]&&v<q[3]))return false;const x=X(u),z=Z(v);if(cell(x,z)||stop_.has(Math.floor((v-G.y0)/G.cell)*G.nx+Math.floor((u-G.x0)/G.cell)))return false;return!solid_.some(([a,b,w,d,c,n])=>{const p=x-a,q=z-b;return Math.abs(p*c-q*n)<w&&Math.abs(p*n+q*c)<d})};
 const [p]=short?viewIn(LIV):[],c=short&&ROOMS[LIV][2];return plan({free,rooms:ROOMS,name:label,stops:short?[[ROOMS[LIV][0],(p[0]+c[0]+c[1])/3,(p[1]+c[2]+c[3])/3,[[c[0]+c[1]-p[0],c[2]+c[3]-p[1],1]]]]:null,grid:{u0:G.x0,v0:G.y0,nx:G.nx,ny:G.ny,c:G.cell}})}
const clock=t=>Math.floor(t/60)+' min '+Math.round(t%60)+' s';
function pose(t){const q=film.p.at(t);eye.x=X(q[0]);eye.z=Z(q[1]);eye.yaw=q[2];eye.pitch=q[3];look();const n=film.p.notes.findLast(n=>n.t<=t),on=film.names&&n&&t-n.t<4.5;if(on&&film.note!=n){film.note=n;$('room-n').textContent=n.name;$('room-s').textContent=n.size}$('room').classList.toggle('on',!!on)}
function filmBox(k){$('tour-b').hidden=!k;if(!k){cv.focus({preventScroll:true});return}const q={start:['Full tour',`${clock(film.p.end)}, ${SH.main?lifted?'from the lift ':'from the main door ':''}through every room. Start your screen recorder, then press Begin. The screen stays clear until the end.`,'Begin'],pause:['Paused',`${clock(film.t)} of ${clock(film.p.end)}.`,'Continue'],end:['End of the tour','Stop your screen recorder now.','Play again']}[k];$('tour-h').textContent=q[0];$('tour-t').textContent=q[1]+(k=='start'&&film.p.missed.length?' Furniture blocks the way to: '+[...new Set(film.p.missed)].map(label).join(', ')+'.':'');$('tour-go').textContent=q[2];$('tour-c').hidden=k!='start';$('tour-go').focus()}
function openTour(){if(film)return;walkIn(false);choose(-1);const was={eye:{...eye},mode,k:gl.getPixelRatio()};film={p:planTour(),t:0,on:false,names:$('tour-n').checked,was,k:was.k,lag:0,n:0};$('app').classList.add('film');setMode('walk');document.documentElement.requestFullscreen?.().catch(()=>{});size_();pose(0);filmBox('start')}
function closeTour(){if(!film)return;const w=film.was;film=null;gl.setPixelRatio(w.k);$('app').classList.remove('film');$('room').classList.remove('on');$('tour-b').hidden=true;if(document.fullscreenElement)document.exitFullscreen?.();Object.assign(eye,w.eye);setMode(w.mode,true);size_();$('tour').focus()}
function pauseTour(){if(film?.on){film.on=false;filmBox('pause')}}
// picture sharpness is set in the first seconds, then stays the same: smooth walking matters more than the last bit of detail
function runTour(raw){film.t+=Math.min(raw,.12);if(raw>.3){film.n=0;film.lag=0}else if(film.t<2.6||film.lag>.07){film.n++;film.lag=film.n<4?raw:film.lag*.85+raw*.15;if(film.n>11&&film.lag>.038&&film.k>.56*film.was.k){film.k=Math.max(.55*film.was.k,film.k*Math.max(.75,Math.sqrt(.033/film.lag)));gl.setPixelRatio(film.k);size_();film.n=0}}else film.lag=film.lag*.97+raw*.03;
 if(film.t>=film.p.end){film.t=film.p.end;pose(film.t);film.on=false;film.over=true;return}pose(film.t)}
$('tour').onclick=openTour;$('tour-x').onclick=closeTour;$('tour-n').onchange=e=>{if(film)film.names=e.target.checked};
$('tour-go').onclick=()=>{if(film.over||film.t>=film.p.end){film.t=0;film.over=false;film.note=null}film.on=true;film.n=0;film.lag=0;filmBox('')};
$('tour-v').onclick=()=>film.over?filmBox('end'):film.on?pauseTour():0;
addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)pauseTour()});document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseTour()});
addEventListener('keydown',e=>{if(!film)return;e.stopImmediatePropagation();if(e.key=='Escape'){e.preventDefault();closeTour()}else if(e.key==' '&&!/^(BUTTON|INPUT)$/.test(e.target.tagName)){e.preventDefault();film.over?filmBox('end'):film.on?pauseTour():$('tour-go').click()}},true);
function step(dt){if(mode!='walk')return;let f=0,r=0;const on=k=>keys.has(k);if(on('w')||on('arrowup')||on('p-f'))f++;if(on('s')||on('arrowdown')||on('p-b'))f--;if(on('d')||on('p-r'))r++;if(on('a')||on('p-l'))r--;if(on('arrowleft')){eye.yaw+=dt*1.6;look()}if(on('arrowright')){eye.yaw-=dt*1.6;look()}if(f||r)move(f,r,dt*1.7)}
function move(f,r,d){const n=Math.hypot(f,r),s=Math.sin(eye.yaw),c=Math.cos(eye.yaw),dx=(-s*f+c*r)/n*d,dz=(-c*f-s*r)/n*d,free=(x,z)=>{for(let a=0;a<8;a++){const p=x+Math.cos(a*.785)*.2,q=z+Math.sin(a*.785)*.2;const e=cell(p,q);if(e==3){if(!hallFree(bx(p),by(q)))return false;continue}if(e==1||e==3||e==5)return false}return true};if(free(eye.x+dx,eye.z))eye.x+=dx;if(free(eye.x,eye.z+dz))eye.z+=dz;look()}

// ---------- pointer
const ray=new T.Raycaster(),ndc=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,1,0),0),pt=new T.Vector3();let down=null,fingers=0;const cv=gl.domElement;
const aim=e=>{const r=cv.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,cam)};
const solid=h=>!h.object.material.transparent&&!(low&&h.point.y>1.1&&joinery.includes(h.object.material));
function pick(e){aim(e);const a=ray.intersectObjects(furn.children,true)[0],w=ray.intersectObjects(fixed.children,false).find(h=>h.object.visible&&solid(h));if(a&&(!w||a.distance<w.distance+.02)){let o=a.object;while(o.userData.i==null)o=o.parent;return{i:o.userData.i,y:a.point.y}}return{i:-1,wall:w&&wallMeshes.includes(w.object)?w:null}}
cv.addEventListener('pointerdown',e=>{fingers++;if(e.button||fingers>1){if(down?.drag)end();down=null;return}cv.classList.add('ptr');cv.focus({preventScroll:true});const p=pick(e);down={x:e.clientX,y:e.clientY,p,yaw:eye.yaw,pitch:eye.pitch,id:e.pointerId};
 if(p.i>=0&&p.i==sel&&onWallKit()){down.drag={was:copy(S)};cv.setPointerCapture(e.pointerId)}else if(p.i>=0&&p.i==sel){plane.constant=-Math.min(p.y,1.2);if(ray.ray.intersectPlane(plane,pt)){const s=S.items[sel];down.drag={ox:s.x-pt.x,oz:s.z-pt.z,was:copy(S)};orb.enabled=false;cv.setPointerCapture(e.pointerId)}}else if(mode=='walk')cv.setPointerCapture(e.pointerId)},true);
cv.addEventListener('pointermove',e=>{if(!down){if(e.pointerType=='mouse'&&!e.buttons){const i=pick(e).i;cv.style.cursor=i<0?'grab':i==sel?'move':'pointer'}return}if(e.pointerId!=down.id)return;const mv=Math.hypot(e.clientX-down.x,e.clientY-down.y);if(mv>5)down.moved=true;if(!down.moved)return;
 if(down.drag){aim(e);if(onWallKit())slideOnWall(KIND[S.items[sel].t]);else if(ray.ray.intersectPlane(plane,pt)){const s=S.items[sel];s.x=Math.round(Math.max(-EXT.w/2,Math.min(EXT.w/2,pt.x+down.drag.ox))*100)/100;s.z=Math.round(Math.max(-EXT.d/2,Math.min(EXT.d/2,pt.z+down.drag.oz))*100)/100;place(sel);mark()}}
 else if(mode=='walk'){eye.yaw=down.yaw+(e.clientX-down.x)*.0042;eye.pitch=Math.max(-1.3,Math.min(1.1,down.pitch+(e.clientY-down.y)*.0042));look()}});
function onWallKit(){const k=KIND[S.items[sel]?.t];return mode=='walk'&&k?.kit&&k.kit!='roof'&&k.y0>1}
// hung pieces follow the wall under the pointer, at their own height
function slideOnWall(k){const h=ray.intersectObject(wallsHi,false)[0];if(!h||Math.abs(h.face.normal.y)>.3||h.distance>7)return;const s=S.items[sel],q=h.face.normal,al=Math.abs(q.z)>.7,r=al?(q.z>0?180:0):q.x>0?270:90,d=k.d/2+.012,g=down.drag;if(g.r!=r){g.o=g.r==null&&s.r==r?(al?s.x-h.point.x:s.z-h.point.z):0;g.r=r}
 const u=(al?h.point.x:h.point.z)+g.o,v=(al?h.point.z+q.z*d:h.point.x+q.x*d);s.x=Math.round((al?u:v)*1000)/1000;s.z=Math.round((al?v:u)*1000)/1000;s.r=r;place(sel);mark()}
function end(){if(down?.drag){if(down.moved){past.push(down.drag.was);next=[];apply()}orb.enabled=mode!='walk'}}
const up=e=>{fingers=Math.max(0,fingers-1);if(down&&e.pointerId==down.id){end();if(!down.moved&&e.type=='pointerup'){if(tab=='room'&&down.p.wall){const q=down.p.wall.point.clone().addScaledVector(down.p.wall.face.normal,.07),i=uR.findIndex(r=>q.x>r.x&&q.x<r.y&&q.z>r.z&&q.z<r.w);if(i>=0){$('where').value=ROOMS[i][0];showSub('walls');ui()}}else choose(down.p.i)}down=null}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{if(mode=='walk'){e.preventDefault();move(e.deltaY<0?1:-1,0,.22)}},{passive:false});
function choose(i){sel=i;if(i>=0&&tab!='furn')show('furn');ui();mark();hint();if(i>=0)$('body').scrollTop=0}
addEventListener('keydown',e=>{if(/INPUT|SELECT/.test(e.target.tagName))return;const k=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&k=='z'){e.preventDefault();(e.shiftKey?$('redo'):$('undo')).click();return}if((e.ctrlKey||e.metaKey)&&k=='y'){e.preventDefault();$('redo').click();return}if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(k=='escape')return choose(-1);if(sel>=0){if(k=='r')return $('r-90').click();if(k=='delete'||k=='backspace')return $('i-del').click();const n={arrowleft:[-.05,0],arrowright:[.05,0],arrowup:[0,-.05],arrowdown:[0,.05]}[k];if(n&&mode!='walk'){e.preventDefault();return commit(()=>{S.items[sel].x+=n[0];S.items[sel].z+=n[1]})}}
 if(mode=='walk'&&/^([wasd]|arrow.*)$/.test(k)){e.preventDefault();keys.add(k);touch()}});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());
for(const k of ['p-f','p-b','p-l','p-r']){const b=$(k);b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(k);touch()});for(const t of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,()=>keys.delete(k));b.addEventListener('keydown',e=>{if(e.key=='Enter'||e.key==' ')move(...{'p-f':[1,0],'p-b':[-1,0],'p-l':[0,-1],'p-r':[0,1]}[k],.25)})}

// ---------- panel
const thumb={};for(const k in FLOOR)thumb[k]=k=='cream'?CREAM:k=='deck'?DECK:canvas(160,100,g=>g.drawImage(FC[k],0,0,FC[k].width*.55,FC[k].height*(FC[k].width>1100?.65:.34),0,0,160,100)).toDataURL('image/jpeg',.8);
const sw=(id,L,f)=>{$(id).innerHTML=L.map(([n,c,bg])=>`<button data-v="${c}" aria-pressed="false"><i style="background:${bg||c};background-size:cover"></i>${n}</button>`).join('');$(id).onclick=e=>{const b=e.target.closest('button');if(b)f(b.dataset.v)}};
const names=()=>{const w=$('where').value;return w=='*'?ROOMS.map(r=>r[0]):[w]};
const paint=c=>{commit(()=>{const w=$('where').value;if(w=='*'){S.wall.all=c;S.wall.rooms={};S.wall.slab={}}else{S.wall.rooms[w]=c;delete S.wall.slab[w]}});visit()};
sw('paints',PAINT,paint);sw('fabs',FABRIC,c=>commit(()=>{S.sofa=c;for(const s of S.items)if(main(s.t)=='Sofa_Fabric')delete s.c}));$('anyc').onchange=e=>paint(e.target.value);
const RANK=['living','dining','kitchen','master','wardrobe','kids','bedroom','study','toilet','pooja','store','entry','passage','balcony','utility'],rank=n=>RANK.indexOf(typeOf(n));
$('where').innerHTML='<option value="*">Whole flat</option>'+ROOMS.map(r=>r[0]).sort((a,b)=>rank(a)-rank(b)).map(n=>`<option value="${n}">${label(n)}</option>`).join('');$('where').value=(F.rooms.find(q=>q.type=='kids')||F.rooms.find(q=>q.type=='bedroom')||F.rooms.find(q=>q.type=='master')||F.rooms[0]).name;
$('where').onchange=()=>{const i=at();ui();if(i<0)return mode=='orbit'?home():0;if(mode=='walk')enter(i);else if(mode=='orbit')flyRoom(i)};
$('inside').onclick=()=>{const i=Math.max(0,at());enter(i)};$('up').onclick=()=>{const i=Math.max(0,at());if(COVERED.includes(i))lookUp(i)};
sw('slabs',SLABS.map(k=>[SLAB[k][0],k,`url(${SLAB[k][1]})`]),k=>{commit(()=>{for(const n of names())if(!airy(n)){S.wall.slab[n]=k;delete S.wall.feat[n]}});visit()});
// one tap: the colours and fittings of the real sample flat, on this plan
function realFlat(on){commit(()=>finish(on));if(mode=='walk')visit();else enter(LIV)}
function finish(on,keep){if(!on){const q=S.before||copy(start0);delete S.before;for(const k of ['wall','floor','ceil','kit','sofa'])S[k]=copy(q[k]);S.look='';S.items.forEach(s=>{const o=q.items.find(t=>t.t==s.t);if(o&&o.c)s.c=o.c;else if(!KIND[s.t].cup)delete s.c});return}
  S.before=copy(S);const themed=keep?Object.keys({...S.wall.feat,...S.ceil}).filter(n=>S.wall.feat[n]||S.ceil[n]?.s!='none'):[];S.look='builder';S.wall={all:FIN.wall||'#d6d3cb',rooms:{...FIN.walls},feat:{},slab:Object.fromEntries(FITR)};S.ceil={};S.floor={bed:FIN.floor?.bed||'cream',liv:FIN.floor?.liv||'cream',rooms:{...Object.fromEntries(F.rooms.filter(q=>wet(q.name)||airy(q.name)).map(q=>[q.name,q.type=='balcony'?'deck':'stone'])),...FIN.floor?.rooms}};S.kit={style:S.kit.style,base:'taupe',top:'taupe',count:'taupe',splash:'taupe',hand:'black',...FIN.kitchen};S.sofa=FIN.sofa||'#b9ab97';
  for(const n of themed){const q=S.before;S.wall.rooms[n]=q.wall.rooms[n]||q.wall.all;if(q.wall.feat[n])S.wall.feat[n]=copy(q.wall.feat[n]);if(q.ceil[n])S.ceil[n]=copy(q.ceil[n]);if(q.floor.rooms[n])S.floor.rooms[n]=q.floor.rooms[n]}
  for(const s of S.items){const m=main(s.t);if(/^bed/.test(s.t))s.c={bedM:'#8f8a7c',bed2:'#a8927a',bed3:'#8d9a94'}[s.t]||'#a8927a';else if(m=='Rug_Wool')s.c='#e6ddcd';else if(m=='Sofa_Fabric')delete s.c}}
$('realflat').onclick=()=>realFlat(S.look!='builder');
// feature wall: side 1 front, 2 back, 3 left, 4 right, as seen on the plan
const PATS=[['Solid colour',1],['Stripes',2],['Half and half',3],['Rainbow',4],['Stars',5],['Clouds',6],['Wood slats',7],['Mountains',8],['Hearts',9],['Butterflies',10],['Mermaid scales',11],['Castles',12],['Dots',13],['Flowers',14],['Snowflakes',15],['Paw prints',16]],headSide=headOf;let side=0;
$('fside').innerHTML='<option value="0">No feature wall</option><option value="1">Front wall (window side)</option><option value="2">Back wall</option><option value="3">Left wall</option><option value="4">Right wall</option>';
const feat=o=>{commit(()=>{for(const n of names()){const f=S.wall.feat[n]||{side:headSide(n),pat:1,c:'#a9b79c'};Object.assign(f,o);if(f.side)S.wall.feat[n]=f;else delete S.wall.feat[n]}});visit()};
$('fside').onchange=e=>feat({side:+e.target.value});
$('pats').innerHTML=PATS.map(([n,v])=>`<button data-v="${v}">${n}</button>`).join('');$('pats').onclick=e=>{const b=e.target.closest('button');if(b)feat({pat:+b.dataset.v,...(b.dataset.v==7?{c:'#9a6a42'}:{})})};
sw('fcols',[['Sage','#a9b79c'],['Clay','#c98d6c'],['Navy','#35486b'],['Blush','#e7b7c0'],['Lilac','#c3b1e1'],['Sky','#9cc9e8'],['Sunny','#f2cd6b'],['Wood','#9a6a42']],c=>feat({c}));$('anyf').onchange=e=>feat({c:e.target.value});
// ceilings and their lights
const setCeil=o=>{const i=Math.max(0,at());commit(()=>{for(const n of names())if(COVERED.some(i=>ROOMS[i][0]==n))S.ceil[n]={s:'none',l:'#ffc98a',...S.ceil[n],...o}});if(o.s!='none')visit(true)};
for(const [id,L] of [['ceils',CEILS],['kceils',KIDS]])sw(id,L.map(([k,n])=>[n,k,`url(${ceilThumb(k,FC.walnut)})`]),s=>setCeil({s}));
sw('leds',LEDS.map(([n,c])=>[n,c,c=='off'?'#d8d5ce':c]),l=>setCeil({l}));
// floors
sw('floors',Object.entries(FLOOR).map(([k,[n]])=>[n,k,`url(${thumb[k]})`]),k=>{commit(()=>{if($('where').value=='*'){S.floor={bed:k,liv:k,rooms:{}}}else S.floor.rooms[$('where').value]=k});visit()});
// one-tap themes
const THEMES=[['unicorn','Unicorn',{wall:'#fbe9f0',pat:4,c:'#e7b7c0',ceil:'unicorn',led:'#ff8fc8',floor:'ash',bed:'#f0a8c6',rug:'#e6d7f7',kid:1}],['rainbow','Rainbow',{wall:'#fffdf6',pat:4,c:'#f2cd6b',ceil:'rainbow',led:'#fff4e6',floor:'ash',bed:'#8cc6ea',rug:'#fbe3a4',kid:1}],['space','Space',{wall:'#9aa8d6',pat:5,c:'#fff3c4',ceil:'space',led:'#7cc0ff',floor:'grey',bed:'#3d4a86',rug:'#8e9ac6',kid:1}],['clouds','Sky',{wall:'#eaf4fb',pat:6,c:'#9cc9e8',ceil:'clouds',led:'#fff4e6',floor:'ash',bed:'#a6cfe9',rug:'#ffffff',kid:1}],['balloons','Adventure',{wall:'#f3f1e6',pat:8,c:'#8fb3a0',ceil:'balloons',led:'#ffc98a',floor:'oak',bed:'#ee8f7d',rug:'#dfe8d8',kid:1}],['garden','Garden',{wall:'#f1f5e8',pat:2,c:'#dce8cb',ceil:'garden',led:'#8ff0cd',floor:'oak',bed:'#f3b3c2',rug:'#e3eed6',kid:1}],['mermaid','Mermaid',{wall:'#e3f5f3',pat:11,c:'#4fb9b3',ceil:'mermaid',led:'#8ff0cd',floor:'ash',bed:'#a78be0',rug:'#bfe8e4',kid:1}],['castle','Princess',{wall:'#fdeef5',pat:12,c:'#e58db8',ceil:'castle',led:'#ff8fc8',floor:'marble',bed:'#e98bb5',rug:'#f3dcf2',kid:1}],['butterfly','Butterfly',{wall:'#f3eefc',pat:10,c:'#a583e0',ceil:'butterfly',led:'#b18cff',floor:'ash',bed:'#c3aef0',rug:'#fbdfe9',kid:1}],['ballet','Ballerina',{wall:'#fff3f3',pat:2,c:'#f7d3da',ceil:'ballet',led:'#ff8fc8',floor:'oak',bed:'#f4b0c1',rug:'#fbe6ea',kid:1}],['sweets','Sweet shop',{wall:'#fff6ee',pat:13,c:'#f2799f',ceil:'sweets',led:'#fff4e6',floor:'ash',bed:'#8fdcca',rug:'#fbd3e0',kid:1}],['hearts','Hearts',{wall:'#fff1f3',pat:9,c:'#ef6a90',ceil:'hearts',led:'#ff8fc8',floor:'ash',bed:'#f07f9f',rug:'#fbdbe3',kid:1}],['fairy','Fairy forest',{wall:'#f0f6e6',pat:14,c:'#e98aa9',ceil:'fairy',led:'#8ff0cd',floor:'oak',bed:'#93c08a',rug:'#f6e3ea',kid:1}],['kitty','Kitten',{wall:'#fff6e8',pat:16,c:'#ee9a63',ceil:'kitty',led:'#ffc98a',floor:'oak',bed:'#f5b27f',rug:'#fbe7cb',kid:1}],['bunny','Bunny',{wall:'#eef6fb',pat:14,c:'#f3a0b8',ceil:'bunny',led:'#fff4e6',floor:'ash',bed:'#a9d3ec',rug:'#fbe3ea',kid:1}],['moon','Sweet dreams',{wall:'#c9c8ea',pat:5,c:'#fff3c4',ceil:'moon',led:'#b18cff',floor:'grey',bed:'#6f6bb5',rug:'#a9a6dd',kid:1}],['snow','Snow',{wall:'#a9cbe8',pat:15,c:'#ffffff',ceil:'snow',led:'#7cc0ff',floor:'marble',bed:'#9cc6ea',rug:'#f2f7fc',kid:1}],['dino','Dinosaur',{wall:'#fff8e2',pat:8,c:'#8fcbb0',ceil:'dino',led:'#ffc98a',floor:'oak',bed:'#f08fae',rug:'#cfe9d6',kid:1}],
 ['cove','Calm hotel',{wall:'#efe6d8',pat:1,c:'#c9b596',ceil:'cove',led:'#ffc98a',floor:'walnut',bed:'#d8cdbb',rug:'#e8dfd0'}],['slats','Warm wood',{wall:'#f5f2eb',pat:7,c:'#9a6a42',ceil:'slats',led:'#ffc98a',floor:'oak',bed:'#a9b79c',rug:'#e9e0d0'}],['float','Modern grey',{wall:'#e4e4e2',pat:1,c:'#5b5f66',ceil:'float',led:'#fff4e6',floor:'grey',bed:'#6c737d',rug:'#cfd0d0'}],['coffer','Classic',{wall:'#f7f2e6',pat:3,c:'#6f8196',ceil:'coffer',led:'#ffc98a',floor:'herring',bed:'#7d90a8',rug:'#efe7d7'}]];
const inRoom=(s,n)=>{const r=ROOMS.find(q=>q[0]==n)[2],x=bx(s.x),y=by(s.z);return x>r[0]&&x<r[1]&&y>r[2]&&y<r[3]};
const WET={test:n=>wet(n)||airy(n)};
function theme(k,mix){const t=mix||THEMES.find(q=>q[0]==k)[2];commit(()=>{for(const n of names()){if(airy(n))continue;S.wall.rooms[n]=t.wall;delete S.wall.slab[n];S.ceil[n]={s:t.ceil,l:t.led};if(WET.test(n)||is(n,'kitchen','passage','entry','store')){delete S.wall.feat[n];if(!WET.test(n))S.floor.rooms[n]=t.floor;continue}
  S.wall.feat[n]={side:headSide(n),pat:t.pat,c:t.c};S.floor.rooms[n]=t.floor;for(const s of S.items)if(inRoom(s,n)){const m=main(s.t);if(/^Duvet/.test(m)&&/^bed/.test(s.t))s.c=t.bed;else if(m=='Rug_Wool')s.c=t.rug;else if(/^Study_/.test(m))s.c=t.bed}}});const i=Math.max(0,at());enter(i);eye.pitch=.06;look()}
sw('themes',THEMES.filter(t=>t[2].kid).map(([k,n])=>[n,k,`url(${ceilThumb(k,FC.walnut)})`]),theme);sw('gthemes',THEMES.filter(t=>!t[2].kid).map(([k,n,t])=>[n,k,`linear-gradient(90deg,${t.wall} 45%,${t.c} 45% 72%,${t.bed} 72%)`]),theme);
// surprise: the ceiling of one kids' theme, the wall of a second and the colours of a third
let lastMix='';$('mix').onclick=()=>{const K=THEMES.filter(t=>t[2].kid).map(t=>t[2]),any=()=>K[Math.random()*K.length|0];let a;do a=any();while(a.ceil==lastMix);lastMix=a.ceil;const w=any(),b=any();theme('',{...a,wall:w.wall,pat:w.pat,c:w.c,bed:b.bed,rug:b.rug,floor:b.floor})};
$('clear').onclick=()=>commit(()=>{for(const n of names()){delete S.wall.rooms[n];delete S.wall.feat[n];delete S.wall.slab[n];delete S.ceil[n];delete S.floor.rooms[n];for(const s of S.items)if(inRoom(s,n)){delete s.c;delete s.l;delete s.door;delete s.top;delete s.seat}}});
// fans and air conditioners
const setCool=o=>{const w=$('where').value,ac='ac' in o||'side' in o;commit(()=>{for(const n of names()){if(!COVERED.some(i=>ROOMS[i][0]==n))continue;if(w=='*'&&!(o.fan=='exhaust'?is(n,'kitchen','toilet'):ac?living(n)||bedroom(n):living(n)||bedroom(n)||is(n,'kitchen')))continue;S.cool[n]={fan:'none',ac:'none',fcol:'#f4f3ef',side:0,fside:0,...S.cool[n],...o}}});
 const i=w=='*'?o.fan=='exhaust'?Math.max(0,KI):LIV:at(),p=cl[i]?.[ac?'ac':'fan'];if(p)seeUnit(i,p)};
const walls='<option value="0">Best clear wall</option><option value="1">Front wall (window side)</option><option value="2">Back wall</option><option value="3">Left wall</option><option value="4">Right wall</option>';
$('acside').innerHTML=$('fanside').innerHTML=walls;$('acside').onchange=e=>setCool({side:+e.target.value});$('fanside').onchange=e=>setCool({fside:+e.target.value});
{const g=new T.Scene(),c=new T.PerspectiveCamera(28,1.35,.05,20),l=new T.DirectionalLight('#fff',2.2);l.position.set(2,3,4);const up=new T.DirectionalLight('#fff',2.4);up.position.set(-1,-4,3);g.add(up);g.environment=scene.environment;g.environmentIntensity=.7;g.background=new T.Color('#dfe5ec');g.add(l);gl.setPixelRatio(1);gl.setSize(150,110,false);const ex=gl.toneMappingExposure;gl.toneMappingExposure=1;
 const shot=o=>{if(!o)return'#e9e6df';g.add(o);o.rotation.y+=.35;const b=new T.Box3().setFromObject(o),m=b.getCenter(new T.Vector3()),z=b.getSize(new T.Vector3()),k=Math.max(z.x/1.35,z.y,z.z*.6)*2.35,roof=o.userData.roof;c.position.set(m.x,m.y+(roof?-.55:.08)*k,m.z+(roof?.85:1)*k);if(o.userData.high)c.position.set(m.x,m.y+z.x*.5+1.45,m.z+z.x*1.05+1.9);c.lookAt(m);gl.render(g,c);g.remove(o);return`url(${canvas(150,110,q=>q.drawImage(gl.domElement,0,0,150,110)).toDataURL('image/jpeg',.85)})`},rf=o=>{o.userData.roof=1;return o};
 sw('fans',FANS.map(([k,n])=>[n,k,shot(k=='none'?null:WALL[k]?wallFan(k,'#f4f3ef'):rf(ceilingFan(k,'#f4f3ef',.5,beamM)))]),fan=>setCool({fan}));
 sw('acs',ACS.map(([k,n])=>[n,k,shot(k=='none'?null:k=='cassette'?rf(cassette(.84)):wallAC(k))]),ac=>setCool({ac}));
 sw('dines',Object.keys(DINING).map(k=>[`${KIND[k].name}<small>${KIND[k].size}</small>`,k,shot((o=>{o.userData.high=1;return o})(KIND[k].g.clone()))]),k=>diningSet(k));
 sw('d-seat',Object.entries(SEATS).map(([k,n])=>[n,k,shot(dineBuild('dt2','room',k,DM,mat,mesh,boxUV,1))]),seat=>sel>=0&&commit(()=>{S.items[sel].seat=seat}));
 gl.setPixelRatio(Math.min(devicePixelRatio,2));gl.toneMappingExposure=ex}
{const pic=m=>m.map?`url(${canvas(120,66,g=>g.drawImage(m.map.image,0,0,m.map.image.width/2,m.map.image.height/3.6,0,0,120,66)).toDataURL('image/jpeg',.85)})`:'#'+m.color.getHexString();
 sw('d-top',Object.entries(TOPS).map(([k,n])=>[n,k,k=='glass'?'linear-gradient(115deg,#ffffffb0 0 18%,transparent 18% 30%,#ffffff80 30% 36%,transparent 36%),linear-gradient(#a9cfc9,#cfe6e2)':k=='room'?(DM.room.map?pic(DM.room):'#7c452a'):pic(DM[k])]),top=>sel>=0&&commit(()=>{S.items[sel].top=top}))}
// one tap: a dining set in place of the present table and chairs, where the chairs can be pulled out
function diningSet(k){const isT=s=>s.t=='dining'||KIND[s.t].dine,note=$('dine-n'),was=S.items,cur=sel>=0&&isT(was[sel])?was[sel]:was.find(isT),near_=s=>cur&&cur.t=='dining'&&/^chair\d$/.test(s.t)&&Math.hypot(s.x-cur.x,s.z-cur.z)<1.8,rest=was.filter(s=>s!=cur&&!near_(s)),c=cur||{x:KIND.dining.x,z:KIND.dining.z,r:0},K=KIND[k],P=[];
 const r0=cur&&KIND[cur.t].dine?cur.r:K.w>K.d+.05==KIND.dining.w>KIND.dining.d?c.r:(c.r+90)%360;
 for(let a=-1.6;a<=1.61;a+=.1)for(let b=-1.6;b<=1.61;b+=.1)for(const r of [r0,(r0+90)%360]){const q=Math.hypot(a,b);if(q<=1.6)P.push([q+(r==r0?0:.25),c.x+a,c.z+b,r])}P.sort((a,b)=>a[0]-b[0]);
 const ri=p=>ROOMS.findIndex(q=>bx(p.x)>q[2][0]&&bx(p.x)<q[2][1]&&by(p.z)>q[2][2]&&by(p.z)<q[2][3]),home_=ri(c),wide={...K,w:0,d:0};let got=null,tight=false;
 try{for(const gap of [.35,.18,0]){wide.parts=K.parts.map(([a,b,w,d],j)=>[a,b,w+(j?gap*2:0),d+(j?gap*2:0)]);KIND._d=wide;for(const [,x,z,r] of P){const s={t:k,x:+x.toFixed(3),z:+z.toFixed(3),r,f:0};if(ri(s)!=home_)continue;S.items=[...rest,s];if(problems(rest.length).length)continue;if(gap){S.items=[...rest,{...s,t:'_d'}];if(problems(rest.length).length)continue}got=s;tight=!gap;break}if(got)break}}finally{S.items=was;delete KIND._d}
 if(!got){note.textContent=`The ${K.name.toLowerCase()} does not fit here with its chairs. Try a smaller one, or move some furniture first.`;return false}
 for(const q of ['top','seat','c'])if(cur&&KIND[cur.t].dine&&cur[q])got[q]=cur[q];
 commit(()=>{S.items=[...rest,got];sel=S.items.length-1});note.textContent=`${K.name} ${cur?'is in place of the earlier one':'added'}.${tight?' It is a tight fit: there is little room to pull the chairs out.':''} Change its top and chairs above.`;
 const dx=got.x-eye.x,dz=got.z-eye.z,q=Math.hypot(dx,dz),turn_=Math.abs(Math.atan2(Math.sin(Math.atan2(-dx,-dz)-eye.yaw),Math.cos(Math.atan2(-dx,-dz)-eye.yaw)));
 if(!(mode=='walk'&&here()==home_&&q>1.9&&q<5&&turn_<.45)&&home_>=0)seeUnit(home_,{x:got.x,y:.7,z:got.z});hint();$('body').scrollTop=0;return true}
sw('fancol',FCOL,fcol=>setCool({fcol}));
function coolUi(n,pr){const i=ROOMS.findIndex(r=>r[0]==n),c=S.cool[n]||{},o=cl[i]||{},r=INNER[i],m2=(r[1]-r[0])*(r[3]-r[2]),can=COVERED.includes(i),T_=[];pr('fans',c.fan||'none');pr('acs',c.ac||'none');pr('fancol',c.fcol||'#f4f3ef');$('acside').value=c.side||0;$('fanside').value=c.fside||0;
 const roof=c.fan&&c.fan!='none'&&!WALL[c.fan];$('fancolbox').hidden=!(c.fan=='classic'||c.fan=='light'||c.fan=='wood'||c.fan=='wall');$('fansidebox').hidden=!WALL[c.fan];$('acsidebox').hidden=!WALL[c.ac];$('cool-no').hidden=can;$('cool-yes').hidden=!can;
 if(o.noAC)T_.push('There is no clear wall for this AC here. Try the ceiling AC.');else if(WALL[c.ac]&&c.side&&o.acSide!=c.side)T_.push(`The AC does not fit on the ${SIDE[c.side]}, so it is on the ${SIDE[o.acSide]}.`);
 if(o.noFan)T_.push('There is no clear wall for this fan here.');else if(WALL[c.fan]&&c.fside&&o.fanSide!=c.fside)T_.push(`The fan does not fit on the ${SIDE[c.fside]}, so it is on the ${SIDE[o.fanSide]}.`);
 if(roof)T_.push(`${o.n==2?'Two fans':'Fan'} shown ${Math.round(o.R*200)} cm across, about 2.4 m above the floor.`);
 if(living(n)||bedroom(n))T_.push(`This room is about ${m2.toFixed(0)} m² (${Math.round(m2*10.764)} sq ft). ${m2>23?'A room this big often needs two ACs':'A typical AC size is '+(m2<=9.3?'1 ton':m2<=13?'1 to 1.5 ton':m2<=17.5?'1.5 ton':'2 ton')}; ask your AC installer to confirm.`);
 if(c.ac=='inwall'||c.ac=='cassette')T_.push('This type hides its machine above a false ceiling, which usually needs more depth than the 16 cm shown here.');$('cool-n').textContent=T_.join(' ')}
const SUBS=['theme','walls','ceil','floor','cool'];
function showSub(k){sub=k;for(const q of SUBS){$('u-'+q).setAttribute('aria-pressed',q==k);$('x-'+q).hidden=q!=k}$('body').scrollTop=0}
for(const q of SUBS)$('u-'+q).onclick=()=>showSub(q);
// kitchen
const kit=o=>{commit(()=>Object.assign(S.kit,o));const i=KI;if(mode!='walk'||here()!=i)enter(i)};
const pics=(L,t)=>Object.entries(L).map(([k,v])=>[v[0],k,t&&(t!='f'||k=='oak'||k=='walnut')&&!(t=='t'&&k=='none')?`url(${canvas(96,64,g=>g.drawImage(kcan(t,k),0,0,384,256,0,0,96,64)).toDataURL('image/jpeg',.8)})`:v[1]]);
$('k-style').onclick=e=>{const b=e.target.closest('button');if(b)kit({style:b.dataset.v})};
sw('k-base',pics(FINS,'f'),base=>kit({base}));sw('k-top',pics(FINS,'f'),top=>kit({top}));sw('k-count',pics(COUNTS,'c'),count=>kit({count}));sw('k-splash',pics(TILES,'t'),splash=>kit({splash}));sw('k-hand',pics(HANDS),hand=>kit({hand}));
const LOOKS=[['Fresh white',{base:'white',top:'white',count:'marble',splash:'subway',hand:'brass'}],['Navy and brass',{base:'navy',top:'white',count:'quartz',splash:'marble',hand:'brass'}],['Warm wood',{base:'walnut',top:'cream',count:'quartz',splash:'terrazzo',hand:'black'}],['Green and oak',{base:'forest',top:'oak',count:'marble',splash:'green',hand:'brass'}],['Moroccan',{base:'blue',top:'white',count:'wood',splash:'moroccan',hand:'copper'}],['Gloss red',{base:'red',top:'glossw',count:'granite',splash:'black',hand:'steel'}]];
$('looks').innerHTML=LOOKS.map((l,i)=>`<button data-v="${i}">${l[0]}</button>`).join('');$('looks').onclick=e=>{const b=e.target.closest('button');if(b)kit(LOOKS[b.dataset.v][1])};
// kitchen and dry balcony pieces: each goes against the best free stretch of wall, next to what is already there
$('k-style').innerHTML=(F.kitchen?.layouts||[]).map(l=>`<button data-v="${l.id}">${l.name||l.id}</button>`).join('');$('k-style').hidden=$('k-styleh').hidden=LAY.length<2;$('k-dry').hidden=$('k-dryh').hidden=!F.utility;$('t-kit').hidden=KI<0;
$('k-isl').onclick=e=>{const b=e.target.closest('button');if(b)kit({isl:b.dataset.v})};
$('k-dry').onclick=e=>{const b=e.target.closest('button');if(!b)return;commit(()=>{S.kit.dry=b.dataset.v});$('kp-r').value=DRY;if(mode!='walk'||here()!=DRY)enter(DRY)};
$('kp-r').innerHTML=[KI,DRY].filter(i=>i>=0).map(i=>`<option value="${i}">${label(ROOMS[i][0])}</option>`).join('');$('kp-r').onchange=()=>enter(+$('kp-r').value);
$('kp').innerHTML=KGROUPS.map(([n,L])=>`<h3>${n}</h3><div class="two">${L.map(k=>`<button data-v="${k}">${KIND[k].name}</button>`).join('')}</div>`).join('')+`<h3>Ready sets</h3><div class="two">${Object.entries(KSETS).map(([k,v])=>`<button data-s="${k}">${v[0]}</button>`).join('')}</div>`;
// how far the real wall stands inside the room edge, or null where there is a door, a gap or something in front
function wallAt(side,u,w,ys,i,memo){const key=[side,u.toFixed(2),w,ys].join();if(key in memo)return memo[key];const r=INNER[i],al=side<3,base=[0,Z(r[3]),Z(r[2]),X(r[0]),X(r[1])][side],n=side==1?[0,1]:side==2?[0,-1]:side==3?[1,0]:[-1,0];let lo=9,hi=-9;
 for(const e of [-.48,0,.48])for(const y of ys){const a=u+e*w;wray.set(new T.Vector3(al?a:base+n[0]*.8,y,al?base+n[1]*.8:a),new T.Vector3(-n[0],0,-n[1]));wray.far=1.1;const h=wray.intersectObjects(memo.things,false)[0];if(!h)return memo[key]=null;const g=.8-h.distance;lo=Math.min(lo,g);hi=Math.max(hi,g)}
 return memo[key]=hi>.19||hi-lo>.03?null:hi}
function fitKit(i,set){const r=INNER[i],memo={things:[]},was=S.items,K=set.map(([t,a])=>({t,a,k:KIND[t]})),w0=Math.min(...K.map(q=>q.a-q.k.w/2)),w1=Math.max(...K.map(q=>q.a+q.k.w/2)),first=K[0].k,up=/^kt\d|^kglass|^kshelf|^krack|^kpure/.test(set[0][0]);
 fixed.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.material.transparent||o==wallsLo)return;let v=true;for(let q=o;q;q=q.parent)v&&=q.visible;if(v||o==wallsHi)memo.things.push(o)});
 const free=L=>{S.items=[...was,...L];const ok=L.every((_,j)=>!problems(was.length+j).length);S.items=was;return ok},fix=v=>+v.toFixed(3);
 if(first.kit=='roof'){const x=(X(r[0])+X(r[1]))/2,z=(Z(r[2])+Z(r[3]))/2;for(const rr of r[1]-r[0]>r[3]-r[2]?[0,90]:[90,0])for(const q of [0,.35,-.35,.65,-.65]){const L=[{t:K[0].t,x:fix(x+(rr?q:0)),z:fix(z+(rr?0:q)),r:rr,f:0}];if(free(L))return L}return null}
 const run_=i==KI&&layoutOf(S.kit.style)?.runs.find(q=>q.hob!=null),hf=run_&&wallFrame(run_.room||F.kitchen.room,run_.side),hob=hf?[hf.k,...(([u,v])=>[X(u),Z(v)])(hf.at(run_.hob,.3))]:null,stoves=was.filter(s=>s.t=='kstove');let best=null,bs=1e9;
 for(const side of [4,3,2,1]){const al=side<3,a0=al?X(r[0]):Z(r[3]),a1=al?X(r[1]):Z(r[2]),rd=[0,180,0,270,90][side],dir=al?Math.cos(M(rd)):-Math.sin(M(rd)),n=side==1?[0,1]:side==2?[0,-1]:side==3?[1,0]:[-1,0],base=[0,Z(r[3]),Z(r[2]),X(r[0]),X(r[1])][side];
  const lo=dir>0?w0:-w1,hi=dir>0?w1:-w0,s0=a0-lo+.01,s1=a1-hi-.01,U=new Set();if(s1<s0)continue;for(let u=s0;u<s1;u+=.1)U.add(fix(u));U.add(fix(s1));
  for(const s of was){const k=KIND[s.t];if(!k.kit||k.y0>=first.y1||k.y1<=first.y0)continue;const c=al?s.x:s.z,hw=(Math.abs(Math.cos(M(s.r)))>.7)==al?k.w/2:k.d/2;U.add(fix(c+hw+.003-lo));U.add(fix(c-hw-.003-hi))}if(hob&&hob[0]==side)U.add(fix(al?hob[1]:hob[2]));for(const s of stoves)U.add(fix(al?s.x:s.z));
  for(const u of U){if(u<s0-.005||u>s1+.005)continue;let gap=0;if(!first.top){const ys=first.y0>1?[first.y0+.06,Math.min(2.66,first.y1-.06)]:i==KI?[.5,1.3]:[.5];gap=wallAt(side,u+(lo+hi)/2,w1-w0,ys,i,memo);if(gap==null)continue}
   const L=K.map(q=>{const d=q.k.d/2+gap+.012+(first.top?.07:0),v=u+q.a*dir;return{t:q.t,x:fix(al?v:base+n[0]*d),z:fix(al?base+n[1]*d:v),r:rd,f:0}});if(!free(L))continue;
   const p=L[0],c=cell(p.x,p.z),over=c==2||c==5||was.some(s=>KIND[s.t].slab&&hit({x:p.x,z:p.z,w:.1,d:.1,r:0},box(s))),byHob=hob&&side==hob[0]&&Math.abs(al?p.x-hob[1]:p.z-hob[2]);let sc=.02*Math.min(u-s0,s1-u);
   if(first.kit=='hob')sc=Math.min(9,...stoves.map(s=>Math.hypot(s.x-p.x,s.z-p.z)),...(hob&&!stoves.length?[Math.hypot(hob[1]-p.x,hob[2]-p.z)]:[]));
   else{if(first.kit=='floor'&&first.y1<.87&&over)sc-=1;if(up&&!over)sc+=1;if(up&&byHob&&byHob<first.w/2+.3)sc+=.6;if(first.top&&byHob&&byHob<first.w/2+.32)sc+=2;const sk=first.top&&layoutOf(S.kit.style)?.runs.find(q=>q.sink!=null);if(sk){const f=wallFrame(sk.room||F.kitchen.room,sk.side),[u_,v_]=f.at(sk.sink,.3);if(f.k==side&&Math.hypot(p.x-X(u_),p.z-Z(v_))<.5+first.w/2)sc+=2}if(i==KI&&side==1)sc+=.5}
   if(sc<bs-1e-6){bs=sc;best=L}}}
 return best}
function sayKit(t,more){const e=$('kp-n');e.textContent=t;if(more){const b=document.createElement('button');b.textContent='Move, turn or change it';b.onclick=()=>show('furn');b.style.cssText='display:block;width:100%;margin-top:8px';e.append(b)}}
function addPieces(set,name){const i=+$('kp-r').value,n=label(ROOMS[i][0]).toLowerCase(),was=S.items,d0=S.kit.dry;let L=null,out=[],swap=false;
 // a set brings its own machines; a full dry balcony gives up its built-in counter
 if(set.length>1&&set.some(q=>q[0]=='kwash'))out=was.filter(s=>inRoom(s,ROOMS[i][0])&&/^(washer|kwash|kwtop|kdish)$/.test(s.t));
 try{S.items=was.filter(s=>!out.includes(s));L=fitKit(i,set);if(!L&&i==DRY&&hasDry()&&!KIND[set[0][0]].top){S.kit.dry='off';BF.dry.visible=false;zones();L=fitKit(i,set);swap=!!L}}finally{S.items=was;S.kit.dry=d0;BF.dry.visible=hasDry();zones()}if(!L){sayKit(KIND[set[0][0]].top?`There is no free counter for this in the ${n}. Add a counter first.`:`There is no free wall for this in the ${n}. Move or remove something first`+(i==KI&&DRY>=0?`, or choose the ${label(ROOMS[DRY][0]).toLowerCase()}.`:'.'));return false}
 commit(()=>{if(swap)S.kit.dry='off';S.items=S.items.filter(s=>!out.includes(s));S.items.push(...L);sel=S.items.length-L.length});sayKit(`${name}: added to the ${n}.`+(swap?' It replaces the built-in sink counter.':'')+(out.length?' It replaces the machine that was there.':'')+(swap||out.length?' Undo brings it back.':''),true);const k=KIND[L[0].t];seeUnit(i,{x:L[0].x,y:L.length>1?1.1:(k.y0+k.y1)/2,z:L[0].z});return true}
const addKit=k=>addPieces([[k,0]],KIND[k].name),addSet=k=>addPieces(KSETS[k][1],KSETS[k][0]);
$('kp-go').onclick=()=>{show('kit');if(mode!='walk'||here()!=+$('kp-r').value)enter(+$('kp-r').value);$('body').scrollTop+=$('kp-h').getBoundingClientRect().top-$('body').getBoundingClientRect().top-14};
$('kp').onclick=e=>{const b=e.target.closest('button');if(b)b.dataset.s?addSet(b.dataset.s):addKit(b.dataset.v)};
// colour of the selected piece
sw('icols',[...FABRIC,['Pink','#f0a8c6'],['Lilac','#c3b1e1'],['Sky','#8cc6ea'],['White','#f7f4ee']],c=>sel>=0&&commit(()=>{S.items[sel].c=c}));
// sofa on each side of the living room, with the TV on the wall opposite
$('sofas').innerHTML=['','Back to the front side','Back to the back wall','Back to the left side','Back to the right side'].map((n,k)=>k?`<button data-v="${k}">${n}</button>`:'').join('');
$('sofas').onclick=e=>{const b=e.target.closest('button');if(!b)return;const n=ROOMS[LIV][0],set=/^(sofa|two|media|tv|coffee|rug)$/,was=S.items,rest=was.filter(s=>!(set.test(s.t)&&inRoom(s,n))),test=L=>{S.items=[...rest];let ok=true;for(const q of L){S.items.push(q);if(problems(S.items.length-1).length){ok=false;break}}S.items=was;return ok},L=lounge(KIND,n,test,null,+b.dataset.v);
 if(!L){$('sofa-n').textContent='The sofa and TV do not fit this way round with the other furniture.';return}$('sofa-n').textContent='';commit(()=>{S.items=[...rest,...L];sel=S.items.indexOf(L[0])})};
$('adds').innerHTML=ADD.map(k=>`<button data-v="${k}">${KIND[k].name}</button>`).join('');
function spot(t){const c=mode=='walk'?[eye.x-Math.sin(eye.yaw)*1.8,eye.z-Math.cos(eye.yaw)*1.8]:[X((ROOMS[LIV][2][0]+ROOMS[LIV][2][1])/2),Z((ROOMS[LIV][2][2]+ROOMS[LIV][2][3])/2)];for(let r=0;r<3.5;r+=.2)for(let a=0;a<12;a++){const x=c[0]+Math.cos(a*.5236)*r,z=c[1]+Math.sin(a*.5236)*r;S.items.push({t,x,z,r:0,f:0});const ok=!problems(S.items.length-1).length;S.items.pop();if(ok)return[x,z]}return c}
$('adds').onclick=e=>{const b=e.target.closest('button');if(b)commit(()=>{const [x,z]=spot(b.dataset.v);S.items.push({t:b.dataset.v,x,z,r:0,f:0});sel=S.items.length-1});$('body').scrollTop=0};
// first wall position where every arrangement made by mk is free of trouble; returns the first arrangement
function fitWall(i,L,old,size,dep,mk,memo){const was=S.items,hd=headOf(ROOMS[i][0]),sides=[opposite(hd),2,hd,1,3,4];let got=null;S.items=L;if(old){const r=ROOMS[i][2];sides.unshift([[1,Z(r[3]),old.z],[2,Z(r[2]),old.z],[3,X(r[0]),old.x],[4,X(r[1]),old.x]].sort((a,b)=>Math.abs(a[1]-a[2])-Math.abs(b[1]-b[2]))[0][0])}
 const flat_=L.filter(t=>!KIND[t.t].flat);
 try{for(const q of [...new Set(sides)])if(wallSpot(i,q,size,[],P=>{const rd=[0,180,0,270,90][P.side],a=M(rd),ux=Math.cos(a),uz=-Math.sin(a),d=dep/2+.015,at=(x,z)=>({x:P.x+P.n[0]*(d-z)+ux*x,z:P.z+P.n[1]*(d-z)+uz*x,r:rd,f:0}),V=mk(at);
  if(V.some(v=>v.some(a=>flat_.some(t=>KIND[a.t].y0<KIND[t.t].y1&&KIND[t.t].y0<KIND[a.t].y1&&touchs(a,t)))))return false;
  const ok=V.every(v=>{S.items=[...L,...v];return v.every((_,j)=>!problems(L.length+j).length)});S.items=L;if(ok)got=V[0];return ok},memo))return got}finally{S.items=was}return null}
function addCupboard(n,k){const i=ROOMS.findIndex(q=>q[0]==n),c=KIND[k].cup,note=$('study-n'),memo={};let g=null;for(const gap of [.45,.25]){g=fitWall(i,S.items,null,[c.w,.3,c.h],c.d,at=>[[{t:k,...at(0,0)}],[{t:k,...at(0,-gap)}]],memo);if(g)break}
 if(!g){note.textContent=`There is no clear wall for this cupboard in ${label(n)}. You can still tap a wardrobe in the room and change its doors.`;return false}
 commit(()=>{S.items.push(g[0]);sel=S.items.length-1});note.textContent=`${KIND[k].name} added to ${label(n)}. Change its doors, colour and light above.`;seeUnit(i,{x:g[0].x,y:1.1,z:g[0].z});$('body').scrollTop=0;return true}
$('cup-b').innerHTML=Object.keys(CUPS).map(k=>`<button data-v="${k}">${KIND[k].name}</button>`).join('')+'<button data-v="doors">Change wardrobe doors</button>';
$('cup-b').onclick=e=>{const b=e.target.closest('button');if(!b)return;const n=$('study-r').value;if(b.dataset.v!='doors')return addCupboard(n,b.dataset.v);const j=S.items.findIndex(s=>inRoom(s,n)&&KIND[s.t].cup);if(j<0){$('study-n').textContent=`There is no wardrobe in ${label(n)} yet. Add a cupboard first.`;return}
 const s=S.items[j];sel=j;apply();seeUnit(ROOMS.findIndex(q=>q[0]==n),{x:s.x,y:1.2,z:s.z});$('study-n').textContent='';$('body').scrollTop=0};
{const bg=c=>`linear-gradient(90deg,transparent 48%,#0004 48% 52%,transparent 52%),${c}`,pic=m=>`url(${canvas(120,66,g=>g.drawImage(WOODS[m].map.image,0,0,120,66)).toDataURL('image/jpeg',.85)})`,gl_='linear-gradient(115deg,#ffffffb0 0 18%,transparent 18% 30%,#ffffff80 30% 36%,transparent 36%),';
 sw('idoors',DOORS_.map(([k,n])=>[n,k,bg(k=='plain'?'linear-gradient(#f1eee7,#f1eee7)':k=='clear'?gl_+'linear-gradient(#a9cfd6,#c8e2e6)':k=='frosted'?'linear-gradient(#dfe9ea,#eef4f4)':k=='mirror'?gl_+'linear-gradient(120deg,#8f9ca5,#d9e1e6)':k=='half'?'linear-gradient(#b9dade 0 60%,#c79b69 60%)':pic(k))]),door=>sel>=0&&commit(()=>{S.items[sel].door=door}))}
// one-tap study corner: finds a wall where the table, its chairs and room to pull them out all fit
function studyCorner(n,k){const i=ROOMS.findIndex(q=>q[0]==n),[,w,h,two]=STUDY[k],pw=w<1?.34:.4,ch=h<.65?'kchair':'schair',was=S.items,mine=s=>inRoom(s,n)&&(STUDY[s.t]||/^(desk|deskchair|kchair|schair)$/.test(s.t)),base=was.filter(s=>!mine(s)),old=was.find(s=>inRoom(s,n)&&(STUDY[s.t]||s.t=='desk')),c0=was.find(s=>mine(s)&&s.c&&/^Study_/.test(main(s.t)))?.c,hd=headOf(n),seats=two==2?[-w/4-.05,w/4+.05]:[-pw/2];
 const bt=base.filter(s=>inRoom(s,n)&&/^bs/.test(s.t));let got=null,gone=null;
 const memo={},tryOn=(L,room)=>{const g=fitWall(i,L,old,[w,h+.1,h+1.07],KIND[k].d,at=>{const A={t:k,...at(0,0)},B=z=>seats.map(x=>({t:ch,...at(x,z)}));return room?[[A,...B(-.43)],[A,...B(-.75)]]:[[A,...B(-.43)]]},memo);if(g)got=g;return!!g};
 let done=false;try{for(const room of [1,0]){if(tryOn(base,room)){done=true;break}for(const b of bt)if(tryOn(base.filter(s=>s!=b),room)){done=true;gone=b;break}if(done)break}}finally{S.items=was}
 const note=$('study-n');if(!done){note.textContent=`There is no clear wall for this table in ${label(n)}. Try the compact one, or move some furniture first.`;return false}
 commit(()=>{S.items=[...base.filter(s=>s!=gone),...got.map(s=>c0?{...s,c:c0}:s)];sel=S.items.findIndex(s=>s.t==k&&s.x==got[0].x&&s.z==got[0].z)});
 note.textContent=`Added to ${label(n)}.`+(old?' It replaces the desk that was there.':'')+(gone?' One bedside table was removed to make room; Undo brings it back.':'')+' Change its colour and light above.';
 const g=got[0];seeUnit(i,{x:g.x,y:1.05,z:g.z});$('body').scrollTop=0;return true}
$('study-r').innerHTML=F.rooms.filter(q=>bedroom(q.name)).sort((a,b)=>rank(a.name)-rank(b.name)).map(q=>`<option value="${q.name}">${label(q.name)}</option>`).join('');
$('study-b').innerHTML=Object.entries({studyc:'Compact, 86 cm wide',studyk:'Kids height, 110 cm',study:'Big kids height, 120 cm',study2:'For two, 190 cm'}).map(([k,n])=>`<button data-v="${k}">${n}</button>`).join('');$('study-b').onclick=e=>{const b=e.target.closest('button');if(b)studyCorner($('study-r').value,b.dataset.v)};
sw('ilights',LEDS.map(([n,c])=>[n,c=='#ffc98a'?'#ffd9a0':c,c=='off'?'#d8d5ce':c]),l=>sel>=0&&commit(()=>{S.items[sel].l=l}));
const turn=d=>sel>=0&&commit(()=>{S.items[sel].r=(S.items[sel].r+d+360)%360});$('r-l').onclick=()=>turn(15);$('r-r').onclick=()=>turn(-15);$('r-90').onclick=()=>turn(90);
$('r-f').onclick=()=>sel>=0&&commit(()=>{S.items[sel].f^=1});
$('i-dup').onclick=()=>sel>=0&&commit(()=>{const s=S.items[sel],[x,z]=spot(s.t);S.items.push({...s,x,z});sel=S.items.length-1});
$('i-del').onclick=()=>{if(sel>=0){const i=sel;commit(()=>{S.items.splice(i,1);sel=-1});hint()}};
$('undo').onclick=()=>{if(past.length){next.push(copy(S));S=past.pop();apply()}};$('redo').onclick=()=>{if(next.length){past.push(copy(S));S=next.pop();apply()}};
$('reset').onclick=()=>{commit(()=>{S=copy(start0);sel=-1});$('note').textContent='Design reset. Use Undo to go back.'};
$('low').onclick=()=>{if(mode=='walk')setMode('orbit');setLow(!low)};$('dims').onclick=()=>{dims=!dims;$('dims').setAttribute('aria-pressed',dims);touch()};
for(const v of ['orbit','plan','walk'])$('v-'+v).onclick=()=>v=='walk'&&mode!='walk'?enter(LIV):setMode(v);
function show(t){tab=t;for(const k of ['room','kit','furn','save']){$('t-'+k).setAttribute('aria-selected',k==t);$('s-'+k).hidden=k!=t}$('body').scrollTop=0}
for(const k of ['room','kit','furn','save'])$('t-'+k).onclick=()=>{show(k);if(k=='kit'&&KI>=0&&(mode!='walk'||here()!=KI))enter(KI)};
function ui(){$('undo').disabled=!past.length;$('redo').disabled=!next.length;$('sel').hidden=sel<0;const w=$('where').value,c=w=='*'?S.wall.all:S.wall.rooms[w]||S.wall.all;const pr=(id,v)=>$(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==v));pr('paints',c);$('anyc').value=c;const n0=w=='*'?ROOMS[LIV][0]:w,f=S.wall.feat[n0],ce=S.ceil[n0];$('fside').value=f?f.side:0;pr('pats',f?f.pat:0);pr('fcols',f?f.c:'');$('anyf').value=f?f.c:'#a9b79c';pr('ceils',ce?.s||'none');pr('kceils',ce?.s);pr('leds',ce&&ce.s!='none'?ce.l:'');pr('floors',floorOf(n0));$('ledbox').hidden=!ce||ce.s=='none';coolUi(n0,pr);$('up').disabled=!COVERED.includes(Math.max(0,at()));$('realflat').textContent=S.look?'Go back to the plain finish':FIN.name||'Use the designer finish';pr('slabs',S.wall.slab[n0]);pr('k-isl',hasIsl()?'on':'off');pr('k-dry',hasDry()?'on':'off');$('k-islb').hidden=!layoutOf(S.kit.style)?.island;for(const k of ['style','base','top','count','splash','hand'])pr('k-'+k,S.kit[k]);const si=S.items[sel];$('icol').hidden=!si||!main(si.t);if(si)pr('icols',si.c);$('ilight').hidden=!si||!isLit(si);const dn=!!si&&!!KIND[si.t].dine;$('idine').hidden=!dn;$('icol-h').textContent=dn?'Colour of the seats':'Colour of this piece';if(dn){pr('d-top',topOf(si));pr('d-seat',seatOf(si))}pr('dines',(dn?si:S.items.find(s=>KIND[s.t].dine))?.t);$('idoor').hidden=!si||!KIND[si.t].cup;if(si?.cup||si&&KIND[si.t].cup)pr('idoors',doorOf(si)||'plain');if(si)pr('ilights',si.l||'#ffd9a0');pr('fabs',S.sofa)}
// ---------- saving
const FILE=F.title.replace(/[^A-Za-z0-9-]+/g,'-').replace(/^-|-$/g,'');
function standalone(){const s=JSON.stringify({...S,id:Date.now().toString(36)}).replace(/</g,'\\u003c'),C='</'+'script>';return `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>${F.title.replace(/[<&]/g,'')} in 3D</title><meta name="viewport" content="width=device-width,initial-scale=1"><style id="css">${$('css').textContent}</style></head><body>${MARK}<script type="application/json" id="state">${s}${C}<script type="application/json" id="data">${$('data').textContent}${C}<script type="application/json" id="extra">${$('extra')?.textContent||'null'}${C}<script id="code">${$('code').textContent}${C}</body></html>`}
const dlp=window.claude?.use?window.claude.use('downloads').catch(()=>null):null;
async function save(filename,data){const n=$('note');n.textContent='Preparing…';try{if(dlp){const d=await dlp;if(!d)throw 0;await d.save({filename,data})}else{const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)}n.textContent=filename+' is ready.'}catch(e){n.textContent='The file was not saved. Try again, or ask the owner for the HTML file.'}}
$('dl').onclick=()=>save(FILE+'-3d.html',new Blob([standalone()],{type:'text/html'}));
$('png').onclick=()=>{const v=frame.visible;frame.visible=gapL.visible=false;draw();cv.toBlob(b=>{frame.visible=gapL.visible=v;touch();save(FILE+'-view.png',b)},'image/png')};

// ---------- labels and loop
const labs=ROOMS.filter(r=>r[1]).map(r=>{const e=document.createElement('div');e.className='lab';e.textContent=label(r[0]);const s=document.createElement('span');s.textContent=r[1];e.append(s);stage.append(e);const q=r[2];return[e,new T.Vector3(X((q[0]+q[1])/2),.1,Z((q[2]+q[3])/2)),q[1]-q[0]]});
const v3=new T.Vector3();function pin(e,p,w){v3.copy(p).project(cam);const W_=stage.clientWidth,H=stage.clientHeight;if(v3.z>1||Math.abs(v3.x)>1.05||Math.abs(v3.y)>1.05){e.hidden=true;return}e.hidden=false;e.style.transform=`translate(${((v3.x+1)/2*W_).toFixed(1)}px,${((1-v3.y)/2*H).toFixed(1)}px) translate(-50%,-50%)`;if(w){const d=cam.position.distanceTo(p),px=w*H/(2*Math.tan(M(cam.fov/2))*d);e.lastChild.hidden=px<92;e.hidden=px<46;e.style.maxWidth=Math.max(px,60)+'px'}}
function tidy(){const R=[];for(const [e] of labs){if(e.hidden)continue;const b=e.getBoundingClientRect();if(R.some(q=>b.left<q.right&&b.right>q.left&&b.top<q.bottom&&b.bottom>q.top))e.hidden=true;else R.push(b)}}
function sky(){const d=getComputedStyle(document.documentElement).colorScheme,dark=d=='dark'||(d!='light'&&matchMedia('(prefers-color-scheme:dark)').matches);scene.background=LU.uLon.value?outside(shown):new T.Color(mode=='walk'?'#d9e8f2':dark?'#16225c':'#f4f5f1');touch()}
new MutationObserver(sky).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});matchMedia('(prefers-color-scheme:dark)').addEventListener('change',sky);
let old=0,lastMode='';
function size_(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;gl.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();touch()}
const ro=new ResizeObserver(size_);ro.observe(stage);
function loop(t){requestAnimationFrame(loop);const raw=(t-old)/1000||0,dt=Math.min(.05,raw);old=t;if(raw<.5)pace(raw);
 const turning=mode=='walk'&&!still&&cl[here()]?.spin.length;if(turning){for(const o of cl[here()].spin)o.rotation[o.userData.z?'z':'y']+=dt*5}if(film?.on)runTour(raw);if(tour){if(keys.size||down||mode!='walk')walkIn(false);else ride(raw)}if(keys.size){step(dt)}
 if(fly){let k=Math.min(1,(performance.now()-fly.s)/700);k=k*k*(3-2*k);cam.position.lerpVectors(fly.p0,fly.p,k);orb.target.lerpVectors(fly.t0,fly.t,k);if(k==1)fly=null;touch()}
 if(mode!='walk')orb.update();if(mode!=lastMode){lastMode=mode;sky()}
 if(meter()){dirty=Math.max(dirty,1)}if(dirty<=0&&!turning)return;gl.shadowMap.autoUpdate=shade>0;if(shade>0)shade--;if(dirty>0)dirty--;draw();gl.shadowMap.autoUpdate=true;const L=dims&&mode!='walk';labs.forEach(([e,p,w])=>L?pin(e,p,w):e.hidden=true);if(L)tidy();gp.forEach((g,i)=>pin(gl4[i],new T.Vector3((g[0]+g[2])/2,.05,(g[1]+g[3])/2)))}
// first visit: show the real finish and start inside. An earlier saved design is kept behind "Go back", and themed rooms stay themed.
let newcomer=false;try{newcomer=!carried&&!S.look&&!localStorage.getItem(key+'-finish');localStorage.setItem(key+'-finish','1')}catch(e){newcomer=!carried&&!S.look}
if(newcomer)finish(true,true);
size_();setMode('orbit',true);apply();if(S.look)enter(LIV);past=[];$('msg').remove();requestAnimationFrame(loop);
window.flat={viewName:()=>Object.keys(asked).find(k=>asked[k].tex&&asked[k].tex==scene.background)||'main',CX:bx(0),CY:-by(0),HT,mats,uF,uG,uW,slabT,SLABS,mirrors:BF.mirrors,hallLamps,PEND,spotAt:spotG.userData.at,lampsIn,F,SH,ROOMS,start0,viewIn,furn,floors,wallMat,uC,fixed,ceiling,planTour,inTheWay,grid:G,openTour,closeTour,get film(){return film},filmAt(t,now){film.on=false;pose(t);meter(now);},painting,parts,cellAt:(u,v)=>cell(X(u),Z(v)),addKit,addSet,setNight,setTime,TIMES,get time(){return[time,tone,shown,shownTone]},gl,scene,realFlat,uSp,get ao(){return ao},get comp(){return comp},pace(v){slow=v;moved=v?performance.now()+1e9:-1e9},studyCorner,diningSet,addCupboard,commit,cl,setCool,seeUnit,draw(){if(mode!="walk"&&fly){cam.position.copy(fly.p);orb.target.copy(fly.t);fly=null;orb.update()}cam.updateMatrixWorld();draw()},rig,LK,walkLight,setReal(v){real=v;walkLight();if(v)relight()},lookUp,theme,here,get S(){return S},KIND,problems,enter,setMode,setLow,choose,cam,orb,standalone,eye};
try{window.claude?.hot?.snapshot?.(()=>S)}catch(e){}
