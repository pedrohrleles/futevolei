// Conta do jogador: login, criar conta e salvamento automático no banco de dados (servidor da Cloudflare + Postgres)
// (parte 23 de 23 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)
//
// Como funciona:
// - No site publicado, o jogo pede login. Tudo do jogador (perfil, moedas, carreira, aparência, preferências) fica no banco.
// - O navegador guarda só uma cópia para abrir rápido; a cada mudança, a cópia vai para o banco sozinha.
// - Ao entrar em outro navegador ou computador, os dados vêm do banco.
// - Moedas, XP, nível e atributos: quem calcula é o SERVIDOR. O jogo mostra na hora o valor que ele mesmo calculou,
//   manda para o servidor o que aconteceu (fila de eventos abaixo) e depois usa o valor que o servidor devolver.
// - Onde não há servidor (a prévia dentro do Claude, ou abrindo o arquivo direto), o jogo funciona sem conta, como antes.
const CONTA_KEY='futevolei.sessao',CONTA_NICK='futevolei.conta',CONTA_PEND='futevolei.pendente'; // pendente: há mudança que ainda não chegou no banco
const CONTA_EV='futevolei.eventos'; // fila de acontecimentos (partida, treino, título...) ainda não confirmados pelo servidor
// cada parte dos dados e onde ela fica no navegador; o resto das chaves "futevolei.*" vai como preferências
const CONTA_PARTES={perfil:PERFIL_KEY,visual:FICHA_KEY,carreira:CAR_KEY};
const CONTA={on:false,nick:null,sujo:new Set(),timer:null,aplicando:false};
const contaToken=()=>{try{return localStorage.getItem(CONTA_KEY)}catch(e){return null}};
const ehDaConta=k=>typeof k==='string'&&k.startsWith('futevolei.')&&k!==CONTA_KEY&&k!==CONTA_NICK&&k!==CONTA_PEND&&k!==CONTA_EV;
// compara dois dados sem ligar para a ordem dos campos
const canon=v=>v&&typeof v==='object'?Array.isArray(v)?v.map(canon):Object.keys(v).sort().reduce((o,k)=>(o[k]=canon(v[k]),o),{}):v;
const mesmo=(a,b)=>JSON.stringify(canon(a??null))===JSON.stringify(canon(b??null));
const marcaPend=on=>{try{on?localStorage.setItem(CONTA_PEND,'1'):localStorage.removeItem(CONTA_PEND)}catch(e){}};
const parteDe=k=>Object.keys(CONTA_PARTES).find(p=>CONTA_PARTES[p]===k)||'preferencias';
async function contaApi(rota,corpo,keepalive){
  const t=contaToken(),r=await fetch('/api/'+rota,{method:corpo?'POST':'GET',keepalive:!!keepalive,headers:{'Content-Type':'application/json',...(t?{Authorization:'Bearer '+t}:{})},body:corpo?JSON.stringify(corpo):undefined});
  let d={};try{d=await r.json()}catch(e){}
  if(!r.ok){const e=new Error(d.erro||'Não foi possível falar com o servidor.');e.status=r.status;throw e}
  return d}
// ---- o que está no navegador, do jeito que o banco guarda ----
function contaLocal(partes){const ler=k=>{try{const v=localStorage.getItem(k);return v==null?null:JSON.parse(v)}catch(e){return null}};
  const o={};for(const p of partes||['perfil','visual','carreira','preferencias']){
    if(p==='preferencias'){const pr={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(ehDaConta(k)&&parteDe(k)==='preferencias')pr[k]=localStorage.getItem(k)}}catch(e){}o.preferencias=pr}
    else o[p]=ler(CONTA_PARTES[p])}
  if(o.visual===null)o.visual={};if(o.perfil===null)o.perfil={...PERFIL};return o}
// grava no navegador o que veio do banco (e recarrega a página para o jogo inteiro usar os dados novos)
function contaAplica(d){
  CONTA.aplicando=true;
  try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(ehDaConta(k))localStorage.removeItem(k)} // tira os dados de quem usou antes
    localStorage.setItem(PERFIL_KEY,JSON.stringify(d.perfil||{}));
    if(d.visual&&Object.keys(d.visual).length)localStorage.setItem(FICHA_KEY,JSON.stringify(d.visual));
    if(d.carreira)localStorage.setItem(CAR_KEY,JSON.stringify(d.carreira));
    for(const [k,v] of Object.entries(d.preferencias||{}))if(ehDaConta(k)&&typeof v==='string')localStorage.setItem(k,v);
    localStorage.setItem(CONTA_NICK,d.nickname||'')}catch(e){}
  CONTA.aplicando=false}
// ---- salvamento automático: toda mudança em "futevolei.*" vai para o banco (junta as mudanças por 1,5 s) ----
{const set=Storage.prototype.setItem,rem=Storage.prototype.removeItem;
  Storage.prototype.setItem=function(k,v){set.call(this,k,v);if(this===localStorage&&CONTA.on&&!CONTA.aplicando&&ehDaConta(k))contaSujo(parteDe(k))};
  Storage.prototype.removeItem=function(k){rem.call(this,k);if(this===localStorage&&CONTA.on&&!CONTA.aplicando&&ehDaConta(k))contaSujo(parteDe(k))}}
function contaSujo(p){CONTA.sujo.add(p);marcaPend(true);clearTimeout(CONTA.timer);CONTA.timer=setTimeout(contaEnvia,1500)}
async function contaEnvia(keepalive){
  if(!CONTA.on||!CONTA.sujo.size)return;const partes=[...CONTA.sujo];CONTA.sujo.clear();
  try{await contaApi('dados',contaLocal(partes),keepalive);if(!CONTA.sujo.size)marcaPend(false);contaAviso('')}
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
function contaSaiu(msg){CONTA.on=false;try{localStorage.removeItem(CONTA_KEY)}catch(e){}contaTela(msg||'Sua sessão terminou. Entre de novo.')}
// ---- tela de login / criar conta ----
function contaTela(msg,modo){
  let el=$('conta');if(!el){el=document.createElement('div');el.id='conta';document.body.appendChild(el)}
  modo=modo||'entrar';const local=contaLocal(),temLocal=(local.perfil&&((local.perfil.nivel||1)>1||(local.perfil.moedas||0)>0))||!!local.carreira;
  el.innerHTML=`<div class="cbox"><div class="logo">FUTEVÔLEI<span>BEACH</span></div>
    <div class="ctabs"><button class="${modo==='entrar'?'on':''}" data-conta="entrar">Entrar</button><button class="${modo==='criar'?'on':''}" data-conta="criar">Criar conta</button></div>
    <form id="contaform" autocomplete="on">
      <label>Nickname<input id="cnick" name="username" autocomplete="username" maxlength="16" placeholder="ex.: Rafa_10" required></label>
      <label>Senha<input id="csenha" name="password" type="password" autocomplete="${modo==='criar'?'new-password':'current-password'}" maxlength="100" required></label>
      ${modo==='criar'?`<label>Repita a senha<input id="csenha2" type="password" autocomplete="new-password" maxlength="100" required></label>
        <small class="dica">Nickname: 3 a 16 caracteres (letras, números, ponto, traço ou _). Senha: pelo menos 6 caracteres.</small>
        ${temLocal?`<label class="chk"><input id="cimp" type="checkbox" checked> Levar para a conta o progresso deste navegador (nível ${local.perfil.nivel||1}, ${local.perfil.moedas||0} moedas${local.carreira?', carreira':''})</label>`:''}`:''}
      <p class="cerro">${msg||''}</p>
      <button class="pri" type="submit">${modo==='criar'?'Criar conta e jogar':'Entrar'}</button>
    </form></div>`;
  el.classList.add('on');setTimeout(()=>$('cnick')&&$('cnick').focus(),50);
  el.onclick=e=>{const b=e.target.closest('[data-conta]');if(b)contaTela('',b.dataset.conta)};
  $('contaform').onsubmit=async e=>{e.preventDefault();const nick=$('cnick').value.trim(),senha=$('csenha').value,btn=el.querySelector('button[type=submit]'),erro=t=>el.querySelector('.cerro').textContent=t;
    if(modo==='criar'&&senha!==$('csenha2').value)return erro('As duas senhas não são iguais.');
    btn.disabled=true;btn.textContent='Aguarde…';erro('');
    try{const d=await contaApi(modo==='criar'?'cadastro':'login',{nickname:nick,senha,...(modo==='criar'&&$('cimp')&&$('cimp').checked?{importar:contaLocal()}:{})});
      localStorage.setItem(CONTA_KEY,d.sessao);contaAplica(d);location.reload()}
    catch(err){erro(err.message);btn.disabled=false;btn.textContent=modo==='criar'?'Criar conta e jogar':'Entrar'}}}
// ---- cartão da conta em Ajustes ----
function contaCartao(){const box=document.querySelector('#lobby section[data-tab="ajustes"] .cards');if(!box)return;let c=$('cfgconta');
  if(!c){c=document.createElement('div');c.id='cfgconta';c.className='cd';c.style.cursor='default';box.prepend(c)}
  c.innerHTML=CONTA.on?`<b>Conta</b><small>Você entrou como <strong>${CONTA.nick}</strong>. Seu progresso fica salvo no servidor.</small><button id="contasair">Sair da conta</button>`
    :`<b>Conta</b><small>Modo local: o progresso fica só neste navegador (sem servidor aqui).</small>`;
  const s=$('contasair');if(s)s.onclick=async()=>{s.disabled=true;await contaEventos();await contaEnvia();try{await contaApi('sair',{})}catch(e){}
    CONTA.on=false;try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k.startsWith('futevolei.'))localStorage.removeItem(k)}}catch(e){}location.reload()}}
// ---- ao abrir o jogo ----
(async function contaInicio(){
  let servidor=false;
  if(/^https?:$/.test(location.protocol)){try{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),5000);
    const r=await fetch('/api/saude',{signal:ctl.signal,cache:'no-store'});clearTimeout(t);servidor=r.ok&&(await r.json()).ok===true}catch(e){}}
  if(!servidor){contaCartao();return} // sem servidor (prévia, arquivo local): joga sem conta, como antes
  if(!contaToken())return contaTela();
  try{if(evFila().length){CONTA.on=true;await contaEventos();CONTA.on=false} // primeiro o que ficou na fila
    const d=await contaApi('eu');CONTA.nick=d.nickname;
    // o banco manda; se o que está aqui for diferente (jogou em outro aparelho), troca e recarrega
    const loc=contaLocal(),mesmaConta=localStorage.getItem(CONTA_NICK)===d.nickname,pend=localStorage.getItem(CONTA_PEND)==='1';
    const igual=mesmaConta&&mesmo(loc.perfil,d.perfil)&&mesmo(loc.carreira,d.carreira)&&mesmo(loc.visual||{},d.visual||{});
    CONTA.on=true;contaCartao();contaEventos(); // manda o que ficou na fila (página fechada antes de chegar no servidor)
    if(igual)return sessionStorage.removeItem('futevolei.recarregou');
    // tinha mudança que não chegou no banco (fechou a página no meio): este navegador é o mais novo, então ele manda
    if(mesmaConta&&pend){['perfil','visual','carreira','preferencias'].forEach(contaSujo);return contaEnvia()}
    // o banco é o mais novo (jogou em outro aparelho): troca a cópia daqui e recarrega uma vez
    if(!sessionStorage.getItem('futevolei.recarregou')){sessionStorage.setItem('futevolei.recarregou','1');CONTA.on=false;contaAplica(d);return location.reload()}
    // já recarregou e ainda difere (o jogo ajustou algum dado ao abrir): manda a versão daqui para o banco ficar igual
    sessionStorage.removeItem('futevolei.recarregou');['perfil','visual','carreira'].forEach(contaSujo)}
  catch(e){if(e.status===401)return contaSaiu(e.message);
    // servidor fora do ar agora: joga com a cópia deste navegador e salva quando voltar
    CONTA.nick=localStorage.getItem(CONTA_NICK);CONTA.on=true;contaCartao();contaAviso('Sem conexão com o servidor: o progresso será salvo assim que a conexão voltar.')}
})();
