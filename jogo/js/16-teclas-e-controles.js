// Teclas configuráveis, Esc e controles de toque
// (parte 16 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===== TECLAS configuráveis (salvas no navegador); as setas sempre movem também, e Esc sempre volta ao lobby =====
const TEC_KEY='futevolei.teclas.v2',TEC_PAD={up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD',set:'KeyZ',shark:'KeyX',cab:'KeyC',som:'KeyM'};
const TEC_NOME={up:'Frente',down:'Trás',left:'Esquerda',right:'Direita',set:'Levantar / passe (segure = mais alto)',shark:'Shark attack (segure = mais forte)',cab:'Cabeçada (toque = pingo, segure = fundo)',som:'Ligar/desligar som'};
let TEC={...TEC_PAD};try{const v=JSON.parse(localStorage.getItem(TEC_KEY)||'null');if(v)for(const k in TEC_PAD)if(typeof v[k]==='string')TEC[k]=v[k]}catch(e){}
let map={},ACT={};
function aplicaTeclas(){
  map={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};for(const d of['up','down','left','right'])map[TEC[d]]=d;
  ACT={Space:'set'};for(const a of['set','shark','cab'])ACT[TEC[a]]=a;
  try{localStorage.setItem(TEC_KEY,JSON.stringify(TEC))}catch(e){}
  desenhaTeclas();if(typeof aplicaSom==='function'&&$('cfgsomt'))aplicaSom();
}
function nomeTecla(c){if(!c)return'—';if(c.startsWith('Key'))return c.slice(3);if(c.startsWith('Digit'))return c.slice(5);if(c.startsWith('Numpad'))return'Num '+c.slice(6);
  return({ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Space:'Espaço',ShiftLeft:'Shift',ShiftRight:'Shift dir.',ControlLeft:'Ctrl',ControlRight:'Ctrl dir.',AltLeft:'Alt',AltRight:'Alt Gr',Enter:'Enter',Tab:'Tab',Backspace:'Apagar',Semicolon:'Ç',Comma:',',Period:'.',Slash:';',Quote:'~',BracketLeft:'´',BracketRight:'[',Backslash:']',Minus:'-',Equal:'='})[c]||c}
let tecEsperando=null;
function desenhaTeclas(){
  const ed=$('tecedit');if(ed)ed.innerHTML=Object.keys(TEC_PAD).map(k=>`<button class="tk${tecEsperando===k?' esperando':''}" data-tec="${k}">${tecEsperando===k?'…':nomeTecla(TEC[k])}</button><span>${TEC_NOME[k]}</span>`).join('')+'<kbd class="fixa">ESC</kbd><span>pausa (fixa)</span>';
  const mv=['up','left','down','right'].map(d=>nomeTecla(TEC[d])).join('');
  $('help').innerHTML='<table>'+[[mv.length<=4?mv:mv.split('').join(' '),'mover'],[nomeTecla(TEC.set),'levantar (peito, cabeça ou chapa)'],[nomeTecla(TEC.shark),'shark attack'],[nomeTecla(TEC.cab),'cabeçada: toque = pingo, segure = fundo']].map(([k,t])=>`<tr><td><kbd>${k}</kbd></td><td>${t}</td></tr>`).join('')+'</table>';
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-tec]');if(b){tecEsperando=b.dataset.tec;$('tecmsg').textContent='Aperte a nova tecla para "'+TEC_NOME[tecEsperando].split(' (')[0]+'" (Esc cancela).';desenhaTeclas()}
  if(e.target.id==='tecpad'){TEC={...TEC_PAD};tecEsperando=null;$('tecmsg').textContent='Teclas padrão restauradas.';aplicaTeclas()}});
// captura a nova tecla antes de qualquer outra coisa
addEventListener('keydown',e=>{if(!tecEsperando)return;e.preventDefault();e.stopImmediatePropagation();
  if(e.code==='Escape'){tecEsperando=null;$('tecmsg').textContent='Clique numa tecla para trocar.';return desenhaTeclas()}
  const ant=Object.keys(TEC).find(k=>TEC[k]===e.code&&k!==tecEsperando);if(ant)TEC[ant]=TEC[tecEsperando]; // já usada: troca as duas
  TEC[tecEsperando]=e.code;$('tecmsg').textContent=ant?`Trocada com "${TEC_NOME[ant].split(' (')[0]}".`:'Tecla salva.';tecEsperando=null;aplicaTeclas()},true);
// Esc: sai da partida (ou do editor) e volta para o menu

function toMenu(){
  if(S.state==='edit')return $('ok').click();
  if(S.state==='copa'){saiVitrine();$('torneio').classList.add('off');noLobby();return}
  if(TR.on)treinoSai();
  if(ONL.on)ONL.sair();
  if(S.state==='menu')return;
  S.state='menu';B.live=false;B.vx=B.vy=B.vz=0;P.pend=null;P.charge=0;P.cset=0;P.csetOn=false;P.csh=0;P.cshOn=false;
  if(TOR_.on){TOR_.on=false;uniformesNormais();for(const k in K)K[k]=false;return torneioChave('Partida abandonada. Você pode jogá-la de novo.')}
  if(CR.jogo||CR.treino){const t=CR.treino;CR.jogo=CR.treino=false;carLimpa();for(const k in K)K[k]=false;return carreiraCentral(t?'Treino interrompido. O dia não foi gasto.':'Partida abandonada. O jogo não contou: você pode jogar de novo.')}
  for(const k in K)K[k]=false;
  $('res').className='off';noLobby();
}
// digitando num campo de texto (login, nomes...): o teclado é do campo, não do jogo
const digitando=e=>{const t=e.target;return !!t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable)};
addEventListener('keydown',e=>{if(digitando(e))return;const pz=typeof PAUSA!=='undefined'&&PAUSA.on;if(ONL.on&&!pz)ONL.mexeu();
  if(e.code==='Escape'){e.preventDefault();if(typeof pausaEsc==='function'&&pausaEsc())return;return toMenu()} // na partida, Esc abre/fecha a pausa
  if(pz)return; // pausado: o teclado não mexe no jogo
  if(e.code===TEC.som&&!e.repeat){alternaSom();return}
  if(S.state==='edit')return;
  if(map[e.code]){K[map[e.code]]=true;e.preventDefault()}
  if(e.repeat)return;
  if(ONL.on&&!ONL.meu(P))return; // a CPU ainda está no meu lugar (o servidor devolve o boneco em instantes)
  const act=ACT[e.code];
  if(act||e.code==='Enter'){e.preventDefault();if(S.state==='menu'||S.state==='over'){if(!$('torneio').classList.contains('off')||!$('nivelup').classList.contains('off'))return;return start()}if(meuSaque()&&(act==='shark'||act==='cab'))return chargeStart();if(act==='cab')chargeStart();else if(act){press(act);if(act==='set'){P.cset=.001;P.csetOn=true}if(act==='shark'&&S.state==='play'){P.csh=.001;P.cshOn=true}}}
});
addEventListener('keyup',e=>{if(digitando(e))return;if(map[e.code]){K[map[e.code]]=false;delete stale[map[e.code]]}const ac=ACT[e.code];if(ac==='cab'||(ac==='shark'&&meuSaque()))chargeEnd();if(ac==='set')P.csetOn=false;if(ac==='shark')P.cshOn=false});
try{if(matchMedia('(pointer:coarse)').matches)wrap.classList.add('tc')}catch(e){}
wrap.querySelectorAll('#pad button').forEach(b=>{
  const k=b.dataset.k,on=e=>{e.preventDefault();K[k]=true},off=()=>{K[k]=false;delete stale[k]};
  b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointerleave',off);b.addEventListener('pointercancel',off);
});
wrap.querySelectorAll('#acts button').forEach(b=>{
  const a=b.dataset.a;
  b.addEventListener('pointerdown',e=>{e.preventDefault();if(meuSaque()&&(a==='shark'||a==='cab'))return chargeStart();if(a==='cab')chargeStart();else{press(a);if(a==='set'){P.cset=.001;P.csetOn=true}if(a==='shark'&&S.state==='play'){P.csh=.001;P.cshOn=true}}});
  if(a==='shark')for(const ev of['pointerup','pointerleave','pointercancel'])b.addEventListener(ev,()=>{P.cshOn=false;if(meuSaque())chargeEnd()});
  if(a==='set')for(const ev of['pointerup','pointerleave','pointercancel'])b.addEventListener(ev,()=>P.csetOn=false);
  if(a==='cab')for(const ev of['pointerup','pointerleave','pointercancel'])b.addEventListener(ev,chargeEnd);
});
