// Lobby: abas, perfil, fotos da arena e o mosaico de cards
// (parte 12 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===== LOBBY: abas, perfil, ajustes =====
// com o lobby aberto, some o placar, a ajuda de teclas e o fôlego (o jogador fica à mostra à esquerda)
new MutationObserver(()=>wrap.classList.toggle('nolobby',!$('menu').classList.contains('off'))).observe($('menu'),{attributes:true});
function noLobby(){$('menu').classList.remove('off');P.x=0;P.z=6*F;P.vx=P.vz=0;editSpin=0;perfilLobby()}
function perfilLobby(){const n=PERS[+myLook.pers||0].nome;$('lnome').textContent=n;$('lav').textContent=n[0];
  $('lnv').textContent=PERFIL.nivel;$('lxpb').style.width=Math.min(100,PERFIL.xp/xpNivel(PERFIL.nivel)*100)+'%';$('lxpt').textContent=PERFIL.xp+' / '+xpNivel(PERFIL.nivel)+' XP';$('lmoedas').textContent=PERFIL.moedas;
  $('atrlist').innerHTML=ATRS.map(([k,nm])=>{const v=PERFIL.atr[k],[t,tn]=TIER(v);return `<span>${nm}</span><i style="--v:${v}%;--c:${TCOR[t]}"></i><b>${v}</b><em class="tier ${t}">${tn}</em>`}).join('');
  $('atrpts').textContent=PERFIL.pontos?(PERFIL.pontos>1?PERFIL.pontos+' melhorias para escolher ▸':'1 melhoria para escolher (+'+PASSO+') ▸'):'Cada nível: escolha 1 atributo e ele sobe +'+PASSO;
  $('cardatr').classList.toggle('temponto',PERFIL.pontos>0);lobbyTiles()}
$('cardatr').addEventListener('click',()=>{if(PERFIL.pontos)abreNivel(0)});
// ===== FOTOS do lobby: tiradas da própria arena 3D (nada desenhado à mão) =====
// Uma câmera extra fotografa a cena: sua dupla em quadra, o seu craque de perto, a bola na areia e a torcida.
const FOTOS={};let fotoChave='';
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
// foto de estúdio do Meu craque: o seu jogador num "estúdio" à parte (fundo escuro, luz própria), sempre no mesmo enquadramento
const ESTUDIO=new THREE.Scene();ESTUDIO.background=new THREE.Color(0x0e1319);
{ESTUDIO.add(new THREE.HemisphereLight(0xffffff,0x2a3442,.55));
 const k=new THREE.DirectionalLight(0xfff3e0,1.25);k.position.set(1.6,2.6,3);ESTUDIO.add(k);
 const r=new THREE.DirectionalLight(0x8fb4ff,.9);r.position.set(-2.4,2.2,-2);ESTUDIO.add(r);
 const f=new THREE.DirectionalLight(0xffffff,.35);f.position.set(-2,1,2.5);ESTUDIO.add(f)}
function fotoCraque(){
  const root=P.rig&&P.rig.root;if(!root)return null;
  const pai=root.parent,pos=root.position.clone(),ry=root.rotation.y,vis=root.visible,antes=P.lookAtual;
  const W=renderer.domElement.width,H=renderer.domElement.height,c=new THREE.PerspectiveCamera(24,W/H,.1,50);
  c.position.set(.18,1.5,3.4);c.lookAt(0,1.3,0);c.updateMatrixWorld();
  try{applyLook(P,lookMeu());ESTUDIO.environment=scene.environment;ESTUDIO.add(root);root.position.set(0,0,0);root.rotation.y=-.12;root.visible=true;root.updateMatrixWorld(true);
    renderer.render(ESTUDIO,c);const asp=.8;let cw=W,ch=H;if(W/H>asp)cw=H*asp;else ch=W/asp;
    const o=document.createElement('canvas');o.width=Math.min(600,Math.round(cw));o.height=Math.round(o.width/asp);
    o.getContext('2d').drawImage(renderer.domElement,(W-cw)/2,(H-ch)/2,cw,ch,0,0,o.width,o.height);return o.toDataURL('image/jpeg',.9)}
  finally{pai.add(root);root.position.copy(pos);root.rotation.y=ry;root.visible=vis;if(antes)applyLook(P,antes)}
}
function tirarFotos(){
  if(!ALL.every(p=>p.rig))return false;
  const emQuadra=()=>{poe(P,2.3*F,4.6*F,Math.PI);poe(Q,-2.3*F,5.4*F,Math.PI);poe(C1,1.8*F,-4.2*F,0);poe(C2,-2.2*F,-5.6*F,0);ballM.visible=true;ballM.position.set(-1.6*F,3.2,1.2*F)};
  FOTOS.quadra=foto([-4.2*F,3.1,HL+3.2],[0,1.1,-1],42,2.3,emQuadra);
  FOTOS.craque=fotoCraque()||FOTOS.craque;
  FOTOS.bola=foto([2.35,.95,6*F+1.5],[.8,.15,6*F-1.7],40,1.05,()=>{for(const p of ALL)if(p.rig)p.rig.root.visible=false;TREINO_PROPS.visible=true;ballM.visible=true;ballM.position.set(1.15,R,6*F-.35)});
  FOTOS.torcida=foto([0,2.2,HL+1],[0,7.5,-AZ],50,1.05,()=>{for(const p of ALL)if(p.rig)p.rig.root.visible=false});
  fotoChave=JSON.stringify(myLook)+(CAR?CAR.clube:'');return true;
}
// ===== mosaico do lobby: cada bloco mostra o estado de verdade do modo; as imagens são fotos da arena =====
const fundoFoto=(el,url)=>{el.style.backgroundImage=url?`linear-gradient(180deg,rgba(6,18,38,.85) 0%,rgba(6,18,38,.25) 40%,rgba(6,18,38,.12) 58%,rgba(6,18,38,.82) 100%),url(${url})`:'';el.classList.toggle('foto',!!url)};
let fotoPend=false;
function lobbyTiles(){try{
  if((!FOTOS.quadra||fotoChave!==JSON.stringify(myLook)+(CAR?CAR.clube:''))&&!fotoPend&&ALL.every(p=>p.rig)){fotoPend=true;setTimeout(()=>{fotoPend=false;if(tirarFotos())lobbyTiles()},700)}
  // Carreira
  if(CAR){carGarante();const c=CLUBES[CAR.clube],jogou=carEuTab().j>0,pg=!CAR.fim&&carProxJogo(true),pa=pg&&pg.j?carAdv(pg.j,pg.c):null;
    $('carsub').textContent=carBlocoNome()+' · Temporada '+CAR.temp;
    $('carbody').innerHTML=`<img class="esc" src="${tUrl(CAR.clube)}" alt=""><div class="cinfo"><b>${c.nome}</b>
      <span>${CAR.fim?'Temporada encerrada · '+CAR.pos+'º '+compNo('liga'):jogou?carPos()+'º '+compNo('liga'):'Dia '+CAR.dia+' de '+CAR.cal.length}</span>
      ${pg?`<div class="cprox2">${pa!=null?`<img class="esc p" src="${tUrl(pa)}" alt="">`:''}${pg.d===CAR.dia?'Hoje':'Próximo'}: ${pa!=null?'x '+T(pa).sig:'a definir'} · ${compCurto(pg.c)}</div>`:''}</div>`;
    $('carrod').textContent=CAR.fim?'Janela de transferências aberta'+(CAR.propostas&&CAR.propostas.length?' · '+CAR.propostas.length+(CAR.propostas.length>1?' propostas':' proposta'):''):(CAR.lesao?'Lesionado · volta em '+CAR.lesao.dias+(CAR.lesao.dias>1?' dias':' dia'):'Energia '+CAR.energia+' · Entrosamento '+CAR.ent)+(CAR.pedido?' · pediu para sair':'');$('carcta').textContent='Continuar ▸'}
  else{$('carsub').textContent='Brasil e as 5 ligas da Europa';
    $('carbody').innerHTML='<div class="escs">'+clubesDa('bra').map(k=>`<img class="esc m" src="${escImgC(ESC_CLUBE(k))}" alt="">`).join('')+'</div>';
    $('carrod').textContent='Escolha o seu clube';$('carcta').textContent='Começar ▸'}
  // Copa do Mundo
  const emCopa=TOR_.jogos&&!(TOR_.fase===2&&TOR_.jogos[2][0].pa!=null)&&!(meuJogo().pa!=null);
  if(emCopa){const mj=meuJogo(),ad=mj.a===TOR_.meu?mj.b:mj.a;$('torsub').textContent=FASES[TOR_.fase];
    $('torbody').innerHTML=`<div class="vs"><div><img class="esc m" src="${escImgC(TOR_.meu)}" alt="">${SELECOES[TOR_.meu].id}</div><em>x</em><div><img class="esc m" src="${escImgC(ad)}" alt="">${SELECOES[ad].id}</div></div>`;$('torcta').textContent='Continuar ▸'}
  else{$('torsub').textContent='8 seleções · mata-mata';$('torbody').innerHTML=`<div class="flags">${SELECOES.map((_,i)=>`<img class="esc f" src="${escImgC(i)}" alt="">`).join('')}</div>`;$('torcta').textContent='Jogar ▸'}
  // Meu craque: números à esquerda, foto do seu jogador à direita
  const g=geral(PERFIL.atr),[t,tn]=TIER(g);
  $('mcsub').textContent=PERS[+myLook.pers||0].nome+' · Nível '+PERFIL.nivel+(PERFIL.pontos?' · '+PERFIL.pontos+' melhoria'+(PERFIL.pontos>1?'s':''):'');
  $('mcbody').innerHTML=`<div class="mcinfo"><div class="geral"><b>${g}</b><span style="background:${TCOR[t]}">${tn}</span></div><div class="mini">${ATRS.map(([k,n])=>`<span>${n}</span><i style="--v:${PERFIL.atr[k]}%;--c:${TCOR[TIER(PERFIL.atr[k])[0]]}"></i><b>${PERFIL.atr[k]}</b>`).join('')}</div></div>`;
  $('mcraque').style.setProperty('--foto',FOTOS.craque?`url(${FOTOS.craque})`:'none');$('mcraque').classList.toggle('comfoto',!!FOTOS.craque);
  // Partida rápida, Treino e Online: fotos da arena
  let ar='dia';try{ar=localStorage.getItem(ARENA_KEY)||'dia'}catch(e){}$('goarena').textContent=ar==='noite'?'Arena Noite':'Arena Sol';
  fundoFoto($('go'),FOTOS.quadra);fundoFoto($('treino'),FOTOS.bola);fundoFoto($('onl'),FOTOS.torcida);
  $('trbody').innerHTML=`<div class="trl">${Object.keys(EXS).map(k=>`<span>${EXS[k].nome}</span>${TR.dia[k]===hoje()?'<em class="ok">✓ feito hoje</em>':'<em>disponível</em>'}`).join('')}</div>`;
}catch(e){}}
$('mcraque').addEventListener('click',()=>document.querySelector('#ltabs [data-tab=jogador]').click());

document.querySelectorAll('#ltabs button').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('#ltabs button').forEach(x=>x.classList.toggle('on',x===b));
  document.querySelectorAll('#lobby .tab').forEach(t=>t.classList.toggle('on',t.dataset.tab===b.dataset.tab));if(b.dataset.tab==='colecao')desenhaColecao()}));
$('cfgsom').addEventListener('click',()=>alternaSom());
$('cfgperf').addEventListener('click',()=>{const e=$('perf');e.style.display=e.style.display==='none'?'':'none';
  $('cfgperft').textContent=e.style.display==='none'?'Painel de fps escondido':'Painel de fps visível'});
