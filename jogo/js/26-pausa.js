// PAUSA (tecla Esc durante a partida)
// - contra a CPU: o jogo para de verdade até você continuar
// - no online: o jogo segue para os outros e a CPU joga no seu lugar enquanto a pausa estiver aberta
// Na pausa dá para ligar/desligar o som e os nomes, trocar as teclas e sair da partida.
// (parte 26 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

const PAUSA={on:false};
const naPartida=()=>S.state==='serve'||S.state==='play'||S.state==='point';
function abrePausa(){if(PAUSA.on)return;PAUSA.on=true;for(const k in K)K[k]=false;
  $('pzSub').textContent=ONL.on?'A partida continua: a CPU está jogando por você até você voltar.':'O jogo está parado.';
  if(ONL.on){ONL.ausente=true;ONL.manda({t:'aus'});ausenteUI()}
  aplicaSom();aplicaNicksUI();$('pzTecla').classList.add('off');$('pausa').classList.remove('off')}
function fechaPausa(){if(!PAUSA.on)return;PAUSA.on=false;tecVolta();$('pausa').classList.add('off');
  last=performance.now(); // (sem um "pulo" de tempo no primeiro quadro depois da pausa)
  if(ONL.on)ONL.mexeu()} // você volta: a CPU sai do seu lugar
// Esc: abre/fecha a pausa durante a partida; devolve true quando cuidou da tecla
function pausaEsc(){if(PAUSA.on){fechaPausa();return true}
  if(naPartida()&&!(typeof TR!=='undefined'&&TR.on)){abrePausa();return true}return false}
// o editor de teclas é o mesmo dos Ajustes: vem para a pausa enquanto ela está aberta e depois volta para o lugar
let tecLugar=null;
function tecVem(){const b=document.querySelector('.teclasbox');if(!b||b.parentElement===$('pzTecla'))return;tecLugar=[b.parentElement,b.nextSibling];$('pzTecla').appendChild(b)}
function tecVolta(){const b=document.querySelector('.teclasbox');if(b&&tecLugar&&b.parentElement===$('pzTecla')){tecLugar[0].insertBefore(b,tecLugar[1])}tecLugar=null}
$('pzVolta').addEventListener('click',fechaPausa);
$('pzSom').addEventListener('click',()=>alternaSom());
$('pzNick').addEventListener('click',()=>alternaNicks());
$('pzTec').addEventListener('click',()=>{const t=$('pzTecla'),abre=t.classList.contains('off');t.classList.toggle('off',!abre);if(abre)tecVem();else tecVolta()});
$('pzSair').addEventListener('click',()=>{fechaPausa();toMenu()});
// se a partida acabar com a pausa aberta (online), fecha sozinha
setInterval(()=>{if(PAUSA.on&&!naPartida())fechaPausa()},500);
