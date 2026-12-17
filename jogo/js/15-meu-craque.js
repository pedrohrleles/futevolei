// Meu craque: editor do jogador e uniforme (clube ou personalizável)
// (parte 15 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===== editor do jogador =====
let editSpin=0;const vitrine=()=>S.state==='edit'||S.state==='copa'||((S.state==='menu'||S.state==='over')&&!$('menu').classList.contains('off'));
function lookAtual(){return S.state==='copa'?(VITR_LOOK||lookMeu()):lookMeu()}
function pertoHi(){if(!window.carregaHi)return;const k=+myLook.pers||0;carregaHi(k).then(()=>{if(vitrine()&&!P.hi&&(+myLook.pers||0)===k)montaJogador(P,lookAtual(),true)})}
function longeLo(){if(P.hi)montaJogador(P,lookMeu())} // boneco de frente, girando com o arraste
// no editor o jogador fica de frente, parado; arrastando com o mouse (ou o dedo) dá para girar e ver de lado
{let dragX=null;const el=renderer.domElement;
 el.addEventListener('pointerdown',e=>{if(vitrine()){dragX=e.clientX;el.setPointerCapture(e.pointerId)}});
 el.addEventListener('pointermove',e=>{if(dragX!==null&&vitrine()){editSpin+=(e.clientX-dragX)*.012;dragX=e.clientX}});
 el.addEventListener('pointerup',()=>dragX=null);el.addEventListener('pointercancel',()=>dragX=null);}
function saveLook(){try{localStorage.setItem(FICHA_KEY,JSON.stringify(myLook))}catch(e){}}
// MEU CRAQUE: uniforme do clube da carreira (padrão) ou personalizado. Vale também para a partida rápida (você e o parceiro).
const usaClube=()=>!!CAR&&myLook.uni!=='perso';
const kitClube=b=>({...b,camisa:CLUBES[CAR.clube].cam,bermuda:CLUBES[CAR.clube].ber,esc:ESC_CLUBE(CAR.clube)});
const lookMeu=()=>usaClube()?kitClube(myLook):myLook;
const lookParc=()=>usaClube()?kitClube(LOOK.Q):LOOK.Q;
const lookCraque=lookMeu;
const escN=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function drawEditor(){
  $('e-verbox').style.display=CAR?'':'none';
  if(CAR)$('e-ver').innerHTML=`<button class="op${usaClube()?' on':''}" data-k="uni" data-v="clube"><img src="${escImgC(ESC_CLUBE(CAR.clube))}" alt=""><b>${CLUBES[CAR.clube].nome}</b><small>Uniforme do clube</small></button>`+
    `<button class="op${usaClube()?'':' on'}" data-k="uni" data-v="perso"><span class="kit"><i style="background:${myLook.camisa}"></i><i style="background:${myLook.bermuda}"></i></span><b>Personalizável</b><small>Suas cores</small></button>`;
  $('e-cores').style.display=usaClube()?'none':'';
  for(const k of['camisa','bermuda'])
    $('e-'+k).innerHTML=PAL[k].map(c=>`<button class="sw${myLook[k]===c?' on':''}" data-k="${k}" data-v="${c}" style="background:${c}" aria-label="${c}"></button>`).join('');
  $('e-pers').innerHTML=PERS.map((pp,i)=>`<button class="op${+myLook.pers===i?' on':''}" data-k="pers" data-v="${i}"><b>${escN(craqueNome(i))}</b></button>`).join('');
  const inp=$('e-nome');if(inp&&document.activeElement!==inp){inp.value=NOMES_CRAQ[+myLook.pers||0]||'';nomeAviso('')}
  if($('e-estilo'))$('e-estilo').innerHTML=ESTILOS.map(([v,n])=>`<button class="st${myLook.estilo===v?' on':''}" data-k="estilo" data-v="${v}">${n}</button>`).join('');
}
$('editor').addEventListener('click',e=>{
  const b=e.target.closest('button[data-k]');if(!b)return;
  myLook[b.dataset.k]=b.dataset.v;LOOK.Q.camisa=myLook.camisa;LOOK.Q.bermuda=myLook.bermuda;
  if(b.dataset.k==='pers'){LOOK.Q.pers=myLook.pers==='0'?'1':'0';montaJogador(P,lookMeu());montaJogador(Q,lookParc());pertoHi()} // o parceiro fica com o outro personagem
  applyLook(P,lookMeu());applyLook(Q,lookParc());saveLook();drawEditor();if(typeof lobbyTiles==='function')lobbyTiles();
});
// nome do craque: cada personagem tem o seu; salva enquanto digita (vai para o banco, tabela craques)
function nomeAviso(t){const a=$('e-nomeaviso');if(a){a.textContent=t||'Cada personagem tem o seu nome. De 2 a 16 letras ou números.';a.classList.toggle('erro',!!t)}}
$('e-nome').addEventListener('input',e=>{
  const p=+myLook.pers||0,v=e.target.value.trim().replace(/\s+/g,' ');
  if(v&&!NOME_CRAQ_OK.test(v))return nomeAviso(v.length<2?'O nome precisa de pelo menos 2 letras.':'Use só letras, números, espaço, ponto, traço ou apóstrofo.');
  nomeAviso('');if(v)NOMES_CRAQ[p]=v;else delete NOMES_CRAQ[p];
  try{localStorage.setItem(CRAQ_KEY,JSON.stringify(NOMES_CRAQ))}catch(err){}
  drawEditor();perfilLobby()});
$('edit').addEventListener('click',()=>{
  S.state='edit';P.x=0;P.z=6*F;P.vx=P.vz=0;editSpin=0;applyLook(P,lookMeu());pertoHi();
  $('menu').classList.add('off');$('editor').classList.remove('off');wrap.classList.add('editing');drawEditor();
});
$('ok').addEventListener('click',()=>{
  S.state='menu';$('editor').classList.add('off');wrap.classList.remove('editing');applyLook(P,lookMeu());longeLo();noLobby();
});

// controles
