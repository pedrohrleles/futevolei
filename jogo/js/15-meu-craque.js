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
// MEU CRAQUE: uniforme da CARREIRA (o clube em que ele joga na carreira), do CLUBE dele (o time que ele criou ou entrou,
// aba Clube) ou personalizado. Vale também para a partida rápida (você e o parceiro).
// (myLook.uni: 'clube' = carreira, como sempre foi; 'time' = o clube; 'perso' = suas cores)
const usaTime=()=>myLook.uni==='time'&&typeof CLUBE!=='undefined'&&!!CLUBE.meu;
const usaClube=()=>!!CAR&&myLook.uni!=='perso'&&!usaTime()&&!(myLook.uni==='time'&&!CAR);
const kitTime=b=>({...b,camisa:CLUBE.meu.c1,bermuda:CLUBE.meu.c2,esc:null,logo:CLUBE.meu.logo||null}); // com a logo do clube no peito
const kitClube=b=>({...b,camisa:CLUBES[CAR.clube].cam,bermuda:CLUBES[CAR.clube].ber,esc:ESC_CLUBE(CAR.clube)});
const lookMeu=()=>usaTime()?kitTime(myLook):usaClube()?kitClube(myLook):myLook;
const lookParc=()=>usaTime()?kitTime(LOOK.Q):usaClube()?kitClube(LOOK.Q):LOOK.Q;
const lookCraque=lookMeu;
const escN=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function drawEditor(){
  const tm=typeof CLUBE!=='undefined'&&CLUBE.meu,tem=!!CAR||!!tm,ut=usaTime(),uc=usaClube();
  $('e-verbox').style.display=tem?'':'none';$('e-ver').classList.toggle('tres',!!CAR&&!!tm);
  if(tem)$('e-ver').innerHTML=(CAR?`<button class="op${uc?' on':''}" data-k="uni" data-v="clube"><img src="${escImgC(ESC_CLUBE(CAR.clube))}" alt=""><b>${CLUBES[CAR.clube].nome}</b><small>Carreira</small></button>`:'')+
    (tm?`<button class="op${ut?' on':''}" data-k="uni" data-v="time">${tm.logo?`<img src="${tm.logo}" alt="">`:`<span class="kit lis"><i style="background:${tm.c1}"></i><i style="background:${tm.c2}"></i></span>`}<b>${escN(tm.n)}</b><small>Uniforme do clube</small></button>`:'')+
    `<button class="op${uc||ut?'':' on'}" data-k="uni" data-v="perso"><span class="kit"><i style="background:${myLook.camisa}"></i><i style="background:${myLook.bermuda}"></i></span><b>Personalizável</b><small>Suas cores</small></button>`;
  $('e-cores').style.display=uc||ut?'none':'';
  for(const k of['camisa','bermuda'])
    $('e-'+k).innerHTML=PAL[k].map(c=>`<button class="sw${myLook[k]===c?' on':''}" data-k="${k}" data-v="${c}" style="background:${c}" aria-label="${c}"></button>`).join('');
  // visual: um de cada vez, passando para o lado (igual à coleção de bolas e arenas); o boneco na quadra é a vitrine
  {const k=+myLook.pers||0,n=PERS.length,v=d=>(k+d+n)%n;
   $('e-pers').innerHTML=`<button class="seta" data-k="pers" data-v="${v(-1)}" aria-label="Visual anterior">‹</button><div class="vnome"><b>Visual ${k+1}</b><small>${k+1} de ${n}</small></div><button class="seta" data-k="pers" data-v="${v(1)}" aria-label="Próximo visual">›</button>`+
     `<div class="pts">${PERS.map((_,i)=>`<i class="${i===k?'on':''}"></i>`).join('')}</div>`}
  const inp=$('e-nome');if(inp&&document.activeElement!==inp){inp.value=NOME_CRAQ;nomeAviso('')}
  if($('e-nomebox'))$('e-nomebox').style.display=nickConta()?'none':''; // com conta, o nome é o nickname: não precisa de campo
  if($('e-estilo'))$('e-estilo').innerHTML=ESTILOS.map(([v,n])=>`<button class="st${myLook.estilo===v?' on':''}" data-k="estilo" data-v="${v}">${n}</button>`).join('');
}
$('editor').addEventListener('click',e=>{
  const b=e.target.closest('button[data-k]');if(!b)return;
  myLook[b.dataset.k]=b.dataset.v;LOOK.Q.camisa=myLook.camisa;LOOK.Q.bermuda=myLook.bermuda;
  if(b.dataset.k==='pers'){LOOK.Q.pers=myLook.pers==='0'?'1':'0';montaJogador(P,lookMeu());montaJogador(Q,lookParc());pertoHi()} // o parceiro fica com o outro personagem
  applyLook(P,lookMeu());applyLook(Q,lookParc());saveLook();drawEditor();if(typeof lobbyTiles==='function')lobbyTiles();
});
// nome do craque: um só, vale para qualquer visual; salva enquanto digita (vai para o banco, tabela craques)
function nomeAviso(t){const a=$('e-nomeaviso');if(a){a.textContent=t||'Trocar o visual não muda o nome nem os atributos. De 2 a 16 letras ou números.';a.classList.toggle('erro',!!t)}}
$('e-nome').addEventListener('input',e=>{
  const v=e.target.value.trim().replace(/\s+/g,' ');
  if(v&&!NOME_CRAQ_OK.test(v))return nomeAviso(v.length<2?'O nome precisa de pelo menos 2 letras.':'Use só letras, números, espaço, ponto, traço ou apóstrofo.');
  nomeAviso('');salvaNomeCraque(v);drawEditor();perfilLobby()});
// PRIMEIRA VEZ (conta nova): escolher o visual e o nome do craque antes de jogar; depois dá para trocar o visual quando quiser
function abreEscolhaCraque(){
  S.state='edit';P.x=0;P.z=6*F;P.vx=P.vz=0;editSpin=0;applyLook(P,lookMeu());pertoHi();
  $('editor').classList.add('primeira');$('e-tit').textContent='Escolha o seu craque';$('ok').textContent='Começar';
  $('menu').classList.add('off');$('editor').classList.remove('off');wrap.classList.add('editing');drawEditor();
  if(!nickConta())setTimeout(()=>$('e-nome').focus(),300)}
$('edit').addEventListener('click',()=>{
  S.state='edit';P.x=0;P.z=6*F;P.vx=P.vz=0;editSpin=0;applyLook(P,lookMeu());pertoHi();
  $('menu').classList.add('off');$('editor').classList.remove('off');wrap.classList.add('editing');drawEditor();
});
$('ok').addEventListener('click',()=>{
  if($('editor').classList.contains('primeira')){ // primeira vez: sem conta, precisa de um nome válido; com conta, o nome é o nickname
    if(!nickConta()){const v=$('e-nome').value.trim().replace(/\s+/g,' ');if(!NOME_CRAQ_OK.test(v))return nomeAviso('Dê um nome ao seu craque (de 2 a 16 letras ou números).'),$('e-nome').focus();
    salvaNomeCraque(v)}myLook.craque='1';saveLook();$('editor').classList.remove('primeira');$('e-tit').textContent='Meu craque';$('ok').textContent='Pronto';perfilLobby()}
  S.state='menu';$('editor').classList.add('off');wrap.classList.remove('editing');applyLook(P,lookMeu());longeLo();noLobby();
});

// controles
