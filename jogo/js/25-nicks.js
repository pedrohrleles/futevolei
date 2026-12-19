// NICKS EM CIMA DA CABEÇA: o nome de cada jogador flutua acima dele durante a partida
// (você = nick da conta ou nome do craque; online = nick de cada um; quem não é gente = "CPU")
// (parte 25 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// Os nomes são texto de verdade da página (HTML) por cima do jogo, e não uma imagem dentro do 3D:
// assim ficam sempre nítidos, mesmo quando o jogo baixa a resolução para ganhar velocidade.
// Quando a bola passa na frente de um nome, o pedaço do nome atrás dela é recortado (a bola fica por cima).
const NICKS=new Map(); // jogador -> {el: <div>, txt}
// mostrar os nomes? (Ajustes e pausa; vem ligado; fica salvo no navegador)
let NICK_ON=(()=>{try{return localStorage.getItem('futevolei.nicks')!=='0'}catch(e){return true}})();
function alternaNicks(v){NICK_ON=v??!NICK_ON;try{localStorage.setItem('futevolei.nicks',NICK_ON?'1':'0')}catch(e){}aplicaNicksUI()}
function aplicaNicksUI(){for(const id of['cfgnicki','pzNicki'])if($(id))$(id).textContent=NICK_ON?'ON':'OFF';
  if($('cfgnickt'))$('cfgnickt').textContent=NICK_ON?'Nomes em cima dos jogadores':'Nomes escondidos'}
const nickCaixa=(()=>{const d=document.createElement('div');d.id='nicks';
  d.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:1';wrap.appendChild(d);return d})();
function nickDe(pl){
  if(ONL.on&&ONL.obj){for(const k in ONL.obj)if(ONL.obj[k]===pl)return nomeSlot(k);return'CPU'}
  if(pl===P)return(typeof nickConta==='function'&&nickConta())||NOME_CRAQ||'Você';
  return'CPU'}
const _cab=new THREE.Vector3(),_nb=new THREE.Vector3(),_bola=new THREE.Vector3();
// ponto logo acima da cabeça do jogador (segue pulo, cabeçada, agachada…)
function acimaDaCabeca(pl,dy,out){const r=pl.rig.root,b=r.userData.bones&&(r.userData.bones['headtop_end']||r.userData.bones['head']);
  if(b){b.getWorldPosition(out);out.y+=dy}else out.set(r.position.x,r.position.y+1.85+dy,r.position.z);return out}
function nicksTick(){
  if(P.rig&&you.parent===scene)acimaDaCabeca(P,.5,you.position); // a seta: mesmo comportamento do nome, um pouco acima da cabeça
  const jogo=S.state==='serve'||S.state==='play'||S.state==='point',W=renderer.domElement.clientWidth,H=renderer.domElement.clientHeight;
  const fs=Math.max(10,Math.round(H*.0115)); // tamanho da letra: ~1,15% da altura da tela
  // bola na tela (para saber se ela passa na frente do nome)
  _bola.copy(ballM.position); /* (a bola desenhada: no online ela tem um pequeno ajuste de posição) */const dBola=_bola.distanceTo(cam.position);_bola.project(cam);const bx=(_bola.x+1)/2*W,by=(1-_bola.y)/2*H,br=Math.max(4,R*H/2/(dBola*Math.tan(cam.fov*Math.PI/360)));
  for(const pl of ALL){let n=NICKS.get(pl);
    const vis=NICK_ON&&jogo&&pl.rig&&pl.rig.root.visible&&!(typeof TR!=='undefined'&&TR.on);
    if(!vis){if(n&&n.on){n.el.style.display='none';n.on=false}continue}
    if(!n){const el=document.createElement('div');
      el.style.cssText='position:absolute;left:0;top:0;white-space:nowrap;font-family:Barlow,"Segoe UI",Arial,sans-serif;font-weight:700;color:#111;text-transform:uppercase;letter-spacing:.02em;line-height:1;will-change:transform';
      nickCaixa.appendChild(el);n={el,txt:null,on:false};NICKS.set(pl,n)}
    const txt=String(nickDe(pl)).slice(0,16);if(n.txt!==txt){n.el.textContent=txt;n.txt=txt}
    if(n.fs!==fs){n.el.style.fontSize=fs+'px';n.fs=fs}
    acimaDaCabeca(pl,pl===P?.78:.42,_nb);const dNome=_nb.distanceTo(cam.position);_nb.project(cam);
    if(_nb.z>1){n.el.style.display='none';n.on=false;continue}
    const x=(_nb.x+1)/2*W,y=(1-_nb.y)/2*H;n.el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
    // bola passando pelo nome (na frente ou atrás, de qualquer time): abre um "buraco" redondo no texto exatamente onde a bola está (a bola fica por cima, sem piscar)
    const w=n.el.offsetWidth||fs*txt.length*.6,h=n.el.offsetHeight||fs,tapa=_bola.z<1&&Math.abs(bx-x)<w/2+br&&by>y-h-br&&by<y+br;
    const m=tapa?`radial-gradient(circle ${br.toFixed(1)}px at ${(bx-x+w/2).toFixed(1)}px ${(by-y+h).toFixed(1)}px,transparent 98%,#000 100%)`:'none';
    if(n.mask!==m){n.el.style.webkitMaskImage=m;n.el.style.maskImage=m;n.mask=m}
    if(!n.on){n.el.style.display='block';n.on=true}}}

$('cfgnick').addEventListener('click',()=>alternaNicks());aplicaNicksUI();
