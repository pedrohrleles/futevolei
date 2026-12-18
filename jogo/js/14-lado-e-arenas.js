// Escolha do lado na quadra, início da partida e as arenas (dia e noite)
// (parte 14 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// LADO PREFERIDO: escolhido antes de cada partida (fica salvo); você saca e joga sempre do seu lado
let LADO='dir';try{LADO=localStorage.getItem('futevolei.lado')==='esq'?'esq':'dir'}catch(e){}
function aplicaLado(){const d=LADO==='dir'?1:-1;P.hx=d*2.3*F;Q.hx=-d*2.3*F}
let ladoCb=null,ladoVoltaCb=null;
function marcaLado(){document.querySelectorAll('.lop').forEach(b=>b.classList.toggle('on',b.dataset.lado===LADO))}
function escolheLado(cb,volta){ladoCb=cb;ladoVoltaCb=volta||null;if(typeof fotosLado==='function')fotosLado();marcaLado();$('ladoDlg').classList.remove('off')}
function ladoFecha(ok){if($('ladoDlg').classList.contains('off'))return;$('ladoDlg').classList.add('off');
  if(ok){try{localStorage.setItem('futevolei.lado',LADO)}catch(e){}aplicaLado();const f=ladoCb;ladoCb=null;f&&f()}else{const f=ladoVoltaCb;ladoVoltaCb=null;ladoCb=null;f&&f()}}
document.querySelectorAll('.lop').forEach(b=>{b.addEventListener('click',()=>{LADO=b.dataset.lado;marcaLado()});b.addEventListener('dblclick',()=>{LADO=b.dataset.lado;ladoFecha(true)})});
$('ladoOk').addEventListener('click',()=>ladoFecha(true));$('ladoVolta').addEventListener('click',()=>ladoFecha(false));
document.addEventListener('keydown',e=>{if($('ladoDlg').classList.contains('off'))return;e.stopPropagation();e.preventDefault();if(e.repeat)return;
  const c=e.code;if(c==='ArrowLeft'||c===TEC.left){LADO='esq';marcaLado()}else if(c==='ArrowRight'||c===TEC.right){LADO='dir';marcaLado()}
  else if(c==='Enter'||c==='Space')ladoFecha(true);else if(c==='Escape')ladoFecha(false)},true);
aplicaLado();
function start(){escolheLado(iniciaPartida,()=>{if(TOR_&&TOR_.on){TOR_.on=false;$('torneio').classList.remove('off')}if(CR.jogo){CR.jogo=false;carLimpa();carreiraCentral()}})}
function iniciaPartida(){
  if(!TOR_.on&&!CR.jogo&&!ONL.on)uniformesNormais(); // partida rápida: com o uniforme escolhido em Meu craque
  try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(mudo)ac.suspend();else ac.resume()}catch(e){}
  torcidaSom();
  S.ps=S.cs=0;S.tempo=0;S.server='p';S.srv={p:0,c:0};$('menu').classList.add('off');serveSetup();
}
$('go').addEventListener('click',start);
$('som').addEventListener('click',e=>{alternaSom();e.currentTarget.blur()});aplicaSom();
// ===== estádio 1 (dia) e estádio 2 (noite) =====
const ARENA_KEY='futevolei.arena.v1';
const SKY={dia:AMB.skyM.material.map,noite:null};
function setArena(m,salva=true){
  const n=m==='noite';
  if(n&&!SKY.noite)SKY.noite=skyTex(true);
  AMB.skyM.material.map=n?SKY.noite:SKY.dia;AMB.skyM.material.needsUpdate=true;AMB.moon.visible=n;
  lin(scene.fog.color.set(n?0x0b1226:0xd6e9f6));scene.environment=n?(AMB.envN=AMB.envN||ambiente(0x24304f,0x3a3024)):(AMB.envD=AMB.envD||scene.environment);scene.fog.near=n?110:90;scene.fog.far=n?300:260;
  lin(AMB.hemi.color.set(n?0x8ea0d0:0xffffff));lin(AMB.hemi.groundColor.set(n?0x3a2e22:0xd9b27a));AMB.hemi.intensity=n?.22:.45;
  lin(sun.color.set(n?0xf2f4ff:0xfff1d6));sun.intensity=n?.35:1.25;sun.position.set(n?0:-8,n?30:22,n?4:12); // de noite: a sombra cai quase reta, como sob os refletores
  for(const l of AMB.spots)l.intensity=n?.3:0;
  AMB.glow.opacity=n?1:.5;for(const sp of AMB.glowS)sp.scale.setScalar(n?2.4:1.5);for(const h of AMB.halos)h.visible=n;
  document.body.style.background=n?'#060b18':'#0b3d5c';
  document.querySelectorAll('#arena .ar').forEach(b=>b.classList.toggle('sel',b.dataset.m===(n?'noite':'dia')));
  if(salva)try{localStorage.setItem(ARENA_KEY,n?'noite':'dia')}catch(e){}
}
document.querySelectorAll('#arena .ar').forEach(b=>b.addEventListener('click',()=>setArena(b.dataset.m)));
{let m='dia';try{m=localStorage.getItem(ARENA_KEY)||'dia'}catch(e){}setArena(m)}
