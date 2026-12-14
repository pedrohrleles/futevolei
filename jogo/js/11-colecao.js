// Coleção: carrosséis de arenas e bolas
// (parte 11 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===== coleção de bolas: escolher troca a textura na hora e fica salva =====
// miniaturas 3D de verdade: cada bola é renderizada uma vez numa esfera iluminada e vira imagem
let BOLA_IMG=null;
function bolaImgs(){if(BOLA_IMG)return BOLA_IMG;BOLA_IMG={};
  try{const S=320,r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(S,S);r.setClearColor(0,0);
    r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=.9;
    const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.1,20);cam.position.set(0,0,4.1);
    sc.add(new THREE.HemisphereLight(0xffffff,0x40352a,.6));
    const k=new THREE.DirectionalLight(0xffffff,1.25);k.position.set(-2,3,3);sc.add(k);
    const rim=new THREE.DirectionalLight(0x9fd0ff,.8);rim.position.set(3,1,-2.5);sc.add(rim);
    const m=new THREE.Mesh(new THREE.SphereGeometry(1,64,48),new THREE.MeshStandardMaterial({roughness:.55,metalness:0}));
    m.rotation.set(.45,-.6,.15);sc.add(m);
    BOLAS.forEach(B=>{m.material.map=bolaTexDe(B.id);m.material.needsUpdate=true;r.render(sc,cam);BOLA_IMG[B.id]=r.domElement.toDataURL('image/png')});
    m.geometry.dispose();m.material.dispose();r.dispose();r.forceContextLoss&&r.forceContextLoss();
  }catch(e){}
  return BOLA_IMG}
// ===== COLEÇÃO: um card por tipo de item, mostrando um de cada vez (setas para trocar) =====
const COL={arena:-1,bola:-1};
function arenaAtual(){let m='dia';try{m=localStorage.getItem(ARENA_KEY)||'dia'}catch(e){}return m}
let fotoArenaPend=false;
function fotosArena(){if(FOTOS.ar_dia||fotoArenaPend||!ALL.every(p=>p.rig))return;fotoArenaPend=true;const cur=arenaAtual(),ms=['dia','noite'];let k=0;
  const tira=()=>{try{const m=ms[k];setArena(m);
    requestAnimationFrame(()=>requestAnimationFrame(()=>{try{FOTOS['ar_'+m]=foto([HW+5,3.2,HL+7],[-1,4.2,-AZ],55,1.6,()=>{for(const p of ALL)if(p.rig)p.rig.root.visible=false;ballM.visible=false})}catch(e){}
      if(++k<ms.length)tira();else{setArena(cur);fotoArenaPend=false;desenhaColecao()}}))}catch(e){fotoArenaPend=false}};
  tira()}
function itensCol(t){
  if(t==='arena')return[{id:'dia',nome:'Arena Sol',sub:'De dia, céu aberto',img:FOTOS.ar_dia,foto:1},{id:'noite',nome:'Arena Noite',sub:'Sob os refletores',img:FOTOS.ar_noite,foto:1},{id:'times',nome:'Arenas de times',sub:'Uma casa para cada time',lock:1}];
  const im=bolaImgs();return BOLAS.map(B=>({id:B.id,nome:B.nome,sub:B.sub,img:im[B.id]}))}
function desenhaColecao(){
  fotosArena();
  for(const [t,el,tit,atual] of [['arena','carArena','Arenas',arenaAtual()],['bola','carBola','Bolas',bolaAtual]]){
    const L=itensCol(t);if(COL[t]<0)COL[t]=Math.max(0,L.findIndex(x=>x.id===atual));const k=COL[t],it=L[k],usando=it.id===atual;
    $(el).innerHTML=`<div class="ctopo2"><h4>${tit}</h4><span>${k+1} de ${L.length}</span></div>
      <div class="vit${it.foto?' foto':''}"><button class="seta" data-col="${t}" data-d="-1" aria-label="Anterior">‹</button>
        <div class="peca">${it.img?`<img src="${it.img}" alt="">`:`<div class="vazio">Em breve</div>`}</div>
        <button class="seta" data-col="${t}" data-d="1" aria-label="Próximo">›</button></div>
      <b>${it.nome}</b><p>${it.sub}</p>
      <div class="pts">${L.map((x,i)=>`<i class="${i===k?'on':''}${x.id===atual?' us':''}"></i>`).join('')}</div>
      ${it.lock?'<button class="usar" disabled>Em breve</button>':usando?'<button class="usar us" disabled>✓ Usando</button>':`<button class="usar" ${t==='bola'?`data-bola="${it.id}"`:`data-usa-arena="${it.id}"`}>Usar</button>`}`}
}
function desenhaBolas(){desenhaColecao()}
document.addEventListener('click',e=>{const s=e.target.closest('[data-col]');if(s){const t=s.dataset.col,n=itensCol(t).length;COL[t]=(COL[t]+ +s.dataset.d+n)%n;return desenhaColecao()}
  const a=e.target.closest('[data-usa-arena]');if(a){setArena(a.dataset.usaArena);desenhaColecao();if(typeof lobbyTiles==='function')lobbyTiles()}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-bola]');if(!b)return;bolaAtual=b.dataset.bola;try{localStorage.setItem('futevolei.bola',bolaAtual)}catch(e){}
  ballM.material.map=bolaTexDe(bolaAtual);ballM.material.needsUpdate=true;desenhaBolas()});
