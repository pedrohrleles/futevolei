// Carreira: Brasileirão, calendário, tabela, energia, entrosamento, contrato, reputação, janela de transferências e a central
// (parte 10 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===== CARREIRA (fase 1): Brasileirão em turno único com os 12 clubes; um jogo a cada 3 dias (jogo → descanso → treino) =====
// CAR fica salvo no navegador; CR guarda o que está acontecendo agora (partida ou treino da carreira em andamento)
const CAR_KEY='futevolei.carreira.v1',RODADAS=11;
const ENERGIA={jogo:-30,treino:-15,descanso:40,folga:10};
// ===== CARREIRA (fase 2): contrato com salário, reputação e janela de transferências no fim da temporada =====
// salário (moedas por rodada jogada) = base + pela força do clube + pela sua reputação. Ajuste estes números à vontade.
const SALARIO={base:8,porForca:1.4,porRep:.25};
// reputação (0 a 100): sobe com vitórias e boas campanhas; é ela que decide quem faz proposta
const REPUT={inicio:25,vitoria:2,derrota:-1,campeao:12,g4:5,z3:-4,pedido:15};
const salarioDe=(k,rep)=>Math.max(5,Math.round(SALARIO.base+(CLUBES[k].f-66)*SALARIO.porForca+rep*SALARIO.porRep));
const exigencia=k=>(CLUBES[k].f-66)*3.2; // quanto de "atratividade" cada clube exige para te contratar
// saves da fase 1 ganham contrato e reputação na primeira vez que a carreira abre
function carGarante(){if(!CAR)return;if(CAR.rep==null)CAR.rep=REPUT.inicio;if(!CAR.contrato)CAR.contrato={anos:2,salario:salarioDe(CAR.clube,CAR.rep)};if(!CAR.clubes)CAR.clubes=[{k:CAR.clube,temp:CAR.temp}]}
const sorteia=(a,b)=>a+Math.random()*(b-a);
// propostas da janela: clubes que se interessam pela sua reputação e pela campanha (pedir para ser negociado ajuda)
function carGeraPropostas(){
  const at=CAR.rep*.7+(13-CAR.pos)*2.5+(CAR.pedido?REPUT.pedido:0);
  const outros=CLUBES.map((_,k)=>k).filter(k=>k!==CAR.clube);
  let ok=outros.filter(k=>at+sorteia(-12,12)>=exigencia(k)).sort((x,y)=>CLUBES[y].f-CLUBES[x].f).slice(0,CAR.pedido?4:3);
  if(CAR.pedido&&!ok.length)ok=[outros.sort((x,y)=>exigencia(x)-exigencia(y))[0]]; // quem pede sempre recebe ao menos uma
  return ok.map(k=>({k,salario:salarioDe(k,CAR.rep)+Math.round(sorteia(0,6)),anos:1+(Math.random()*3|0)}));
}
let CAR=null;try{const v=JSON.parse(localStorage.getItem(CAR_KEY)||'null');if(v&&v.rod&&v.tab)CAR=v}catch(e){}
const carSalva=()=>{try{localStorage.setItem(CAR_KEY,JSON.stringify(CAR))}catch(e){}};
const carRod=()=>Math.floor((CAR.dia-1)/3);              // rodada atual (0 a 10)
const carTipo=d=>['jogo','descanso','treino'][((d??CAR.dia)-1)%3];
const carMeuJogo=(r=carRod())=>CAR.rod[r]&&CAR.rod[r].find(j=>j.a===CAR.clube||j.b===CAR.clube);
const carAdv=j=>j.a===CAR.clube?j.b:j.a;
// tabela: um sorteio novo a cada temporada (método do círculo: todos se enfrentam uma vez em 11 rodadas)
function carCalendario(){
  let t=CLUBES.map((_,i)=>i);for(let i=t.length-1;i>0;i--){const k=Math.random()*(i+1)|0;[t[i],t[k]]=[t[k],t[i]]}
  const rod=[];for(let r=0;r<RODADAS;r++){const js=[];for(let i=0;i<6;i++)js.push({a:t[i],b:t[11-i],pa:null,pb:null});rod.push(js);t=[t[0],t[11],...t.slice(1,11)]}
  return rod;
}
function carNova(clube,manterParceiro,contrato){
  if(CAR)carGarante();
  const ent=manterParceiro&&CAR&&CAR.clube===clube?CAR.ent:20,temp=CAR?(CAR.temp||1)+(CAR.fim?1:0):1,rep=CAR?CAR.rep:REPUT.inicio;
  const clubes=[...((CAR&&CAR.clubes)||[])];if(!clubes.length||clubes[clubes.length-1].k!==clube)clubes.push({k:clube,temp});
  CAR={clube,temp,dia:1,energia:100,ent,rod:carCalendario(),tab:CLUBES.map(()=>({j:0,v:0,d:0,pp:0,pc:0,pts:0})),fim:false,premio:null,titulos:(CAR&&CAR.titulos)||0,
    rep,contrato:contrato||{anos:2,salario:salarioDe(clube,rep)},pedido:false,propostas:null,renova:null,ganhos:0,clubes};
  carSalva();carCard();
}
function carRegistra(j,pa,pb){
  j.pa=pa;j.pb=pb;const A=CAR.tab[j.a],B=CAR.tab[j.b];
  A.j++;B.j++;A.pp+=pa;A.pc+=pb;B.pp+=pb;B.pc+=pa;
  if(pa>pb){A.v++;B.d++;A.pts+=3}else{B.v++;A.d++;B.pts+=3}
}
// simulação pela força: quanto maior a diferença, mais chance de vencer e mais folgado o placar
const carPVence=(fa,fb)=>1/(1+Math.pow(10,(fb-fa)/12));
function carPlacar(fa,fb){const p=carPVence(fa,fb),aVence=Math.random()<p,perto=1-Math.abs(p-.5)*1.4;
  const perd=Math.max(0,Math.min(WIN-1,Math.round((WIN-1)*perto*(.35+Math.random()*.75))));return aVence?[WIN,perd]:[perd,WIN]}
// a sua dupla: metade o clube, metade você (geral + 25 deixa na mesma escala), e ainda o entrosamento e a energia
const carMinhaForca=()=>CLUBES[CAR.clube].f*.5+(geral(PERFIL.atr)+25)*.5+(CAR.ent-50)*.06+(CAR.energia-60)*.05;
const carForca=t=>t===CAR.clube?carMinhaForca():CLUBES[t].f;
function carSimulaResto(r){for(const j of CAR.rod[r])if(j.pa==null){const [a,b]=carPlacar(carForca(j.a),carForca(j.b));carRegistra(j,a,b)}}
function carClassif(){return CLUBES.map((_,i)=>i).sort((x,y)=>{const a=CAR.tab[x],b=CAR.tab[y];
  return b.pts-a.pts||b.v-a.v||(b.pp-b.pc)-(a.pp-a.pc)||b.pp-a.pp||CLUBES[y].f-CLUBES[x].f})}
const carPos=()=>carClassif().indexOf(CAR.clube)+1;
// energia e entrosamento depois do jogo; e passa para o dia seguinte (ou fecha a temporada)
function carDepoisDoJogo(venceu){
  carGarante();
  CAR.energia=clamp(CAR.energia+ENERGIA.jogo,0,100);CAR.ent=clamp(CAR.ent+(venceu?8:5),0,100);
  CAR.rep=clamp(CAR.rep+(venceu?REPUT.vitoria:REPUT.derrota),0,100);
  const sal=CAR.contrato.salario;PERFIL.moedas+=sal;CAR.ganhos=(CAR.ganhos||0)+sal;salvaPerfil();perfilLobby(); // salário da rodada
  carSimulaResto(carRod());
  if(carRod()>=RODADAS-1)carFechaTemporada();else CAR.dia++;
  carSalva();carCard();return sal;
}
function carFechaTemporada(){
  const pos=carPos();CAR.fim=true;CAR.pos=pos;
  const pr=pos===1?{nome:'Campeão brasileiro',xp:300,moedas:300}:pos<=4?{nome:pos+'º lugar no Brasileirão',xp:150,moedas:120}:{nome:pos+'º lugar no Brasileirão',xp:50,moedas:40};
  if(pos===1)CAR.titulos=(CAR.titulos||0)+1;
  CAR.rep=clamp(CAR.rep+(pos===1?REPUT.campeao:pos<=4?REPUT.g4:pos>=10?REPUT.z3:0),0,100);
  // contrato: menos uma temporada; abre a janela de transferências
  CAR.contrato.anos--;CAR.propostas=carGeraPropostas();
  CAR.renova=CAR.contrato.anos<=0?{anos:2,salario:salarioDe(CAR.clube,CAR.rep)}:null; // contrato acabou: o seu clube oferece renovação
  PERFIL.xp+=pr.xp;PERFIL.moedas+=pr.moedas;let subiu=0;
  while(PERFIL.xp>=xpNivel(PERFIL.nivel)){PERFIL.xp-=xpNivel(PERFIL.nivel);PERFIL.nivel++;PERFIL.pontos++;subiu++}
  salvaPerfil();perfilLobby();CAR.premio={...pr,subiu};
}
// ---- partida de verdade: uniformes dos dois clubes, escudo no peito, fôlego pela energia, parceiro pelo entrosamento ----
function carUniformes(adv){
  const me=CLUBES[CAR.clube],ad=adv!=null?CLUBES[adv]:null;
  const L=(base,cam,ber,esc)=>({...base,camisa:cam,bermuda:ber,esc});
  applyLook(P,L(myLook,me.cam,me.ber,ESC_CLUBE(CAR.clube)));applyLook(Q,L(LOOK.Q,me.cam,me.ber,ESC_CLUBE(CAR.clube)));
  if(ad){const [c2,b2]=parecido(me.cam,ad.cam)?ad.alt:[ad.cam,ad.ber];
    applyLook(C1,L(LOOK.C1,c2,b2,ESC_CLUBE(adv)));applyLook(C2,L(LOOK.C2,c2,b2,ESC_CLUBE(adv)));
    $('nps').textContent=me.sig;$('ncs').textContent=ad.sig}
}
function carAtributos(adv){
  const e=CAR.ent;Q.atr={pas:Math.round(40+e*.4),atq:Math.round(50+e*.15),def:Math.round(50+e*.15),fol:50};
  const b=CLUBES[adv].f-25;C1.atr={atq:b+2,def:b,pas:b,fol:b};C2.atr={atq:b,def:b+2,pas:b,fol:b};
  P.stMax=.55+.45*CAR.energia/100;
}
function carLimpa(){delete Q.atr;delete C1.atr;delete C2.atr;delete P.stMax;uniformesNormais()}
function carreiraJogar(){
  const j=carMeuJogo();CR.adv=carAdv(j);CR.jogo=true;carUniformes(CR.adv);carAtributos(CR.adv);
  $('torneio').classList.add('off');start();
}
function carreiraFim(){
  const j=carMeuJogo(),souA=j.a===CAR.clube,venceu=S.ps>S.cs,adv=CR.adv,rodada=carRod()+1;
  carRegistra(j,souA?S.ps:S.cs,souA?S.cs:S.ps);CR.jogo=false;carLimpa();
  const r=recompensa(S.ps,S.cs),sal=carDepoisDoJogo(venceu);r.itens.push(['Salário do '+CLUBES[CAR.clube].nome,0,sal]);r.moedas+=sal;
  const msg=(venceu?'Vitória! ':'Derrota. ')+CLUBES[CAR.clube].sig+' '+S.ps+' x '+S.cs+' '+CLUBES[adv].sig+'  ·  +'+r.xp+' XP  ·  +'+r.moedas+' moedas';
  telaFim({tipo:'Brasileirão · Rodada '+rodada+' de '+RODADAS,tit:venceu?'Vitória!':'Derrota',ok:venceu,
    plc:{a:CLUBES[CAR.clube].nome,b:CLUBES[adv].nome,pa:S.ps,pb:S.cs,ia:escImgC(ESC_CLUBE(CAR.clube)),ib:escImgC(ESC_CLUBE(adv))},r,btns:[['Continuar',()=>carreiraCentral(msg),true]]});
}
function carreiraSimular(){
  const j=carMeuJogo(),adv=carAdv(j),[a,b]=carPlacar(carMinhaForca(),CLUBES[adv].f),venceu=a>b;
  carRegistra(j,j.a===CAR.clube?a:b,j.a===CAR.clube?b:a);
  const xp=10+(venceu?20:0),moedas=5+(venceu?15:0);PERFIL.xp+=xp;PERFIL.moedas+=moedas;let subiu=0;
  while(PERFIL.xp>=xpNivel(PERFIL.nivel)){PERFIL.xp-=xpNivel(PERFIL.nivel);PERFIL.nivel++;PERFIL.pontos++;subiu++}salvaPerfil();perfilLobby();
  const sal=carDepoisDoJogo(venceu);
  carreiraCentral('Simulado: '+(venceu?'vitória ':'derrota ')+CLUBES[CAR.clube].sig+' '+a+' x '+b+' '+CLUBES[adv].sig+'  ·  +'+xp+' XP  ·  +'+(moedas+sal)+' moedas (salário '+sal+')');
  if(subiu||PERFIL.pontos)setTimeout(()=>abreNivel(subiu),600);
}
// ---- dias sem jogo ----
function carreiraDescansar(){CAR.energia=clamp(CAR.energia+ENERGIA.descanso,0,100);CAR.dia++;carSalva();carreiraCentral('Dia de descanso: a energia subiu para '+CAR.energia+'.')}
function carreiraFolga(){CAR.energia=clamp(CAR.energia+ENERGIA.folga,0,100);CAR.dia++;carSalva();carreiraCentral('Você pulou o treino: +'+ENERGIA.folga+' de energia, sem evolução.')}
function carreiraTreino(ex){CR.treino=true;carUniformes(null);treinoComeca(ex)}
function carreiraTreinoFim(ok,r,txt,info){
  CR.treino=false;carLimpa();S.state='over';
  CAR.energia=clamp(CAR.energia+ENERGIA.treino,0,100);CAR.ent=clamp(CAR.ent+4,0,100);CAR.dia++;carSalva();carCard();perfilLobby();
  const ex=r.itens.find(i=>/ \+1$/.test(i[0]));
  const msg=(ok?'Treino concluído! ':'Treino não concluído. ')+txt+(ex?'  ·  '+ex[0]:'')+(ok?'  ·  +'+r.xp+' XP':'')+'  ·  entrosamento +4';
  telaFim({tipo:'Carreira · dia de treino',tit:ok?'Treino concluído!':'Treino não concluído',ok,...(info||{}),stats:[...((info&&info.stats)||[]).slice(0,2),['Entrosamento','+4']],r,btns:[['Continuar',()=>carreiraCentral(msg),true]]});
}
// ---- escolha do clube: o boneco veste o uniforme, como na Copa ----
let selClube=0;
function provaClube(k){const c=CLUBES[k];VITR_LOOK={...myLook,camisa:c.cam,bermuda:c.ber,esc:ESC_CLUBE(k)};applyLook(P,VITR_LOOK)}
function carreiraEscolha(){
  $('torneio').classList.remove('car');CR.escolha=true;if(CAR)selClube=CAR.clube;
  S.state='copa';P.x=0;P.z=6*F;P.vx=P.vz=0;editSpin=0;pertoHi();wrap.classList.add('editing');$('torneio').classList.add('lado');
  $('tt').textContent='Seu clube';$('ts').textContent='Brasileirão: 11 rodadas, todos contra todos. Arraste o jogador para girar.';
  $('tcorpo').innerHTML='<div class="tgrid">'+CLUBES.map((c,k)=>`<button class="tsel${k===selClube?' on':''}" data-c="${k}"><img src="${escImgC(ESC_CLUBE(k))}" alt="">${c.nome}</button>`).join('')+'</div>';
  $('tbtns').innerHTML='<button class="pri" data-car="conf">Assinar com o clube</button><button class="sec" data-car="menu">Voltar</button>';
  provaClube(selClube);$('menu').classList.add('off');$('torneio').classList.remove('off');
}
// ---- central da carreira ----
let carAba='hoje';
const barra=(v,cor)=>`<span class="cbar"><i style="width:${v}%;background:${cor}"></i></span>`;
const ICO={descanso:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/></svg>',
  treino:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>'};
function carreiraCentral(msg){
  carGarante();saiVitrine();const t=$('torneio');t.classList.add('car');t.classList.remove('lado');
  const c=CLUBES[CAR.clube],r=carRod(),tipo=carTipo(),j=!CAR.fim&&carMeuJogo(),adv=j?carAdv(j):null,eu=CAR.tab[CAR.clube],jogou=eu.j>0;
  $('tt').textContent='';$('ts').textContent='';
  const enCor=CAR.energia>60?'#2fdf6a':CAR.energia>30?'#ffd23f':'#ff5a5a',folMax=Math.round(55+45*CAR.energia/100);
  const posDe=k=>carClassif().indexOf(k)+1;
  // próximo jogo (aparece nos dias de descanso e treino)
  const pj=!CAR.fim&&tipo!=='jogo'&&carMeuJogo(r+1),pa=pj?carAdv(pj):null,pd=r*3+4;
  const proxJogo=pj?`<div class="cpj"><small>Próximo jogo · dia ${pd}</small><div class="cpjl"><img src="${escImgC(ESC_CLUBE(CAR.clube))}" alt=""><b>${c.sig}</b><em>x</em><b>${CLUBES[pa].sig}</b><img src="${escImgC(ESC_CLUBE(pa))}" alt=""><span>${jogou?'Eles estão em '+posDe(pa)+'º lugar':CLUBES[pa].nome}</span></div></div>`:'';
  // card do dia: o que fazer hoje, com os botões dentro
  let hoje='',jan='';
  if(CAR.fim){const p=CAR.premio||{},ct=CAR.contrato,props=CAR.propostas||[];
    // fica no clube: renovação (se o contrato acabou) ou segue o contrato atual
    const fica=CAR.renova?`<div class="prop fica"><img src="${escImgC(ESC_CLUBE(CAR.clube))}" alt=""><div><b>Renovar com o ${c.nome}</b><small>${CAR.renova.salario} moedas por rodada · ${CAR.renova.anos} temporadas · parceiro ${c.par}</small></div><button class="pri" data-car="fica">Renovar</button></div>`
      :`<div class="prop fica"><img src="${escImgC(ESC_CLUBE(CAR.clube))}" alt=""><div><b>Ficar no ${c.nome}</b><small>Contrato atual: ${ct.salario} moedas por rodada · ${ct.anos} ${ct.anos>1?'temporadas':'temporada'} restante${ct.anos>1?'s':''}</small></div><button class="pri" data-car="fica">Ficar</button></div>`;
    hoje=`<div class="cdia fim"><small>Fim da temporada ${CAR.temp}</small><b>${CAR.pos===1?'Campeão brasileiro!':CAR.pos+'º lugar'}</b>
    <p>${p.nome?p.nome+' · +'+p.xp+' XP · +'+p.moedas+' moedas':''}${CAR.ganhos?' · salários na temporada: '+CAR.ganhos+' moedas':''}</p>
    <p>A janela de transferências está aberta${props.length?': '+props.length+(props.length>1?' propostas':' proposta')+' esperando você.':'.'}</p>
    <div class="cacoes"><button class="pri" data-car="aba" data-aba="contrato">Ver a janela ▸</button></div></div>`;
    jan=`<div class="cjan"><h5>Janela de transferências</h5><p class="jsub">${props.length?props.length+(props.length>1?' clubes querem':' clube quer')+' você'+(CAR.pedido?' (você pediu para ser negociado)':'')+'.':'Nenhum clube fez proposta nesta janela.'+(CAR.pedido?'':' Pedir para ser negociado durante a temporada atrai mais clubes.')}</p>
      ${props.map((q,i)=>`<div class="prop"><img src="${escImgC(ESC_CLUBE(q.k))}" alt=""><div><b>${CLUBES[q.k].nome}</b><small>${q.salario} moedas por rodada · ${q.anos} ${q.anos>1?'temporadas':'temporada'} · parceiro ${CLUBES[q.k].par}</small></div><button class="sec" data-car="aceita" data-i="${i}">Aceitar</button></div>`).join('')}
      ${fica}</div>`}
  else if(tipo==='jogo'){hoje=`<div class="cdia"><small>Hoje é dia de jogo · Rodada ${r+1} de ${RODADAS}</small>
    <div class="cvs"><span><img src="${escImgC(ESC_CLUBE(CAR.clube))}" alt="">${c.sig}<small>${posDe(CAR.clube)}º · ${c.nome}</small></span><em>x</em>
      <span><img src="${escImgC(ESC_CLUBE(adv))}" alt="">${CLUBES[adv].sig}<small>${posDe(adv)}º · ${CLUBES[adv].nome}</small></span></div>
    <div class="cacoes"><button class="pri" data-car="jogar">Jogar partida ▸</button><button class="sec" data-car="simular">Simular</button></div></div>`}
  else if(tipo==='descanso')hoje=`<div class="cdia"><small>Hoje é dia de descanso</small><b>Recuperar</b><p>Descansar devolve +${ENERGIA.descanso} de energia para o próximo jogo.</p>${proxJogo}
    <div class="cacoes"><button class="pri" data-car="descansar">Descansar ▸</button></div></div>`;
  else hoje=`<div class="cdia"><small>Hoje é dia de treino</small><b>Escolha o treino</b><p>Concluir dá +1 no atributo. Treinar gasta ${-ENERGIA.treino} de energia e aumenta o entrosamento.</p>
    <div class="cexs">${Object.keys(EXS).map(k=>`<button data-car="tr" data-ex2="${k}"><b>${EXS[k].nome}</b><small>${EXS[k].desc}</small></button>`).join('')}</div>
    ${proxJogo}<div class="cacoes"><button class="sec" data-car="folga">Pular treino (+${ENERGIA.folga} energia)</button></div></div>`;
  // hoje e os próximos 6 dias numa linha do tempo: jogos com o escudo do adversário, descanso e treino só com um ponto
  let prox='';if(!CAR.fim){const fimD=RODADAS*3-2;for(let d=CAR.dia;d<=Math.min(fimD,CAR.dia+6);d++){const tp=carTipo(d),jj=tp==='jogo'&&carMeuJogo(Math.floor((d-1)/3)),ad=jj?carAdv(jj):null;
    prox+=`<div class="tp t-${tp}${d===CAR.dia?' hoje':''}"><div class="tc">${jj?`<img src="${escImgC(ESC_CLUBE(ad))}" alt=""><em>x ${CLUBES[ad].sig}</em>`:''}</div>
      <i class="pt"${jj?` style="background:${corClube(ad)}"`:''}></i><small>${d===CAR.dia?'Hoje':'Dia '+d}</small>${jj?'':`<span>${tp==='descanso'?'Descanso':'Treino'}</span>`}</div>`}}
  const cl=carClassif();
  const tab=`<table class="ctab"><thead><tr><th></th><th>Clube</th><th>Pts</th><th>J</th><th>V</th><th>D</th><th>PP</th><th>PC</th><th>S</th></tr></thead><tbody>`+
    cl.map((k,i)=>{const s=CAR.tab[k];return `<tr class="${k===CAR.clube?'eu':''}${i===0&&jogou?' lider':''}"><td>${i+1}</td><td><img src="${escImgC(ESC_CLUBE(k))}" alt="">${CLUBES[k].nome}</td><td><b>${s.pts}</b></td><td>${s.j}</td><td>${s.v}</td><td>${s.d}</td><td>${s.pp}</td><td>${s.pc}</td><td>${s.pp-s.pc>0?'+':''}${s.pp-s.pc}</td></tr>`}).join('')+'</tbody></table>';
  const num=(n,v,hl)=>`<div class="cnum${hl?' hl':''}"><small>${n}</small><b>${v}</b></div>`;
  // pedaços de cada aba
  const cond=`<div class="ccond"><h5>Condição</h5>
        <div class="cl" title="Fôlego máximo na partida: ${folMax}%"><span>Energia</span><i><u style="width:${CAR.energia}%;background:${enCor}"></u></i><b>${CAR.energia}</b></div>
        <div class="cl" title="Entrosamento com ${c.par}: quanto maior, melhores os passes do parceiro"><span>Entrosamento</span><i><u style="width:${CAR.ent}%;background:#4f86ff"></u></i><b>${CAR.ent}</b></div></div>`;
  // mini tabela: os 4 primeiros e você
  const mini=cl.map((k,i)=>[k,i]).filter(([k,i])=>i<4||k===CAR.clube);
  const resumo=`<div class="ccond cres"><h5>Classificação</h5>${mini.map(([k,i])=>`<div class="mr${k===CAR.clube?' eu':''}"><em>${i+1}</em><img src="${escImgC(ESC_CLUBE(k))}" alt=""><span>${CLUBES[k].nome}</span><b>${CAR.tab[k].pts}</b><small>pts</small></div>`).join('')}
      <button class="lk" data-car="aba" data-aba="tabela">Ver tabela completa ▸</button></div>`;
  const contr=`<div class="ccond ccontr"><h5>Contrato</h5>
        <div class="kv"><span>Clube</span><b>${c.nome} · parceiro ${c.par}</b></div>
        <div class="kv"><span>Salário</span><b>${CAR.contrato.salario} moedas por rodada</b></div>
        <div class="kv"><span>Duração</span><b>${CAR.fim?'janela aberta':CAR.contrato.anos>1?'mais '+(CAR.contrato.anos-1)+(CAR.contrato.anos>2?' temporadas':' temporada')+' depois desta':'até o fim desta temporada'}</b></div>
        <div class="cl" title="Reputação: sobe com vitórias e boas campanhas. Quanto maior, mais (e maiores) clubes fazem proposta na janela."><span>Reputação</span><i><u style="width:${CAR.rep}%;background:#ffc94a"></u></i><b>${CAR.rep}</b></div>
        ${CAR.fim?'':CAR.pedido?`<div class="ped on"><span>Você pediu para ser negociado. Na janela, mais clubes vão te procurar.</span><button data-car="pedido">Retirar pedido</button></div>`
          :`<div class="ped"><span>Quer sair do ${c.nome}? Mais clubes te procuram na janela, mas o clima com ${c.par} esfria.</span><button data-car="pedido">Pedir para ser negociado</button></div>`}</div>`;
  const hist=`<div class="ccond chist"><h5>Sua carreira</h5>${(CAR.clubes||[]).map((h,i,a)=>{const ate=i<a.length-1?a[i+1].temp-1:CAR.temp;
      return `<div class="mr"><img src="${escImgC(ESC_CLUBE(h.k))}" alt=""><span>${CLUBES[h.k].nome}</span><small>${h.temp===ate?'Temporada '+h.temp:'Temporadas '+h.temp+' a '+ate}${i===a.length-1?' · atual':''}</small></div>`}).join('')}
      <div class="kv"><span>Títulos brasileiros</span><b>${CAR.titulos||0}</b></div></div>`;
  if(!['hoje','tabela','contrato'].includes(carAba))carAba='hoje';
  const aba=(k,n,dot)=>`<button class="${carAba===k?'on':''}" data-car="aba" data-aba="${k}">${n}${dot?'<i class="dot"></i>':''}</button>`;
  const corpo=carAba==='tabela'?`<div class="cpane">${tab}</div>`
    :carAba==='contrato'?`<div class="cgrid c2">${CAR.fim?jan:contr}<div class="ccol">${CAR.fim?contr:''}${hist}</div></div>`
    :`<div class="cgrid c2">${hoje}<div class="ccol">${cond}${prox?`<div class="ctl"><h5>Próximos dias</h5><div class="linha">${prox}</div></div>`:resumo}</div></div>`;
  $('tcorpo').innerHTML=`<div class="ctopo"><img src="${escImgC(ESC_CLUBE(CAR.clube))}" alt=""><div><h2>${c.nome}</h2><span>Brasileirão · Temporada ${CAR.temp} · Dia ${CAR.dia}${CAR.titulos?' · '+CAR.titulos+(CAR.titulos>1?' títulos':' título'):''}</span></div>
      <div class="cnums">${num('Posição',jogou?carPos()+'º':'—',true)}${num('Pontos',eu.pts)}${num('Rodada',Math.min(r+1,RODADAS)+'/'+RODADAS)}${num('V · D',eu.v+' · '+eu.d)}</div></div>
    <div class="cabas">${aba('hoje','Hoje')}${aba('tabela','Tabela')}${aba(CAR.fim?'contrato':'contrato',CAR.fim?'Janela de transferências':'Contrato',CAR.fim&&(CAR.propostas||[]).length)}</div>
    ${msg?`<div class="cmsg">${msg}</div>`:''}
    ${corpo}`;
  $('tbtns').innerHTML='<button class="sec" data-car="menu">Voltar ao menu</button>';
  $('menu').classList.add('off');t.classList.remove('off');
}
function carCard(){if(typeof lobbyTiles==='function')lobbyTiles()}
$('car').addEventListener('click',()=>{if(CAR)carreiraCentral();else carreiraEscolha()});
$('torneio').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.c!=null){selClube=+b.dataset.c;document.querySelectorAll('.tsel').forEach(x=>x.classList.toggle('on',+x.dataset.c===selClube));return provaClube(selClube)}
  const a=b.dataset.car;if(!a)return;
  if(a==='conf'){const k=selClube;saiVitrine();carNova(k,true);return carreiraCentral('Bem-vindo ao '+CLUBES[k].nome+'! Seu parceiro de dupla é '+CLUBES[k].par+'.')}
  if(a==='menu'){saiVitrine();$('torneio').classList.add('off');$('torneio').classList.remove('car');S.state='menu';noLobby();return}
  if(a==='aba'){carAba=b.dataset.aba;return carreiraCentral()}
  if(a==='jogar')return carreiraJogar();
  if(a==='simular')return carreiraSimular();
  if(a==='descansar')return carreiraDescansar();
  if(a==='folga')return carreiraFolga();
  if(a==='tr'){$('torneio').classList.remove('car');return carreiraTreino(b.dataset.ex2)}
  if(a==='nova'||a==='fica'||a==='aceita')carAba='hoje';
  if(a==='nova'||a==='fica'){const ct=CAR.renova||CAR.contrato,renovou=!!CAR.renova;carNova(CAR.clube,true,{anos:ct.anos,salario:ct.salario});
    return carreiraCentral((renovou?'Contrato renovado com o '+CLUBES[CAR.clube].nome+'. ':'')+'Temporada '+CAR.temp+' começando. Tabela nova, energia cheia.')}
  if(a==='aceita'){const q=CAR.propostas[+b.dataset.i],de=CLUBES[CAR.clube].nome;carNova(q.k,false,{anos:q.anos,salario:q.salario});
    return carreiraCentral(`Transferência fechada: você saiu do ${de} e assinou com o ${CLUBES[q.k].nome} por ${q.anos} ${q.anos>1?'temporadas':'temporada'} (${q.salario} moedas por rodada). Seu novo parceiro é ${CLUBES[q.k].par}.`)}
  if(a==='pedido'){if(CAR.pedido){CAR.pedido=false;carSalva();return carreiraCentral('Você retirou o pedido de negociação.')}
    CAR.pedido=true;CAR.ent=clamp(CAR.ent-10,0,100);carSalva();return carreiraCentral(`Pedido feito: na janela, mais clubes vão te procurar. O clima com ${CLUBES[CAR.clube].par} esfriou (entrosamento -10).`)}
});
