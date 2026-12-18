// Progressão: nível, XP, moedas, atributos e recompensas
// (parte 6 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===== PROGRESSÃO: nível, XP, moedas e atributos (salvos no navegador) =====
const PERFIL_KEY='futevolei.perfil.v1',ATRS=[['atq','Ataque','força e velocidade dos ataques'],['def','Defesa','alcance e segurança contra ataques fortes'],['pas','Passe','levantadas mais precisas e mais perto da rede'],['fol','Fôlego','gasta menos fôlego em cada jogada']];
const ATR_MAX=100,PASSO=4; // atributos de 0 a 100, começam em 50; cada nível: escolha 1 atributo e ele sobe +4
let PERFIL={nivel:1,xp:0,moedas:0,pontos:0,atr:{atq:50,def:50,pas:50,fol:50},diaVitoria:''};
try{const v=JSON.parse(localStorage.getItem(PERFIL_KEY)||'null');if(v&&typeof v==='object'){Object.assign(PERFIL,v);PERFIL.atr={atq:50,def:50,pas:50,fol:50,...(v.atr||{})};
  if(Object.values(PERFIL.atr).every(x=>x<=10)){for(const k in PERFIL.atr)PERFIL.atr[k]*=10;}if(!PERFIL.v2){PERFIL.pontos=Math.ceil(PERFIL.pontos/4);PERFIL.v2=1}}}catch(e){} // ficha antiga (1-10): converte
// avisa o servidor do que aconteceu (definida de verdade em js/23-conta.js; sem conta, não faz nada)
let srvEv=()=>{};
const salvaPerfil=()=>{try{localStorage.setItem(PERFIL_KEY,JSON.stringify(PERFIL))}catch(e){}};
const xpNivel=n=>100+(n-1)*50;                       // XP para passar do nível n para o n+1
const atr=pl=>pl===P?PERFIL.atr:(pl.atr||{atq:50,def:50,pas:50,fol:50}); // parceiro e CPU: tudo 50 (por enquanto)
const a10=pl=>{const a=atr(pl);return{atq:a.atq/10,def:a.def/10,pas:a.pas/10,fol:a.fol/10}};
const geral=a=>Math.round((a.atq+a.def+a.pas+a.fol)/4);
// nível da cartinha pelo geral: bronze, prata, ouro, elite e lenda
const TIER=g=>g>=90?['lenda','Lenda']:g>=82?['elite','Elite']:g>=72?['ouro','Ouro']:g>=62?['prata','Prata']:['bronze','Bronze'];
const TCOR={bronze:'#cd8a4b',prata:'#c9d1da',ouro:'#f2c94c',elite:'#7c8cff',lenda:'#ffffff'};
const hoje=()=>new Date().toISOString().slice(0,10);
// recompensa de uma partida: participação + vitória + saldo de pontos; 1ª vitória do dia vale o dobro de XP e +50 moedas
// (com conta, quem manda é o servidor: online/src/api.js calcula igual e corrige o valor daqui; modo = rapida, copa ou online)
function recompensa(meus,deles,extra=null,modo=null,adv=null,det=null){
  const venceu=meus>deles,saldo=Math.max(0,meus-deles),primeira=venceu&&PERFIL.diaVitoria!==hoje();
  let xp=20+(venceu?40+saldo*4:0),moedas=10+meus+(venceu?30:0);const itens=[['Partida',20,10+meus]];
  if(venceu)itens.push(['Vitória',40,30],['Saldo de '+saldo+' pontos',saldo*4,0]);
  if(extra){xp+=extra.xp;moedas+=extra.moedas;itens.push([extra.nome,extra.xp,extra.moedas])}
  if(primeira){itens.push(['1ª vitória do dia (XP x2)',xp,50]);xp*=2;moedas+=50;PERFIL.diaVitoria=hoje()}
  PERFIL.moedas+=moedas;PERFIL.xp+=xp;let subiu=0;
  while(PERFIL.xp>=xpNivel(PERFIL.nivel)){PERFIL.xp-=xpNivel(PERFIL.nivel);PERFIL.nivel++;PERFIL.pontos++;subiu++}
  salvaPerfil();perfilLobby();if(modo)srvEv({tipo:'partida',modo,pj:meus,pa:deles,campeao:!!extra,...(adv?{adv}:{}),...(det||{})});
  return {xp,moedas,itens,subiu,venceu};
}
