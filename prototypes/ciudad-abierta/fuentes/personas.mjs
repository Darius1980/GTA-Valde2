// Convierte los avatares y animaciones de Microsoft Rocketbox (MIT) al formato del juego
// Uso: npm i three@0.186.1 meshoptimizer sharp; node personas.mjs carpeta_del_juego clips|prota|0|1
import {fbx,THREE,R} from './personas_lee.mjs';import fs from 'fs';import path from 'path';import sharp from 'sharp';
import {MeshoptSimplifier} from 'meshoptimizer';await MeshoptSimplifier.ready;
const SAL=process.argv[2], SOLO=process.argv[3];
const B=(s)=>'Bip01_'+s, LADO=s=>['Clavicle','UpperArm','Forearm','Hand'].map(k=>s+'_'+k), PIE=s=>['Thigh','Calf','Foot','Toe0'].map(k=>s+'_'+k);
const CUERPO=['Pelvis','Spine','Spine1','Spine2','Neck','Head',...LADO('L'),...LADO('R'),...PIE('L'),...PIE('R')];
const DEDOS=['L','R'].flatMap(s=>[0,1,2,3,4].flatMap(d=>['','1','2'].map(f=>s+'_Finger'+d+f)));
const TODOS=[...CUERPO,...DEDOS];
const padre=n=>n==='Pelvis'?null:/Spine$/.test(n)?'Pelvis':n==='Spine1'?'Spine':n==='Spine2'?'Spine1':n==='Neck'?'Spine2':n==='Head'||/Clavicle/.test(n)?'Neck':/Thigh/.test(n)?'Spine':/UpperArm/.test(n)?n[0]+'_Clavicle':/Forearm/.test(n)?n[0]+'_UpperArm':/Hand/.test(n)?n[0]+'_Forearm':/Calf/.test(n)?n[0]+'_Thigh':/Foot/.test(n)?n[0]+'_Calf':/Toe/.test(n)?n[0]+'_Foot':/Finger\d$/.test(n)?n[0]+'_Hand':n.length===10?n.slice(0,9):n.slice(0,9)+'1';
const b64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64'), r4=x=>+x.toFixed(4);
const mundo=(o,n)=>{const b=o.getObjectByName(B(n)),p=new THREE.Vector3(),q=new THREE.Quaternion();b.matrixWorld.decompose(p,q,new THREE.Vector3());return{p:p.multiplyScalar(.01),q}};
const local=(o,n)=>{const w=mundo(o,n),P=padre(n);return P?mundo(o,P).q.invert().multiply(w.q):w.q};
function clip(carp,n,fps,desde){const c=fbx(`Animations/all_animations_max_motextr_${carp}/${n}.max.fbx`),a=c.animations[0],mix=new THREE.AnimationMixer(c);const ac=mix.clipAction(a);ac.setLoop(THREE.LoopOnce);ac.clampWhenFinished=true;ac.play();
  const t=a.tracks.find(t=>t.name==='Bip01.position'),viaje=(t.values.at(-1)-t.values[2])/100,loco=carp==='xy';let dur=a.duration,ini=0;
  const pon=x=>{mix.setTime(Math.min(x,a.duration-1e-5));c.updateMatrixWorld(true)};
  if(loco){let bm=-9;for(let i=0;i<t.times.length-1;i++){pon(t.times[i]);const d=mundo(c,'L_Foot').p.z-mundo(c,'Pelvis').p.z;if(d>bm){bm=d;ini=t.times[i]}}}
  const N=Math.round(dur*fps),Q=new Int16Array(N*CUERPO.length*4),P=new Int16Array(N*3),ant=[];
  for(let f=0;f<N;f++){let x=ini+f/N*dur;if(x>=dur)x-=dur;pon(x);const p=mundo(c,'Pelvis').p;P.set([p.x,p.y,p.z-(loco?viaje*x/dur:0)].map(v=>Math.round(v*1e4)),f*3);
    CUERPO.forEach((n,i)=>{const q=local(c,n);if(ant[i]&&ant[i].dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);ant[i]=q;Q.set(q.toArray().map(v=>Math.round(v*32767)),(f*CUERPO.length+i)*4)})}
  if(loco){let m=0;for(let f=0;f<N;f++)m+=P[f*3+2]/N;for(let f=0;f<N;f++)P[f*3+2]-=m}
  return{n:N,dur:r4(dur),v:loco?r4(viaje/dur):0,p:b64(P),q:b64(Q)}}
const CL={m:{anda:['xy','m_walk_neutral',30],anda2:['xy','m_walk_neutral_02',30],rapido:['xy','m_walk_fast_01',30],paseo:['xy','m_walk_stroll_01',30],lento:['xy','m_walk_slow_01',30],trote:['xy','m_run_neutral',30],corre:['xy','m_run_fast_01',30],quieto:['static','m_idle_neutral_01',10],respira:['static','m_idle_breathe_01',10],mira:['static','m_idle_look_around_01',12],movil:['static','m_cell_phone_talk_01',10],habla:['static','m_gestic_talk_neutral_01',12],habla2:['static','m_gestic_talk_relaxed_01',12],escucha:['static','m_gestic_listen_neutral_01',10],sentado:['static','m_sit_chair_idle_neutral_01',8],saluda:['static','m_wave_01',15]},
 f:{anda:['xy','f_walk_neutral',30],anda2:['xy','f_walk_neutral_02',30],paseo:['xy','f_walk_stroll_01',30],lento:['xy','f_walk_slow_01',30],trote:['xy','f_run_neutral',30],quieto:['static','f_idle_neutral_01',10],respira:['static','f_idle_breathe_01',10],movil:['static','f_cell_phone_textmessage',10],habla:['static','f_gestic_talk_neutral_01',12],habla2:['static','f_gestic_talk_relaxed_01',12],escucha:['static','f_gestic_listen_neutral_01',10],sentado:['static','f_sit_chair_idle_neutral_01',8],saluda:['static','f_wave_01',15]}};
const DR={};function dedosRelajados(s){if(DR[s])return DR[s];const c=fbx(`Animations/all_animations_max_motextr_static/${s}_idle_neutral_01.max.fbx`),mix=new THREE.AnimationMixer(c);mix.clipAction(c.animations[0]).play();mix.setTime(1);c.updateMatrixWorld(true);return DR[s]=Object.fromEntries(DEDOS.map(n=>[n,local(c,n)]))}
async function avatar(ruta,conDedos){const n=path.basename(ruta),s=/Female/.test(n)?'f':'m',a=fbx(`Avatars/${ruta}/Export/${n}.fbx`);a.updateMatrixWorld(true);let M;a.traverse(o=>{if(o.isSkinnedMesh)M=o});const g=M.geometry,sk=M.skeleton;
  const set=conDedos?TODOS:CUERPO,W=Object.fromEntries(TODOS.map(k=>[k,mundo(a,k)])),rel=dedosRelajados(s);
  // dedos relajados: transformación de cada falange respecto a su postura original
  const ID=new THREE.Matrix4(),U=new THREE.Vector3(1,1,1),X={};if(!conDedos){const Wn={};for(const k of DEDOS){const P=padre(k),wp=Wn[P]||W[P],lp=W[k].p.clone().sub(W[P].p).applyQuaternion(W[P].q.clone().invert());Wn[k]={p:lp.applyQuaternion(wp.q).add(wp.p),q:wp.q.clone().multiply(rel[k])};X[k]=new THREE.Matrix4().compose(Wn[k].p,Wn[k].q,U).multiply(new THREE.Matrix4().compose(W[k].p,W[k].q,U).invert())}}
  const nom=sk.bones.map(b=>b.name.replace('Bip01_','')),a_=i=>{let b=sk.bones[i];while(b&&b.isBone){const k=b.name.replace('Bip01_','');if(set.includes(k))return set.indexOf(k);b=b.parent}return 0};const mapa=nom.map((_,i)=>a_(i));
  const pos=g.attributes.position,nor=g.attributes.normal,uv=g.attributes.uv,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,NM=new THREE.Matrix3().getNormalMatrix(M.matrixWorld);
  // atlas: cada material en su sitio
  const mats=[].concat(M.material).map(m=>m.name),sitio=m=>/body/.test(m)?0:/head/.test(m)?1:2,CAJA=conDedos?null:[[0,0,1,.625],[0,.625,.625,.375],[.625,.625,.375,.375]];
  const vert=new Map(),V=[],grupos=[[],[],[]];
  for(const gr of g.groups.length?g.groups:[{start:0,count:pos.count,materialIndex:0}]){const k=sitio(mats[gr.materialIndex]);for(let i=gr.start;i<gr.start+gr.count;i++){
    const p=new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(M.matrixWorld).multiplyScalar(.01),nn=new THREE.Vector3().fromBufferAttribute(nor,i).applyMatrix3(NM).normalize();
    const pesos={};let P=new THREE.Vector3(),Nn=new THREE.Vector3(),tot=0;for(let j=0;j<4;j++){const w=sw.getComponent(i,j);if(!w)continue;const b=si.getComponent(i,j);pesos[mapa[b]]=(pesos[mapa[b]]||0)+w;tot+=w;const mt=X[nom[b]]||ID;P.addScaledVector(p.clone().applyMatrix4(mt),w);Nn.addScaledVector(nn.clone().transformDirection(mt),w)}
    P.divideScalar(tot);Nn.normalize();let u=Math.min(1,Math.max(0,uv.getX(i))),v=1-Math.min(1,Math.max(0,uv.getY(i)));if(CAJA){const c=CAJA[k];u=c[0]+(.002+u*.996)*c[2];v=c[1]+(.002+v*.996)*c[3]}
    const ws=Object.entries(pesos).sort((a,b)=>b[1]-a[1]).slice(0,4),t=ws.reduce((a,b)=>a+b[1],0),r={p:P.toArray().map(x=>Math.round(x*15000)),n:Nn.toArray().map(x=>Math.round(x*127)),u:[Math.round(u*65535),Math.round(v*65535)],b:[0,0,0,0],w:[0,0,0,0]};let sum=0;ws.forEach(([b,w],j)=>{r.b[j]=+b;r.w[j]=Math.round(w/t*255);sum+=r.w[j]});r.w[0]+=255-sum;
    const key=JSON.stringify([r.p,r.n,r.u,k]);let id=vert.get(key);if(id==null){id=V.length;V.push(r);vert.set(key,id)}grupos[k].push(id)}}
  const nv=V.length,GR=grupos.map(x=>x.length),idx=new Uint16Array(grupos.flat());if(nv>65535)throw 1;
  const f32=new Float32Array(nv*3),at=new Float32Array(nv*5);V.forEach((v,i)=>{f32.set(v.p.map(x=>x/15000),i*3);at.set([...v.n.map(x=>x/127),v.u[0]/65535,v.u[1]/65535],i*5)});
  const lejos=conDedos?null:new Uint16Array(MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(idx),f32,3,at,5,[.3,.3,.3,1,1],null,Math.floor(idx.length*.28/3)*3,.05,[])[0]);
  const J=(k,C,n)=>{const o=new C(nv*n);V.forEach((v,i)=>o.set(v[k],i*n));return b64(o)};
  // texturas
  const dir=R+`Avatars/${ruta}/Textures/`,tga=async(f,w,h)=>{const b=fs.readFileSync(dir+f),W=b.readUInt16LE(12),H=b.readUInt16LE(14),c=b[16]/8,px=b.subarray(18+b[0]);if(b[2]!==2)throw new Error('tga '+b[2]+f);const o=Buffer.alloc(W*H*c);const arriba=b[17]&32;for(let y=0;y<H;y++){const q=arriba?y:H-1-y;for(let x=0;x<W;x++){const i=(y*W+x)*c,j=(q*W+x)*c;o[j]=px[i+2];o[j+1]=px[i+1];o[j+2]=px[i];if(c===4)o[j+3]=px[i+3]}}return sharp(o,{raw:{width:W,height:H,channels:c}}).resize(w,h,{fit:'fill'}).ensureAlpha()};
  const F=fs.readdirSync(dir),de=(m,t)=>F.find(f=>f===m+'_'+t+'.tga')||F.find(f=>f.endsWith(m.replace(/^[a-z]+\d+/,'')+'_'+t+'.tga')),T={};const url=async(s,q)=>'data:image/webp;base64,'+(await s.webp({quality:q,alphaQuality:90}).toBuffer()).toString('base64');
  if(conDedos){for(const m of mats){const k='chp'[sitio(m)];T[k]=await url(await tga(de(m,'color'),1024,1024),k==='p'?80:86);if(k!=='p')T[k+'n']=await url((await tga(de(m,'normal'),1024,1024)).removeAlpha(),82)}}
  else{const L=1024,cap=[];for(const m of mats){const c=CAJA[sitio(m)];cap.push({input:await(await tga(de(m,'color'),c[2]*L,c[3]*L)).png().toBuffer(),left:c[0]*L,top:c[1]*L})}T.a=await url(sharp({create:{width:L,height:L,channels:4,background:{r:60,g:50,b:45,alpha:mats.length>2?0:1}}}).composite(cap),80)}
  const huesos=set.map(k=>[...W[k].p.toArray(),...W[k].q.toArray()].map(r4));
  console.error(n,'v',nv,'tri',idx.length/3,'lejos',lejos&&lejos.length/3,'tex',Object.values(T).map(x=>x.length>>10)+'K',mats.join());
  return{id:n,s,nv,g:GR,p:J('p',Int16Array,3),n:J('n',Int8Array,3),u:J('u',Uint16Array,2),b:J('b',Uint8Array,4),w:J('w',Uint8Array,4),i:b64(idx),l:lejos?b64(lejos):undefined,huesos,dedos:conDedos?DEDOS.map(k=>rel[k].toArray().map(r4)):undefined,tex:T}}
const CAB=`// Generado por fuentes/personas.mjs; no editar a mano.\n// Modelos y movimientos: Microsoft Rocketbox Avatar Library, Copyright (c) 2020 Microsoft, licencia MIT (ver assets/LICENCIA-ROCKETBOX.md).\n`;
const PROTA='Adults/Male_Adult_07',G=[['Adults/Male_Adult_14','Adults/Female_Adult_09','Adults/Male_Adult_05','Adults/Female_Adult_05','Professions/Gardener_Male_01','Adults/Female_Adult_14','Adults/Male_Adult_02','Adults/Female_Adult_04'],['Adults/Male_Adult_03','Adults/Female_Adult_07','Professions/Construction_Male_02','Adults/Female_Adult_15','Adults/Male_Adult_13','Professions/Business_Female_04','Professions/Delivery_Male_01','Adults/Male_Adult_06']];
if(SOLO==='clips'){const C={};for(const s in CL){C[s]={};for(const k in CL[s])C[s][k]=clip(CL[s][k][0],CL[s][k][1],CL[s][k][2])}
  fs.writeFileSync(SAL+'/personas_movimientos.js',CAB+`window.PERSONAS = Object.assign(window.PERSONAS || { modelos: [] }, ${JSON.stringify({nombres:TODOS,padres:TODOS.map(k=>TODOS.indexOf(padre(k))),cuerpo:CUERPO.length,clips:C})});\n`)}
else if(SOLO==='prota')fs.writeFileSync(SAL+'/personas_protagonista.js',CAB+`PERSONAS.prota = ${JSON.stringify(await avatar(PROTA,true))};\n`);
else{const k=+SOLO,L=[];for(const r of G[k])L.push(await avatar(r,false));fs.writeFileSync(SAL+`/personas_gente${k+1}.js`,CAB+`PERSONAS.modelos.push(...${JSON.stringify(L)});\n`)}
