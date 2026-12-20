'use strict';
const V={
add:(a,b)=>a.map((x,i)=>x+b[i]),sub:(a,b)=>a.map((x,i)=>x-b[i]),mul:(a,k)=>a.map(x=>x*k),
dot:(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
len:a=>Math.hypot(...a),norm:a=>{let l=Math.hypot(...a)||1;return a.map(x=>x/l)},mix:(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
};
const TAU=Math.PI*2;
// Use the actual atlas canvas to determine its available rendering path.
const hardware3D=typeof document==='undefined'||!!document.querySelector('#model')?.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)}
const batches=new Map(),anchors={};
function anchor(id,p){anchors[id]=p;}
function mesh(id,color,verts,animation=''){const k=id+'|'+color+'|'+animation;let b=batches.get(k);if(!b){b={id,system:organMap[id]?.system||'all',color:rgb(color),hex:color,verts:[],animation};batches.set(k,b)}for(let x of verts)b.verts.push(x)}
function vertex(out,p,n){out.push(p[0],p[1],p[2],n[0],n[1],n[2])}
function faces(out,rings,normals,segments){for(let j=0;j<rings.length-1;j++)for(let i=0;i<segments;i++){let k=(i+1)%segments;for(const [r,t] of [[j,i],[j+1,i],[j+1,k],[j,i],[j+1,k],[j,k]])vertex(out,rings[r][t],normals[r][t]);}}
function loft(id,color,sections,segments=24,animation=''){if(!hardware3D)segments=Math.min(segments,18);// [y,x,z,rx,rz]
const rings=[],ns=[];for(let j=0;j<sections.length;j++){let [y,x,z,rx,rz]=sections[j],prev=sections[Math.max(0,j-1)],next=sections[Math.min(sections.length-1,j+1)],dy=next[0]-prev[0]||1,drx=(next[3]-prev[3])/dy,drz=(next[4]-prev[4])/dy;let r=[],n=[];for(let i=0;i<segments;i++){const a=TAU*i/segments,c=Math.cos(a),s=Math.sin(a);r.push([x+c*rx,y,z+s*rz]);n.push(V.norm([c/Math.max(.02,rx),-drx*c*c/Math.max(.02,rx)-drz*s*s/Math.max(.02,rz),s/Math.max(.02,rz)]))}rings.push(r);ns.push(n)}const out=[];faces(out,rings,ns,segments);mesh(id,color,out,animation);}
function ell(id,color,p,s,rot=0,animation='',detail=20,irregular=0){if(!hardware3D)detail=Math.min(detail,9);let rings=[],ns=[],rY=Math.cos(rot),rX=Math.sin(rot);for(let j=0;j<=detail;j++){let v=-Math.PI/2+Math.PI*j/detail,r=[],n=[];for(let i=0;i<detail*2;i++){let u=TAU*i/(detail*2),b=1+irregular*(Math.sin(u*5+v*4)*Math.sin(v*9)+.4*Math.cos(u*11-v*6));let unit=[Math.cos(v)*Math.cos(u),Math.sin(v),Math.cos(v)*Math.sin(u)];let d=unit.map((q,k)=>q*s[k]*b),normal=V.norm(unit.map((q,k)=>q/s[k]));r.push([p[0]+d[0]*rY-d[1]*rX,p[1]+d[0]*rX+d[1]*rY,p[2]+d[2]]);n.push([normal[0]*rY-normal[1]*rX,normal[0]*rX+normal[1]*rY,normal[2]])}rings.push(r);ns.push(n)}let out=[];faces(out,rings,ns,detail*2);mesh(id,color,out,animation)}
function curve(points,steps=5){let a=[];for(let i=0;i<points.length-1;i++){let p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(points.length-1,i+2)];for(let j=0;j<steps;j++){let t=j/steps;a.push(p1.map((_,k)=>.5*((2*p1[k])+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t*t+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t*t*t)))}}return [...a,points[points.length-1]]}
function tube(id,color,points,radii=.04,segments=10,animation='',smooth=4){if(!hardware3D){segments=Math.min(segments,8);smooth=Math.min(smooth,3)}let p=smooth>1?curve(points,smooth):points,r=[],n=[];let old=null;for(let j=0;j<p.length;j++){const tangent=V.norm(V.sub(p[Math.min(p.length-1,j+1)],p[Math.max(0,j-1)]));let side=old?V.norm(V.cross(tangent,V.cross(old,tangent))):V.norm(V.cross(tangent,Math.abs(tangent[2])>.9?[0,1,0]:[0,0,1]));if(V.len(side)<.01)side=[1,0,0];old=side;const b=V.norm(V.cross(tangent,side));let t=j/(p.length-1),rad=Array.isArray(radii)?(function(){let u=t*(radii.length-1),i=Math.min(radii.length-2,Math.floor(u));return radii[i]*(1-u+i)+radii[i+1]*(u-i)})():radii;let ring=[],norm=[];for(let i=0;i<segments;i++){let a=TAU*i/segments,q=V.add(V.mul(side,Math.cos(a)),V.mul(b,Math.sin(a)));ring.push(V.add(p[j],V.mul(q,rad)));norm.push(q)}r.push(ring);n.push(norm)}let out=[];faces(out,r,n,segments);mesh(id,color,out,animation)}
function muscle(id,color,a,b,rx,rz=rx){let p=V.mix(a,b,.5),d=V.sub(b,a),rot=-Math.atan2(d[0],d[1]);ell(id,color,p,[rx,V.len(d)*.58,rz],rot,'',16,.025)}
function bone(id,a,b,r,color='#e2d0ae'){tube(id,color,[a,V.mix(a,b,.13),V.mix(a,b,.5),V.mix(a,b,.87),b],[r*.95,r*.76,r*.61,r*.79,r],14);ell(id,color,a,[r,r*1.05,r*.94],0,'',12);ell(id,color,b,[r,r*1.05,r*.94],0,'',12)}
function matMul(a,b){let c=new Float32Array(16);for(let col=0;col<4;col++)for(let row=0;row<4;row++)for(let j=0;j<4;j++)c[col*4+row]+=a[j*4+row]*b[col*4+j];return c}
function lookAt(eye,c){let z=V.norm(V.sub(eye,c)),x=V.norm(V.cross([0,1,0],z)),y=V.cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,eye),-V.dot(y,eye),-V.dot(z,eye),1])}
function ortho(w,h,near=.1,far=35){return new Float32Array([2/w,0,0,0,0,2/h,0,0,0,0,-2/(far-near),0,0,0,-(far+near)/(far-near),1])}
function project(m,p){return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]]}
class AnatomyEngine{
constructor(canvas){this.canvas=canvas;this.gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});if(!this.gl)throw Error('WebGL unavailable');this.yaw=0;this.pitch=0;this.center=[0,3.84,0];this.height=8.32;this.goal={yaw:0,pitch:0,height:8.32,center:[0,3.84,0]};this.mode='all';this.selected=null;this.opacity=.25;this.animation=true;this.spin=false;this.matrix=null;this.width=0;this.h=0;this.init();this.buffers=[...batches.values()].map(b=>{let gl=this.gl,buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(b.verts),gl.STATIC_DRAW);let count=b.verts.length/6;delete b.verts;return {...b,buf,count}});this.idKeys=organs.map(o=>o.id);this.frame=this.frame.bind(this);requestAnimationFrame(this.frame)}
init(){let gl=this.gl;const vs=`attribute vec3 aPos;attribute vec3 aNorm;uniform mat4 uVP;uniform vec3 uCenter;uniform float uScale;varying vec3 vN;varying vec3 vP;void main(){vec3 p=uCenter+(aPos-uCenter)*uScale;vP=p;vN=aNorm;gl_Position=uVP*vec4(p,1.);}`;const fs=`precision mediump float;varying vec3 vN;varying vec3 vP;uniform vec3 uColor;uniform float uAlpha;uniform float uSelected;uniform float uPicking;uniform vec3 uPickColor;uniform vec3 uEye;void main(){if(uPicking>.5){gl_FragColor=vec4(uPickColor,1.);return;}vec3 n=normalize(vN);vec3 l=normalize(vec3(-.5,.8,1.));vec3 v=normalize(uEye-vP);float diff=max(dot(n,l),0.);float rim=pow(1.-max(dot(n,v),0.),2.8);float spec=pow(max(dot(n,normalize(l+v)),0.),31.);float fill=max(dot(n,normalize(vec3(.7,.4,-1.))),0.);vec3 base=uColor*(.43+.64*diff+.19*fill);base+=vec3(.55,.7,.8)*spec*.17+vec3(.19,.45,.47)*rim*.22;float texture=sin(vP.y*86.+sin(vP.x*39.)*2.)*sin(vP.z*74.+vP.x*22.);base+=base*texture*.022;base=mix(base,base+vec3(.16,.40,.37)*rim+vec3(.05,.09,.08),uSelected);gl_FragColor=vec4(base,uAlpha);}`;const compile=(type,source)=>{let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};let program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vs));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);this.program=program;this.a={pos:gl.getAttribLocation(program,'aPos'),norm:gl.getAttribLocation(program,'aNorm')};this.u=Object.fromEntries(['VP','Color','Alpha','Center','Scale','Selected','Picking','PickColor','Eye'].map(s=>[s,gl.getUniformLocation(program,'u'+s)]));gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);this.fb=gl.createFramebuffer();this.tex=gl.createTexture();this.depth=gl.createRenderbuffer()}
resize(){let rect=this.canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,1.6),w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));if(w===this.width&&h===this.h)return;this.width=w;this.h=h;this.canvas.width=w;this.canvas.height=h;let gl=this.gl;gl.bindTexture(gl.TEXTURE_2D,this.tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.bindRenderbuffer(gl.RENDERBUFFER,this.depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.tex,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,this.depth);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
getAlpha(b){if(this.isolated&&this.selected)return b.id===this.selected?1:0;if(this.mode==='all'){if(b.system==='skin')return b.id==='skin'?this.opacity*.54:.69;if(b.system==='skeletal')return .72;return ['nervous','cardio','respiratory','digestive','urinary'].includes(b.system)?1:0}
if(b.system===this.mode)return this.selected&&b.id!==this.selected&&this.isolated?0:1;
if(b.id==='skin'&&this.mode!=='skin')return this.opacity*.43;
if(b.system==='skeletal'&&this.mode!=='skin'&&this.mode!=='muscular')return .15;
if(this.mode==='endocrine'&&['brain','kidneys','pancreas'].includes(b.id))return .2;
return 0}
draw(time,picking=false){const gl=this.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,picking?this.fb:null);gl.viewport(0,0,this.width,this.h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.program);
let c=this.center,eye=V.add(c,[Math.sin(this.yaw)*Math.cos(this.pitch)*12,Math.sin(this.pitch)*12,Math.cos(this.yaw)*Math.cos(this.pitch)*12]);this.matrix=matMul(ortho(this.height*this.width/this.h,this.height),lookAt(eye,c));gl.uniformMatrix4fv(this.u.VP,false,this.matrix);gl.uniform3fv(this.u.Eye,eye);gl.uniform1f(this.u.Picking,picking?1:0);
let opaque=[],transparent=[];for(let b of this.buffers){let a=this.getAlpha(b);if(a<=.005)continue;if(picking){if((a<.5&&b.id!==this.selected)|| (b.id==='skin'&&this.mode!=='skin'))continue;opaque.push([b,1])}else (a>=.98?opaque:transparent).push([b,a])}
const render=([b,a])=>{gl.bindBuffer(gl.ARRAY_BUFFER,b.buf);gl.enableVertexAttribArray(this.a.pos);gl.vertexAttribPointer(this.a.pos,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(this.a.norm);gl.vertexAttribPointer(this.a.norm,3,gl.FLOAT,false,24,12);gl.uniform3fv(this.u.Color,b.color);gl.uniform1f(this.u.Alpha,a);gl.uniform1f(this.u.Selected,b.id===this.selected?1:0);let id=this.idKeys.indexOf(b.id)+1;gl.uniform3f(this.u.PickColor,id/255,0,0);let scale=1;if(this.animation){if(b.animation==='heart')scale=1+.025*(Math.sin(time*7)+.4*Math.sin(time*14));if(b.animation==='lungs')scale=1+.027*Math.sin(time*2.1)}gl.uniform1f(this.u.Scale,scale);gl.uniform3fv(this.u.Center,anchors[b.id]||[0,0,0]);gl.drawArrays(gl.TRIANGLES,0,b.count)};
if(picking)gl.disable(gl.BLEND);else gl.enable(gl.BLEND);gl.depthMask(true);opaque.forEach(render);if(!picking){gl.depthMask(false);transparent.sort((a,b)=>{let da=V.len(V.sub(anchors[a[0].id]||c,eye)),db=V.len(V.sub(anchors[b[0].id]||c,eye));return db-da}).forEach(render);gl.depthMask(true)}gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
frame(t){this.resize();if(this.spin)this.goal.yaw+=.006;this.yaw+=(this.goal.yaw-this.yaw)*.14;this.pitch+=(this.goal.pitch-this.pitch)*.14;this.height+=(this.goal.height-this.height)*.14;this.center=V.mix(this.center,this.goal.center,.14);this.time=t/1000;this.draw(this.time);if(this.onFrame)this.onFrame();requestAnimationFrame(this.frame)}
screen(p){if(!this.matrix)return null;let q=project(this.matrix,p),r=this.canvas.getBoundingClientRect();return [(q[0]+1)*r.width/2,(1-q[1])*r.height/2,q[2]]}
pick(clientX,clientY){const r=this.canvas.getBoundingClientRect();this.draw(this.time,true);const gl=this.gl,px=new Uint8Array(4);gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);gl.readPixels(Math.max(0,Math.min(this.width-1,Math.floor((clientX-r.left)*this.width/r.width))),Math.max(0,Math.min(this.h-1,Math.floor((r.bottom-clientY)*this.h/r.height))),1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return this.idKeys[px[0]-1]||null}
zoom(k){this.goal.height=Math.max(1.1,Math.min(10,this.goal.height*k))}
focus(id){const p=anchors[id];if(!p)return;this.goal.center=p.slice();this.goal.height=['skin','spine','arteries','veins','nerves','lymphvessels'].includes(id)?6.8:['legs','arms','backmuscles','thighmuscles','calves','ribs'].includes(id)?3.8:2.3;this.goal.pitch=0}
reset(){this.goal={yaw:0,pitch:0,height:8.32,center:[0,3.84,0]};this.spin=false}
}

// Software renderer: the same genuine 3D mesh geometry, projected and depth-tested
// in a Canvas 2D pixel buffer for browsers that do not expose WebGL.
class SoftwareAnatomyEngine {
constructor(canvas){
 this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:true});if(!this.ctx)throw Error('Canvas unavailable');
 this.yaw=0;this.pitch=0;this.center=[0,3.84,0];this.height=8.32;this.goal={yaw:0,pitch:0,height:8.32,center:[0,3.84,0]};
 this.mode='all';this.selected=null;this.opacity=.25;this.animation=true;this.spin=false;this.matrix=null;this.width=0;this.h=0;
 this.idKeys=organs.map(o=>o.id);this.buffers=[...batches.values()].map(b=>{const data=new Float32Array(b.verts);delete b.verts;return {...b,data,idNum:this.idKeys.indexOf(b.id)+1}});
 this.lastRender=0;this.time=0;this.signature='';this.frame=this.frame.bind(this);requestAnimationFrame(this.frame)
}
resize(){
 const r=this.canvas.getBoundingClientRect(),dpr=Math.min(1,650/Math.max(r.width,r.height,1)),w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
 if(w===this.width&&h===this.h)return false;
 this.width=w;this.h=h;this.canvas.width=w;this.canvas.height=h;this.image=this.ctx.createImageData(w,h);this.depth=new Float32Array(w*h);this.pickIds=new Uint8Array(w*h);this.pickDepth=new Float32Array(w*h);return true
}
draw(time){
 const W=this.width,H=this.h,c=this.center,dir=[Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch),Math.cos(this.yaw)*Math.cos(this.pitch)];
 let eye=V.add(c,V.mul(dir,12));const m=this.matrix=matMul(ortho(this.height*W/H,this.height),lookAt(eye,c));
 const pixels=this.image.data,zbuf=this.depth,idbuf=this.pickIds,pickZ=this.pickDepth;
 pixels.fill(0);zbuf.fill(Infinity);pickZ.fill(Infinity);idbuf.fill(0);
 let opaque=[],ghost=[];
 for(const b of this.buffers){let alpha=this.getAlpha(b);if(alpha>.005)(alpha>=.98?opaque:ghost).push([b,alpha])}
 ghost.sort((a,b)=>V.len(V.sub(anchors[b[0].id]||c,eye))-V.len(V.sub(anchors[a[0].id]||c,eye)));
 const hw=W*.5,hh=H*.5,L=[-.36,.57,.74],F=[.52,.37,-.77];
 const px=new Float32Array(3),py=new Float32Array(3),pz=new Float32Array(3);
 const raster=([b,alpha],isOpaque)=>{
   const a=b.data,org=anchors[b.id]||[0,0,0],select=b.id===this.selected,canPick=alpha>=.5&&(b.id!=='skin'||this.mode==='skin');
   let scale=1;if(this.animation&&b.animation==='heart')scale=1+.025*(Math.sin(time*7)+.4*Math.sin(time*14));if(this.animation&&b.animation==='lungs')scale=1+.027*Math.sin(time*2.1);
   const x0=org[0]*(1-scale),y0=org[1]*(1-scale),z0=org[2]*(1-scale);
   for(let i=0;i<a.length;i+=18){
     let nx=(a[i+3]+a[i+9]+a[i+15])/3,ny=(a[i+4]+a[i+10]+a[i+16])/3,nz=(a[i+5]+a[i+11]+a[i+17])/3;
     const face=nx*dir[0]+ny*dir[1]+nz*dir[2];if(face < -.04)continue;
     for(let j=0;j<3;j++){let k=i+j*6,x=a[k]*scale+x0,y=a[k+1]*scale+y0,z=a[k+2]*scale+z0;
       px[j]=(m[0]*x+m[4]*y+m[8]*z+m[12]+1)*hw;py[j]=(1-m[1]*x-m[5]*y-m[9]*z-m[13])*hh;pz[j]=m[2]*x+m[6]*y+m[10]*z+m[14]}
     const ax=px[0],ay=py[0],bx=px[1],by=py[1],cx=px[2],cy=py[2];
     let minX=Math.max(0,Math.floor(Math.min(ax,bx,cx))),maxX=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx))),minY=Math.max(0,Math.floor(Math.min(ay,by,cy))),maxY=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)));if(minX>maxX||minY>maxY)continue;
     const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(det)<.0001)continue;
     let norm=Math.hypot(nx,ny,nz)||1;nx/=norm;ny/=norm;nz/=norm;
     const diffuse=Math.max(0,nx*L[0]+ny*L[1]+nz*L[2]),fill=Math.max(0,nx*F[0]+ny*F[1]+nz*F[2]),rim=Math.pow(1-Math.max(0,Math.min(1,face)),2.6);
     const sh=.49+.63*diffuse+.16*fill,boost=select?.09:0,spec=Math.pow(Math.max(0,(nx*(L[0]+dir[0])+ny*(L[1]+dir[1])+nz*(L[2]+dir[2]))/Math.hypot(L[0]+dir[0],L[1]+dir[1],L[2]+dir[2])),25)*.13;
     const red=Math.min(255,(b.color[0]*sh+spec+rim*.03+boost*.4)*255),green=Math.min(255,(b.color[1]*sh+spec+rim*.07+boost)*255),blue=Math.min(255,(b.color[2]*sh+spec+rim*.08+boost)*255);
     const ux=(by-cy)/det,uy=(cx-bx)/det,vx=(cy-ay)/det,vy=(ax-cx)/det;
     for(let y=minY;y<=maxY;y++){let u=ux*(minX+.5-cx)+uy*(y+.5-cy),v=vx*(minX+.5-cx)+vy*(y+.5-cy);let off=y*W+minX;for(let x=minX;x<=maxX;x++,off++,u+=ux,v+=vx){let w=1-u-v;if(u<-.00001||v<-.00001||w<-.00001)continue;let z=pz[0]*u+pz[1]*v+pz[2]*w;if(z>=zbuf[off])continue;let k=off*4;
         if(isOpaque){zbuf[off]=z;pixels[k]=red;pixels[k+1]=green;pixels[k+2]=blue;pixels[k+3]=255}
         else{let old=pixels[k+3]/255,oa=alpha+old*(1-alpha),r=old*(1-alpha);pixels[k]=(red*alpha+pixels[k]*r)/oa;pixels[k+1]=(green*alpha+pixels[k+1]*r)/oa;pixels[k+2]=(blue*alpha+pixels[k+2]*r)/oa;pixels[k+3]=oa*255}
         if(canPick&&z<pickZ[off]){pickZ[off]=z;idbuf[off]=b.idNum}
     }}
   }
 };
 opaque.forEach(x=>raster(x,true));ghost.forEach(x=>raster(x,false));this.ctx.putImageData(this.image,0,0);
}
frame(t){
 const resized=this.resize();if(this.spin)this.goal.yaw+=.013;
 const k=.25;this.yaw+=(this.goal.yaw-this.yaw)*k;this.pitch+=(this.goal.pitch-this.pitch)*k;this.height+=(this.goal.height-this.height)*k;this.center=V.mix(this.center,this.goal.center,k);
 const anim=this.animation&&['all','cardio','respiratory'].includes(this.mode);
 const sig=[this.yaw.toFixed(3),this.pitch.toFixed(3),this.height.toFixed(3),...this.center.map(v=>v.toFixed(3)),this.mode,this.selected,this.isolated,this.opacity,anim].join('|');
 if(resized||((sig!==this.signature||anim)&&t-this.lastRender>72)){this.time=t/1000;this.draw(this.time);this.signature=sig;this.lastRender=t;if(this.onFrame)this.onFrame()}
 requestAnimationFrame(this.frame);
}
pick(clientX,clientY){const r=this.canvas.getBoundingClientRect(),x=Math.max(0,Math.min(this.width-1,Math.floor((clientX-r.left)*this.width/r.width))),y=Math.max(0,Math.min(this.h-1,Math.floor((clientY-r.top)*this.h/r.height)));return this.idKeys[this.pickIds[y*this.width+x]-1]||null}
}
for(const key of ['getAlpha','screen','zoom','focus','reset'])SoftwareAnatomyEngine.prototype[key]=AnatomyEngine.prototype[key];
