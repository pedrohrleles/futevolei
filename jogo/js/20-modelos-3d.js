// Modelos 3D: material do corpo, esqueleto, animações e carregamento
// (parte 20 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

function bodyMaterial(bind,map,morph,parte,normalMap){
  const u={uBind:{value:bind},uPele:{value:new THREE.Color()},uCamisa:{value:new THREE.Color()},uBermuda:{value:new THREE.Color()},
    tReg:{value:parte.reg},uRefCam:{value:parte.refCam},uRefBer:{value:parte.refBer},uPeleK:{value:new THREE.Vector3(...(parte.pele||[0,0,0]))},uRefPel:{value:parte.refPel||1},uOmbro:{value:parte.ombro||0},
    tEsc:{value:ESC_T},uEscOn:{value:0},tLogo:{value:ESC_T},uLogoOn:{value:0},uEscR:{value:parte.escR??.2},uEscI:{value:new THREE.Vector2()},uEscC:{value:new THREE.Vector3(...(parte.esc||[.08,1.31,.06]))},uEscS:{value:parte.escS||.1}};
  const mat=new THREE.MeshStandardMaterial({color:0xffffff,map,normalMap:normalMap||null,normalScale:new THREE.Vector2(.55,.55),skinning:true,morphTargets:morph,roughness:.8,metalness:0,envMapIntensity:.8});
  mat.userData.u=u;
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,u);
    sh.vertexShader='uniform mat4 uBind;varying vec3 vB;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n  vB=(uBind*vec4(position,1.)).xyz;');
    sh.fragmentShader='uniform vec3 uPele,uCamisa,uBermuda,uEscC,uPeleK;uniform float uRefCam,uRefBer,uEscOn,uEscS,uRefPel,uOmbro;uniform vec2 uEscI;uniform sampler2D tReg,tEsc,tLogo;uniform float uLogoOn,uEscR;varying vec3 vB;\n'+
      'float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}\n'+
      sh.fragmentShader.replace('#include <map_fragment>','').replace('vec4 diffuseColor = vec4( diffuse, opacity );',`vec4 diffuseColor = vec4( diffuse, opacity );
  vec3 tx=pow(texture2D(map,vUv).rgb,vec3(2.2));vec3 rg=texture2D(tReg,vUv).rgb; // textura em sRGB -> linear
  // personagem pronto: pele, rosto e cabelo ficam como vieram; só a regata (vermelho na máscara) e a bermuda (verde) mudam de cor,
  // mantendo dobras e sombras do tecido. A posição de repouso limita cada peça à sua altura (nada de pintar olho ou dente).
  float yb=vB.y;
  float rCam=smoothstep(.15,.55,rg.r)*smoothstep(.9,.95,yb)*(1.-smoothstep(1.56,1.6,yb)); // borda firme: nada de meio-termo deixando o branco original aparecer
  float rBer=smoothstep(.15,.55,rg.g)*smoothstep(.5,.55,yb)*(1.-smoothstep(1.02,1.06,yb));
  // personagem 2: a regata termina no ombro. Na altura dos ombros, o que passa da cava (para o lado do braço) é pele,
  // inclusive o tecido branco da roupa original do modelo que sobrou ali
  float rSk=smoothstep(.15,.55,rg.b);
  if(uOmbro>.5){float lim=mix(.155,.118,smoothstep(1.36,1.44,yb)); // cava (mais embaixo) e alça (em cima do ombro)
    float fora=smoothstep(1.17,1.22,yb)*smoothstep(lim-.01,lim+.01,abs(vB.x));
    vec3 t0=texture2D(map,vUv).rgb;float sat=(max(t0.r,max(t0.g,t0.b))-min(t0.r,min(t0.g,t0.b)))/(max(t0.r,max(t0.g,t0.b))+.001);
    float tecido=(1.-smoothstep(.14,.22,sat))*smoothstep(.4,.55,max(t0.r,max(t0.g,t0.b))); // branco/cinza (tecido), não pele
    rSk=max(rSk,fora*max(rCam,tecido*smoothstep(.1,.13,abs(vB.x))));rCam*=1.-fora;}
  float rPele=clamp(1.-rCam-rBer,0.,1.);
  float L=lum(tx);
  vec3 col=tx;
  col=mix(col,uCamisa*clamp(L/uRefCam,0.,1.25),rCam);
  col=mix(col,uBermuda*clamp(L/uRefBer,0.,2.5),rBer);
  // azul na máscara: pedaço de tecido da roupa original do modelo onde não tem roupa no jogo (ombro da personagem 2): vira pele
  col=mix(col,uPeleK*clamp(L/uRefPel,.55,1.15),rSk);
  // escudo da seleção no peito esquerdo: projetado de frente na pose de repouso, só onde é camisa, com as dobras do tecido
  // (ou a logo do clube do jogador, uma imagem própria: tLogo)
  if(uEscOn>.5||uLogoOn>.5){vec2 q=vec2(vB.x-uEscC.x,vB.y-uEscC.y);q=vec2(cos(uEscR)*q.x-sin(uEscR)*q.y,sin(uEscR)*q.x+cos(uEscR)*q.y); // (girado: no corpo em pé o peito inclina)
    vec2 d=vec2(.5+q.x/uEscS,.5+q.y/(uEscS*1.15));
    if(vB.z>uEscC.z&&d.x>0.&&d.x<1.&&d.y>0.&&d.y<1.){vec4 e=uLogoOn>.5?texture2D(tLogo,d):texture2D(tEsc,vec2((uEscI.x+d.x)/8.,1.-(uEscI.y+1.-d.y)/4.));
      col=mix(col,pow(e.rgb,vec3(2.2))*clamp(L/uRefCam,.55,1.1),e.a*smoothstep(.3,.7,rCam));}}
  diffuseColor.rgb=col;`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n  roughnessFactor=mix(.92,.72,rPele);');
  };
  mat.customProgramCacheKey=()=>'corpo-jogador-p-esc9';
  return mat;
}
// corridas tocadas em ciclo (frente, trás, lados): as animações não fecham o passo (o último quadro não emenda no primeiro),
// e a volta ao começo dava um "tranco". Aqui a diferença que sobra no fim é distribuída aos poucos ao longo do passo inteiro
// e um quadro final igual ao primeiro fecha o ciclo. Feito uma vez por modelo (guardado no próprio clipe).
const CICLO=new Set(['run','back','left','right']);
function fechaCiclo(c){
  if(c.userData&&c.userData.fechado)return c.userData.fechado;
  const out=c.clone();let T=0;
  for(const tr of out.tracks){const n=tr.times.length;if(n>=3)T=Math.max(T,tr.times[n-1]+(tr.times[n-1]-tr.times[n-2]))}
  if(!T)return c;
  const q=(v,i)=>new THREE.Quaternion(v[i*4],v[i*4+1],v[i*4+2],v[i*4+3]);
  for(const tr of out.tracks){
    const n=tr.times.length,k=tr.getValueSize(),v=tr.values;if(n<3||(k!==3&&k!==4))continue;
    const tt=new Float32Array(n+1),vv=new Float32Array((n+1)*k);tt.set(tr.times);tt[n]=T;
    if(k===4){
      const a=q(v,n-2),b=q(v,n-1),p=b.clone().multiply(a.clone().invert().multiply(b)),q0=q(v,0);
      if(p.dot(q0)<0)p.set(-p.x,-p.y,-p.z,-p.w);
      const r=q0.clone().multiply(p.clone().invert()),I=new THREE.Quaternion(),c2=new THREE.Quaternion(),x=new THREE.Quaternion();
      let ant=null;
      for(let i=0;i<=n;i++){
        if(i===n)x.copy(q0);else{c2.copy(I).slerp(r,tr.times[i]/T);x.copy(c2).multiply(q(v,i))}
        if(ant&&ant.dot(x)<0)x.set(-x.x,-x.y,-x.z,-x.w);ant=x.clone();
        vv[i*4]=x.x;vv[i*4+1]=x.y;vv[i*4+2]=x.z;vv[i*4+3]=x.w}
    }else{
      for(let j=0;j<3;j++){const p=2*v[(n-1)*3+j]-v[(n-2)*3+j],r=v[j]-p;
        for(let i=0;i<n;i++)vv[i*3+j]=v[i*3+j]+r*tr.times[i]/T;vv[n*3+j]=v[j]}
    }
    tr.times=tt;tr.values=vv;
  }
  out.duration=T;c.userData=c.userData||{};c.userData.fechado=out;return out;
}
function makeRig(gltf,p,look,pers=0){
  if(p.rig){scene.remove(p.rig.root);p.rig=null} // troca de personagem: tira o boneco antigo
  const root=THREE.SkeletonUtils.clone(gltf.scene),allMats=[],skinned=[];
  root.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=true;o.frustumCulled=false;if(o.isSkinnedMesh)skinned.push(o);
    // pose de repouso (o boneco ainda está na origem): base das regiões e do rosto
    const m0=Array.isArray(o.material)?o.material[0]:o.material;
    const c=bodyMaterial(o.matrixWorld.clone(),m0&&m0.map,!!o.morphTargetInfluences,PARTES[PERS[pers].parte],m0&&m0.normalMap);allMats.push(c);
    o.material=Array.isArray(o.material)?o.material.map(()=>c):c;
  });
  // ponto de encaixe dos penteados, preso ao osso da cabeça (calculado na pose de repouso)
  boneMap(root);root.updateMatrixWorld(true);
  const hb=root.userData.bones.head,anchor=new THREE.Object3D(),q=new THREE.Quaternion(),sc=new THREE.Vector3();
  hb.add(anchor);anchor.position.copy(hb.worldToLocal(HEADC.clone()));hb.getWorldQuaternion(q);anchor.quaternion.copy(q.invert());
  hb.getWorldScale(sc);anchor.scale.set(1/sc.x,1/sc.y,1/sc.z);
  scene.add(root);
  const mixer=new THREE.AnimationMixer(root),acts={},clip=n=>gltf.animations.find(a=>a.name===n||a.name.startsWith(n));
  for(const n of['idle','atento','run','back','left','right']){const c0=clip(n),c=c0&&CICLO.has(n)?fechaCiclo(c0):c0;if(c){acts[n]=mixer.clipAction(c);acts[n].play();acts[n].setEffectiveWeight(n==='idle'?1:0)}}
  for(const [k,[n,a,b]] of Object.entries(CLIPS)){const c=clip(n);if(c){const sc=a==null?c:THREE.AnimationUtils.subclip(c,k,a,b,30);const ac=mixer.clipAction(sc);ac.setLoop(THREE.LoopOnce);ac.clampWhenFinished=true;acts[k]=ac}}
  p.m.g.visible=false;
  p.off=(MODELOS[pers]||{}).off;p.pers=pers;
  p.rig={root,mixer,acts,loco:'idle',one:null,oneT:0,seen:p.actN||0,mats:allMats,skinned,anchor,hairMat:new THREE.MeshStandardMaterial({roughness:.85,metalness:0})};
  applyLook(p,look);
}
// mede, num boneco invisível, onde fica a parte do corpo no quadro do contato de cada jogada
function measure(gltf,out=OFF){
  const root=THREE.SkeletonUtils.clone(gltf.scene),mixer=new THREE.AnimationMixer(root);boneMap(root);
  for(const [an,c] of Object.entries(CONTACT)){
    const [n,a,b]=CLIPS[an],cl0=gltf.animations.find(x=>x.name===n||x.name.startsWith(n));if(!cl0)continue;
    const cl=a==null?cl0:THREE.AnimationUtils.subclip(cl0,an+'_m',a,b,30);
    mixer.stopAllAction();mixer.clipAction(cl).play();mixer.setTime(c.f/30);root.updateMatrixWorld(true);
    const v=partLocal(root,c.part);out[an]={x:v.x,y:v.y,z:v.z};
  }
}
function rigAnimate(p,dt,jump){
  const r=p.rig,face=p.team==='p'?-1:1; // direção para onde o boneco olha (eixo z)
  r.root.position.set(p.x,jump,p.z);r.root.rotation.y=(p.team==='p'?Math.PI:0)+(p===P&&vitrine()?Math.PI+editSpin:0);
  // jogada nova: toca o trecho dela por cima da corrida
  if((p.actN||0)!==r.seen){
    r.seen=p.actN||0;const a=r.acts[p.anim];
    // só os trechos de jogada entram por cima; "idle" e afins (jogada cancelada) apenas soltam a atual, devagar
    if(a&&CLIPS[p.anim]){const ts=((CONTACT[p.anim]||{}).ts||1)*(p.animSpeed||1);if(r.one&&r.one!==a)r.one.fadeOut(.18);a.reset().setEffectiveTimeScale(ts).setEffectiveWeight(1).fadeIn(r.one?.18:.14).play();r.one=a;r.oneT=a.getClip().duration/ts-.4}
    else if(r.one){r.one.fadeOut(.3);r.one=null}
  }
  if(r.one){const ts=((CONTACT[p.anim]||{}).ts||1)*(p.animSpeed||1);r.one.setEffectiveTimeScale(p.animHold?ts*.1:ts)} // esperando a bola no contato: câmera bem lenta (não congela)
  // volta para a corrida/parado sem pressa, quando faltar ~0,4 s da jogada NA VELOCIDADE ATUAL. (Antes a hora de acabar
  // era calculada no início: uma jogada que começava acelerada — chapa às pressas — "já tinha acabado" logo após o toque)
  if(r.one&&!p.animHold&&!p.swing){const ts=Math.max(.3,r.one.getEffectiveTimeScale()),D=r.one.getClip().duration;if(r.one.time>=D-Math.min(.25*ts,D*.3)){r.one.fadeOut(.45);r.one=null}} // (nunca antes do toque; a jogada aparece quase inteira)
  // corrida: escolhe frente, trás ou lado conforme a velocidade em relação ao corpo
  // corrida em "espaço de mistura": frente, trás e lados somam conforme a direção (diagonal = mistura), e o parado some aos poucos com a velocidade
  const sp=Math.hypot(p.vx,p.vz),fwd=p.vz*face,side=-p.vx*face;
  const mv=clamp((sp-.15)/1.4,0,1),ax=Math.abs(fwd)+Math.abs(side)||1;
  const at=S.state==='play'&&r.acts.atento?1:0; // bola em jogo: posição de atenção; saque/menu: o parado solto de antes
  const tw={idle:(1-mv)*(1-at),atento:(1-mv)*at,run:mv*Math.max(0,fwd)/ax,back:mv*Math.max(0,-fwd)/ax,right:mv*Math.max(0,side)/ax,left:mv*Math.max(0,-side)/ax};
  // todas as corridas andam na mesma fase do passo, então misturar não embaralha os pés
  r.ph=((r.ph||0)+dt*clamp(sp/3.4,.75,1.8))%1;
  for(const n of['idle','atento','run','back','left','right']){
    const a=r.acts[n];if(!a)continue;
    const w=tw[n]*(r.one?0:1),cur=a.getEffectiveWeight();
    a.setEffectiveWeight(cur+(w-cur)*Math.min(1,dt*(r.one?12:5)));
    if(n!=='idle'&&n!=='atento'){a.setEffectiveTimeScale(0);a.time=r.ph*a.getClip().duration}
  }
  // inclinação do corpo: para frente ao acelerar e correr, para o lado nas trocas de direção
  const lvx=fwd,lvz=side,pa=r.pv||[lvx,lvz];r.pv=[lvx,lvz];
  const acF=(lvx-pa[0])/Math.max(dt,1e-3),acS=(lvz-pa[1])/Math.max(dt,1e-3),k=r.one?.4:1;
  const tP=clamp((lvx*.022+acF*.006)*k,-.14,.16),tR=clamp((lvz*.02+acS*.005)*k,-.13,.13);
  r.lp=(r.lp||0)+(tP-(r.lp||0))*Math.min(1,dt*7);r.lr=(r.lr||0)+(tR-(r.lr||0))*Math.min(1,dt*7);
  r.root.rotation.order='YXZ';r.root.rotation.x=r.lp;r.root.rotation.z=r.lr;
  r.mixer.update(dt);
  posePeito(r);poseFundo(r);
  // de olho na bola: com a bola em jogo e sem jogada em andamento, pescoço e cabeça viram para ela
  {const on=S.state==='play'&&!r.one?1:0;r.lk=(r.lk||0)+(on-(r.lk||0))*Math.min(1,dt*5);
   if(r.lk>.01){r.root.updateMatrixWorld(true);const lb=r.root.worldToLocal(new THREE.Vector3(B.x,B.y,B.z));
     const yaw=clamp(Math.atan2(lb.x,lb.z),-1.1,1.1),pit=clamp(-Math.atan2(lb.y-1.6,Math.hypot(lb.x,lb.z)),-.5,.35);
     r.ly=(r.ly||0)+(yaw-(r.ly||0))*Math.min(1,dt*6);r.lpt=(r.lpt||0)+(pit-(r.lpt||0))*Math.min(1,dt*6);
     const bn=root=>r.root.userData.bones,hd=bn().head,nk=bn().neck;
     if(nk)nk.rotateY(r.ly*.4*r.lk);if(hd){hd.rotateY(r.ly*.6*r.lk);hd.rotateX(r.lpt*.7*r.lk)}}}
}
// PEITADA mais natural: em cima da animação "peito", o tronco deita mais para trás, os joelhos dobram
// e os braços ficam dobrados ao lado do corpo (cotovelos abertos, mãos na altura da cabeça), em vez de abertos e retos
const _qa=new THREE.Quaternion(),_qb=new THREE.Quaternion(),_va=new THREE.Vector3(),_vb=new THREE.Vector3(),_vc=new THREE.Vector3();
function giraMundo(b,q){b.parent.getWorldQuaternion(_qa);b.getWorldQuaternion(_qb);_qb.premultiply(q);b.quaternion.copy(_qa.invert().multiply(_qb));b.updateMatrixWorld(true)}
function inclina(b,eixo,ang){if(b)giraMundo(b,new THREE.Quaternion().setFromAxisAngle(eixo,ang))}
function aponta(b,filho,dir,w){if(!b||!filho)return;b.getWorldPosition(_va);filho.getWorldPosition(_vb);_vc.subVectors(_vb,_va).normalize();
  const q=new THREE.Quaternion().setFromUnitVectors(_vc,dir.clone().normalize());giraMundo(b,new THREE.Quaternion().slerp(q,w))}
function posePeito(r){
  const a=r.acts.peito;if(!a||!a.enabled||a.getEffectiveWeight()<.01||(!a.isRunning()&&a.time<=0))return; // vale até o fim do "sair" da jogada
  const D=a.getClip().duration,t=clamp(a.time/D,0,1),W=a.getEffectiveWeight();if(W<.01)return;
  const lis=(x,e0,e1)=>{const k=clamp((x-e0)/(e1-e0),0,1);return k*k*(3-2*k)}; // entra/sai suave (sem tranco)
  const tc=clamp(8/30/D,.15,.6); // quadro em que a bola bate no peito
  const sino=(x,c,l)=>{const k=(x-c)/l;return Math.exp(-k*k)}; // pico suave em volta de um instante
  // cada parte do corpo tem o seu tempo: braços sobem antes, pernas amortecem no toque, tudo volta aos poucos
  const wT=W*lis(t,0,tc*.9)*(1-lis(t,tc+.25,1)),wB=W*lis(t,0,tc*1.15)*(1-lis(t,tc+.2,.97)),wP=W*lis(t,.02,tc)*(1-lis(t,tc+.3,1));
  const amort=sino(t,tc+.06,.12); // o "amortecer" logo depois do toque: joelhos descem e cotovelos caem um pouco
  const bn=r.root.userData.bones;r.root.updateMatrixWorld(true);
  // eixos do próprio jogador (no mundo): frente, esquerda (di) e cima
  const rq=new THREE.Quaternion();r.root.getWorldQuaternion(rq);
  const fr=new THREE.Vector3(0,0,1).applyQuaternion(rq),up=new THREE.Vector3(0,1,0),di=new THREE.Vector3().crossVectors(up,fr).normalize();
  // tronco: arqueia para trás (somado à animação), dividido pela coluna; no toque cede mais um pouquinho
  for(const [k,g] of [['spine',.2],['spine1',.18],['spine2',.15]])inclina(bn[k],di,-g*wT*(1+.25*amort));
  inclina(bn.neck,di,.1*wT); // a cabeça compensa um pouco: olha para a bola no peito
  // pernas: joelhos dobram e abrem um pouco para fora (base larga); no toque descem mais
  for(const [s,lado] of [['left',1],['right',-1]]){const k=.85+.45*amort;
    inclina(bn[s+'upleg'],fr,.2*lado*wP);inclina(bn[s+'foot'],fr,-.15*lado*wP);
    inclina(bn[s+'upleg'],di,.3*k*wP);inclina(bn[s+'leg'],di,-.65*k*wP);inclina(bn[s+'foot'],di,.3*k*wP)}
  // braços (como na foto): cotovelos meio abertos, mais perto do corpo, antebraço inclinado para cima (sem ficar em pé), mãos entre o ombro e a cabeça,
  // punho dobrado para trás (palma para cima). O antebraço gira como dobradiça: nunca passa pela frente do corpo
  for(const [s,lado] of [['left',1],['right',-1]]){
    const sh=bn[s+'arm'],fa=bn[s+'forearm'],hd=bn[s+'hand'];if(!sh||!fa||!hd)continue;
    const fora=di.clone().multiplyScalar(lado); // di = cima x frente aponta para a ESQUERDA do jogador
    const desce=.6+.12*amort; // no toque o cotovelo cede um pouco
    aponta(sh,fa,fora.clone().multiplyScalar(.62).addScaledVector(up,-desce).addScaledVector(fr,.08),wB);
    sh.getWorldPosition(_va);fa.getWorldPosition(_vb);const dBraco=_vb.clone().sub(_va).normalize();
    const eixo=new THREE.Vector3().crossVectors(fora,up).normalize(); // gira de "para fora" para "para cima"
    aponta(fa,hd,up.clone().multiplyScalar(.78-.1*amort).addScaledVector(fora,.38).addScaledVector(fr,.3),wB);
    inclina(hd,eixo,-.45*wB)} // punho um pouco para trás: palma virada para cima
}
// CABEÇADA DE ATAQUE ("fundo") mais natural, como nas fotos de cabeceio: em cima da animação, no ar o corpo
// arqueia para trás (prepara) e vem para a frente no toque; os braços ficam dobrados e abertos para equilibrar
// (cotovelos para trás antes, vindo à frente no toque), em vez de subirem esticados; os joelhos dobram com os pés para trás.
// A cabeça e o pescoço não mudam (o toque continua no mesmo lugar); no quadro do toque o tronco está igual ao da animação.
function poseFundo(r){
  const a=r.acts.fundo;if(!a||!a.enabled||(!a.isRunning()&&a.time<=0))return;
  const W=a.getEffectiveWeight();if(W<.01)return;
  const t=a.time,tc=CONTACT.fundo.f/30; // segundos; tc = instante do toque
  const lis=(x,e0,e1)=>{const k=clamp((x-e0)/(e1-e0),0,1);return k*k*(3-2*k)};
  const sino=(x,c,l)=>{const k=(x-c)/l;return Math.exp(-k*k)};
  const arco=(x,e0,e1)=>x<=e0||x>=e1?0:Math.sin(Math.PI*(x-e0)/(e1-e0)); // sobe e volta a zero nas pontas
  const wA=W*lis(t,.02,.17)*(1-lis(t,.6,.98));        // braços: entram logo, ficam o pulo inteiro e saem na queda
  const wP=W*lis(t,.06,.2)*(1-lis(t,.36,.58));         // pernas: no ar (esticam antes de cair na areia)
  const ida=lis(t,tc*.7,tc*1.2);                        // 0 = preparando (cotovelos atrás), 1 = no toque/depois (braços à frente)
  const bn=r.root.userData.bones;r.root.updateMatrixWorld(true);
  const rq=new THREE.Quaternion();r.root.getWorldQuaternion(rq);
  const fr=new THREE.Vector3(0,0,1).applyQuaternion(rq),up=new THREE.Vector3(0,1,0),di=new THREE.Vector3().crossVectors(up,fr).normalize();
  // tronco: arqueia para trás antes do toque e "chicoteia" para a frente depois (zero exatamente no toque)
  const tronco=-.2*arco(t,tc*.2,tc)+.05*arco(t,tc,tc+.3);
  for(const [k,g] of [['spine',.35],['spine1',.35],['spine2',.3]])inclina(bn[k],di,tronco*g*3*W);
  // pernas: joelhos só um pouco dobrados, pés levemente para trás (uma mais que a outra), coxas retas
  for(const [s,dob] of [['left',1],['right',.55]]){
    inclina(bn[s+'upleg'],di,.05*dob*wP);inclina(bn[s+'leg'],di,.5*dob*wP);inclina(bn[s+'foot'],di,-.15*wP)}
  // braços: o de cima (ombro → cotovelo) baixo e pouco aberto; o antebraço dobrado para a frente
  for(const [s,lado,frente] of [['left',1,.85],['right',-1,1.15]]){
    const sh=bn[s+'arm'],fa=bn[s+'forearm'],hd=bn[s+'hand'];if(!sh||!fa||!hd)continue;
    const fora=di.clone().multiplyScalar(lado);
    // (como na foto: braço baixo, junto do corpo e um pouco aberto; cotovelo dobrado, mão à frente, entre a cintura e o peito)
    const braco=fora.clone().multiplyScalar(.8).addScaledVector(up,-.75).addScaledVector(fr,(-.2+.3*ida)*frente);
    aponta(sh,fa,braco,wA);
    const ante=up.clone().multiplyScalar(.3).addScaledVector(fr,.8*frente).addScaledVector(fora,.15-.1*ida);
    aponta(fa,hd,ante,wA);
    inclina(hd,fr.clone().multiplyScalar(lado),-.25*wA)} // mão aberta, palma um pouco para a frente
}
// carrega o modelo; até lá (ou se falhar) ficam os bonecos simples
try{
  // o modelo vem como texto (base64) num .json; aqui ele volta a ser o arquivo .glb
  const fail=()=>{$('load').textContent=''};
  // os personagens prontos (Tripo): cada um num .json; carregam juntos e cada jogador usa o seu
  const baixa=(arq,k,mostra=true)=>fetch(arq).then(async r=>{
    const total=+r.headers.get('content-length')||4e6,rd=r.body.getReader(),parts=[];let got=0;
    for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;if(!mostra)continue;PROG[k]=got/total;
      $('load').textContent='Carregando jogadores '+Math.min(99,Math.round(PROG.reduce((a,b)=>a+b,0)/PROG.length*100))+'%'}
    const txt=new TextDecoder().decode(await new Blob(parts).arrayBuffer());
    const bin=atob(JSON.parse(txt).glb),buf=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)buf[i]=bin.charCodeAt(i);
    return new Promise((ok,no)=>new THREE.GLTFLoader().parse(buf.buffer,'',ok,no));
  });
  const PROG=PERS.map(()=>0);
  Promise.all(PERS.map((pp,k)=>baixa(pp.arq,k).catch(()=>null))).then(gs=>{
    gs.forEach((g,k)=>{if(g){const off={...OFF};measure(g,off);MODELOS[k]={g,off}}});
    if(!MODELOS.some(Boolean))return fail();
    for(const [k,p] of Object.entries({P,Q,C1,C2}))montaJogador(p,LOOK[k]);
    try{applyLook(P,lookMeu());applyLook(Q,lookParc())}catch(e){}
    $('load').textContent='';
    setTimeout(()=>{if(typeof lobbyTiles==='function')lobbyTiles()},1200); // tira as fotos do lobby quando os jogadores já estão na quadra
  });
  // versão completa, só quando a câmera chega perto do seu jogador
  window.carregaHi=k=>MODELOS_HI[k]?Promise.resolve(MODELOS_HI[k]):(MODELOS_HI[k]=baixa(PERS[k].hi,k,false).then(g=>{const off={...OFF};measure(g,off);return MODELOS_HI[k]={g,off}}).catch(()=>MODELOS_HI[k]=null));
}catch(e){}

// monta (ou troca) o boneco de um jogador com o personagem da ficha dele
function montaJogador(p,look,hi=false){
  let k=+look.pers||0;if(!MODELOS[k])k=MODELOS.findIndex(Boolean);if(k<0||!MODELOS[k])return;
  const M=hi&&MODELOS_HI[k]&&MODELOS_HI[k].g?MODELOS_HI[k]:MODELOS[k];
  makeRig(M.g,p,look,k);p.hi=M!==MODELOS[k];
  if(p===P)scene.add(you) /* (a seta fica solta na cena e segue a cabeça, igual ao nome: ver 25-nicks.js) */
}
