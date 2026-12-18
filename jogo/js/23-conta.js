// Conta do jogador no jogo: salvamento automático no banco de dados (servidor da Cloudflare + Postgres)
// (parte 23 de 23 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)
//
// Como funciona:
// - No site publicado, primeiro abre a página de login (login.html + js/login.js); o jogo só abre depois de entrar. Tudo do jogador (perfil, moedas, carreira, aparência, preferências) fica no banco.
// - O navegador guarda só uma cópia para abrir rápido; a cada mudança, a cópia vai para o banco sozinha.
// - Ao entrar em outro navegador ou computador, os dados vêm do banco.
// - Moedas, XP, nível e atributos: quem calcula é o SERVIDOR. O jogo mostra na hora o valor que ele mesmo calculou,
//   manda para o servidor o que aconteceu (fila de eventos abaixo) e depois usa o valor que o servidor devolver.
// - Onde não há servidor (a prévia dentro do Claude, ou abrindo o arquivo direto), o jogo funciona sem conta, como antes.
// (a parte comum com a página de login — código do login, contaApi, contaLocal, contaAplica — fica em js/conta-base.js)
// ---- salvamento automático: toda mudança em "futevolei.*" vai para o banco (junta as mudanças por 1,5 s) ----
{const set=Storage.prototype.setItem,rem=Storage.prototype.removeItem;
  Storage.prototype.setItem=function(k,v){set.call(this,k,v);if(this===localStorage&&CONTA.on&&!CONTA.aplicando&&ehDaConta(k))contaSujo(parteDe(k))};
  Storage.prototype.removeItem=function(k){rem.call(this,k);if(this===localStorage&&CONTA.on&&!CONTA.aplicando&&ehDaConta(k))contaSujo(parteDe(k))}}
function contaSujo(p){CONTA.sujo.add(p);marcaPend(true);clearTimeout(CONTA.timer);CONTA.timer=setTimeout(contaEnvia,1500)}
async function contaEnvia(keepalive){
  if(!CONTA.on||!CONTA.sujo.size)return;const partes=[...CONTA.sujo];CONTA.sujo.clear();
  const corpo=contaLocal(partes);if(partes.includes('carreira')&&typeof carResumo==='function'&&CAR)corpo.resumo=carResumo(); // resumo -> tabelas carreiras/temporadas
  try{await contaApi('dados',corpo,keepalive);if(!CONTA.sujo.size)marcaPend(false);contaAviso('')}
  catch(e){partes.forEach(p=>CONTA.sujo.add(p));if(e.status===401)return contaSaiu(e.message);
    contaAviso('Sem conexão com o servidor: o progresso será salvo assim que a conexão voltar.');clearTimeout(CONTA.timer);CONTA.timer=setTimeout(contaEnvia,10000)}}
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')contaEnvia(true)});
addEventListener('pagehide',()=>contaEnvia(true));
// ---- eventos: o que aconteceu vai para o servidor, que calcula moedas, XP e atributos ----
const evFila=()=>{try{return JSON.parse(localStorage.getItem(CONTA_EV)||'[]')}catch(e){return []}};
const evGrava=f=>{try{f.length?localStorage.setItem(CONTA_EV,JSON.stringify(f)):localStorage.removeItem(CONTA_EV)}catch(e){}};
srvEv=ev=>{if(!CONTA.on)return;const f=evFila();f.push({id:'ev-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),...ev});evGrava(f);contaEventos()};
// o perfil que o servidor devolveu passa a valer aqui (se o jogo calculou diferente, fica o do servidor)
function contaPerfil(p){if(!p)return;for(const k of ['nivel','xp','moedas','pontos','diaVitoria'])if(p[k]!=null)PERFIL[k]=p[k];if(p.atr)PERFIL.atr={...PERFIL.atr,...p.atr};salvaPerfil();perfilLobby()}
let evRodando=false,evTimer=null;
async function contaEventos(){
  if(evRodando||!CONTA.on)return;evRodando=true;clearTimeout(evTimer);let ultimo=null,recusou=false;
  try{for(let f=evFila();f.length;f=evFila()){
      try{ultimo=await contaApi('evento',f[0])}
      catch(e){if(e.status===401){evRodando=false;return contaSaiu(e.message)}
        if(!e.status||e.status>=500){contaAviso('Sem conexão com o servidor: o progresso será salvo assim que a conexão voltar.');evTimer=setTimeout(contaEventos,10000);return}
        recusou=true;console.warn('Servidor recusou o evento',f[0],e.message)} // recusado (ex.: rápido demais): não conta
      evGrava(evFila().slice(1))}
    contaAviso('');if(recusou)ultimo=await contaApi('eu').catch(()=>null);if(ultimo)contaPerfil(ultimo.perfil)}
  finally{evRodando=false}}
function contaAviso(t){let el=$('contaaviso');if(!el){el=document.createElement('div');el.id='contaaviso';document.body.appendChild(el)}el.textContent=t;el.classList.toggle('on',!!t)}
function contaSaiu(msg){CONTA.on=false;apagaToken();irParaLogin(msg||'Sua sessão terminou. Entre de novo.')}
// ---- cartão da conta em Ajustes ----
function contaCartao(){if(typeof perfilLobby==='function')try{perfilLobby()}catch(e){} // o nickname chegou: atualiza o nome no topo e no Meu craque
  const box=document.querySelector('#lobby section[data-tab="ajustes"] .cards');if(!box)return;let c=$('cfgconta');
  if(!c){c=document.createElement('div');c.id='cfgconta';c.className='cd';c.style.cursor='default';box.prepend(c)}
  c.innerHTML=CONTA.on?`<b>Conta</b><small>Você entrou como <strong>${CONTA.nick}</strong>. Seu progresso fica salvo no servidor.</small><button id="contasair">Sair da conta</button>`
    :`<b>Conta</b><small>Modo local: o progresso fica só neste navegador (sem servidor aqui).</small>`;
  const s=$('contasair');if(s)s.onclick=async()=>{s.disabled=true;await contaEventos();await contaEnvia();try{await contaApi('sair',{})}catch(e){}
    CONTA.on=false;try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k.startsWith('futevolei.'))localStorage.removeItem(k)}}catch(e){}apagaToken();irParaLogin()}}
// ---- ao abrir o jogo ----
const CONTA_INICIO=(async function contaInicio(){
  let servidor=false;
  if(/^https?:$/.test(location.protocol)){try{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),5000);
    const r=await fetch('/api/saude',{signal:ctl.signal,cache:'no-store'});clearTimeout(t);servidor=r.ok&&(await r.json()).ok===true}catch(e){}}
  if(!servidor){contaCartao();return} // sem servidor (prévia, arquivo local): joga sem conta, como antes
  if(!contaToken())return irParaLogin(); // sem login: vai para a página de login
  try{if(evFila().length){CONTA.on=true;await contaEventos();CONTA.on=false} // primeiro o que ficou na fila
    const d=await contaApi('eu');CONTA.nick=d.nickname;
    // o banco manda; se o que está aqui for diferente (jogou em outro aparelho), troca e recarrega
    const loc=contaLocal(),mesmaConta=localStorage.getItem(CONTA_NICK)===d.nickname,pend=localStorage.getItem(CONTA_PEND)==='1';
    const igual=mesmaConta&&mesmo(loc.perfil,d.perfil)&&mesmo(loc.carreira,d.carreira)&&mesmo(loc.visual||{},d.visual||{})&&mesmo(loc.craques||{},d.craques||{});
    CONTA.on=true;contaCartao();contaEventos(); // manda o que ficou na fila (página fechada antes de chegar no servidor)
    if(CAR)contaApi('dados',{resumo:carResumo()}).catch(()=>{}); // mantém as tabelas carreiras/temporadas em dia
    if(igual)return sessionStorage.removeItem('futevolei.recarregou');
    // tinha mudança que não chegou no banco (fechou a página no meio): este navegador é o mais novo, então ele manda
    if(mesmaConta&&pend){['perfil','visual','carreira','craques','preferencias'].forEach(contaSujo);return contaEnvia()}
    // o banco é o mais novo (jogou em outro aparelho): troca a cópia daqui e recarrega uma vez
    if(!sessionStorage.getItem('futevolei.recarregou')){sessionStorage.setItem('futevolei.recarregou','1');CONTA.on=false;contaAplica(d);return location.reload()}
    // já recarregou e ainda difere (o jogo ajustou algum dado ao abrir): manda a versão daqui para o banco ficar igual
    sessionStorage.removeItem('futevolei.recarregou');['perfil','visual','carreira','craques'].forEach(contaSujo)}
  catch(e){if(e.status===401)return contaSaiu(e.message);
    // servidor fora do ar agora: joga com a cópia deste navegador e salva quando voltar
    CONTA.nick=localStorage.getItem(CONTA_NICK);CONTA.on=true;contaCartao();contaAviso('Sem conexão com o servidor: o progresso será salvo assim que a conexão voltar.')}
})();
// conta nova (ou primeira vez neste navegador sem conta): depois que a conta carregou e os jogadores apareceram, escolhe o craque
CONTA_INICIO.finally(()=>{const t=setInterval(()=>{if(!MODELOS.some(Boolean))return;clearInterval(t);
  if(myLook.craque!=='1'&&S.state==='menu'&&!$('menu').classList.contains('off'))abreEscolhaCraque()},400)});
