// Treinos: ataque, defesa, passe e fôlego
// (parte 8 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===== TREINO: exercícios curtos para evoluir os atributos =====
// Ataque: o parceiro levanta, você ataca (shark ou cabeçada) e precisa acertar a área marcada; 5 acertos em 10 tentativas
const TR={on:false,ex:null,tent:0,acertos:0,perf:0,zona:null,t:0,fase:'',dia:{}};
// cada exercício: atributo que evolui, meta de acertos, total de tentativas e textos
const EXS={
  atq:{nome:'Ataque',meta:5,total:10,acerto:'Acertos',tent:'Tentativa',desc:'Acerte 5 de 10'},
  def:{nome:'Defesa',meta:6,total:10,acerto:'Defesas',tent:'Ataque',desc:'Defenda 6 de 10'},
  pas:{nome:'Passe',meta:6,total:10,acerto:'Passes',tent:'Bola',desc:'Acerte 6 de 10'},
  fol:{nome:'Fôlego',meta:12,total:15,acerto:'Toques',tent:'Bola',desc:'Pegue 12 de 15, sem parar'}
};
try{for(const k in EXS)TR.dia[k]=localStorage.getItem('futevolei.treino.'+k)||''}catch(e){}
const ZONAS=[[-1,-1],[1,-1],[0,-.62],[-1,-.3],[1,-.3]]; // (lado, profundidade): fundo esq/dir, meio, frente esq/dir
const ZONA_OP=.6; // quanto a área verde do treino aparece (mesmo verde da escolha de lado)
const zonaMesh=new THREE.Group();{const g=new THREE.PlaneGeometry(1,1),m=new THREE.MeshBasicMaterial({color:0x9be61e,transparent:true,opacity:ZONA_OP,toneMapped:false,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}); // só o chão fica verde: atrás dos jogadores, da bola e da marca
  const pl=new THREE.Mesh(g,m);pl.rotation.x=-Math.PI/2;zonaMesh.add(pl);
  const b=new THREE.LineSegments(new THREE.EdgesGeometry(g),new THREE.LineBasicMaterial({color:0xc6ff3d}));b.rotation.x=-Math.PI/2;zonaMesh.add(b);
  zonaMesh.position.y=.025;zonaMesh.renderOrder=-1;zonaMesh.children.forEach(c=>c.renderOrder=-1);zonaMesh.visible=false;scene.add(zonaMesh)}
// círculo da defesa perfeita (perto do parceiro)
const zonaCirc=new THREE.Group();{const m=new THREE.MeshBasicMaterial({color:0x9be61e,transparent:true,opacity:ZONA_OP,toneMapped:false,depthWrite:false,depthTest:false});
  const d=new THREE.Mesh(new THREE.CircleGeometry(1,40),m);d.rotation.x=-Math.PI/2;zonaCirc.add(d);
  const r=new THREE.Mesh(new THREE.RingGeometry(.94,1,48),new THREE.MeshBasicMaterial({color:0xc6ff3d,depthTest:false}));r.rotation.x=-Math.PI/2;zonaCirc.add(r);
  zonaCirc.position.y=.08;zonaCirc.renderOrder=5;zonaCirc.children.forEach(c=>c.renderOrder=5);zonaCirc.visible=false;scene.add(zonaCirc)}
function treinoMenu(){
  $('torneio').classList.remove('car');
  $('tt').textContent='Treino';$('ts').textContent='';
  const card=k=>{const e=EXS[k],feito=TR.dia[k]===hoje();return `<button class="ex" data-ex="${k}"><b>${e.nome}</b>${e.desc}<small>${feito?'Feito hoje':'+1 '+e.nome}</small></button>`};
  $('tcorpo').innerHTML=`<div class="exs">${card('atq')}${card('def')}${card('pas')}${card('fol')}</div>`;
  $('tbtns').innerHTML='<button class="sec" data-t="menu">Voltar</button>';
  $('menu').classList.add('off');$('torneio').classList.remove('off');
}
function treinoComeca(ex){
  TR.on=true;TR.ex=ex;TR.tent=0;TR.acertos=0;TR.perf=0;$('torneio').classList.add('off');$('menu').classList.add('off');
  try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(mudo)ac.suspend();else ac.resume()}catch(e){}torcidaSom();
  S.ps=S.cs=0;$('trt').textContent='Treino de '+EXS[ex].nome.toLowerCase();
  $('trhud').classList.remove('off');wrap.classList.add('trhud-on');treinoProx();
}
function treinoHud(){const e=EXS[TR.ex];$('trs').textContent=`${e.acerto} ${TR.acertos} (meta ${e.meta})  ·  ${e.tent} ${Math.min(TR.tent,e.total)}/${e.total}`}
function treinoProx(){
  TR.tent++;treinoHud();
  if(TR.ex==='fol'&&TR.tent>1){ // bate e volta: a próxima bola já sai (o fôlego continua de onde parou)
    TR.alvoN=(TR.alvoN+1)%4;B.live=false;B.hold=false;S.state='play';S.side='c';S.touches=2;S.lastPl=C2;TR.fase='prepara';TR.t=.7;return} // pausa total entre as bolas: 0,9 + 0,7 = 1,6 s
  for(const pl of ALL){pl.vx=pl.vz=0;pl.swing=null;pl.animHold=false;pl.st=1}
  B.live=false;B.hold=false;B.vx=B.vy=B.vz=0;S.state='play';S.hitT=S.clk;
  if(TR.ex==='atq'){
    const [sx,sd]=ZONAS[Math.random()*ZONAS.length|0],w=2.6*F,d=2.6*F;
    TR.zona={x:sx*(HW-w/2-.2),z:sd>-.5?-(HL*(-sd)):-(HL-d/2-.3),w,d};if(sd===-.62)TR.zona.z=-HL*.55;
    zonaMesh.position.x=TR.zona.x;zonaMesh.position.z=TR.zona.z;zonaMesh.scale.set(w,1,d);zonaMesh.visible=true;
    C1.x=C2.x=-HW-6;C1.z=C2.z=-HL-2; // a dupla adversária sai da quadra
    P.x=rnd(-1,1)*F;P.z=3.6*F;Q.x=P.x>0?-2.4*F:2.4*F;Q.z=4.2*F;
    S.side='p';S.touches=2;S.lastPl=Q;TR.fase='levanta';TR.t=.9;
    banner('Tentativa '+TR.tent,'Ataque na área verde',1);
  }else if(TR.ex==='fol'){
    // fôlego: bolas seguidas nos cantos da sua metade, alternando; você corre de um lado para o outro e toca com J
    const lado=Math.random()<.5?-1:1;TR.lado=lado;TR.alvoN=0;
    P.x=lado*HW/2;P.z=HL*.55;Q.x=-lado*HW/2;Q.z=HL*.55;
    TR.zona={x:lado*HW/2,z:HL/2,w:HW,d:HL};zonaMesh.position.x=TR.zona.x;zonaMesh.position.z=TR.zona.z;zonaMesh.scale.set(TR.zona.w,1,TR.zona.d);zonaMesh.visible=true;
    C1.x=lado*HW/2;C1.z=-2*F;C2.x=-lado*HW/2;C2.z=-6*F;
    S.side='c';S.touches=2;S.lastPl=C2;TR.fase='prepara';TR.t=1.2;
    banner('Bate e volta','15 bolas seguidas: pegue 12 com J',1.4);
  }else if(TR.ex==='pas'){
    // passe: a bola vem do outro lado, você recebe e levanta ALTO e COLADO NA REDE, na área verde em frente ao parceiro
    const lado=Math.random()<.5?-1:1;
    P.x=-lado*HW/2;P.z=HL*.6;Q.x=lado*HW/2;Q.z=2.7; // o parceiro espera colado na rede: o passe vai nele
    TR.zona={x:lado*HW/2,z:1.9,w:HW-.4,d:2.6};
    zonaMesh.position.x=TR.zona.x;zonaMesh.position.z=TR.zona.z;zonaMesh.scale.set(TR.zona.w,1,TR.zona.d);zonaMesh.visible=true;
    C1.x=rnd(-1.5,1.5)*F;C1.z=-3*F;C2.x=-C1.x*.6;C2.z=-6*F;TR.altura=0;
    S.side='c';S.touches=2;S.lastPl=C2;TR.fase='prepara';TR.t=1;
    banner('Bola '+TR.tent,'Passe alto na área verde (segure '+nomeTecla(TEC.set)+')',1.2);
  }else{
    // como num jogo de verdade: cada um cuida da sua metade (esquerda/direita). A área verde é a sua metade; o parceiro fica na dele
    const lado=Math.random()<.5?-1:1;
    P.x=lado*HW/2;P.z=HL*.55;Q.x=-lado*HW/2;Q.z=HL*.55;
    TR.zona={x:lado*HW/2,z:HL/2,w:HW,d:HL};zonaMesh.position.x=TR.zona.x;zonaMesh.position.z=TR.zona.z;zonaMesh.scale.set(TR.zona.w,1,TR.zona.d);zonaMesh.visible=true;
    C1.x=rnd(-1.5,1.5)*F;C1.z=-2.6*F;C2.x=-C1.x*.6;C2.z=-6*F;
    S.side='c';S.touches=2;S.lastPl=C2;TR.fase='prepara';TR.t=1;
    banner('Ataque '+TR.tent,TR.tent>7?'Agora vem forte!':'Vai cair na área verde',1);
  }
}
function treinoLevanta(){ // o parceiro levanta para você, perto da rede
  B.x=Q.x;B.y=1.75;B.z=Q.z;startSwing(Q,{mv:'cabeca',an:'cabset',whiff:true});
  const tx=clamp(P.x+rnd(-.3,.3),-HW+1,HW-1),tz=P.z-.9;Object.assign(B,shoot(B.x,B.y,B.z,tx,tz,3.4));B.live=true;S.hitT=S.clk;thump(190);
}
// defesa: a CPU ataca; dificuldade sobe a cada ataque (mais rápido e mais longe de você), com shark, fundo e pingo
function treinoAtaca(){
  const tipo=TR.ex==='pas'?'fundo':TR.tent<=3?'fundo':Math.random()<.2?'pingo':Math.random()<.6?'shark':'fundo';
  const an=MOVES[tipo].a;startSwing(C1,{mv:tipo,an,whiff:true});
  TR.tipo=tipo;TR.lanca=CONTACT[an].tc;
  const o=worldOff(C1,an);B.x=C1.x+o.x;B.z=C1.z+o.z;B.y=o.y+G*TR.lanca*TR.lanca/2;B.vx=B.vz=B.vy=0;B.live=false; // a bola cai do levantamento até o ponto do contato
}
function treinoChute(){
  const k=(TR.tent-1)/9,tipo=TR.tipo,Z=TR.zona;
  let tx=Z.x+rnd(-.42,.42)*Z.w,tz=clamp(Z.z+rnd(-.42,.42)*Z.d,1.6*F,HL-.4); // qualquer ponto da área marcada
  if(TR.ex==='pas'){tx=clamp(P.x+rnd(-1.2,1.2),-HW+.5,HW-.5);tz=clamp(P.z+rnd(-1.2,1.2),3*F,HL-.5);Object.assign(B,shoot(B.x,B.y,B.z,tx,tz,4.2));B.live=true;S.lastPl=C1;S.side='c';S.touches=3;S.hitT=S.clk;thump(150);return} // bola fácil perto de você
  let T=tipo==='shark'?1.22-.36*k:tipo==='fundo'?1.35-.35*k:0;
  if(tipo==='pingo')tz=clamp(Math.min(tz,rnd(1.4,2.4)*F),Z.z-Z.d/2+.3,Z.z+Z.d/2-.3); // pingo: curtinho, perto da rede (dentro da área)
  Object.assign(B,T?shootT(B.x,B.y,B.z,tx,tz,T*atqMul(C1)):shoot(B.x,B.y,B.z,tx,tz,2.6));
  B.live=true;S.lastPl=C1;S.side='c';S.touches=3;S.hitT=S.clk;thump(MOVES[tipo].s);
}
// fôlego: a CPU joga a bola no próximo canto da sua metade; cada vez mais baixa e rápida
const fantasmas=[];
function soltaFantasma(){ // copia a bola atual, que segue caindo de verdade e vai sumindo
  const m=ballM.clone();m.material=ballM.material.clone();m.material.transparent=true;scene.add(m);
  fantasmas.push({m,x:B.x,y:B.y,z:B.z,vx:B.vx,vy:B.vy,vz:B.vz,t:0,chao:false});
}
function fantasmaTick(dt){
  for(let i=fantasmas.length-1;i>=0;i--){const f=fantasmas[i];f.t+=dt;
    f.vy-=G*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;
    if(f.y<=R){f.y=R;f.vy=Math.abs(f.vy)*.3;f.vx*=.6;f.vz*=.6;if(f.vy<.5)f.vy=0;f.chao=true}
    if(f.chao)f.fade=(f.fade||0)+dt;
    f.m.position.set(f.x,f.y,f.z);f.m.material.opacity=1-clamp((f.fade||0)/1.2,0,1); // some em 1,2 s depois de cair
    if(f.fade>1.2){scene.remove(f.m);f.m.material.dispose();fantasmas.splice(i,1)}}
}
function treinoBateVolta(){
  const k=(TR.tent-1)/14,l=TR.lado,cantos=[[.25,.3],[.85,.85],[.85,.3],[.25,.85]],[cx,cz]=cantos[TR.alvoN];
  const tx=l*clamp(cx*HW,.5,HW-.5),tz=clamp(cz*HL,2.2,HL-.6);
  startSwing(C1,{mv:'cabeca',an:'cabset',whiff:true});
  Object.assign(B,shoot(B.x,B.y,B.z,tx,tz,5.6-1.6*k));B.live=true;S.lastPl=C1;S.side='c';S.touches=3;S.hitT=S.clk;thump(150);
}
function treinoQueda(x,z){ // a bola caiu (ou sumiu)
  if(!TR.on||TR.fase!=='jogo')return;TR.fase='fim';B.live=false;
  const e=EXS[TR.ex];let ok=false,msg='';
  if(TR.ex==='atq'){const Z=TR.zona;ok=S.lastPl===P&&Math.abs(x-Z.x)<=Z.w/2+R&&Math.abs(z-Z.z)<=Z.d/2+R;msg=ok?'Acertou!':S.lastPl===P?'Fora da área':'Não atacou'}
  else if(TR.ex==='fol'){ok=false;msg='Passou!';TR.t=.5}
  else if(TR.ex==='pas'){const Z=TR.zona,tocou=S.lastPl===P,dentro=Math.abs(x-Z.x)<=Z.w/2+R&&Math.abs(z-Z.z)<=Z.d/2+R,alto=TR.altura>=3.8;
    ok=tocou&&dentro&&alto;msg=ok?'Ótimo passe!':!tocou?'Não passou':!dentro?'Fora da área':'Baixo demais'}
  else{ok=S.lastPl===P;msg=ok?'Pegou!':'Passou!'}
  if(ok){TR.acertos++;cheer=1.2}banner(msg,ok?TR.acertos+'/'+e.meta:'',TR.ex==='fol'?.5:1.1);
  treinoHud();if(TR.ex!=='fol')TR.t=1.4;
}
function treinoSai(){TR.on=false;zonaMesh.visible=false;zonaCirc.visible=false;$('trhud').classList.add('off');wrap.classList.remove('trhud-on');C1.x=C1.hx;C2.x=C2.hx;C1.z=C2.z=-6*F}
function treinoTermina(){
  const e=EXS[TR.ex],ex=TR.ex,ok=TR.acertos>=e.meta;treinoSai();
  S.state='over';B.live=false;
  let r;
  if(ok){const evolui=CR.treino||TR.dia[ex]!==hoje(); // na carreira: +1 por dia de treino da carreira
    srvEv({tipo:'treino',ex,carreira:!!CR.treino});
    PERFIL.xp+=40;PERFIL.moedas+=20;if(evolui){PERFIL.atr[ex]=Math.min(ATR_MAX,PERFIL.atr[ex]+1);if(!CR.treino){TR.dia[ex]=hoje();try{localStorage.setItem('futevolei.treino.'+ex,TR.dia[ex])}catch(e){}}}
    let subiu=0;while(PERFIL.xp>=xpNivel(PERFIL.nivel)){PERFIL.xp-=xpNivel(PERFIL.nivel);PERFIL.nivel++;PERFIL.pontos++;subiu++}salvaPerfil();
    r={venceu:true,xp:40,moedas:20,subiu,itens:[['Treino de '+e.nome.toLowerCase()+' concluído',40,20]].concat(evolui?[[e.nome+' +1',0,0]]:[])}}
  else r={venceu:false,xp:0,moedas:0,subiu:0,itens:[['Precisava de '+e.meta+' '+e.acerto.toLowerCase(),0,0]]};
  const ev=ok&&r.itens.some(i=>/ \+1$/.test(i[0])),novo=PERFIL.atr[ex];
  const info={prog:{v:TR.acertos,meta:e.meta,total:e.total},stats:[[e.acerto,TR.acertos],['Meta',e.meta],['% de acerto',Math.round(TR.acertos/e.total*100)+'%']],
    atr:ev?{nome:e.nome,antes:novo-1,depois:novo}:null};
  if(CR.treino)return carreiraTreinoFim(ok,r,`${e.acerto}: ${TR.acertos} de ${TR.tent}`,info);
  telaFim({tipo:'Treino de '+e.nome.toLowerCase(),tit:ok?'Treino concluído!':'Treino não concluído',ok,...info,r,btns:[['Treinar de novo',()=>treinoComeca(ex)],['Continuar',()=>noLobby(),true]]});
}
function treinoTick(dt){
  if(!TR.on)return;const e=EXS[TR.ex];
  if(TR.ex==='fol'&&TR.fase==='fim'&&S.lastPl===P){B.live=false;B.x=C1.x;B.y=1.9;B.z=C1.z;B.vx=B.vy=B.vz=0} // a bola de verdade já volta para a CPU (a tocada segue como fantasma)
  if(TR.fase==='levanta'){B.x=Q.x;B.y=1.75;B.z=Q.z;B.vx=B.vy=B.vz=0;if((TR.t-=dt)<=0){TR.fase='jogo';treinoLevanta()}} // bola na mão do parceiro
  if(TR.fase==='prepara'){
    if(TR.ex==='fol'){B.x=C1.x;B.y=1.9;B.z=C1.z;B.vx=B.vy=B.vz=0;if((TR.t-=dt)<=0){TR.fase='jogo';treinoBateVolta()}}
    else{B.x=C2.x;B.y=1.6;B.z=C2.z;B.vx=B.vy=B.vz=0;if((TR.t-=dt)<=0){TR.fase='ataque';treinoAtaca()}}} // bola com o levantador da CPU
  if(TR.ex==='fol'&&TR.fase==='jogo'&&S.lastPl===P&&S.clk-S.hitT>.12){TR.fase='fim';TR.acertos++;TR.t=.9;treinoHud();banner('✓',TR.acertos+'/'+EXS.fol.meta,.5);soltaFantasma()} // tocou: a bola segue caindo (e some) e logo vem a próxima
  if(TR.fase==='ataque'){if((TR.lanca-=dt)<=0){TR.fase='jogo';treinoChute()}}
  if(TR.fase==='jogo'&&S.lastPl===P)TR.altura=Math.max(TR.altura||0,B.y);
  if(TR.fase==='fim'&&(TR.t-=dt)<=0){zonaMesh.children[0].material.opacity=ZONA_OP;
    if(TR.tent>=e.total)treinoTermina();else treinoProx()} // vai até a última bola, para mostrar o resultado completo (ex.: 15/15)
}
$('treino').addEventListener('click',treinoMenu);
$('torneio').addEventListener('click',e=>{const b=e.target.closest('[data-ex]');if(b&&!b.disabled)treinoComeca(b.dataset.ex)});
