// Lobby: abas, perfil, fotos da arena e o mosaico de cards
// (parte 12 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===== LOBBY: abas, perfil, ajustes =====
// com o lobby aberto, some o placar, a ajuda de teclas e o fôlego (o jogador fica à mostra à esquerda)
new MutationObserver(()=>wrap.classList.toggle('nolobby',!$('menu').classList.contains('off'))).observe($('menu'),{attributes:true});
function noLobby(){$('menu').classList.remove('off');P.x=0;P.z=6*F;P.vx=P.vz=0;editSpin=0;perfilLobby()}
function perfilLobby(){const n=craqueNome();$('lnome').textContent=n;$('lav').textContent=n[0];
  $('lnv').textContent=PERFIL.nivel;$('lxpb').style.width=Math.min(100,PERFIL.xp/xpNivel(PERFIL.nivel)*100)+'%';$('lxpt').textContent=PERFIL.xp+' / '+xpNivel(PERFIL.nivel)+' XP';$('lmoedas').textContent=PERFIL.moedas;
  $('atrlist').innerHTML=ATRS.map(([k,nm])=>{const v=PERFIL.atr[k],[t,tn]=TIER(v);return `<span>${nm}</span><i style="--v:${v}%;--c:${TCOR[t]}"></i><b>${v}</b><em class="tier ${t}">${tn}</em>`}).join('');
  $('atrpts').textContent=PERFIL.pontos?(PERFIL.pontos>1?PERFIL.pontos+' melhorias para escolher ▸':'1 melhoria para escolher (+'+PASSO+') ▸'):'Cada nível: escolha 1 atributo e ele sobe +'+PASSO;
  $('cardatr').classList.toggle('temponto',PERFIL.pontos>0);lobbyTiles()}
$('cardatr').addEventListener('click',()=>{if(PERFIL.pontos)abreNivel(0)});
// ===== FOTOS do lobby: tiradas da própria arena 3D (nada desenhado à mão) =====
// Uma câmera extra fotografa a cena: sua dupla em quadra, o seu craque de perto, a bola na areia e a torcida.
const FOTOS={};let fotoChave='';
// quadro (em segundos) da animação em que cada boneco fica parado nas fotos
const POSE_FOTO={craque:{p1:.2,p2:.2,p3:.6}, // retrato: segundo do 'idle' com a cabeça reta, de frente (cada personagem tem o seu)
  p:.35,q:.8,c1:.15,c2:.55};
// as fotos só são refeitas quando muda algo que aparece nelas (o seu visual, o clube/uniforme)
const chaveFotos=()=>JSON.stringify(lookMeu())+JSON.stringify(lookParc());
// material de treino de praia: cones laranja e pratinhos (marcadores) espalhados na areia — só para a foto do Treino
const LADO_MARK=new THREE.Group();LADO_MARK.visible=false;scene.add(LADO_MARK);
{const lz=new THREE.MeshBasicMaterial({color:0x9be61e,transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 const meia=new THREE.Mesh(new THREE.PlaneGeometry(1,1),lz);meia.rotation.x=-Math.PI/2;meia.position.y=.02;meia.name='meia';LADO_MARK.add(meia);
 const anel=new THREE.Mesh(new THREE.RingGeometry(.5,.78,48),new THREE.MeshBasicMaterial({color:0xc6ff3d,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));anel.rotation.x=-Math.PI/2;anel.position.y=.03;anel.name='anel';LADO_MARK.add(anel);
 const seta=new THREE.Mesh(new THREE.ConeGeometry(.34,.62,4),new THREE.MeshBasicMaterial({color:0xc6ff3d}));seta.rotation.x=Math.PI;seta.name='seta';LADO_MARK.add(seta)}
const TREINO_PROPS=new THREE.Group();TREINO_PROPS.visible=false;scene.add(TREINO_PROPS);
{const V=(x,y)=>new THREE.Vector2(x,y);
 // cone de treino de PVC: aba larga e fina na base, corpo afunilado e boca aberta no topo (a parede é fina, como o de verdade)
 const coneG=new THREE.LatheGeometry([V(0,0),V(.15,0),V(.152,.006),V(.148,.012),V(.088,.016),V(.084,.03),V(.058,.15),V(.03,.27),V(.024,.282),V(.019,.28),V(.026,.268),V(.054,.15),V(.08,.03),V(.082,.017)],40);
 // pratinho (chapéu chinês): domo baixo com furo no meio e borda arredondada
 const pratoG=new THREE.LatheGeometry([V(.028,.05),V(.034,.052),V(.06,.044),V(.095,.026),V(.118,.01),V(.124,.003),V(.12,0),V(.112,.006),V(.09,.02),V(.058,.038),V(.032,.046),V(.026,.046)],48);
 const plast=c=>new THREE.MeshStandardMaterial({color:c,roughness:.42,metalness:0,side:THREE.DoubleSide});
 const mCone=plast(0xff5b0a);
 const cores=[0xffe100,0xff7a00,0x1e90ff,0xffe100,0xff2f6d,0x22c55e];
 const zcz=[[-.15,-1.2],[.45,-1.9],[-.15,-2.6],[.45,-3.3],[-.15,-4.0]];
 for(const [x,z] of zcz){const c=new THREE.Mesh(coneG,mCone);c.castShadow=true;c.receiveShadow=true;c.rotation.y=Math.random()*6;c.position.set(.9+x,0,6*F+z);TREINO_PROPS.add(c)}
 [[1.75,-.9],[1.95,-1.8],[2.15,-2.7],[-.15,-.35],[.25,.35],[1.45,.2]].forEach(([x,z],k)=>{const d=new THREE.Mesh(pratoG,plast(cores[k%cores.length]));d.castShadow=true;d.receiveShadow=true;d.position.set(x,0,6*F+z);TREINO_PROPS.add(d)})}
function foto(pos,alvo,fov,asp,arruma){
  const W=renderer.domElement.width,H=renderer.domElement.height,c=new THREE.PerspectiveCamera(fov,W/H,.1,400);
  c.position.set(...pos);c.lookAt(...alvo);c.updateMatrixWorld();
  const salvo=ALL.map(p=>p.rig&&{v:p.rig.root.visible,p:p.rig.root.position.clone(),r:p.rig.root.rotation.y}),bola={v:ballM.visible,p:ballM.position.clone()};
  try{arruma&&arruma();renderer.render(scene,c);
    let cw=W,ch=H;if(W/H>asp)cw=H*asp;else ch=W/asp;
    const o=document.createElement('canvas'),ow=Math.min(900,Math.round(cw));o.width=ow;o.height=Math.round(ow/asp);
    o.getContext('2d').drawImage(renderer.domElement,(W-cw)/2,(H-ch)/2,cw,ch,0,0,o.width,o.height);
    return o.toDataURL('image/jpeg',.86)}
  finally{TREINO_PROPS.visible=false;LADO_MARK.visible=false;ALL.forEach((p,i)=>{const s=salvo[i];if(s){p.rig.root.visible=s.v;p.rig.root.position.copy(s.p);p.rig.root.rotation.y=s.r}});ballM.visible=bola.v;ballM.position.copy(bola.p)}
}
// POSE FIXA nas fotos: congela cada boneco num quadro escolhido de uma animação (sempre igual, em qualquer momento que a foto for tirada)
// e veste o uniforme "oficial" (o seu e o do parceiro: do seu clube na carreira; a CPU: o padrão). Depois volta tudo como estava.
function comPose(lista,fn){
  const salvos=[];
  for(const [p,n,t,look] of lista){const r=p.rig;if(!r)continue;const acts=r.mixer._actions||[];
    salvos.push([p,r,acts.map(a=>[a,a.enabled,a.getEffectiveWeight(),a.time,a.getEffectiveTimeScale(),a.paused,a.isScheduled()]),p.lookAtual]);
    if(look)applyLook(p,look);
    for(const a of acts)a.setEffectiveWeight(0);
    const a=r.acts[n]||r.acts.idle;if(!a)continue;a.enabled=true;a.paused=false;a.play();a.setEffectiveWeight(1);a.setEffectiveTimeScale(0);a.time=t;
    r.mixer.update(0);r.root.updateMatrixWorld(true)}
  try{return fn()}
  finally{for(const [p,r,st,look] of salvos){for(const [a,en,w,t,ts,pz,sch] of st){if(!sch)a.stop();a.enabled=en;a.setEffectiveWeight(w);a.time=t;a.setEffectiveTimeScale(ts);a.paused=pz}
    r.mixer.update(0);if(look)applyLook(p,look)}}
}
function poe(p,x,z,ry){if(!p.rig)return;p.rig.root.visible=true;p.rig.root.position.set(x,0,z);p.rig.root.rotation.y=ry}
// fotos da escolha de lado: de trás da sua quadra, você na esquerda ou na direita
function fotoLado(d){const x=d*1.9*F,z=4.4*F;return foto([0,3.6,z+6.4],[0,.7,z-1.8],52,1.5,()=>{
  poe(P,x,z,Math.PI);poe(Q,-x,z,Math.PI);poe(C1,1.9*F,-4.4*F,0);poe(C2,-1.9*F,-4.4*F,0);ballM.visible=false;
  LADO_MARK.visible=true;const m=LADO_MARK.getObjectByName('meia');m.position.set(d*HW/2,.02,HL/2);m.scale.set(HW,HL,1);
  LADO_MARK.getObjectByName('anel').position.set(x,.03,z);LADO_MARK.getObjectByName('seta').position.set(x,2.55,z)})}
let ladoFotoChave='';
function fotosLado(){try{if(!ALL.every(p=>p.rig))return;const k=JSON.stringify(P.lookAtual||{})+JSON.stringify(Q.lookAtual||{});if(k===ladoFotoChave)return;
  for(const [d,l] of [[-1,'esq'],[1,'dir']]){const src=fotoLado(d),b=document.querySelector(`.lop[data-lado=${l}]`);b.querySelector('img.lf').src=src;b.classList.add('foto')}
  ladoFotoChave=k}catch(e){}}
// foto de estúdio do Meu craque: retrato em alta resolução, sempre no mesmo enquadramento e pose
// - renderiza a 2x do tamanho final e reduz (bordas suaves), independente da resolução da tela
// - luz de retrato: principal quente, preenchimento frio, duas luzes de contorno por trás e uma no cabelo
// - fundo: foto da própria arena, desfocada e escurecida (como uma foto com fundo fora de foco)
const ESTUDIO=new THREE.Scene();
{ESTUDIO.add(new THREE.HemisphereLight(0xdfe8ff,0x2a2218,.35));
 const luz=(cor,int,x,y,z)=>{const l=new THREE.DirectionalLight(cor,int);l.position.set(x,y,z);ESTUDIO.add(l);return l};
 luz(0xffe6cc,1.15,1.6,2.2,2.6);   // principal (frente, de cima, levemente à direita)
 luz(0xbfd4ff,.32,-2.2,1.4,2.2);   // preenchimento suave do outro lado
 luz(0xcfe0ff,1.7,-2.4,2.2,-1.8);  // contorno esquerdo (por trás)
 luz(0xffe2c4,1.2,2.4,2,-1.8);     // contorno direito (por trás)
 luz(0xffffff,.6,0,3.5,-1);        // luz de cabelo
 luz(0xffe9dc,.45,.3,-1.3,3)}        // rebatedor de baixo, na frente: clareia embaixo do nariz e do queixo
const RETRATO={w:720,h:900,ss:2,exp:.86,fov:11.5,alvo:1.6,dx:-.17}; // dx < 0: o jogador fica mais à direita na foto (longe dos números do cartão) // tamanho final (px), supersampling, exposição, zoom e altura do centro // tamanho final (px), supersampling e exposição do retrato
let fundoRetrato=null,fundoChave='';
function fundoDaArena(){ // a arena vista da areia, desfocada e escura: vira o fundo do retrato
  let k='dia';try{k=localStorage.getItem('futevolei.arena.v1')||'dia'}catch(e){} // arena de dia ou de noiteif(fundoRetrato&&fundoChave===k)return fundoRetrato;
  const W=renderer.domElement.width,H=renderer.domElement.height,c=new THREE.PerspectiveCamera(50,W/H,.1,400);
  c.position.set(1.5,1.6,HL-1.5);c.lookAt(-1,3.2,-AZ);c.updateMatrixWorld();
  const vis=ALL.map(p=>p.rig&&p.rig.root.visible),bv=ballM.visible;
  try{for(const p of ALL)if(p.rig)p.rig.root.visible=false;ballM.visible=false;renderer.render(scene,c);
    const o=document.createElement('canvas');o.width=480;o.height=600;const g=o.getContext('2d'),asp=o.width/o.height;
    let cw=W,ch=H;if(W/H>asp)cw=H*asp;else ch=W/asp;
    g.filter='blur(9px) brightness(.5) saturate(.85)';g.drawImage(renderer.domElement,(W-cw)/2,(H-ch)/2,cw,ch,-20,-20,o.width+40,o.height+40);g.filter='none';
    const v=g.createRadialGradient(o.width*.55,o.height*.38,o.height*.12,o.width*.5,o.height*.5,o.height*.75);v.addColorStop(0,'rgba(8,12,18,0)');v.addColorStop(1,'rgba(8,12,18,.75)');g.fillStyle=v;g.fillRect(0,0,o.width,o.height);
    const t=new THREE.CanvasTexture(o);t.encoding=THREE.sRGBEncoding;fundoRetrato=t;fundoChave=k;return t}
  finally{ALL.forEach((p,i)=>{if(p.rig)p.rig.root.visible=vis[i]});ballM.visible=bv}
}
// o retrato usa o modelo detalhado (o mesmo do editor) quando ele já foi baixado: monta um boneco só para a foto
function fotoCraque(){
  const k=+lookMeu().pers||0,H=MODELOS_HI[k]&&MODELOS_HI[k].g;
  if(!H||P.hi||!P.rig)return fotoCraque0();
  const D={m:{g:{}},actN:0};makeRig(H,D,lookMeu(),k);const real=P.rig,look=P.lookAtual;P.rig=D.rig;
  try{return fotoCraque0()}
  finally{P.rig=real;P.lookAtual=look;scene.remove(D.rig.root);if(D.rig.root.parent)D.rig.root.parent.remove(D.rig.root);D.rig.mixer.stopAllAction();D.rig.mats.forEach(m=>m.dispose())}
}
function fotoCraque0(){
  const root=P.rig&&P.rig.root;if(!root)return null;
  const pai=root.parent,pos=root.position.clone(),ry=root.rotation.y,vis=root.visible,antes=P.lookAtual;
  const tam=new THREE.Vector2();renderer.getSize(tam);const pr=renderer.getPixelRatio(),exp=renderer.toneMappingExposure;
  const RW=RETRATO.w*RETRATO.ss,RH=RETRATO.h*RETRATO.ss,c=new THREE.PerspectiveCamera(RETRATO.fov,RW/RH,.1,50);
  c.position.set(.22+RETRATO.dx,1.62,3.4);c.lookAt(RETRATO.dx,RETRATO.alvo,0);c.updateMatrixWorld(); // enquadramento de retrato: cabeça e ombros
  let fundo=null;try{fundo=fundoDaArena()}catch(e){}
  try{applyLook(P,lookMeu());ESTUDIO.environment=scene.environment;ESTUDIO.background=fundo||new THREE.Color(0x0e1319);
    ESTUDIO.add(root);root.position.set(0,0,0);root.rotation.y=-.12;root.visible=true;root.updateMatrixWorld(true);
    renderer.setPixelRatio(1);renderer.setSize(RW,RH,false);renderer.toneMappingExposure=RETRATO.exp; // tela grande só durante a foto
    comPose([[P,'idle',POSE_FOTO.craque[(PERS[+lookMeu().pers]||PERS[0]).parte]??.6]],()=>renderer.render(ESTUDIO,c));
    const o=document.createElement('canvas');o.width=RETRATO.w;o.height=RETRATO.h;const g=o.getContext('2d');
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(renderer.domElement,0,0,RW,RH,0,0,o.width,o.height);
    return o.toDataURL('image/jpeg',.9)}
  finally{renderer.setPixelRatio(pr);renderer.setSize(tam.x,tam.y,false);renderer.toneMappingExposure=exp;
    pai.add(root);root.position.copy(pos);root.rotation.y=ry;root.visible=vis;if(antes)applyLook(P,antes)}
}
function tirarFotos(){
  if(!ALL.every(p=>p.rig))return false;
  const emQuadra=()=>{poe(P,2.3*F,4.6*F,Math.PI);poe(Q,-2.3*F,5.4*F,Math.PI);poe(C1,1.8*F,-4.2*F,0);poe(C2,-2.2*F,-5.6*F,0);ballM.visible=true;ballM.position.set(-1.6*F,3.2,1.2*F)};
  // todos na posição de atenção, cada um num quadro fixo da animação (nada de pose aleatória ou braços abertos)
  if(!FOTO_OK.go)FOTOS.quadra=comPose([[P,'atento',POSE_FOTO.p,lookMeu()],[Q,'atento',POSE_FOTO.q,lookParc()],[C1,'atento',POSE_FOTO.c1,LOOK.C1],[C2,'atento',POSE_FOTO.c2,LOOK.C2]],
    ()=>foto([-4.2*F,3.1,HL+3.2],[0,1.1,-1],42,2.3,emQuadra));
  FOTOS.craque=fotoCraque()||FOTOS.craque;
  if(!FOTO_OK.treino)FOTOS.bola=foto([2.35,.95,6*F+1.5],[.8,.15,6*F-1.7],40,1.05,()=>{for(const p of ALL)if(p.rig)p.rig.root.visible=false;TREINO_PROPS.visible=true;ballM.visible=true;ballM.position.set(1.15,R,6*F-.35)});
  if(!FOTO_OK.onl)FOTOS.torcida=foto([0,2.2,HL+1],[0,7.5,-AZ],50,1.05,()=>{for(const p of ALL)if(p.rig)p.rig.root.visible=false});
  fotoChave=chaveFotos();return true;
}
// ===== FOTOS REAIS dos cards Partida rápida, Treino e Online (como no lobby do FIFA: fotos de verdade, não do jogo).
// Ficam em assets/fotos/. Enquanto uma foto não existir/carregar, o card usa a foto tirada dentro do jogo, como antes.
// Com as fotos reais, o jogo não precisa mais refazer essas cenas toda vez que a roupa do seu craque muda.
const FOTO_REAL={go:'assets/fotos/partida.jpg',treino:'assets/fotos/treino.jpg',onl:'assets/fotos/online.jpg',tor:'assets/fotos/copa.jpg',car:'assets/fotos/carreira.jpg'},FOTO_OK={};
for(const [k,u] of Object.entries(FOTO_REAL)){const im=new Image();im.onload=()=>{FOTO_OK[k]=u;lobbyTiles()};im.src=u}
// ===== mosaico do lobby: cada bloco mostra o estado de verdade do modo; as imagens são fotos da arena =====
const fundoFoto=(el,url,modo)=>{el.style.backgroundImage=url?(modo==='quente' // pôr do sol: escurece pouco e sem puxar para o azul (o laranja aparece)
  ?`linear-gradient(180deg,rgba(12,8,4,.6) 0%,rgba(12,8,4,.12) 38%,rgba(12,8,4,.12) 60%,rgba(12,8,4,.78) 100%),url(${url})`
  :modo==='escuro' // foto clara com texto por cima (Treino): um véu escuro por igual, para a lista ficar fácil de ler
  ?`linear-gradient(180deg,rgba(8,10,16,.78) 0%,rgba(8,10,16,.5) 40%,rgba(8,10,16,.48) 60%,rgba(8,10,16,.82) 100%),url(${url})`
  :`linear-gradient(180deg,rgba(6,18,38,.85) 0%,rgba(6,18,38,.25) 40%,rgba(6,18,38,.12) 58%,rgba(6,18,38,.82) 100%),url(${url})`):'';el.classList.toggle('foto',!!url)};
let fotoPend=false;
function lobbyTiles(){try{
  {const kh=+lookMeu().pers||0;if(window.carregaHi&&!MODELOS_HI[kh])carregaHi(kh).then(m=>{if(m&&m.g){fotoChave='';lobbyTiles()}})} // modelo detalhado para o retrato
  if(((!FOTOS.quadra&&!(FOTO_OK.go&&FOTO_OK.treino&&FOTO_OK.onl))||!FOTOS.craque||fotoChave!==chaveFotos())&&!fotoPend&&ALL.every(p=>p.rig)){fotoPend=true;setTimeout(()=>{fotoPend=false;if(tirarFotos())lobbyTiles()},700)}
  // Carreira
  if(CAR){carGarante();const c=CLUBES[CAR.clube],jogou=carEuTab().j>0,pg=!CAR.fim&&carProxJogo(true),pa=pg&&pg.j?carAdv(pg.j,pg.c):null;
    $('carsub').textContent=carBlocoNome()+' · Temporada '+CAR.temp;
    $('carbody').innerHTML=`<img class="esc" src="${tUrl(CAR.clube)}" alt=""><div class="cinfo"><b>${c.nome}</b>
      <span>${CAR.fim?'Temporada encerrada · '+CAR.pos+'º '+compNo('liga'):jogou?carPos()+'º '+compNo('liga'):'Dia '+CAR.dia+' de '+CAR.cal.length}</span>
      ${pg?`<div class="cprox2">${pa!=null?`<img class="esc p" src="${tUrl(pa)}" alt="">`:''}${pg.d===CAR.dia?'Hoje':'Próximo'}: ${pa!=null?'x '+T(pa).sig:'a definir'} · ${compCurto(pg.c)}</div>`:''}</div>`;
    $('carrod').textContent=CAR.fim?'Janela de transferências aberta'+(CAR.propostas&&CAR.propostas.length?' · '+CAR.propostas.length+(CAR.propostas.length>1?' propostas':' proposta'):''):'Entrosamento '+CAR.ent+(CAR.pedido?' · pediu para sair':'');$('carcta').textContent='Continuar ▸'}
  else{$('carsub').textContent='As principais ligas do mundo';
    $('carbody').innerHTML=FOTO_OK.car?'':'<div class="escs">'+clubesDa('bra').map(k=>`<img class="esc m" src="${escImgC(ESC_CLUBE(k))}" alt="">`).join('')+'</div>';
    $('carrod').textContent='Escolha o seu clube';$('carcta').textContent='Começar ▸'}
  // Copa do Mundo
  const emCopa=TOR_.jogos&&!(TOR_.fase===2&&TOR_.jogos[2][0].pa!=null)&&!(meuJogo().pa!=null);
  if(emCopa){const mj=meuJogo(),ad=mj.a===TOR_.meu?mj.b:mj.a;$('torsub').textContent=FASES[TOR_.fase];
    $('torbody').innerHTML=`<div class="vs"><div><img class="esc m" src="${escImgC(TOR_.meu)}" alt="">${SELECOES[TOR_.meu].id}</div><em>x</em><div><img class="esc m" src="${escImgC(ad)}" alt="">${SELECOES[ad].id}</div></div>`;$('torcta').textContent='Continuar ▸'}
  else{$('torsub').textContent='8 seleções · mata-mata';$('torbody').innerHTML=FOTO_OK.tor?'':`<div class="flags">${SELECOES.map((_,i)=>`<img class="esc f" src="${escImgC(i)}" alt="">`).join('')}</div>`; /* com a foto (bandeiras na arena), o card fica só com ela */$('torcta').textContent='Jogar ▸'}
  // Meu craque: números à esquerda, foto do seu jogador à direita
  const g=geral(PERFIL.atr),[t,tn]=TIER(g);
  $('mcsub').textContent=craqueNome()+' · Nível '+PERFIL.nivel+(PERFIL.pontos?' · '+PERFIL.pontos+' melhoria'+(PERFIL.pontos>1?'s':''):'');
  $('mcbody').innerHTML=`<div class="mcinfo"><div class="geral"><b>${g}</b><span style="background:${TCOR[t]}">${tn}</span></div><div class="mini">${ATRS.map(([k,n])=>`<span>${n}</span><i style="--v:${PERFIL.atr[k]}%;--c:${TCOR[TIER(PERFIL.atr[k])[0]]}"></i><b>${PERFIL.atr[k]}</b>`).join('')}</div></div>`;
  $('mcraque').style.setProperty('--foto',FOTOS.craque?`url(${FOTOS.craque})`:'none');$('mcraque').classList.toggle('comfoto',!!FOTOS.craque);
  // Partida rápida, Treino e Online: fotos da arena
  let ar='dia';try{ar=localStorage.getItem(ARENA_KEY)||'dia'}catch(e){}$('goarena').textContent=ar==='noite'?'Arena Noite':'Arena Sol';
  fundoFoto($('go'),FOTO_OK.go||FOTOS.quadra);fundoFoto($('treino'),FOTO_OK.treino||FOTOS.bola,FOTO_OK.treino&&'escuro');fundoFoto($('onl'),FOTO_OK.onl||FOTOS.torcida,FOTO_OK.onl&&'quente');fundoFoto($('tor'),FOTO_OK.tor||null);fundoFoto($('car'),FOTO_OK.car||null);
  $('trbody').innerHTML=`<div class="trl">${Object.keys(EXS).map(k=>`<span>${EXS[k].nome}</span>${TR.dia[k]===hoje()?'<em class="ok">✓ feito hoje</em>':'<em>disponível</em>'}`).join('')}</div>`;
}catch(e){}}
$('mcraque').addEventListener('click',()=>document.querySelector('#ltabs [data-tab=jogador]').click());

document.querySelectorAll('#ltabs button').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('#ltabs button').forEach(x=>x.classList.toggle('on',x===b));
  document.querySelectorAll('#lobby .tab').forEach(t=>t.classList.toggle('on',t.dataset.tab===b.dataset.tab));if(b.dataset.tab==='colecao')desenhaColecao()}));
$('cfgsom').addEventListener('click',()=>alternaSom());
$('cfgperf').addEventListener('click',()=>{const e=$('perf');e.style.display=e.style.display==='none'?'':'none';
  $('cfgperft').textContent=e.style.display==='none'?'Painel de fps escondido':'Painel de fps visível'});
