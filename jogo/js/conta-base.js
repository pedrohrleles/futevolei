// Conta do jogador: o que a página de login (login.html) e o jogo (index.html) usam em comum
// (código do login, conversa com o servidor, cópia dos dados no navegador)
const CONTA_KEY='futevolei.sessao',CONTA_NICK='futevolei.conta',CONTA_PEND='futevolei.pendente'; // pendente: há mudança que ainda não chegou no banco
const CONTA_EV='futevolei.eventos'; // fila de acontecimentos (partida, treino, título...) ainda não confirmados pelo servidor
// cada parte dos dados e onde ela fica no navegador; o resto das chaves "futevolei.*" vai como preferências
const CONTA_PARTES={perfil:'futevolei.perfil.v1',visual:'futevolei.jogador.v1',carreira:'futevolei.carreira.v1',craques:'futevolei.craques.v1'};
const CONTA={on:false,nick:null,sujo:new Set(),timer:null,aplicando:false};
// login: com "Manter conectado", o código fica guardado (localStorage) e vale 90 dias; sem, fica só nesta aba (sessionStorage)
// e some quando a aba ou o navegador fecha — da próxima vez, aparece a tela de login de novo
const contaToken=()=>{try{return sessionStorage.getItem(CONTA_KEY)||localStorage.getItem(CONTA_KEY)}catch(e){return null}};
const guardaToken=(t,manter)=>{try{apagaToken();(manter?localStorage:sessionStorage).setItem(CONTA_KEY,t)}catch(e){}};
const apagaToken=()=>{try{sessionStorage.removeItem(CONTA_KEY);localStorage.removeItem(CONTA_KEY)}catch(e){}};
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
  const o={};for(const p of partes||['perfil','visual','carreira','craques','preferencias']){
    if(p==='preferencias'){const pr={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(ehDaConta(k)&&parteDe(k)==='preferencias')pr[k]=localStorage.getItem(k)}}catch(e){}o.preferencias=pr}
    else o[p]=ler(CONTA_PARTES[p])}
  if(o.visual===null)o.visual={};if(o.craques===null&&(!partes||partes.includes('craques')))o.craques={};if(o.perfil===null)o.perfil=typeof PERFIL==='object'?{...PERFIL}:{};return o}
// grava no navegador o que veio do banco (depois disso a página recarrega, para o jogo inteiro usar os dados novos)
function contaAplica(d){
  CONTA.aplicando=true;
  try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(ehDaConta(k))localStorage.removeItem(k)} // tira os dados de quem usou antes
    localStorage.setItem(CONTA_PARTES.perfil,JSON.stringify(d.perfil||{}));
    if(d.visual&&Object.keys(d.visual).length)localStorage.setItem(CONTA_PARTES.visual,JSON.stringify(d.visual));
    if(d.carreira)localStorage.setItem(CONTA_PARTES.carreira,JSON.stringify(d.carreira));
    if(d.craques&&Object.keys(d.craques).length)localStorage.setItem(CONTA_PARTES.craques,JSON.stringify(d.craques));
    for(const [k,v] of Object.entries(d.preferencias||{}))if(ehDaConta(k)&&typeof v==='string')localStorage.setItem(k,v);
    localStorage.setItem(CONTA_NICK,d.nickname||'')}catch(e){}
  CONTA.aplicando=false}
// leva para a página de login (com um aviso opcional, ex.: "sua sessão terminou")
function irParaLogin(msg){try{msg?sessionStorage.setItem('futevolei.loginmsg',msg):sessionStorage.removeItem('futevolei.loginmsg')}catch(e){}location.replace('login.html')}
