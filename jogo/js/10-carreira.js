// Carreira: ligas (Brasileirão e as 5 europeias), Estadual, Libertadores, Champions League e Copa do Mundo;
// calendário, tabela, entrosamento, contrato, reputação, janela, notícias e a central
// (parte 10 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html; clubes e ligas ficam em dados/)

// ===== ritmo: jogo → treino (nas semanas de copa: jogo → jogo → treino); CAR fica salvo no navegador; CR guarda a partida ou o treino em andamento =====
// a condição do jogador na carreira é só o entrosamento com o parceiro (energia e lesões saíram do jogo)
const CAR_KEY='futevolei.carreira.v1',RODADAS=11;
// salário (moedas por jogo) = base + pela força do clube + pela sua reputação. Ajuste estes números à vontade.
const SALARIO={base:8,porForca:1.4,porRep:.25};
// reputação (0 a 100): sobe com vitórias e boas campanhas; é ela que decide quem faz proposta
const REPUT={inicio:25,vitoria:2,derrota:-1,campeao:12,g4:5,z3:-4,pedido:15};
const salarioDe=(k,rep)=>Math.max(5,Math.round(SALARIO.base+(CLUBES[k].f-66)*SALARIO.porForca+rep*SALARIO.porRep));
const exigencia=k=>(CLUBES[k].f-66)*3.2; // quanto de "atratividade" cada clube exige para te contratar
// competições: liga (a do seu clube), est (Estadual, só no Brasil), lib (Libertadores), ucl (Champions League), cdm (Copa do Mundo)
// cdb (Copa do Brasil) e ver (Torneio de Verão) só existem em carreiras salvas antes de saírem do jogo
const COMP_NOME={est:'Estadual',lib:'Libertadores',ucl:'Champions League',cdm:'Copa do Mundo',cdb:'Copa do Brasil',ver:'Torneio de Verão'};
const COMP_CURTO={est:'Estadual',lib:'Libertadores',ucl:'Champions',cdm:'Seleção',cdb:'Copa do Brasil',ver:'Verão'};
const COMP_COR={liga:'#4f86ff',est:'#2fdf6a',lib:'#ffc94a',ucl:'#9d8cff',cdm:'#1fd1a0',cdb:'#ffc94a',ver:'#ff8a3d'};
// prêmio de cada título (ajustável): XP, moedas e reputação
const PREMIO_COPA={est:{xp:120,moedas:100,rep:4},lib:{xp:300,moedas:300,rep:10},ucl:{xp:350,moedas:350,rep:12},cdm:{xp:400,moedas:400,rep:15},cdb:{xp:250,moedas:250,rep:8},ver:{xp:100,moedas:150,rep:3}};
// prêmios individuais no fim de cada temporada (ajustável): XP, moedas e reputação
const PREMIO_IND={bola:{xp:300,moedas:300,rep:10},craque:{xp:150,moedas:150,rep:6},artilheiro:{xp:80,moedas:80,rep:3},dupla:{xp:50,moedas:50,rep:2}};
// multa rescisória para sair com contrato em andamento: salário × este número × temporadas que faltam (metade se você pediu para ser negociado)
const MULTA={porTemporada:3};
// símbolo da moeda (o mesmo do topo da tela) para usar no meio de textos e botões
const ICO_MOEDA='<svg class="icmoeda" viewBox="0 0 24 24" aria-label="moedas"><circle cx="12" cy="12" r="10" fill="#f2b01e"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#0b0f14" stroke-width="2"/></svg>';
// negociação na janela: chance de o clube aceitar = base + interesse do clube (de 15% a 85%)
const NEGOCIA={base:.35,aumento:.2,contra:.1};
let CST=null; // seus números na partida de carreira em andamento (o jogo conta: pontos, aces e defesas)
// Seleção: Copa do Mundo a cada 2 temporadas (nas pares), depois da liga. Convocação pela reputação ou pela campanha.
const SELECAO={cada:2,rep:40,top:3};
// jogos das copas continentais: no dia de descanso depois das rodadas 2, 4, 6 e 8 da liga (semana com 2 jogos)
const COPA_SLOTS=[1,3,5,7];
// "time" pode ser clube (índice em CLUBES) ou seleção (100 + índice em SELECOES)
const BRASIL=100;
const T=k=>k>=100?{...SELECOES[k-100],sig:SELECOES[k-100].id.toUpperCase(),par:'seu parceiro da Seleção'}:{art:'o',...CLUBES[k]};
const oT=k=>T(k).art+' '+T(k).nome,OT=k=>{const s=oT(k);return s[0].toUpperCase()+s.slice(1)}; // "o Flamengo", "a Juventus"
const doT=k=>(T(k).art==='a'?'da ':'do ')+T(k).nome,noT=k=>(T(k).art==='a'?'na ':'no ')+T(k).nome,aoT=k=>(T(k).art==='a'?'à ':'ao ')+T(k).nome;
const tEsc=k=>k>=100?k-100:ESC_CLUBE(k);
const tUrl=k=>k>=100?escImgC(k-100):escUrlK(k);
const tImg=k=>`<img src="${tUrl(k)}" alt="">`;
const tCor=k=>k>=100?SELECOES[k-100].cam:corClube(k);
const carEu=c=>c==='cdm'?BRASIL:CAR.clube;
const ligaDe=k=>CLUBES[k].liga;
const CLUBES_DA={};const clubesDa=l=>CLUBES_DA[l]||(CLUBES_DA[l]=CLUBES.map((c,k)=>c.liga===l?k:-1).filter(k=>k>=0));
const sorteia=(a,b)=>a+Math.random()*(b-a);
const embaralha=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const k=Math.random()*(i+1)|0;[a[i],a[k]]=[a[k],a[i]]}return a};
const pares=l=>{const o=[];for(let i=0;i<l.length;i+=2)o.push({a:l[i],b:l[i+1],pa:null,pb:null});return o};

// cada carreira tem um código (recomeçar do zero = carreira nova); vai junto em tudo que a carreira manda para o servidor
const novoIdCar=()=>'car-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const carEv=o=>{if(!CAR.id)CAR.id=novoIdCar();srvEv({car:CAR.id,temporada:CAR.temp,clube:CLUBES[CAR.clube]?CLUBES[CAR.clube].nome:'',...o})};
let CAR=null;try{const v=JSON.parse(localStorage.getItem(CAR_KEY)||'null');if(v&&(v.L||(v.rod&&v.tab)))CAR=v}catch(e){}
// resumo da carreira para o banco (tabelas carreiras e temporadas), já com os nomes de clube, liga e copas
const PREMIO_NOME={bola:'Bola de Ouro',craque:'Craque da liga',artilheiro:'Artilheiro',dupla:'Dupla da temporada'};
function carResumo(){if(!CAR)return null;carGarante();
  const nm=k=>CLUBES[k]?CLUBES[k].nome:null,lg=l=>LIGAS[l]?LIGAS[l].nome:null,H=CAR.hist||[],
    S0=CAR.fim?{}:(CAR.stat||{}), // temporada terminada já está no histórico (não conta duas vezes)
    soma=f=>H.reduce((a,h)=>a+(+f(h)||0),0),st=(h,k)=>h.st?h.st[k]:0;
  return {id:CAR.id,clube:nm(CAR.clube),liga:lg(CAR.liga),temporada:CAR.temp,salario:CAR.contrato?CAR.contrato.salario:0,reputacao:Math.round(CAR.rep||0),
    jogos:soma(h=>(h.v||0)+(h.d||0))+(S0.j||0),vitorias:soma(h=>h.v)+(S0.v||0),pontos:soma(h=>st(h,'pts'))+(S0.pts||0),aces:soma(h=>st(h,'aces'))+(S0.aces||0),defesas:soma(h=>st(h,'def'))+(S0.def||0),
    temporadas:H.map(h=>({temporada:h.temp,clube:nm(h.k),liga:lg(h.liga),posicao:h.pos,estadual:h.est?(h.estN||'Estadual')+': '+h.est:null,
      copa:h.copa&&h.cont?COMP_NOME[h.copa]+': '+h.cont:null,copa_mundo:h.cdm&&h.cdm!=='Não disputou'?h.cdm:null,vitorias:h.v||0,derrotas:h.d||0,
      pontos:st(h,'pts')||0,aces:st(h,'aces')||0,defesas:st(h,'def')||0,premios:(h.prem||[]).map(p=>{const x=(CAR.ind||[]).find(i=>i.temp===h.temp&&i.p===p);return x?x.nome:PREMIO_NOME[p]||p}).join(', ')||null}))}}
const carSalva=()=>{try{localStorage.setItem(CAR_KEY,JSON.stringify(CAR))}catch(e){}};
// ---- ligas: todas as 6 rodam a temporada inteira (para as classificações e as vagas nas copas) ----
const LG=(l=CAR.liga)=>CAR.L[l];
const tabDe=k=>CAR.L[ligaDe(k)].tab[k];
const carEuTab=()=>tabDe(CAR.clube);
const novaTab=l=>{const t={};for(const k of clubesDa(l))t[k]={j:0,v:0,d:0,pp:0,pc:0,pts:0};return t};
// um sorteio novo a cada temporada (método do círculo: todos se enfrentam uma vez)
function carCalendario(l){
  let t=embaralha(clubesDa(l));const n=t.length,rod=[];
  for(let r=0;r<n-1;r++){const js=[];for(let i=0;i<n/2;i++)js.push({a:t[i],b:t[n-1-i],pa:null,pb:null});rod.push(js);t=[t[0],t[n-1],...t.slice(1,n-1)]}
  return rod}
const carNovasLigas=()=>{const L={};for(const l of LIGAS_JOGAVEIS)L[l]={rod:carCalendario(l),tab:novaTab(l)};return L};
const nRod=()=>LG().rod.length;
const carMeuJogo=r=>LG().rod[r]&&LG().rod[r].find(j=>j.a===CAR.clube||j.b===CAR.clube);
const carAdv=(j,c)=>{const eu=carEu(c);return j.a===eu?j.b:j.a};
const eMeu=(j,c)=>{const eu=carEu(c);return j.a===eu||j.b===eu};
// saves antigos: ganham o que foi aparecendo nas fases (contrato, calendário, títulos, várias ligas...)
function carGarante(){if(!CAR)return;if(!CAR.id)CAR.id=novoIdCar();
  if(!CAR.L){CAR.liga='bra';CAR.L={bra:{rod:CAR.rod,tab:CAR.tab}};for(const l of LIGAS_JOGAVEIS)if(l!=='bra')CAR.L[l]={rod:carCalendario(l),tab:novaTab(l)};
    delete CAR.rod;delete CAR.tab;CAR.ult=CAR.ultClass?{bra:CAR.ultClass}:{};delete CAR.ultClass;
    for(const s of CAR.cal||[]){if(s.c==='bra')s.c='liga';if(s.b==='bra')s.b='liga'}
    for(const x of CAR.conq||[])if(x.c==='bra'){x.c='liga';x.liga='bra'}}
  if(!CAR.liga)CAR.liga=ligaDe(CAR.clube);if(!CAR.ult)CAR.ult={};
  if(CAR.rep==null)CAR.rep=REPUT.inicio;if(!CAR.contrato)CAR.contrato={anos:2,salario:salarioDe(CAR.clube,CAR.rep)};if(!CAR.clubes)CAR.clubes=[{k:CAR.clube,temp:CAR.temp}];
  if(!CAR.cal){CAR.cal=carCalAntigo();CAR.comp={}}if(!CAR.comp)CAR.comp={};if(!CAR.tit)CAR.tit={};
  if(!CAR.conq){CAR.conq=[];const k0=CAR.clubes.length===1?CAR.clubes[0].k:null;
    for(let i=0;i<(CAR.titulos||0)-(CAR.fim&&CAR.pos===1?1:0);i++)CAR.conq.push({c:'liga',liga:'bra',k:k0,temp:null,nome:'Brasileirão'});
    if(CAR.fim&&CAR.pos===1)CAR.conq.push({c:'liga',liga:'bra',k:CAR.clube,temp:CAR.temp,nome:'Brasileirão'});
    for(const c of ['est','cdb','ver'])for(let i=0;i<(CAR.tit[c]||0);i++)CAR.conq.push({c,k:k0,temp:null,nome:COMP_NOME[c]})}
  if(!CAR.hist)CAR.hist=[];if(CAR.sv==null){CAR.sv=carEuTab().v;CAR.sd=carEuTab().d}
  if(!CAR.news)CAR.news=[];if(CAR.repIni==null)CAR.repIni=CAR.rep;if(CAR.moedasT==null)CAR.moedasT=CAR.ganhos||0;
  delete CAR.lesao;delete CAR.energia;delete CAR.nLes; // energia e lesões saíram
  if(!CAR.stat)CAR.stat={j:CAR.sv+CAR.sd,v:CAR.sv,pts:0,aces:0,def:0,lj:0,lpts:0};if(!CAR.ind)CAR.ind=[];
  if(!CAR.fim&&carTipo()==='descanso')carAvanca()} // carreira antiga parada num dia de descanso: segue para o próximo
// propostas da janela: clubes das 6 ligas que se interessam pela sua reputação e pela campanha (pedir para ser negociado ajuda)
function carGeraPropostas(){
  const at=CAR.rep*.7+(13-CAR.pos)*2.5+(CAR.pedido?REPUT.pedido:0);
  const outros=LIGAS_JOGAVEIS.flatMap(clubesDa).filter(k=>k!==CAR.clube);
  let ok=embaralha(outros.filter(k=>at+sorteia(-12,12)>=exigencia(k))).slice(0,CAR.pedido?4:3).sort((x,y)=>CLUBES[y].f-CLUBES[x].f);
  if(CAR.pedido&&!ok.length)ok=[outros.sort((x,y)=>exigencia(x)-exigencia(y))[0]]; // quem pede sempre recebe ao menos uma
  return ok.map(k=>({k,salario:salarioDe(k,CAR.rep)+Math.round(sorteia(0,6)),anos:1+(Math.random()*3|0),int:at-exigencia(k)}));
}
// ---- calendário da temporada: um item por dia ----
// {t:'jogo',c:'est'|'liga'|'lib'|'ucl'|'cdm',k:rodada ou fase,b:bloco} · {t:'treino',b}
// (carreiras antigas ainda têm dias {t:'descanso'}: eles passam sozinhos)
function carMontaCal(liga,temp){const cal=[],copa=LIGAS[liga].copa,sel=temp%SELECAO.cada===0;
  if(LIGAS[liga].estadual)cal.push({t:'jogo',c:'est',k:0,b:'est'},{t:'treino',b:'est'},{t:'jogo',c:'est',k:1,b:'est'},{t:'treino',b:'est'});
  const n=clubesDa(liga).length-1;
  for(let r=0;r<n;r++){const ci=COPA_SLOTS.indexOf(r);cal.push({t:'jogo',c:'liga',k:r,b:'liga'});
    if(r<n-1){if(ci>=0)cal.push({t:'jogo',c:copa,k:ci,b:'liga'});cal.push({t:'treino',b:'liga'})} // semana de copa: 2 jogos seguidos
    else if(sel)cal.push({t:'treino',b:'cdm'})}
  // Copa do Mundo (só acontece se você for convocado; senão a temporada termina com a liga)
  if(sel)for(let k=0;k<3;k++){cal.push({t:'jogo',c:'cdm',k,b:'cdm'});if(k<2)cal.push({t:'treino',b:'cdm'})}
  return cal}
// temporada começada antes da fase 3: só o Brasileirão, no ritmo antigo
function carCalAntigo(){const cal=[];for(let r=0;r<RODADAS;r++){cal.push({t:'jogo',c:'liga',k:r,b:'liga'});if(r<RODADAS-1)cal.push({t:'descanso',b:'liga'},{t:'treino',b:'liga'})}return cal}
const carSlot=(d=CAR.dia)=>CAR.cal[d-1];
// o seu jogo num dia: {c,k,j} (j null = adversário ainda a definir); null se não tem jogo (fora da copa, eliminado...)
function carJogoDoDia(d=CAR.dia){const s=carSlot(d);if(!s||s.t!=='jogo')return null;
  if(s.c==='liga'){const j=carMeuJogo(s.k);return j?{c:'liga',k:s.k,j}:null}
  const C=CAR.comp[s.c];if(!C)return null;
  if(C.fases[s.k]){const j=C.fases[s.k].find(j=>eMeu(j,s.c));return j?{c:s.c,k:s.k,j}:null}
  return C.fora||C.campeao!=null||(C.part&&!C.part.includes(carEu(s.c)))?null:{c:s.c,k:s.k,j:null}}
const carTipo=(d=CAR.dia)=>{const s=carSlot(d);if(!s)return null;return s.t==='jogo'?(carJogoDoDia(d)?'jogo':'descanso'):s.t};
function carProxJogo(incluiHoje){for(let d=CAR.dia+(incluiHoje?0:1);d<=CAR.cal.length;d++)if(carTipo(d)==='jogo')return{d,...carJogoDoDia(d)};return null}
// nomes: "do Brasileirão", "da Premier League", "da Libertadores", "do Paulista"
const compNome=c=>c==='liga'?LIGAS[CAR.liga].nome:c==='est'&&CAR.comp.est?CAR.comp.est.nome:COMP_NOME[c];
const fem=c=>c==='liga'?LIGAS[CAR.liga].art==='a':['lib','ucl','cdm','cdb'].includes(c);
const compDo=c=>(fem(c)?'da ':'do ')+compNome(c),compNo=c=>(fem(c)?'na ':'no ')+compNome(c);
const compCurto=c=>c==='liga'?LIGAS[CAR.liga].curto:c==='est'?compNome('est'):COMP_CURTO[c];
const carRotulo=g=>g.c==='liga'?LIGAS[CAR.liga].nome+' · Rodada '+(g.k+1)+' de '+nRod():compNome(g.c)+' · '+CAR.comp[g.c].nomesF[g.k];
function carBlocoNome(){if(CAR.fim)return 'Fim de temporada';const s=carSlot();return !s||s.b==='liga'?LIGAS[CAR.liga].nome:s.b==='est'?compNome('est'):COMP_NOME[s.b]||LIGAS[CAR.liga].nome}
const minhaCopa=()=>LIGAS[CAR.liga].copa;
// ---- copas (mata-mata em jogo único; o Estadual de 2 clubes é final em ida e volta) ----
// classificação da última temporada de uma liga (na 1ª, pela força)
const ultClass=l=>CAR.ult&&CAR.ult[l]||clubesDa(l).slice().sort((x,y)=>CLUBES[y].f-CLUBES[x].f);
function carMontaComps(){const comps={};
  if(LIGAS[CAR.liga].estadual){const uf=CLUBES[CAR.clube].uf,doEst=clubesDa('bra').filter(k=>CLUBES[k].uf===uf),iv=doEst.length===2;
    comps.est={nome:ESTADUAL[uf],iv,fases:[iv?[{a:doEst[0],b:doEst[1],pa:null,pb:null}]:pares(embaralha(doEst))],nomesF:iv?['Final · ida','Final · volta']:['Semifinal','Final'],campeao:null,fora:false}}
  // Libertadores: G4 do último Brasileirão + os clubes de dados/clubes-libertadores.js
  const lib=[...ultClass('bra').slice(0,COPAS.lib.g4),...clubesDa('sul')];
  comps.lib={part:lib,fases:[pares(embaralha(lib))],nomesF:['Oitavas de final','Quartas de final','Semifinal','Final'],campeao:null,fora:false};
  // Champions League: os 3 primeiros de cada liga europeia + o melhor 4º colocado (pela força)
  const eur=LIGAS_JOGAVEIS.filter(l=>LIGAS[l].copa==='ucl');
  const ucl=[...eur.flatMap(l=>ultClass(l).slice(0,COPAS.ucl.porLiga)),eur.map(l=>ultClass(l)[COPAS.ucl.porLiga]).sort((x,y)=>CLUBES[y].f-CLUBES[x].f)[0]];
  comps.ucl={part:ucl,fases:[pares(embaralha(ucl))],nomesF:['Oitavas de final','Quartas de final','Semifinal','Final'],campeao:null,fora:false};
  return comps}
function carMontaCdm(){const sel=[BRASIL,...embaralha([1,2,3,4,5,6,7]).map(i=>100+i)];return {part:sel,fases:[pares(embaralha(sel))],nomesF:['Quartas de final','Semifinal','Final'],campeao:null,fora:false}}
// convocação: decidida quando termina a liga, nas temporadas pares
function carConvocacao(){
  if(CAR.conv||CAR.temp%SELECAO.cada!==0||!CAR.cal.some(s=>s.c==='cdm'))return;
  const sim=CAR.rep>=SELECAO.rep||carPos()<=SELECAO.top;CAR.conv={sim};
  if(sim){CAR.comp.cdm=carMontaCdm();carNoticia('Convocado! Você vai defender o Brasil na Copa do Mundo.','sel')}
  else carNoticia(`Fora da lista: o técnico da Seleção não te chamou para a Copa do Mundo (reputação ${CAR.rep}; precisa de ${SELECAO.rep} ou terminar a liga entre os ${SELECAO.top} primeiros).`,'sel')}
// ---- notícias: as mais novas primeiro ----
function carNoticia(txt,tipo){if(!CAR.news)CAR.news=[];CAR.news.unshift({temp:CAR.temp,dia:CAR.dia,txt,tipo});CAR.news.length=Math.min(CAR.news.length,40)}
// fecha uma fase: simula os jogos que faltam, monta a próxima e diz o que aconteceu com você
function carCompSimula(c,k){const C=CAR.comp[c];if(!C||!C.fases[k])return null;
  for(const j of C.fases[k])if(j.pa==null){const [a,b]=carPlacar(carForca(j.a),carForca(j.b));j.pa=a;j.pb=b}
  if(C.fases[k+1]||C.campeao!=null)return null; // essa fase já tinha sido fechada
  const eu=carEu(c),meu=C.fases[k].some(j=>eMeu(j,c));let venc;
  if(C.iv){if(k===0){const j=C.fases[0][0];C.fases[1]=[{a:j.b,b:j.a,pa:null,pb:null}];return meu?{msg:'Jogo de volta da final em 3 dias.'}:null}
    const i=C.fases[0][0],v=C.fases[1][0],A=i.a,B=i.b,vA=(i.pa>i.pb)+(v.pb>v.pa),sA=(i.pa-i.pb)+(v.pb-v.pa);
    venc=[vA===2||(vA===1&&(sA>0||(sA===0&&T(A).f>=T(B).f)))?A:B]} // 1 vitória para cada: vale o saldo de pontos
  else venc=C.fases[k].map(j=>j.pa>j.pb?j.a:j.b);
  if(venc.length===1){C.campeao=venc[0];if(venc[0]!==eu&&(c!=='lib'&&c!=='ucl'||minhaCopa()===c||C.part.includes(eu)))carNoticia(`${OT(venc[0])} é campeão ${compDo(c)}.`,'tit')}
  else C.fases[k+1]=pares(embaralha(c==='cdb'&&k===0?[...venc,...C.byes]:venc));
  if(c==='cdb'&&k===0&&C.byes.includes(CAR.clube))return null;
  if(!meu)return null;
  if(C.campeao===eu)return {titulo:carTitulo(c)};
  if(!venc.includes(eu)){carNoticia(`${OT(eu)} ${k===C.nomesF.length-1?'perde a final':'cai '+(C.nomesF[k].startsWith('Oitavas')||C.nomesF[k].startsWith('Quartas')?'nas ':'na ')+C.nomesF[k].toLowerCase()} ${compDo(c)}.`,'res');
    C.fora=true;C.caiu=k; // você caiu: o resto da copa segue no calendário, sem você
    return {msg:(k===C.nomesF.length-1?'Vice-campeão ':'Eliminado ')+compDo(c)+(k===C.nomesF.length-1?'.':' ('+C.nomesF[k].toLowerCase()+').')}}
  return {msg:'Classificado '+compNo(c)+': próxima fase, '+C.nomesF[k+1].toLowerCase()+'.'}
}
function carTitulo(c){const p=PREMIO_COPA[c];carEv({tipo:'titulo',comp:c,nome:compNome(c),...(c==='cdm'?{clube:'Seleção Brasileira'}:{})});CAR.tit[c]=(CAR.tit[c]||0)+1;CAR.conq.push({c,k:CAR.clube,temp:CAR.temp,nome:compNome(c)});CAR.moedasT=(CAR.moedasT||0)+p.moedas;
  carNoticia(c==='cdm'?'O Brasil é campeão do mundo, com você em quadra!':`Você é campeão ${compDo(c)} com ${oT(CAR.clube)}!`,'tit');CAR.rep=clamp(CAR.rep+p.rep,0,100);
  PERFIL.xp+=p.xp;PERFIL.moedas+=p.moedas;while(PERFIL.xp>=xpNivel(PERFIL.nivel)){PERFIL.xp-=xpNivel(PERFIL.nivel);PERFIL.nivel++;PERFIL.pontos++}
  salvaPerfil();perfilLobby();return {nome:'Campeão '+compDo(c),xp:p.xp,moedas:p.moedas}}
// como foi (ou está indo) cada competição para você
function carCompRes(c){if(c==='liga')return CAR.fim?(CAR.pos===1?'Campeão':CAR.pos+'º lugar'):(carEuTab().j?carPos()+'º lugar':'Começa em breve');
  const C=CAR.comp[c];if(!C)return 'Não disputou';
  if(C.part&&!C.part.includes(carEu(c)))return 'Não classificado';
  if(C.campeao===carEu(c))return 'Campeão';
  if(C.fora)return C.caiu===C.nomesF.length-1?'Vice-campeão':'Eliminado ('+C.nomesF[C.caiu].toLowerCase()+')';
  if(c==='cdb'&&C.fases.length===1&&C.byes.includes(CAR.clube))return 'Já classificado para as quartas';
  if(C.fases.length===1&&C.fases[0].every(j=>j.pa==null))return 'Ainda não começou';
  return C.campeao!=null?'—':'Disputando: '+C.nomesF[C.fases.length-1].toLowerCase()}
const totalTit=()=>CAR.conq?CAR.conq.length:0;
// negociação na janela: o clube aceita, faz contraproposta (só no salário) ou recusa (o seu clube nunca retira a renovação)
function carNegocia(q,op,proprio){if(q.neg)return null;
  if((op==='menos'&&q.anos<=1)||(op==='mais'&&q.anos>=4))return null; // 1 temporada já é o mínimo; 4, o máximo
  q.neg=true;
  const p=clamp(NEGOCIA.base+(q.int||0)/50+(op==='menos'?.2:0),.15,.85),r=Math.random(),nome=OT(q.k??CAR.clube);
  if(r<p){if(op==='sal')q.salario=Math.round(q.salario*(1+NEGOCIA.aumento));else if(op==='mais')q.anos=Math.min(4,q.anos+1);else q.anos=Math.max(1,q.anos-1);
    return `${nome} aceitou: ${q.salario} moedas por jogo, ${q.anos} ${q.anos>1?'temporadas':'temporada'}.`}
  if(op==='sal'&&r<p+.25){q.salario=Math.round(q.salario*(1+NEGOCIA.contra));return `${nome} fez uma contraproposta: ${q.salario} moedas por jogo (metade do aumento que você pediu).`}
  if(proprio)return `${nome} não aceitou e manteve a oferta original.`;
  q.retirada=true;return `${nome} não gostou do pedido e retirou a proposta.`}
// multa rescisória para aceitar outro clube com contrato em andamento
const carMulta=()=>CAR.contrato.anos>0?Math.round(CAR.contrato.salario*MULTA.porTemporada*CAR.contrato.anos*(CAR.pedido?.5:1)):0;
let carNegAberta=null;
function carNova(clube,manterParceiro,contrato){
  if(CAR)carGarante();
  const ent=manterParceiro&&CAR&&CAR.clube===clube?CAR.ent:20,temp=CAR?(CAR.temp||1)+(CAR.fim?1:0):1,rep=CAR?CAR.rep:REPUT.inicio,liga=ligaDe(clube);
  const clubes=[...((CAR&&CAR.clubes)||[])];if(!clubes.length||clubes[clubes.length-1].k!==clube)clubes.push({k:clube,temp});
  CAR={id:(CAR&&CAR.id)||novoIdCar(),clube,liga,temp,dia:1,ent,L:carNovasLigas(),ult:(CAR&&CAR.ult)||{},fim:false,premio:null,titulos:(CAR&&CAR.titulos)||0,
    tit:{...((CAR&&CAR.tit)||{})},cal:carMontaCal(liga,temp),comp:null,conq:(CAR&&CAR.conq)||[],hist:(CAR&&CAR.hist)||[],ind:(CAR&&CAR.ind)||[],stat:{j:0,v:0,pts:0,aces:0,def:0,lj:0,lpts:0},premios:null,sv:0,sd:0,news:((CAR&&CAR.news)||[]).slice(0,12),repIni:rep,moedasT:0,melhor:null,conv:null,lider:null,rumor:false,
    rep,contrato:contrato||{anos:2,salario:salarioDe(clube,rep)},pedido:false,propostas:null,renova:null,ganhos:0,clubes};
  CAR.comp=carMontaComps();
  const g0=carProxJogo(true);carNoticia(`Começa a temporada ${temp}: ${oT(clube)} estreia ${compNo(g0.c)} contra ${oT(carAdv(g0.j,g0.c))}.`,'liga');
  if(!CAR.comp[minhaCopa()].part.includes(clube))carNoticia(`${OT(clube)} não está ${compNo(minhaCopa())} desta temporada.`,'liga');
  carSalva();carCard();
}
function carRegistra(j,pa,pb){
  j.pa=pa;j.pb=pb;const A=tabDe(j.a),B=tabDe(j.b);
  A.j++;B.j++;A.pp+=pa;A.pc+=pb;B.pp+=pb;B.pc+=pa;
  if(pa>pb){A.v++;B.d++;A.pts+=3}else{B.v++;A.d++;B.pts+=3}
}
// grava o placar do seu jogo (meus = pontos da sua dupla), na liga ou numa copa
function carRegistraMeu(g,meus,deles){const j=g.j,souA=j.a===carEu(g.c);if(g.c==='liga')carRegistra(j,souA?meus:deles,souA?deles:meus);else{j.pa=souA?meus:deles;j.pb=souA?deles:meus}}
// simulação pela força: quanto maior a diferença, mais chance de vencer e mais folgado o placar
const carPVence=(fa,fb)=>1/(1+Math.pow(10,(fb-fa)/12));
function carPlacar(fa,fb){const p=carPVence(fa,fb),aVence=Math.random()<p,perto=1-Math.abs(p-.5)*1.4;
  const perd=Math.max(0,Math.min(WIN-1,Math.round((WIN-1)*perto*(.35+Math.random()*.75))));return aVence?[WIN,perd]:[perd,WIN]}
// a sua dupla: metade o clube, metade você (geral + 25 deixa na mesma escala), e ainda o entrosamento
const carMinhaForca=()=>CLUBES[CAR.clube].f*.5+(geral(PERFIL.atr)+25)*.5+(CAR.ent-50)*.06;
const carMinhaForcaSel=()=>SELECOES[0].f*.5+(geral(PERFIL.atr)+25)*.5;
const carForca=t=>t===CAR.clube?carMinhaForca():t===BRASIL&&CAR.comp.cdm?carMinhaForcaSel():T(t).f;
// rodada r de todas as ligas (a sua e as outras); notícias só da sua
function carSimulaResto(r){let zebra=null;
  for(const l of LIGAS_JOGAVEIS){const R=CAR.L[l].rod[r];if(!R)continue;
    for(const j of R)if(j.pa==null){const [a,b]=carPlacar(carForca(j.a),carForca(j.b));carRegistra(j,a,b);
      const w=a>b?j.a:j.b,p=a>b?j.b:j.a;if(l===CAR.liga&&!eMeu(j,'liga')&&CLUBES[p].f-CLUBES[w].f>=8&&!zebra)zebra=[w,p]}}
  if(zebra)carNoticia(`Zebra ${compNo('liga')}: ${oT(zebra[0])} derruba ${oT(zebra[1])}.`,'liga');
  const lid=carClassif()[0];if(tabDe(lid).j>=2&&lid!==CAR.lider){CAR.lider=lid;carNoticia(`${OT(lid)} assume a liderança ${compDo('liga')}${lid===CAR.clube?'!':'.'}`,'liga')}
  // mercado: no meio do turno, um clube maior pode demonstrar interesse
  if(r===5&&!CAR.rumor){CAR.rumor=true;const m=LIGAS_JOGAVEIS.flatMap(clubesDa).filter(k=>CLUBES[k].f>CLUBES[CAR.clube].f&&CAR.rep*.7+20>=exigencia(k));
    if(m.length&&Math.random()<.6){const k=m[Math.random()*m.length|0];carNoticia(`Mercado: ${oT(k)} (${LIGAS[ligaDe(k)].nome}) está de olho em você para a próxima janela.`,'mer')}
    else if(CAR.pedido)carNoticia(`${OT(CAR.clube)} aceita ouvir propostas por você.`,'mer')}}
function carClassif(l=CAR.liga){const tb=CAR.L[l].tab;return clubesDa(l).slice().sort((x,y)=>{const a=tb[x],b=tb[y];
  return b.pts-a.pts||b.v-a.v||(b.pp-b.pc)-(a.pp-a.pc)||b.pp-a.pp||CLUBES[y].f-CLUBES[x].f})}
const carPos=()=>carClassif().indexOf(CAR.clube)+1;
// passa para o dia seguinte: o que ficou para trás sem você (rodadas, copas sem você, fases depois de cair) é simulado
function carAvanca(){do{
  CAR.dia++;
  for(let d=1;d<CAR.dia&&d<=CAR.cal.length;d++){const s=CAR.cal[d-1];if(s.t!=='jogo')continue;
    if(s.c==='liga')carSimulaResto(s.k);
    else if(s.c==='lib'||s.c==='ucl'){carCompSimula('lib',s.k);carCompSimula('ucl',s.k)} // as duas copas continentais andam juntas
    else carCompSimula(s.c,s.k)}
  if(carEuTab().j>=nRod())carConvocacao();
  // depois da liga: sem Seleção (ou eliminado/campeão na Copa do Mundo, ou no Verão das carreiras antigas) a temporada termina
  const s=carSlot(),V=s&&(s.b==='cdm'||s.b==='ver')&&(CAR.comp[s.b]||null);
  if(!CAR.fim&&(CAR.dia>CAR.cal.length||(s&&(s.b==='cdm'||s.b==='ver')&&(!V||V.fora||V.campeao!=null))))carFechaTemporada();
  }while(!CAR.fim&&carTipo()==='descanso'); // dia sem nada para você (sem jogo de copa, dias de descanso das carreiras antigas): passa sozinho
}
// entrosamento, reputação e salário depois do jogo; fecha a fase e passa o dia
// seus números num jogo simulado: uma parte dos pontos da dupla (mais com ataque alto), aces e defesas
function carStatSim(pe){const A=PERFIL.atr,pts=Math.round(pe*clamp(.5+(A.atq-50)/250+sorteia(-.1,.1),.25,.8));let aces=0;
  for(let i=0;i<pts;i++)if(Math.random()<.1+(A.atq-50)/500)aces++; // cada ponto tem uma chance de ter sido de saque
  return {pts,aces,def:Math.max(0,Math.round(sorteia(1,5)+(A.def-50)/20))}}
function carDepoisDoJogo(venceu,g,st){
  carGarante();const eu=carEu(g.c),adv=carAdv(g.j,g.c),pe=g.j.a===eu?g.j.pa:g.j.pb,pd=g.j.a===eu?g.j.pb:g.j.pa;
  st=st||carStatSim(pe);const E=CAR.stat;E.j++;if(venceu)E.v++;E.pts+=st.pts;E.aces+=st.aces;E.def+=st.def;if(g.c==='liga'){E.lj++;E.lpts+=st.pts}
  if(g.c!=='cdm')CAR.ent=clamp(CAR.ent+(venceu?8:5),0,100);
  CAR.rep=clamp(CAR.rep+(venceu?REPUT.vitoria:REPUT.derrota),0,100);if(venceu)CAR.sv=(CAR.sv||0)+1;else CAR.sd=(CAR.sd||0)+1;
  if(venceu&&(!CAR.melhor||pe-pd>CAR.melhor.s))CAR.melhor={s:pe-pd,pe,pd,eu,adv,rot:carRotulo(g)};
  const sal=CAR.contrato.salario;PERFIL.moedas+=sal;CAR.ganhos=(CAR.ganhos||0)+sal;CAR.moedasT=(CAR.moedasT||0)+sal;salvaPerfil();perfilLobby(); // salário do jogo
  carNoticia(`${T(eu).nome} ${venceu?'vence '+oT(adv):'perde para '+oT(adv)} por ${pe} x ${pd} (${carRotulo(g)}).`,'res');
  const extra=g.c==='liga'?(carSimulaResto(g.k),null):carCompSimula(g.c,g.k)||{};
  carAvanca();carSalva();carCard();return {sal,st,extra:extra&&(extra.msg||extra.titulo)?extra:null};
}
// prêmios individuais: os candidatos são o jogador de cada clube (o parceiro de dupla de lá) e você
function carPremios(){
  const E=CAR.stat,euNome=craqueNome(),titulo=(k,l)=>(CAR.ult[l][0]===k?4:0)+(['lib','ucl'].some(c=>CAR.comp[c]&&CAR.comp[c].campeao===k)?4:0);
  const cand=l=>clubesDa(l).map(k=>{const t=CAR.L[l].tab[k],pos=CAR.ult[l].indexOf(k)+1,eu=k===CAR.clube,pts=eu?Math.max(0,t.pp-E.lpts):Math.round(t.pp*sorteia(.4,.6));
      return {nome:CLUBES[k].par,k,pts,r:pts/Math.max(1,t.j)+t.v/Math.max(1,t.j)*6+(13-pos)*.3+sorteia(0,1.2),b:titulo(k,l)}})
    .concat(l===CAR.liga?[(()=>{const t=carEuTab();return {nome:euNome,k:CAR.clube,eu:true,pts:E.lpts,r:E.lpts/Math.max(1,E.lj)+t.v/Math.max(1,t.j)*6+(13-CAR.pos)*.3+sorteia(0,1.2),
      b:titulo(CAR.clube,CAR.liga)+(CAR.comp.cdm&&CAR.comp.cdm.campeao===BRASIL?6:0)}})()]:[]);
  const minha=cand(CAR.liga).sort((a,b)=>b.r-a.r),art=minha.slice().sort((a,b)=>b.pts-a.pts)[0];
  const todos=LIGAS_JOGAVEIS.flatMap(l=>cand(l).sort((a,b)=>b.r-a.r).slice(0,3)).map(x=>({...x,rb:x.r+x.b})).sort((a,b)=>b.rb-a.rb);
  const P0=CAR.premios={bola:todos[0],craque:minha[0],artilheiro:art,dupla:minha.slice(0,2)};
  const nomeP={bola:'Bola de Ouro',craque:'Craque '+compDo('liga'),artilheiro:'Artilheiro '+compDo('liga'),dupla:'Dupla da temporada · '+LIGAS[CAR.liga].curto};
  for(const p of ['bola','craque','artilheiro','dupla']){const ganhou=p==='dupla'?P0.dupla.some(x=>x.eu):P0[p].eu;if(!ganhou)continue;
    const pr=PREMIO_IND[p];carEv({tipo:'premio',p,nome:nomeP[p]});CAR.ind.push({p,nome:nomeP[p],temp:CAR.temp,k:CAR.clube});CAR.rep=clamp(CAR.rep+pr.rep,0,100);
    PERFIL.xp+=pr.xp;PERFIL.moedas+=pr.moedas;CAR.moedasT=(CAR.moedasT||0)+pr.moedas;while(PERFIL.xp>=xpNivel(PERFIL.nivel)){PERFIL.xp-=xpNivel(PERFIL.nivel);PERFIL.nivel++;PERFIL.pontos++}
    carNoticia(`Prêmio: você é ${p==='dupla'?'eleito para a '+nomeP[p]:p==='bola'?'o vencedor da Bola de Ouro':'o '+nomeP[p]}! +${pr.xp} XP, +${pr.moedas} moedas.`,'tit')}
  if(!P0.bola.eu)carNoticia(`Bola de Ouro: ${P0.bola.nome} (${CLUBES[P0.bola.k].nome}).`,'liga');
  salvaPerfil()}
function carFechaTemporada(){
  if(CAR.fim)return;
  for(let r=0;r<nRod();r++)carSimulaResto(r); // garante as ligas completas
  for(const c of ['est','lib','ucl','cdm','cdb','ver'])while(CAR.comp[c]&&CAR.comp[c].campeao==null)carCompSimula(c,CAR.comp[c].fases.length-1); // o que faltar das copas
  const pos=carPos();CAR.fim=true;CAR.pos=pos;for(const l of LIGAS_JOGAVEIS)CAR.ult[l]=carClassif(l);
  const lc=LIGAS[CAR.liga].nome;carEv({tipo:'colocacao',pos,nome:lc});
  carNoticia(pos===1?`${OT(CAR.clube)} é campeão ${compDo('liga')}, com você!`:`${OT(carClassif()[0])} é campeão ${compDo('liga')}. ${OT(CAR.clube)} termina em ${pos}º.`,'tit');
  const pr=pos===1?{nome:'Campeão '+compDo('liga'),xp:300,moedas:300}:pos<=4?{nome:pos+'º lugar '+compNo('liga'),xp:150,moedas:120}:{nome:pos+'º lugar '+compNo('liga'),xp:50,moedas:40};
  if(pos===1){if(CAR.liga==='bra')CAR.titulos=(CAR.titulos||0)+1;CAR.conq.push({c:'liga',liga:CAR.liga,k:CAR.clube,temp:CAR.temp,nome:lc})}
  carPremios();
  // histórico da temporada (aba Carreira)
  const cp=minhaCopa(),res=c=>CAR.comp[c]?carCompRes(c):null;
  CAR.hist.push({temp:CAR.temp,k:CAR.clube,liga:CAR.liga,pos,est:res('est'),estN:CAR.comp.est?CAR.comp.est.nome:null,copa:cp,cont:res(cp),cdb:res('cdb'),ver:res('ver'),cdm:res('cdm'),v:CAR.sv||0,d:CAR.sd||0,st:{pts:CAR.stat.pts,aces:CAR.stat.aces,def:CAR.stat.def},prem:CAR.ind.filter(x=>x.temp===CAR.temp).map(x=>x.p)});
  CAR.rep=clamp(CAR.rep+(pos===1?REPUT.campeao:pos<=4?REPUT.g4:pos>=10?REPUT.z3:0),0,100);
  // contrato: menos uma temporada; abre a janela de transferências
  CAR.contrato.anos--;CAR.propostas=carGeraPropostas();
  CAR.renova=CAR.contrato.anos<=0?{k:CAR.clube,anos:2,salario:salarioDe(CAR.clube,CAR.rep),int:CAR.rep*.7+(13-pos)*2.5-exigencia(CAR.clube)+15}:null; // contrato acabou: o seu clube oferece renovação
  PERFIL.xp+=pr.xp;PERFIL.moedas+=pr.moedas;CAR.moedasT=(CAR.moedasT||0)+pr.moedas;let subiu=0;
  while(PERFIL.xp>=xpNivel(PERFIL.nivel)){PERFIL.xp-=xpNivel(PERFIL.nivel);PERFIL.nivel++;PERFIL.pontos++;subiu++}
  salvaPerfil();perfilLobby();CAR.premio={...pr,subiu};
}
// ---- partida de verdade: uniformes dos dois times, escudo no peito, parceiro pelo entrosamento ----
function carUniformes(adv,eu=CAR.clube){
  const me=T(eu),ad=adv!=null?T(adv):null;
  const L=(base,cam,ber,esc)=>({...base,camisa:cam,bermuda:ber,esc});
  applyLook(P,L(myLook,me.cam,me.ber,tEsc(eu)));applyLook(Q,L(LOOK.Q,me.cam,me.ber,tEsc(eu)));
  if(ad){const [c2,b2]=parecido(me.cam,ad.cam)?ad.alt:[ad.cam,ad.ber];
    applyLook(C1,L(LOOK.C1,c2,b2,tEsc(adv)));applyLook(C2,L(LOOK.C2,c2,b2,tEsc(adv)));
    $('nps').textContent=me.sig;$('ncs').textContent=ad.sig}
}
function carAtributos(adv,sel){
  const e=sel?60:CAR.ent;Q.atr={pas:Math.round(40+e*.4),atq:Math.round(50+e*.15),def:Math.round(50+e*.15),fol:50};
  const b=T(adv).f-25;C1.atr={atq:b+2,def:b,pas:b,fol:b};C2.atr={atq:b,def:b+2,pas:b,fol:b};
}
function carLimpa(){delete Q.atr;delete C1.atr;delete C2.atr;delete P.stMax;uniformesNormais()}
function carreiraJogar(){
  const g=carJogoDoDia();CR.g=g;CR.eu=carEu(g.c);CST={pts:0,aces:0,def:0};CR.adv=carAdv(g.j,g.c);CR.jogo=true;carUniformes(CR.adv,CR.eu);carAtributos(CR.adv,g.c==='cdm');
  $('torneio').classList.add('off');start();
}
function carreiraFim(){
  const g=CR.g||carJogoDoDia(),venceu=S.ps>S.cs,adv=CR.adv,eu=carEu(g.c),rot=carRotulo(g);
  carRegistraMeu(g,S.ps,S.cs);CR.jogo=false;CR.g=null;carLimpa();const st=CST||{pts:0,aces:0,def:0};CST=null;
  carEv({tipo:'partida',modo:'carreira',pj:S.ps,pa:S.cs,dia:CAR.dia,comp:g.c,salario:CAR.contrato.salario,adv:T(CR.adv).nome});
  const r=recompensa(S.ps,S.cs),{sal,extra}=carDepoisDoJogo(venceu,g,st);r.itens.push(['Salário '+doT(CAR.clube),0,sal]);r.moedas+=sal;
  if(extra&&extra.titulo){const t=extra.titulo;r.itens.push([t.nome,t.xp,t.moedas]);r.xp+=t.xp;r.moedas+=t.moedas}
  const msg=(venceu?'Vitória! ':'Derrota. ')+T(eu).sig+' '+S.ps+' x '+S.cs+' '+T(adv).sig+'  ·  '+rot+'  ·  +'+r.xp+' XP  ·  +'+r.moedas+' moedas'+carExtraTxt(extra);
  telaFim({tipo:rot,tit:extra&&extra.titulo?extra.titulo.nome+'!':venceu?'Vitória!':'Derrota',ok:venceu,
    plc:{a:T(eu).nome,b:T(adv).nome,pa:S.ps,pb:S.cs,ia:tUrl(eu),ib:tUrl(adv)},stats:[['Seus pontos',st.pts],['Aces',st.aces],['Defesas',st.def]],r,btns:[['Continuar',()=>carreiraCentral(msg),true]]});
}
const carExtraTxt=x=>!x?'':x.titulo?'  ·  '+x.titulo.nome+'! +'+x.titulo.xp+' XP, +'+x.titulo.moedas+' moedas':x.msg?'  ·  '+x.msg:'';
function carreiraSimular(){
  const g=carJogoDoDia(),eu=carEu(g.c),adv=carAdv(g.j,g.c),rot=carRotulo(g),[a,b]=carPlacar(carForca(eu),T(adv).f),venceu=a>b;
  carRegistraMeu(g,a,b);carEv({tipo:'simulado',pj:a,pa:b,dia:CAR.dia,comp:g.c,salario:CAR.contrato.salario,adv:T(adv).nome});
  const xp=10+(venceu?20:0),moedas=5+(venceu?15:0);PERFIL.xp+=xp;PERFIL.moedas+=moedas;let subiu=0;
  while(PERFIL.xp>=xpNivel(PERFIL.nivel)){PERFIL.xp-=xpNivel(PERFIL.nivel);PERFIL.nivel++;PERFIL.pontos++;subiu++}salvaPerfil();perfilLobby();
  const {sal,st,extra}=carDepoisDoJogo(venceu,g);
  carreiraCentral('Simulado: '+(venceu?'vitória ':'derrota ')+T(eu).sig+' '+a+' x '+b+' '+T(adv).sig+'  ·  '+rot+'  ·  seus pontos: '+st.pts+'  ·  +'+xp+' XP  ·  +'+(moedas+sal)+' moedas (salário '+sal+')'+carExtraTxt(extra));
  if(subiu||PERFIL.pontos)setTimeout(()=>abreNivel(subiu),600);
}
// ---- dia de treino ----
function carreiraFolga(){carAvanca();carSalva();carCard();carreiraCentral('Você pulou o treino: sem evolução nem entrosamento.')}
function carreiraTreino(ex){CR.treino=true;carUniformes(null);treinoComeca(ex)}
function carreiraTreinoFim(ok,r,txt,info){
  CR.treino=false;carLimpa();S.state='over';
  CAR.ent=clamp(CAR.ent+4,0,100);carAvanca();carSalva();carCard();perfilLobby();
  const ex=r.itens.find(i=>/ \+1$/.test(i[0]));
  const msg=(ok?'Treino concluído! ':'Treino não concluído. ')+txt+(ex?'  ·  '+ex[0]:'')+(ok?'  ·  +'+r.xp+' XP':'')+'  ·  entrosamento +4';
  telaFim({tipo:'Carreira · dia de treino',tit:ok?'Treino concluído!':'Treino não concluído',ok,...(info||{}),stats:[...((info&&info.stats)||[]).slice(0,2),['Entrosamento','+4']],r,btns:[['Continuar',()=>carreiraCentral(msg),true]]});
}
// ---- escolha do clube: primeiro a liga, depois o clube; o boneco veste o uniforme ----
let selClube=0,selLiga='bra';
function provaClube(k){const c=CLUBES[k];VITR_LOOK={...myLook,camisa:c.cam,bermuda:c.ber,esc:ESC_CLUBE(k)};applyLook(P,VITR_LOOK)}
function carEscolhaGrade(){
  $('tcorpo').innerHTML=`<div class="cfil lfil">${LIGAS_JOGAVEIS.map(l=>`<button class="${l===selLiga?'on':''}" data-car="eliga" data-l="${l}">${LIGAS[l].curto}</button>`).join('')}</div>`+
    '<div class="tgrid">'+clubesDa(selLiga).map(k=>`<button class="tsel${k===selClube?' on':''}" data-c="${k}"><img src="${escUrlK(k)}" alt="">${CLUBES[k].nome}</button>`).join('')+'</div>'}
function carreiraEscolha(){
  $('torneio').classList.remove('car');CR.escolha=true;if(CAR){selClube=CAR.clube;selLiga=ligaDe(CAR.clube)}
  S.state='copa';P.x=0;P.z=6*F;P.vx=P.vz=0;editSpin=0;pertoHi();wrap.classList.add('editing');$('torneio').classList.add('lado');
  $('tt').textContent='Seu clube';$('ts').textContent='No Brasil: Estadual, Brasileirão e Libertadores. Na Europa: liga e Champions League. Copa do Mundo a cada 2 temporadas. Arraste o jogador para girar.';
  carEscolhaGrade();
  $('tbtns').innerHTML='<button class="pri" data-car="conf">Assinar com o clube</button><button class="sec" data-car="menu">Voltar</button>';
  provaClube(selClube);$('menu').classList.add('off');$('torneio').classList.remove('off');
}
// ---- central da carreira ----
let carAba='hoje',carTabLiga=null,carUltMsg='';
const barra=(v,cor)=>`<span class="cbar"><i style="width:${v}%;background:${cor}"></i></span>`;
// troféu (desenho próprio): taça dourada com a faixa da base na cor da competição
const TROFEU=(cor,apagado)=>`<svg class="trof${apagado?' off':''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5H4.5v1.2A3.3 3.3 0 0 0 7.6 9.5M17 5h2.5v1.2a3.3 3.3 0 0 1-3.1 3.3" fill="none" stroke="#e8b730" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M7 3h10v4.5a5 5 0 0 1-10 0z" fill="#ffc94a"/><path d="M9 4.2v3.2a3 3 0 0 0 1.6 2.7" fill="none" stroke="#fff3c4" stroke-width="1" stroke-linecap="round" opacity=".8"/>
  <rect x="11" y="12.3" width="2" height="3.4" fill="#e8b730"/><rect x="8.5" y="15.6" width="7" height="1.6" rx=".4" fill="#ffc94a"/><rect x="7.2" y="17.2" width="9.6" height="3.6" rx=".6" fill="${cor}"/></svg>`;
let carFiltro='geral',carZerar=false;
function carAbaCarreira(){
  const esc=k=>k==null?'<span class="semesc"></span>':tImg(k),f=carFiltro,doF=x=>f==='geral'||x.k===f;
  const meus=[...new Set((CAR.clubes||[]).map(h=>h.k))];
  const chips=`<div class="cfil"><button class="${f==='geral'?'on':''}" data-car="filtro" data-f="geral">Geral</button>${meus.map(k=>`<button class="${f===k?'on':''}" data-car="filtro" data-f="${k}">${esc(k)}${CLUBES[k].nome}</button>`).join('')}</div>`;
  // temporadas: as já encerradas + a atual
  const cp=minhaCopa(),res=c=>CAR.comp[c]?carCompRes(c):null;
  const atual=CAR.fim?null:{temp:CAR.temp,k:CAR.clube,liga:CAR.liga,st:{pts:CAR.stat.pts},pos:carEuTab().j?carPos():null,est:res('est'),estN:CAR.comp.est?CAR.comp.est.nome:null,copa:cp,cont:res(cp),cdb:res('cdb'),ver:res('ver'),cdm:res('cdm'),v:CAR.sv||0,d:CAR.sd||0,agora:true};
  const temps=[...CAR.hist,...(atual?[atual]:[])].filter(doF).reverse();
  const conq=CAR.conq.filter(doF);
  const jogos=temps.reduce((a,t)=>a+t.v+t.d,0),vit=temps.reduce((a,t)=>a+t.v,0),pts=temps.reduce((a,t)=>a+((t.st&&t.st.pts)||0),0);
  const num=(n,v)=>`<div class="cnum"><small>${n}</small><b>${v}</b></div>`;
  const nums=`<div class="cnums cnc">${num('Temporadas',temps.length)}${f==='geral'?num('Clubes',meus.length):''}${num('Títulos',conq.length)}${num('Jogos',jogos)}${num('Pontos',pts)}${num('Vitórias',vit+(jogos?' · '+Math.round(vit/jogos*100)+'%':''))}</div>`;
  // títulos agrupados pelo nome (cada liga e cada estadual separados); as competições atuais aparecem mesmo sem título
  const base=[['liga',LIGAS[CAR.liga].nome],[cp,COMP_NOME[cp]],...(LIGAS[CAR.liga].estadual&&CAR.comp.est?[['est',CAR.comp.est.nome]]:[]),['cdm',COMP_NOME.cdm]];
  const grupos=[...base];for(const x of conq)if(!grupos.some(([c,n])=>c===x.c&&n===x.nome))grupos.push([x.c,x.nome]);
  const MED=`<svg class="trof med" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h4l2 7H9zM13 2h4l-2 7h-4z" fill="#4f86ff"/><circle cx="12" cy="15" r="6.2" fill="#ffc94a"/><circle cx="12" cy="15" r="4.2" fill="none" stroke="#fff3c4" stroke-width="1"/></svg>`;
  const ind=(CAR.ind||[]).filter(doF),gi=[...new Set(ind.map(x=>x.nome))];
  const cardsInd=gi.length?gi.map(n=>{const l=ind.filter(x=>x.nome===n);return `<div class="tcard">${MED}<div><b>${n}</b><span>${l.length}×</span><div class="tlist">${l.map(x=>`<i>${esc(x.k)}T${x.temp}</i>`).join('')}</div></div></div>`}).join(''):'<p class="cst">Ainda nenhum. No fim de cada temporada saem a Bola de Ouro, o Craque e o Artilheiro da liga e a Dupla da temporada.</p>';
  const cards=grupos.map(([c,n])=>{const l=conq.filter(x=>x.c===c&&x.nome===n);
    return `<div class="tcard${l.length?'':' vazio'}">${TROFEU(COMP_COR[c],!l.length)}<div><b>${n}</b><span>${l.length?l.length+(l.length>1?' títulos':' título'):'Nenhum ainda'}</span>
      ${l.length?`<div class="tlist">${l.map(x=>`<i>${esc(x.c==='cdm'?BRASIL:x.k)}${x.temp?'T'+x.temp:'antes do registro'}</i>`).join('')}</div>`:''}</div></div>`}).join('');
  // versão curta do resultado, para caber na tabela
  const curto=r=>{if(!r)return null;let m;if(r==='Vice-campeão')return 'Vice';if(r==='Não classificado'||r==='Não disputou')return 'Não jogou';if(m=r.match(/^Eliminado \((.+)\)$/)){const x=m[1];return x.startsWith('quartas')?'Quartas':x.startsWith('oitavas')?'Oitavas':x[0].toUpperCase()+x.slice(1)}
    if(r.startsWith('Disputando'))return 'Em disputa';if(r.startsWith('Começa')||r.startsWith('Ainda'))return 'A disputar';if(r.startsWith('Já classificado'))return 'Nas quartas';return r};
  const cel=(r0,cor,tag)=>{const r=curto(r0);return r?`<td class="${r==='Campeão'?'ouro':''}">${r==='Campeão'?TROFEU(COMP_COR[cor])+' ':''}${r}${tag?` <small class="sel">${tag}</small>`:''}</td>`:'<td class="nd">—</td>'};
  const linhas=temps.map(t=>{const lg=t.liga||'bra',copa=t.cont!=null?cel(t.cont,t.copa,COMP_CURTO[t.copa]):t.cdb?cel(t.cdb,'cdb','Copa do BR'):cel(null);
    const sel=t.cdm?cel(t.cdm,'cdm'):t.ver?cel(t.ver,'ver','Verão'):cel(null);
    return `<tr${t.agora?' class="agora"':''}><td>T${t.temp}${t.agora?' <small>em andamento</small>':''}</td><td>${esc(t.k)}${CLUBES[t.k].nome}</td>
      ${cel(t.pos?(t.pos===1&&!t.agora?'Campeão':t.pos+'º'):null,'liga',LIGAS[lg].curto)}${copa}${cel(t.est&&t.estN?t.est:null,'est')}${sel}<td>${t.v} · ${t.d}</td><td>${t.st?t.st.pts:'—'}${(t.prem||[]).includes('bola')?' '+TROFEU('#4f86ff'):''}</td></tr>`}).join('');
  const falta=CAR.temp>1&&CAR.hist.length<CAR.temp-1?`<p class="cst">As temporadas jogadas antes desta atualização não têm o histórico detalhado.</p>`:'';
  return `${chips}${nums}<div class="cgrid c2 ccarr"><div class="ccol"><div class="ccond"><h5>Títulos</h5><div class="tcards">${cards}</div></div>
<div class="ccond creset">${carZerar?`<p>Apagar a carreira inteira (clubes, títulos, temporadas)? Seu nível, atributos e moedas continuam.</p><div class="cacoes"><button class="perigo" data-car="zerar2">Sim, apagar e recomeçar</button><button class="sec" data-car="zerar0">Cancelar</button></div>`
      :`<button class="lk vermelho" data-car="zerar1">Recomeçar carreira do zero</button>`}</div></div>
    <div class="ccol"><div class="ccond"><h5>Prêmios individuais</h5><div class="tcards">${cardsInd}</div></div><div class="ccond"><h5>Temporadas</h5><div class="tw"><table class="ctab chtab"><thead><tr><th>Temp.</th><th>Clube</th><th>Liga</th><th>Copa</th><th>Estadual</th><th>Seleção</th><th>V · D</th><th>Pts</th></tr></thead><tbody>${linhas}</tbody></table></div>${falta}</div>
</div></div>`}
// chaveamento de uma copa, fase por fase
function carChave(c){const C=CAR.comp[c];if(!C)return '';const esc=tImg;
  const fases=C.nomesF.map((nf,k)=>{const js=C.fases[k];
    const linhas=js?js.map(j=>{const fim=j.pa!=null,va=fim&&j.pa>j.pb,vb=fim&&j.pb>j.pa;
      return `<div class="cj${eMeu(j,c)?' eu':''}">${esc(j.a)}<b class="${va?'v':''}">${T(j.a).sig}</b><em>${fim?j.pa+' x '+j.pb:'x'}</em><b class="${vb?'v':''}">${T(j.b).sig}</b>${esc(j.b)}</div>`}).join('')
      :`<div class="cj tbd">A definir</div>`;
    return `<div class="cf"><small>${nf}${c==='cdb'&&k===1&&!C.fases[1]?' · entram '+C.byes.map(b=>CLUBES[b].sig).join(', '):''}</small>${linhas}</div>`}).join('');
  const res=carCompRes(c),camp=C.campeao!=null?`<div class="ccamp">${esc(C.campeao)}Campeão: <b>${T(C.campeao).nome}</b></div>`:'';
  return `<div class="ccond ccopa"><h5 style="color:${COMP_COR[c]}">${compNome(c)}</h5><p class="cst">Você: <b>${res}</b></p>${fases}${camp}</div>`}
// descrição curta de um time: posição na sua liga, ou a liga/o país dele
function carSub(k,posDe){if(k>=100)return 'Seleção · '+T(k).nome;const c=CLUBES[k];
  return c.liga===CAR.liga?posDe(k)+'º · '+c.nome:c.nome+' · '+(c.pais||LIGAS[c.liga].curto)}
function carRedesenha(){if(CAR&&$('torneio').classList.contains('car')&&!$('torneio').classList.contains('off'))carreiraCentral(carUltMsg)}
function carreiraCentral(msg){
  carGarante();saiVitrine();const t=$('torneio');t.classList.add('car');t.classList.remove('lado');carUltMsg=msg||'';
  const c=CLUBES[CAR.clube],lg=LIGAS[CAR.liga],tipo=CAR.fim?null:carTipo(),g=!CAR.fim&&carJogoDoDia(),adv=g&&g.j?carAdv(g.j,g.c):null,euT=g?carEu(g.c):CAR.clube,eu=carEuTab(),jogou=eu.j>0;
  $('tt').textContent='';$('ts').textContent='';
  const posDe=k=>carClassif(ligaDe(k)).indexOf(k)+1,sub=k=>carSub(k,posDe);
  const esc=tImg;
  // próximo jogo (aparece nos dias de treino)
  const pj=!CAR.fim&&tipo!=='jogo'&&carProxJogo(),pa=pj&&pj.j?carAdv(pj.j,pj.c):null,pe=pj?carEu(pj.c):CAR.clube;
  const proxJogo=pj?`<div class="cpj"><small>Próximo jogo · dia ${pj.d} · ${carRotulo(pj)}</small><div class="cpjl">${esc(pe)}<b>${T(pe).sig}</b><em>x</em>${pa!=null?`<b>${T(pa).sig}</b>${esc(pa)}<span>${pa<100&&jogou&&ligaDe(pa)===CAR.liga?'Eles estão em '+posDe(pa)+'º '+compNo('liga'):sub(pa)}</span>`:'<b>?</b><span>Adversário a definir</span>'}</div></div>`:'';
  // card do dia: o que fazer hoje, com os botões dentro
  let hoje='',jan='';
  if(CAR.fim){const p=CAR.premio||{},ct=CAR.contrato,props=CAR.propostas||[];
    // fica no clube: renovação (se o contrato acabou) ou segue o contrato atual
    const negBtns=(id,q)=>q.neg?'':carNegAberta===id?`<div class="negops"><span>Pedir:</span><button data-car="neg" data-i="${id}" data-o="sal">Mais salário (+${Math.round(NEGOCIA.aumento*100)}%)</button>${q.anos<4?`<button data-car="neg" data-i="${id}" data-o="mais">Contrato mais longo</button>`:''}${q.anos>1?`<button data-car="neg" data-i="${id}" data-o="menos">Contrato mais curto</button>`:''}<button class="x" data-car="negx">Cancelar</button></div>`:'';
    const negB=(id,q)=>q.neg||q.retirada?'':`<button class="neg" data-car="nega" data-i="${id}">Negociar</button>`;
    const multa=carMulta(),podeSair=PERFIL.moedas>=multa;
    const fica=CAR.renova?`<div class="prop fica">${esc(CAR.clube)}<div><b>Renovar com ${oT(CAR.clube)}</b><small>${CAR.renova.salario} moedas por jogo · ${CAR.renova.anos} ${CAR.renova.anos>1?'temporadas':'temporada'} · parceiro ${c.par}</small></div><div class="pbtns">${negB('r',CAR.renova)}<button class="pri" data-car="fica">Renovar</button></div>${negBtns('r',CAR.renova)}</div>`
      :`<div class="prop fica">${esc(CAR.clube)}<div><b>Ficar ${noT(CAR.clube)}</b><small>Contrato atual: ${ct.salario} moedas por jogo · ${ct.anos} ${ct.anos>1?'temporadas':'temporada'} restante${ct.anos>1?'s':''}</small></div><button class="pri" data-car="fica">Ficar</button></div>`;
    const comps=['est','liga',minhaCopa(),'cdm','cdb','ver'].filter(k=>k==='liga'||CAR.comp[k]);
    const resumoT=comps.map(k=>{const r=carCompRes(k);return `<div class="kv"><span>${compNome(k)}</span><b${r==='Campeão'?' class="ouro"':''}>${r==='Campeão'?TROFEU(COMP_COR[k])+' ':''}${r}</b></div>`}).join('');
    const tt=CAR.conq.filter(x=>x.temp===CAR.temp),jg=(CAR.sv||0)+(CAR.sd||0),m=CAR.melhor,dr=CAR.rep-(CAR.repIni??CAR.rep);
    const n2=(n,v)=>`<div class="cnum"><small>${n}</small><b>${v}</b></div>`;
    hoje=`<div class="cdia fim cresumo2"><small>Resumo da temporada ${CAR.temp} · ${c.nome}</small><b>${CAR.pos===1?'Campeão '+compDo('liga')+'!':tt.length?tt.length+(tt.length>1?' títulos na temporada':' título na temporada'):CAR.pos+'º lugar '+compNo('liga')}</b>
    <div class="rnums r6">${n2('Jogos',jg)}${n2('Vitórias',CAR.sv||0)}${n2('Aproveit.',jg?Math.round((CAR.sv||0)/jg*100)+'%':'—')}${n2('Pontos',CAR.stat.pts)}${n2('Aces',CAR.stat.aces)}${n2('Defesas',CAR.stat.def)}</div>
    <div class="cresumo">${resumoT}</div>
    <div class="rextra">${m?`<div class="kv"><span>Melhor vitória</span><b>${T(m.eu).sig} ${m.pe} x ${m.pd} ${T(m.adv).sig} · ${m.rot.split(' · ')[0]}</b></div>`:''}
      <div class="kv"><span>Reputação</span><b>${CAR.repIni??CAR.rep} → ${CAR.rep} (${dr>=0?'+':''}${dr})</b></div>
      <div class="kv"><span>Moedas na temporada</span><b>${CAR.moedasT||0} (salários ${CAR.ganhos||0})</b></div>
</div>
    <p>A janela de transferências está aberta${props.length?': '+props.length+(props.length>1?' propostas':' proposta')+' esperando você.':'.'}</p>
    <div class="cacoes"><button class="pri" data-car="aba" data-aba="contrato">Ver a janela ▸</button></div></div>`;
    jan=`<div class="cjan"><h5>Janela de transferências</h5><p class="jsub">${props.length?props.length+(props.length>1?' clubes querem':' clube quer')+' você'+(CAR.pedido?' (você pediu para ser negociado)':'')+'. Cada proposta pode ser negociada uma vez; se o pedido não agradar, o clube pode retirar a oferta.':'Nenhum clube fez proposta nesta janela.'+(CAR.pedido?'':' Pedir para ser negociado durante a temporada atrai mais clubes.')}</p>
      ${multa?`<p class="jmulta">Seu contrato ainda tem ${CAR.contrato.anos} ${CAR.contrato.anos>1?'temporadas':'temporada'}: para sair agora, a multa rescisória é de <b>${ICO_MOEDA}${multa} moedas</b>${CAR.pedido?' (metade, porque você pediu para ser negociado)':''}. Você tem ${PERFIL.moedas}.</p>`:''}
      ${props.map((q,i)=>`<div class="prop${q.retirada?' off':''}">${esc(q.k)}<div><b>${CLUBES[q.k].nome} <span class="plg">${LIGAS[ligaDe(q.k)].nome}</span></b><small>${q.retirada?'Retirou a proposta.':`${q.salario} moedas por jogo · ${q.anos} ${q.anos>1?'temporadas':'temporada'} · parceiro ${CLUBES[q.k].par}`}</small></div>
        ${q.retirada?'':`<div class="pbtns">${negB(i,q)}<button class="sec" data-car="aceita" data-i="${i}"${podeSair?'':' disabled title="Moedas insuficientes para pagar a multa"'}>Aceitar${multa?' · multa '+ICO_MOEDA+multa:''}</button></div>`}${negBtns(i,q)}</div>`).join('')}
      ${fica}</div>`}
  else if(tipo==='jogo'&&adv!=null){
    // semana com 2 jogos: avisa no primeiro e no segundo
    const amanha=carTipo(CAR.dia+1)==='jogo',ga=amanha&&carJogoDoDia(CAR.dia+1);
    const aviso=amanha?`<p class="caviso">Semana com 2 jogos: amanhã tem ${compNome(ga.c)}.</p>`:'';
    hoje=`<div class="cdia"><small>Hoje é dia de jogo · ${carRotulo(g)}</small>
    <div class="cvs"><span>${esc(euT)}${T(euT).sig}<small>${sub(euT)}</small></span><em>x</em>
      <span>${esc(adv)}${T(adv).sig}<small>${sub(adv)}</small></span></div>${aviso}
    <div class="cacoes"><button class="pri" data-car="jogar">Jogar partida ▸</button><button class="sec" data-car="simular">Simular</button></div></div>`}
  else hoje=`<div class="cdia"><small>Hoje é dia de treino</small><b>Escolha o treino</b><p>Concluir dá +1 no atributo, e treinar com o parceiro aumenta o entrosamento.</p>
    <div class="cexs">${Object.keys(EXS).map(k=>`<button data-car="tr" data-ex2="${k}"><b>${EXS[k].nome}</b><small>${EXS[k].desc}</small></button>`).join('')}</div>
    ${proxJogo}<div class="cacoes"><button class="sec" data-car="folga">Pular treino</button></div></div>`;
  // hoje e os próximos 6 dias numa linha do tempo: jogos com o escudo do adversário e a competição; treino só com um ponto (dias que passam sozinhos não aparecem)
  let prox='';if(!CAR.fim){for(let d=CAR.dia,n=0;d<=CAR.cal.length&&n<7;d++){const tp=carTipo(d);if(tp==='descanso')continue;n++;const gg=tp==='jogo'&&carJogoDoDia(d),ad=gg&&gg.j?carAdv(gg.j,gg.c):null;
    prox+=`<div class="tp t-${tp}${d===CAR.dia?' hoje':''}"><div class="tc">${gg?ad!=null?`${esc(ad)}<em>x ${T(ad).sig}</em>`:'<b class="q">?</b><em>a definir</em>':''}</div>
      <i class="pt"${gg?` style="background:${ad!=null?tCor(ad):COMP_COR[gg.c]}"`:''}></i><small>${d===CAR.dia?'Hoje':'Dia '+d}</small>${gg?`<span style="color:${COMP_COR[gg.c]}">${compCurto(gg.c)}</span>`:'<span>Treino</span>'}</div>`}}
  const cl=carClassif();
  // aba Tabela: dá para ver a classificação de qualquer liga
  const tl=carTabLiga&&LIGAS[carTabLiga]?carTabLiga:CAR.liga,cltl=carClassif(tl),jtl=clubesDa(tl).some(k=>CAR.L[tl].tab[k].j>0);
  const tab=`<div class="cfil lfil">${LIGAS_JOGAVEIS.map(l=>`<button class="${l===tl?'on':''}" data-car="tliga" data-l="${l}">${LIGAS[l].nome}</button>`).join('')}</div>
    <table class="ctab"><thead><tr><th></th><th>Clube</th><th>Pts</th><th>J</th><th>V</th><th>D</th><th>PP</th><th>PC</th><th>S</th></tr></thead><tbody>`+
    cltl.map((k,i)=>{const s=CAR.L[tl].tab[k];return `<tr class="${k===CAR.clube?'eu':''}${i===0&&jtl?' lider':''}"><td>${i+1}</td><td>${esc(k)}${CLUBES[k].nome}</td><td><b>${s.pts}</b></td><td>${s.j}</td><td>${s.v}</td><td>${s.d}</td><td>${s.pp}</td><td>${s.pc}</td><td>${s.pp-s.pc>0?'+':''}${s.pp-s.pc}</td></tr>`}).join('')+'</tbody></table>';
  const num=(n,v,hl)=>`<div class="cnum${hl?' hl':''}"><small>${n}</small><b>${v}</b></div>`;
  // pedaços de cada aba
  const cond=`<div class="ccond"><h5>Condição</h5>
        <div class="cl" title="Entrosamento com ${c.par}: quanto maior, melhores os passes do parceiro. Sobe jogando e treinando."><span>Entrosamento</span><i><u style="width:${CAR.ent}%;background:#4f86ff"></u></i><b>${CAR.ent}</b></div>
        <p class="cst ent">Parceiro: <b>${c.par}</b>. O entrosamento sobe a cada jogo e treino juntos.</p></div>`;
  // notícias (as 4 mais novas)
  const NCOR={res:'#4f86ff',tit:'#ffc94a',mer:'#2fdf6a',liga:'#8e9bab',sel:'#1fd1a0'};
  const noticias=`<div class="ccond cnews"><h5>Notícias</h5>${(CAR.news||[]).slice(0,4).map(n=>`<div class="nw"><i style="background:${NCOR[n.tipo]||'#8e9bab'}"></i><span>${n.txt}</span><small>${n.temp===CAR.temp?'Dia '+n.dia:'T'+n.temp}</small></div>`).join('')||'<p class="cst">Nada por enquanto.</p>'}</div>`;
  // campeões da temporada (no resumo): as copas continentais aparecem as duas
  const campeoes=CAR.fim?`<div class="ccond ccamps"><h5>Campeões da temporada</h5>${['est','liga','lib','ucl','cdm','cdb','ver'].filter(k=>k==='liga'||CAR.comp[k]).map(k=>{const w=k==='liga'?carClassif()[0]:CAR.comp[k].campeao;
      return w==null?'':`<div class="mr${w===carEu(k)?' eu':''}">${esc(w)}<span>${T(w).nome}</span><small style="color:${COMP_COR[k]}">${compNome(k)}</small></div>`}).join('')}</div>`:'';
  // prêmios individuais da temporada (no resumo)
  const P0=CAR.premios,linhaP=(x,n,extra)=>`<div class="mr${x.eu?' eu':''}">${esc(x.k)}<span>${x.nome}${x.eu?' (você)':''}<small> · ${CLUBES[x.k].sig}${extra||''}</small></span><small class="pn">${n}</small></div>`;
  const premiosC=CAR.fim&&P0?`<div class="ccond ccamps cprem"><h5>Prêmios da temporada</h5>${linhaP(P0.bola,'Bola de Ouro')}${linhaP(P0.craque,'Craque '+compDo('liga'))}${linhaP(P0.artilheiro,'Artilheiro',' · '+P0.artilheiro.pts+' pontos')}
      <div class="mr dupla"><span>Dupla da temporada: <b${P0.dupla[0].eu?' class="ouro"':''}>${P0.dupla[0].nome}</b> e <b${P0.dupla[1].eu?' class="ouro"':''}>${P0.dupla[1].nome}</b></span></div></div>`:'';
  // mini tabela: os 4 primeiros e você
  const mini=cl.map((k,i)=>[k,i]).filter(([k,i])=>i<4||k===CAR.clube);
  const resumo=`<div class="ccond cres"><h5>Classificação · ${lg.nome}</h5>${mini.map(([k,i])=>`<div class="mr${k===CAR.clube?' eu':''}"><em>${i+1}</em>${esc(k)}<span>${CLUBES[k].nome}</span><b>${tabDe(k).pts}</b><small>pts</small></div>`).join('')}
      <button class="lk" data-car="aba" data-aba="tabela">Ver tabela completa ▸</button></div>`;
  const contr=`<div class="ccond ccontr"><h5>Contrato</h5>
        <div class="kv"><span>Clube</span><b>${c.nome} · parceiro ${c.par}</b></div>
        <div class="kv"><span>Salário</span><b>${CAR.contrato.salario} moedas por jogo</b></div>
        <div class="kv"><span>Duração</span><b>${CAR.fim?'janela aberta':CAR.contrato.anos>1?'mais '+(CAR.contrato.anos-1)+(CAR.contrato.anos>2?' temporadas':' temporada')+' depois desta':'até o fim desta temporada'}</b></div>
        <div class="cl" title="Reputação: sobe com vitórias, títulos e boas campanhas. Quanto maior, mais (e maiores) clubes fazem proposta na janela."><span>Reputação</span><i><u style="width:${CAR.rep}%;background:#ffc94a"></u></i><b>${CAR.rep}</b></div>
        ${CAR.fim?'':CAR.pedido?`<div class="ped on"><span>Você pediu para ser negociado. Na janela, mais clubes vão te procurar.</span><button data-car="pedido">Retirar pedido</button></div>`
          :`<div class="ped"><span>Quer sair ${doT(CAR.clube)}? Mais clubes te procuram na janela, mas o clima com ${c.par} esfria.</span><button data-car="pedido">Pedir para ser negociado</button></div>`}</div>`;
  const hist=`<div class="ccond chist"><h5>Carreira</h5>
      <div class="kv"><span>Clubes</span><b>${[...new Set((CAR.clubes||[]).map(h=>CLUBES[h.k].sig))].join(' · ')}</b></div>
      <div class="kv"><span>Títulos</span><b>${CAR.conq.length}</b></div>
      <button class="lk" data-car="aba" data-aba="carreira">Ver títulos e temporadas ▸</button></div>`;
  const listaCopas=['est',minhaCopa(),'cdm','cdb','ver'].filter(k=>CAR.comp[k]);
  const copas=listaCopas.length?`<div class="cgrid c3">${listaCopas.slice(0,3).map(carChave).join('')}</div>`
    :`<div class="cpane"><div class="ccond"><h5>Copas</h5><p class="cst">Esta temporada começou antes das copas existirem: elas entram a partir da próxima temporada.</p></div></div>`;
  if(!['hoje','tabela','copas','contrato','carreira'].includes(carAba))carAba='hoje';
  const aba=(k,n,dot)=>`<button class="${carAba===k?'on':''}" data-car="aba" data-aba="${k}">${n}${dot?'<i class="dot"></i>':''}</button>`;
  const corpo=carAba==='tabela'?`<div class="cpane">${tab}</div>`
    :carAba==='copas'?copas
    :carAba==='carreira'?carAbaCarreira()
    :carAba==='contrato'?`<div class="cgrid c2">${CAR.fim?jan:contr}<div class="ccol">${CAR.fim?contr:''}${hist}</div></div>`
    :`<div class="cgrid c2">${hoje}<div class="ccol">${CAR.fim?campeoes+premiosC:cond+(prox?`<div class="ctl"><h5>Próximos dias</h5><div class="linha">${prox}</div></div>`:resumo)+noticias}</div></div>`;
  const nt=totalTit(),nr=nRod();
  $('tcorpo').innerHTML=`<div class="ctopo">${esc(CAR.clube)}<div><h2>${c.nome}</h2><span>${carBlocoNome()} · Temporada ${CAR.temp}${CAR.fim?'':' · Dia '+CAR.dia+' de '+CAR.cal.length}${nt?' · '+nt+(nt>1?' títulos':' título'):''}</span></div>
      <div class="cnums">${num('Posição',jogou?carPos()+'º':'—',true)}${num('Pontos',eu.pts)}${num('Rodada',Math.max(1,Math.min(eu.j+(CAR.fim?0:1),nr))+'/'+nr)}${num('V · D',eu.v+' · '+eu.d)}</div></div>
    <div class="cabas">${aba('hoje','Hoje')}${aba('tabela','Tabela')}${aba('copas','Copas')}${aba('contrato',CAR.fim?'Janela de transferências':'Contrato',CAR.fim&&(CAR.propostas||[]).length)}${aba('carreira','Carreira')}</div>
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
  if(a==='eliga'){selLiga=b.dataset.l;if(ligaDe(selClube)!==selLiga){selClube=clubesDa(selLiga)[0];provaClube(selClube)}return carEscolhaGrade()}
  if(a==='conf'){const k=selClube;saiVitrine();carNova(k,true);const g0=carProxJogo(true);return carreiraCentral(`Bem-vindo ${aoT(k)}! Seu parceiro de dupla é ${CLUBES[k].par}. A temporada começa ${compNo(g0.c)}.`)}
  if(a==='menu'){saiVitrine();$('torneio').classList.add('off');$('torneio').classList.remove('car');S.state='menu';noLobby();return}
  if(a==='aba'){carAba=b.dataset.aba;return carreiraCentral()}
  if(a==='tliga'){carTabLiga=b.dataset.l;return carreiraCentral()}
  if(a==='zerar1'||a==='zerar0'){carZerar=a==='zerar1';return carreiraCentral()}
  if(a==='zerar2'){carZerar=false;CAR=null;try{localStorage.removeItem(CAR_KEY)}catch(e){}carAba='hoje';carFiltro='geral';carTabLiga=null;uniformesNormais();carCard();
    $('torneio').classList.remove('car');return carreiraEscolha()}
  if(a==='filtro'){carFiltro=b.dataset.f==='geral'?'geral':+b.dataset.f;return carreiraCentral()}
  if(a==='jogar')return carreiraJogar();
  if(a==='simular')return carreiraSimular();
  if(a==='folga')return carreiraFolga();
  if(a==='tr'){$('torneio').classList.remove('car');return carreiraTreino(b.dataset.ex2)}
  if(a==='nova'||a==='fica'||a==='aceita'){carAba='hoje';carTabLiga=null;carNegAberta=null}
  if(a==='nova'||a==='fica'){const ct=CAR.renova||CAR.contrato,renovou=!!CAR.renova;carNova(CAR.clube,true,{anos:ct.anos,salario:ct.salario});const g0=carProxJogo(true);
    return carreiraCentral((renovou?`Contrato renovado com ${oT(CAR.clube)}. `:'')+'Temporada '+CAR.temp+' começando '+compNo(g0.c)+'.')}
  if(a==='aceita'){const q=CAR.propostas[+b.dataset.i],de=CAR.clube,multa=carMulta();if(multa>PERFIL.moedas)return;if(multa){srvEv({tipo:'multa',valor:multa,clube:CLUBES[q.k].nome});PERFIL.moedas-=multa;salvaPerfil();perfilLobby()}carNova(q.k,false,{anos:q.anos,salario:q.salario});carNegAberta=null;
    return carreiraCentral(`Transferência fechada: você saiu ${doT(de)} e assinou com ${oT(q.k)} (${LIGAS[ligaDe(q.k)].nome}) por ${q.anos} ${q.anos>1?'temporadas':'temporada'} (${q.salario} moedas por jogo).${multa?' Multa rescisória paga: '+multa+' moedas.':''} Seu novo parceiro é ${CLUBES[q.k].par}.`)}
  if(a==='nega'){carNegAberta=b.dataset.i==='r'?'r':+b.dataset.i;return carreiraCentral()}
  if(a==='negx'){carNegAberta=null;return carreiraCentral()}
  if(a==='neg'){const id=b.dataset.i,q=id==='r'?CAR.renova:CAR.propostas[+id];const m=carNegocia(q,b.dataset.o,id==='r');carNegAberta=null;carSalva();return carreiraCentral(m)}
  if(a==='pedido'){if(CAR.pedido){CAR.pedido=false;carSalva();return carreiraCentral('Você retirou o pedido de negociação.')}
    CAR.pedido=true;CAR.ent=clamp(CAR.ent-10,0,100);carSalva();return carreiraCentral(`Pedido feito: na janela, mais clubes vão te procurar. O clima com ${CLUBES[CAR.clube].par} esfriou (entrosamento -10).`)}
});
