// EFEITOS DE AREIA: pegadas dos jogadores (somem devagar), marca da bola quando cai, poeirinha de areia
// (bola caindo e jogador aterrissando de um pulo) e grãos que brilham no sol.
// Tudo leve: as marcas são duas malhas instanciadas (um desenho só, repetido) e a poeira são poucos sprites.
// (parte 25 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

const FX={};
{
  // ---- grãos que brilham: um mapa de aspereza com pontinhos lisos (pegam reflexo do sol, como areia de verdade) ----
  const rg=tex(512,512,(q,w,h)=>{q.fillStyle='#ffffff';q.fillRect(0,0,w,h);
    for(let i=0;i<9000;i++){const v=25+Math.random()*60|0;q.fillStyle=`rgb(${v},${v},${v})`;q.fillRect(Math.random()*w,Math.random()*h,1,1)}});
  rg.wrapS=rg.wrapT=THREE.RepeatWrapping;rg.repeat.copy(sand.material.map.repeat);rg.anisotropy=4;
  sand.material.roughnessMap=rg;sand.material.needsUpdate=true;

  // ---- desenhos das marcas (fundo branco = não muda a areia; cinza = escurece: mistura por multiplicação) ----
  const pe=tex(64,128,(q,w,h)=>{q.fillStyle='#fff';q.fillRect(0,0,w,h);const g=q.createRadialGradient(w/2,h*.62,4,w/2,h*.62,w*.45);
    g.addColorStop(0,'#94836c');g.addColorStop(1,'#ffffff');q.fillStyle=g;q.beginPath();q.ellipse(w/2,h*.62,w*.3,h*.34,0,0,7);q.fill(); // sola
    q.fillStyle='#a6957e';for(let i=0;i<5;i++){q.beginPath();q.ellipse(w*.28+i*w*.11,h*.2+Math.abs(i-1.5)*3,4.5-i*.4,5.5-i*.5,0,0,7);q.fill()} // dedos
    q.strokeStyle='rgba(255,255,255,.8)';q.lineWidth=2;q.beginPath();q.ellipse(w/2,h*.62,w*.33,h*.37,0,0,7);q.stroke()}); // borda empurrada (mais clara)
  const cr=tex(128,128,(q,w,h)=>{q.fillStyle='#fff';q.fillRect(0,0,w,h);const g=q.createRadialGradient(w/2,h/2,4,w/2,h/2,w*.42);
    g.addColorStop(0,'#a3927b');g.addColorStop(.7,'#bfae97');g.addColorStop(.9,'#fffaf0');g.addColorStop(1,'#ffffff');q.fillStyle=g;q.fillRect(0,0,w,h)});
  const marcas=(map,n,w,d)=>{const g=new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2),fa=new THREE.InstancedBufferAttribute(new Float32Array(n),1);g.setAttribute('fade',fa);
    const mat=new THREE.ShaderMaterial({uniforms:{map:{value:map}},transparent:true,depthWrite:false,blending:THREE.MultiplyBlending,premultipliedAlpha:true,
      vertexShader:'attribute float fade;varying float vF;varying vec2 vU;void main(){vU=uv;vF=fade;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader:'uniform sampler2D map;varying float vF;varying vec2 vU;void main(){vec3 t=texture2D(map,vU).rgb;gl_FragColor=vec4(mix(vec3(1.),t,vF),1.);}'});
    mat.userData.linear=true;const m=new THREE.InstancedMesh(g,mat,n),z=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<n;i++)m.setMatrixAt(i,z);
    m.frustumCulled=false;m.renderOrder=1;scene.add(m);return{m,fa,n,k:0,t:new Float32Array(n).fill(-1),vida:0}};
  FX.pes=marcas(pe,260,.16,.32);FX.pes.vida=14;
  FX.bola=marcas(cr,24,.55,.55);FX.bola.vida=16;

  // ---- poeira: sprites cor de areia que sobem, abrem e somem ----
  const pt=tex(64,64,(q,w,h)=>{const g=q.createRadialGradient(w/2,h/2,2,w/2,h/2,w/2);g.addColorStop(0,'rgba(226,200,150,.9)');g.addColorStop(1,'rgba(226,200,150,0)');q.fillStyle=g;q.fillRect(0,0,w,h)});
  FX.po=[];for(let i=0;i<70;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:pt,transparent:true,depthWrite:false,opacity:0}));s.visible=false;scene.add(s);FX.po.push({s,v:new THREE.Vector3(),t:0,d:1,s0:.2})}
  FX.poK=0;
}
const _fm=new THREE.Matrix4(),_fq=new THREE.Quaternion(),_fe=new THREE.Euler(),_fv=new THREE.Vector3(),_fs=new THREE.Vector3(1,1,1),_fc=new THREE.Color();
// deixa uma marca no chão (pegada ou marca da bola)
function marcaAreia(M,x,z,ang,esc=1){const i=M.k;M.k=(M.k+1)%M.n;M.t[i]=0;
  _fm.compose(_fv.set(x,.014+i*1e-5,z),_fq.setFromEuler(_fe.set(0,ang,0)),_fs.set(esc,1,esc));M.m.setMatrixAt(i,_fm);M.fa.setX(i,1);M.m.instanceMatrix.needsUpdate=true;M.fa.needsUpdate=true}
// poeirinha: n grãos saindo de (x,y,z) com força f
function poeiraAreia(x,y,z,n,f){for(let k=0;k<n;k++){const p=FX.po[FX.poK];FX.poK=(FX.poK+1)%FX.po.length;
  const a=Math.random()*6.28,r=f*(.6+Math.random()*.8);p.v.set(Math.cos(a)*r,f*(1+Math.random()*1.2),Math.sin(a)*r);
  p.s.position.set(x+Math.cos(a)*.08,y+.05,z+Math.sin(a)*.08);p.t=0;p.d=.6+Math.random()*.5;p.s0=.22+Math.random()*.25*f;p.s.visible=true}}
// a cada quadro: pegadas de quem anda, marca e poeira da bola caindo, poeira de quem aterrissa, e tudo vai sumindo
function areiaFx(dt){
  if(!FX.pes)return;
  const jogo=S.state==='play'||S.state==='serve'||S.state==='point';
  if(jogo)for(const pl of ALL){const r=pl.rig;if(!r||!r.root.visible)continue;const bn=r.root.userData.bones;if(!bn)continue;
    const ul=pl._ul||(pl._ul={});
    for(const lado of['left','right']){const b=bn[lado+'toebase']||bn[lado+'foot'];if(!b)continue;b.getWorldPosition(_fv);
      const u=ul[lado];
      if(_fv.y<.13){if(!u||Math.hypot(_fv.x-u.x,_fv.z-u.z)>.55){if(u&&Math.hypot(_fv.x-u.x,_fv.z-u.z)<2.2&&u.p!==S.state+'x')marcaAreia(FX.pes,_fv.x,_fv.z,r.root.rotation.y+Math.PI+(lado==='left'?.12:-.12));ul[lado]={x:_fv.x,z:_fv.z}}}}
    // aterrissou de um pulo: poeira nos pés
    const y=r.root.position.y,y0=pl._y0||0;if(y0>.18&&y<.04)poeiraAreia(pl.x,0,pl.z,pl.anim==='shark'?14:7,pl.anim==='shark'?1.4:.9);pl._y0=y}
  // bola caiu na areia: marca e poeira
  {const desce=(FX.bvy||0)<-2.5;
   if(desce&&B.y<=R+.05&&!FX.bnoChao&&!B.hold){marcaAreia(FX.bola,B.x,B.z,Math.random()*6.28,.8+Math.min(.6,-FX.bvy/30));poeiraAreia(B.x,0,B.z,12,Math.min(1.8,-FX.bvy/7));FX.bnoChao=true}
   if(B.y>R+.2)FX.bnoChao=false;FX.bvy=B.vy}
  // marcas somem devagar (voltam a ser areia)
  for(const M of[FX.pes,FX.bola]){let mudou=false;for(let i=0;i<M.n;i++){if(M.t[i]<0)continue;M.t[i]+=dt;const f=Math.min(1,M.t[i]/M.vida),c=f*f;
      if(f>=1){M.t[i]=-1;M.m.setMatrixAt(i,_fm.makeScale(0,0,0));M.m.instanceMatrix.needsUpdate=true}
      M.fa.setX(i,1-c);mudou=true}
    if(mudou)M.fa.needsUpdate=true}
  for(const p of FX.po){if(!p.s.visible)continue;p.t+=dt;const f=p.t/p.d;if(f>=1){p.s.visible=false;continue}
    p.v.y-=3*dt;p.v.multiplyScalar(1-2.2*dt);p.s.position.addScaledVector(p.v,dt);if(p.s.position.y<.02)p.s.position.y=.02;
    const e=p.s0*(1+f*2.2);p.s.scale.set(e,e,e);p.s.material.opacity=.8*(1-f)*(f<.15?f/.15:1)}
}
// troca de partida / volta ao menu: apaga as marcas antigas
function limpaAreia(){if(!FX.pes)return;for(const M of[FX.pes,FX.bola]){M.t.fill(-1);for(let i=0;i<M.n;i++)M.m.setMatrixAt(i,_fm.makeScale(0,0,0));M.m.instanceMatrix.needsUpdate=true}
  for(const p of FX.po)p.s.visible=false;for(const pl of ALL)pl._ul=null}
