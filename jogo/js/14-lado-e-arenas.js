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
// ===== ARENAS: estádio de dia, estádio de noite, praia e condomínio =====
const ARENA_KEY='futevolei.arena.v1';
// (a lista ARENAS fica em 02-estadio.js: as telas do online usam antes deste arquivo)
// as arenas novas são montadas na primeira vez que alguém usa (não pesam para quem não usa)
const CEN={};
// cores em hex viram "lineares" (o resto da cena passou por isso ao abrir o jogo)
function linGrupo(g){const vistos=new Set();g.traverse(o=>{const ms=Array.isArray(o.material)?o.material:[o.material];
  for(const m of ms){if(!m||vistos.has(m)||m.userData.linear)continue;vistos.add(m);m.userData.linear=true;if(m.color)lin(m.color);if(m.emissive)lin(m.emissive);
    for(const k of['map','emissiveMap'])if(m[k]){m[k].encoding=THREE.sRGBEncoding;m[k].needsUpdate=true}m.needsUpdate=true}})}
const rnd2=(a,b)=>a+Math.random()*(b-a);
// a mesma areia da quadra num pedaço de outro tamanho, com o grão do mesmo tamanho (a textura repete proporcionalmente)
function areiaMat(w,d,branca){const m=sand.material.clone();m.userData.linear=true;
  if(branca)m.color=lin(new THREE.Color(0xd3cfc6));
  for(const k of['map','normalMap'])if(sand.material[k]){const t=(branca&&k==='map'?AREIA.branca():sand.material[k]).clone();t.needsUpdate=true;t.repeat.set(sand.material[k].repeat.x*w/130,sand.material[k].repeat.y*d/130);m[k]=t}
  return AREIA.semRepetir(m)}
// ---- texturas mais realistas (desenhadas aqui mesmo, sem baixar imagens) ----
// manchas suaves (sujeira, umidade, variação de tinta) e grão fino
function manchas(q,w,h,n,cor,a0,a1,r0,r1){for(let i=0;i<n;i++){const x=rnd2(0,w),y=rnd2(0,h),r=rnd2(r0,r1),g=q.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,`rgba(${cor},${rnd2(a0,a1)})`);g.addColorStop(1,`rgba(${cor},0)`);q.fillStyle=g;q.fillRect(x-r,y-r,2*r,2*r)}}
function grao(q,w,h,n,a){for(let i=0;i<n;i++){const v=Math.random()<.5?0:255;q.fillStyle=`rgba(${v},${v},${v},${rnd2(0,a)})`;q.fillRect(rnd2(0,w),rnd2(0,h),rnd2(1,2.2),rnd2(1,2.2))}}
// relevo (normal map) de ondinhas somadas: dá o brilho de água de verdade no mar
function normalOndas(S){const c=document.createElement('canvas');c.width=c.height=S;const q=c.getContext('2d'),im=q.createImageData(S,S),hgt=new Float32Array(S*S);
  const ondas=[];for(let i=0;i<14;i++)ondas.push([Math.round(rnd2(1,7))*(Math.random()<.5?-1:1),Math.round(rnd2(1,7)),rnd2(0,6.28),rnd2(.3,1)/(1+i*.15)]);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){let v=0;for(const [a,b,p,amp] of ondas)v+=amp*Math.sin(2*Math.PI*(a*x+b*y)/S+p);hgt[y*S+x]=v}
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const dx=hgt[y*S+(x+1)%S]-hgt[y*S+(x-1+S)%S],dy=hgt[((y+1)%S)*S+x]-hgt[((y-1+S)%S)*S+x];
    const nx=-dx*.9,ny=-dy*.9,nz=1,L=Math.hypot(nx,ny,nz),k=(y*S+x)*4;im.data[k]=(nx/L*.5+.5)*255;im.data[k+1]=(ny/L*.5+.5)*255;im.data[k+2]=(nz/L*.5+.5)*255;im.data[k+3]=255}
  q.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
// FACHADA de prédio: 1 bloco da textura = 4 vãos (3,2 m) x 4 andares (3 m). Laje em cada andar, janelas com caixilho
// e vidro refletindo o céu, cortinas, algumas luzes acesas, sacadas (estilo 1), ar-condicionado e escorrido de sujeira
function fachada(cor,estilo){return tex(512,512,(q,w,h)=>{
  q.fillStyle=cor;q.fillRect(0,0,w,h);manchas(q,w,h,60,'0,0,0',.02,.06,20,80);manchas(q,w,h,40,'255,255,255',.02,.05,20,70);grao(q,w,h,9000,.05);
  const bw=w/4,fh=h/4;
  for(let f=0;f<4;f++){const y0=f*fh;
    q.fillStyle='rgba(255,255,255,.18)';q.fillRect(0,y0+fh-10,w,10);q.fillStyle='rgba(0,0,0,.16)';q.fillRect(0,y0+fh,w,3); // laje
    for(let b=0;b<4;b++){const x0=b*bw,jw=estilo?bw*.78:bw*.56,jh=estilo?fh*.62:fh*.48,jx=x0+(bw-jw)/2,jy=y0+(estilo?fh*.16:fh*.2);
      const gv=q.createLinearGradient(0,jy,0,jy+jh),ac=Math.random()<.18;
      if(ac){gv.addColorStop(0,'#f6e3a8');gv.addColorStop(1,'#d9b36a')}else{gv.addColorStop(0,'#9fc3dc');gv.addColorStop(.55,'#4d6f8c');gv.addColorStop(1,'#2c3e52')}
      q.fillStyle=gv;q.fillRect(jx,jy,jw,jh);
      if(!ac){q.fillStyle='rgba(255,255,255,.16)';q.beginPath();q.moveTo(jx+jw*.15,jy);q.lineTo(jx+jw*.35,jy);q.lineTo(jx+jw*.15,jy+jh);q.lineTo(jx,jy+jh);q.fill()}
      if(Math.random()<.45){q.fillStyle=['rgba(240,235,220,.75)','rgba(180,60,50,.55)','rgba(60,90,140,.55)','rgba(230,210,170,.7)'][Math.random()*4|0];
        const cw=jw*rnd2(.2,.45);q.fillRect(Math.random()<.5?jx:jx+jw-cw,jy,cw,jh)}
      q.strokeStyle='#d8dadc';q.lineWidth=4;q.strokeRect(jx,jy,jw,jh);q.lineWidth=2;q.beginPath();q.moveTo(jx+jw/2,jy);q.lineTo(jx+jw/2,jy+jh);q.stroke();
      q.fillStyle='rgba(0,0,0,.25)';q.fillRect(jx-3,jy+jh,jw+6,4); // peitoril
      if(estilo){q.fillStyle='rgba(170,200,215,.45)';q.fillRect(x0+4,y0+fh*.62,bw-8,fh*.3);q.strokeStyle='rgba(235,240,245,.9)';q.lineWidth=3;q.strokeRect(x0+4,y0+fh*.62,bw-8,fh*.3);
        q.fillStyle='rgba(0,0,0,.18)';q.fillRect(x0+4,y0+fh*.92,bw-8,5)} // sacada com guarda-corpo de vidro
      else if(Math.random()<.35){q.fillStyle='#e9e9e6';q.fillRect(jx+jw+6,jy+jh*.55,22,16);q.fillStyle='rgba(0,0,0,.3)';q.fillRect(jx+jw+6,jy+jh*.55+16,22,3)} // ar-condicionado
      const esc=q.createLinearGradient(0,jy+jh,0,jy+jh+fh*.35);esc.addColorStop(0,'rgba(60,55,50,.18)');esc.addColorStop(1,'rgba(60,55,50,0)');q.fillStyle=esc;q.fillRect(jx+jw*.1,jy+jh,jw*.8,fh*.35)}}
  q.fillStyle='rgba(0,0,0,.12)';for(let b=0;b<=4;b++)q.fillRect(b*bw-2,0,4,h)})}
const malha=(geo,mat,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);return m};

// ---- praia ----
// coqueiro: tronco curvo em gomos e folhas compridas, caídas nas pontas
let folhaM=null;
function coqueiro(x,z,H,ang,giro){
  if(!folhaM){
  const folhaT=tex(256,1024,(g,w,h)=>{g.clearRect(0,0,w,h); // folha: folíolos em tons de verde, pontas secas, nervura central
    for(let y=16;y<h-14;y+=11){const L=(w/2-8)*Math.sin(Math.PI*Math.pow(1-y/h,.8))*.95+8,sec=y>h*.82;
      for(const sg of[-1,1]){const tom=rnd2(0,1);g.strokeStyle=sec&&Math.random()<.5?'#8f8a3a':tom<.33?'#2e6f25':tom<.66?'#3c8a2e':'#4c9a34';g.lineWidth=rnd2(6,9);g.lineCap='round';
        g.beginPath();g.moveTo(w/2,y);g.quadraticCurveTo(w/2+sg*L*.55,y-6,w/2+sg*L*rnd2(.85,1),y+rnd2(18,30));g.stroke();
        g.strokeStyle='rgba(255,255,200,.18)';g.lineWidth=1.5;g.beginPath();g.moveTo(w/2,y);g.quadraticCurveTo(w/2+sg*L*.55,y-6,w/2+sg*L*.9,y+20);g.stroke()}}
    g.strokeStyle='#6b7a2a';g.lineWidth=9;g.beginPath();g.moveTo(w/2,h);g.lineTo(w/2,0);g.stroke()});
    folhaM=new THREE.MeshStandardMaterial({map:folhaT,side:THREE.DoubleSide,alphaTest:.5,roughness:.75})}
  if(!coqueiro.casca){const t=tex(128,256,(q,w,h)=>{q.fillStyle='#8a6d4c';q.fillRect(0,0,w,h);grao(q,w,h,4000,.12);
      for(let y=0;y<h;y+=rnd2(9,14)){q.fillStyle=`rgba(50,35,20,${rnd2(.35,.6)})`;q.fillRect(0,y,w,rnd2(2,4));q.fillStyle='rgba(255,240,210,.12)';q.fillRect(0,y+4,w,2)}
      manchas(q,w,h,20,'40,30,20',.1,.25,8,25)});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,1);coqueiro.casca=new THREE.MeshStandardMaterial({map:t,roughness:.95})}
  const troncoM=coqueiro.casca,g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=giro;
  const pts=[];for(let i=0;i<=8;i++){const t=i/8;pts.push(new THREE.Vector3(Math.sin(ang)*H*t*t*.9,H*t,0))}
  const cur=new THREE.CatmullRomCurve3(pts);
  for(let i=0;i<8;i++){const a=cur.getPoint(i/8),b=cur.getPoint((i+1)/8),d=b.clone().sub(a),r0=.24-.012*i;
    const seg=new THREE.Mesh(new THREE.CylinderGeometry(r0*.88,r0,d.length()*1.02,9),troncoM);seg.position.copy(a).addScaledVector(d,.5);
    seg.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());seg.castShadow=true;g.add(seg)}
  const topo=cur.getPoint(1);
  for(let k=0;k<9;k++){const L=rnd2(3,4.2),geo=new THREE.PlaneGeometry(1.25,L,1,8),p=geo.attributes.position;
    for(let i=0;i<p.count;i++){const u=(p.getY(i)+L/2)/L;p.setZ(i,-u*u*L*.75)}geo.translate(0,L/2,0);geo.computeVertexNormals();
    const f=new THREE.Mesh(geo,folhaM);f.position.copy(topo);f.rotation.order='YXZ';f.rotation.set(-Math.PI/2+rnd2(.25,.6),k/9*Math.PI*2+rnd2(-.2,.2),0);g.add(f)}
  for(let k=0;k<4;k++){const c=malha(new THREE.SphereGeometry(.16,8,6),M(0x5a3d1e));c.position.copy(topo).add(new THREE.Vector3(Math.cos(k*1.6)*.25,-.25,Math.sin(k*1.6)*.25));g.add(c)}
  return g}
// COQUEIRO 3D (modelo "Palm Tree Realistic" de 00amza, Sketchfab, licença CC BY — crédito no README):
// carrega uma vez; a geometria fica com a base do tronco no chão (0,0,0) e altura de ~7 m
function carregaCoqueiro(){if(carregaCoqueiro.p)return carregaCoqueiro.p;
  return carregaCoqueiro.p=fetch('assets/modelos/coqueiro.json').then(r=>r.json()).then(j=>new Promise((ok,no)=>{const b=atob(j.glb),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
    new THREE.GLTFLoader().parse(u.buffer,'',g=>{let ms=null;g.scene.updateMatrixWorld(true);
      g.scene.traverse(o=>{if(o.isMesh&&!ms){const geo=o.geometry.clone();geo.applyMatrix4(o.matrixWorld);ms={geo,mat:o.material}}});if(!ms)return no();
      const p=ms.geo.attributes.position;let y0=1e9;for(let i=0;i<p.count;i++)y0=Math.min(y0,p.getY(i));
      let sx=0,sz=0,n=0;for(let i=0;i<p.count;i++)if(p.getY(i)<y0+.4){sx+=p.getX(i);sz+=p.getZ(i);n++}
      ms.geo.translate(-sx/n,-y0,-sz/n);ms.geo.computeBoundingBox();ms.alt=ms.geo.boundingBox.max.y;
      const m=ms.mat;m.roughness=.85;m.metalness=0;m.alphaTest=.45;m.transparent=false;m.side=THREE.DoubleSide;m.envMapIntensity=.6;m.userData.linear=true;ok(ms)},no)}));}
// vários coqueiros do modelo 3D numa malha só (leve): [x,z,altura,inclinação,giro]
function coqueiros3D(lista){const g=new THREE.Group();
  carregaCoqueiro().then(ms=>{const im=new THREE.InstancedMesh(ms.geo,ms.mat,lista.length),mx=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
    lista.forEach(([x,z,h,a,r],i)=>{const k=h/ms.alt;mx.compose(new THREE.Vector3(x,0,z),q.setFromEuler(e.set(0,r,a*.35,'YXZ')),new THREE.Vector3(k,k,k));im.setMatrixAt(i,mx)});
    im.castShadow=true;im.receiveShadow=true;g.add(im)})
  .catch(()=>{for(const [x,z,h,a,r] of lista)g.add(coqueiro(x,z,h,a,r))}); // sem o modelo: coqueiro desenhado aqui mesmo
  return g}
// guarda-sol listrado e duas cadeiras de praia
function guardaSol(x,z,c1,c2){const g=new THREE.Group();g.position.set(x,0,z);
  const t=tex(256,32,(q,w,h)=>{for(let i=0;i<8;i++){q.fillStyle=i%2?c1:c2;q.fillRect(i*w/8,0,w/8,h)}});
  g.add(malha(new THREE.ConeGeometry(1.5,.5,16,1,true),new THREE.MeshLambertMaterial({map:t,side:THREE.DoubleSide}),0,2.25,0));
  g.add(malha(new THREE.CylinderGeometry(.03,.03,2.3,6),M(0xdddddd),0,1.15,0));
  for(const s of[-1,1]){const c=new THREE.Group();c.position.set(s*.7,0,.5);c.rotation.y=Math.PI+s*.25;/* virada para o mar */const cm=M(s<0?c1:'#ffffff');
    c.add(malha(new THREE.BoxGeometry(.55,.05,1.1),cm,0,.32,0));const enc=malha(new THREE.BoxGeometry(.55,.6,.05),cm,0,.55,-.55);enc.rotation.x=-.5;c.add(enc);
    for(const [a,b] of[[-.25,-.5],[.25,-.5],[-.25,.5],[.25,.5]])c.add(malha(new THREE.CylinderGeometry(.015,.015,.32,4),M(0x999999),a,.16,b));g.add(c)}
  return g}
function montaPraia(){
  sand.material.userData.linear=true; // (a areia da quadra já está pronta)
  const g=new THREE.Group();
  // areia até o mar e o mar com ondas (a textura anda devagar) e espuma na beira
  const areia2=new THREE.Mesh(new THREE.PlaneGeometry(700,300),areiaMat(700,300));areia2.rotation.x=-Math.PI/2;areia2.position.set(0,-.02,40);areia2.receiveShadow=true;g.add(areia2);
  const molT=tex(8,128,(q,w,h)=>{const gr=q.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(140,108,66,.95)');gr.addColorStop(.6,'rgba(170,135,85,.55)');gr.addColorStop(1,'rgba(200,165,110,0)');q.fillStyle=gr;q.fillRect(0,0,w,h)});
  const molhada=new THREE.Mesh(new THREE.PlaneGeometry(700,14),new THREE.MeshStandardMaterial({map:molT,transparent:true,depthWrite:false,roughness:.45})); /* areia molhada: escura na beira, sumindo para o seco */molhada.rotation.x=-Math.PI/2;molhada.position.set(0,.004,-54);g.add(molhada);
  // mar: turquesa perto da praia, azul fundo mais longe; o brilho vem do relevo das ondinhas (que anda devagar)
  const marT=tex(64,512,(q,w,h)=>{const gr=q.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#0d3d63');gr.addColorStop(.55,'#145f86');gr.addColorStop(.85,'#1d8aa0');gr.addColorStop(1,'#3fb0b0');q.fillStyle=gr;q.fillRect(0,0,w,h)});
  const marN=normalOndas(256);marN.repeat.set(70,26);
  const mar=new THREE.Mesh(new THREE.PlaneGeometry(900,320),new THREE.MeshStandardMaterial({map:marT,normalMap:marN,normalScale:new THREE.Vector2(.8,.8),roughness:.34,metalness:0,envMapIntensity:.5}));mar.rotation.x=-Math.PI/2;mar.position.set(0,.02,-61-160);g.add(mar);
  const espT=tex(512,32,(q,w,h)=>{q.clearRect(0,0,w,h);for(let i=0;i<40;i++){q.fillStyle=`rgba(255,255,255,${rnd2(.4,.9)})`;q.beginPath();q.ellipse(rnd2(0,w),h/2+rnd2(-6,6),rnd2(10,40),rnd2(2,6),0,0,7);q.fill()}});
  espT.wrapS=THREE.RepeatWrapping;espT.repeat.set(20,1);
  const espuma=new THREE.Mesh(new THREE.PlaneGeometry(900,3),new THREE.MeshBasicMaterial({map:espT,transparent:true,depthWrite:false}));espuma.rotation.x=-Math.PI/2;espuma.position.set(0,.03,-61.5);g.add(espuma);
  // barquinho à vela lá no fundo
  {const b=new THREE.Group();b.position.set(60,0,-170);b.add(malha(new THREE.BoxGeometry(5,.8,1.6),M(0xffffff),0,.4,0));
   const vs=new THREE.Shape();vs.moveTo(0,0);vs.lineTo(0,6);vs.lineTo(3.2,0);vs.lineTo(0,0);b.add(malha(new THREE.ShapeGeometry(vs),new THREE.MeshLambertMaterial({color:0xfff6e8,side:THREE.DoubleSide}),-.8,.8,0));
   b.add(malha(new THREE.CylinderGeometry(.05,.05,6.4,5),M(0x8a6a45),-.8,3.6,0));g.add(b);g.userData.barco=b}
  // coqueiros nas laterais e no fundo (atrás das placas)
  {const L=[ /* (nenhum entre as quadras) */
    [-9,-26,9,.2,-.6],[8,-27,8,.25,3.6],[-22,-20,10,.2,.3],[22,-22,9.5,.18,2.8],[-38,0,10,.25,.1],[38,4,9,.2,3.3],[-38,-14,9,.2,.4],[37,-16,8.5,.2,3],[-17,-32,8,.15,0],[18,-34,10,.22,3]];g.add(coqueiros3D(L));}
  // guarda-sóis e cadeiras
  // guarda-sóis em fileiras entre a quadra e o mar (como na praia de verdade), cadeiras viradas para a água
  // (muitos guarda-sóis pela praia inteira, de um lado ao outro: tudo em poucas malhas repetidas, para não pesar)
  {const cores=['#e94c49','#1b4fd8','#f5c400','#0e9f4f','#ff7a1a','#e94c89'],pos=[];
   for(const [z0,dx] of[[-46,9],[-37.5,9.5],[-29,10]])for(let x=-118+(z0===-37.5?4.5:0);x<=118;x+=dx){
     const x1=x+rnd2(-1.4,1.4),z1=z0+rnd2(-1.5,1.5);if(Math.hypot(x1-17,z1+42)<5)continue; /* (lugar do posto de salva-vidas) */pos.push([x1,z1,pos.length%cores.length])}
   const dm=new THREE.Object3D(),mx=new THREE.Matrix4(),cn=new THREE.Color(),porCor=cores.map(()=>[]);for(const p of pos)porCor[p[2]].push(p);
   cores.forEach((c,ci)=>{const L=porCor[ci];if(!L.length)return;const t=tex(256,32,(q,w,h)=>{for(let i=0;i<8;i++){q.fillStyle=i%2?c:'#ffffff';q.fillRect(i*w/8,0,w/8,h)}});
     const im=new THREE.InstancedMesh(new THREE.ConeGeometry(1.5,.5,16,1,true),new THREE.MeshLambertMaterial({map:t,side:THREE.DoubleSide}),L.length);
     L.forEach(([x,z],i)=>{dm.position.set(x,2.25,z);dm.rotation.set(0,rnd2(0,6.28),0);dm.updateMatrix();im.setMatrixAt(i,dm.matrix)});im.castShadow=true;g.add(im)});
   const n=pos.length,haste=new THREE.InstancedMesh(new THREE.CylinderGeometry(.03,.03,2.3,6),M(0xdddddd),n);
   const assento=new THREE.InstancedMesh(new THREE.BoxGeometry(.55,.05,1.1),M(0xffffff),2*n),encosto=new THREE.InstancedMesh(new THREE.BoxGeometry(.55,.6,.05),M(0xffffff),2*n),pe=new THREE.InstancedMesh(new THREE.BoxGeometry(.5,.3,.04),M(0x999999),4*n);
   const base=new THREE.Object3D(),cad=new THREE.Object3D(),pc=new THREE.Object3D();base.add(cad);cad.add(pc);
   pos.forEach(([x,z,ci],i)=>{dm.position.set(x,1.15,z);dm.rotation.set(0,0,0);dm.updateMatrix();haste.setMatrixAt(i,dm.matrix);
     base.position.set(x,0,z);base.rotation.set(0,rnd2(-.3,.3),0);
     [-1,1].forEach((sg,k)=>{const j=2*i+k;cad.position.set(sg*.7,0,.5);cad.rotation.set(0,Math.PI+sg*.25,0); /* virada para o mar */
       const set=(m,id,x2,y2,z2,rx)=>{pc.position.set(x2,y2,z2);pc.rotation.set(rx,0,0);base.updateMatrixWorld(true);m.setMatrixAt(id,pc.matrixWorld)};
       set(assento,j,0,.32,0,0);set(encosto,j,0,.55,-.55,-.5);set(pe,2*j,0,.16,-.45,0);set(pe,2*j+1,0,.16,.45,0);
       const col=sg<0?cores[ci]:'#ffffff';assento.setColorAt(j,lin(cn.set(col)));encosto.setColorAt(j,lin(cn.set(col)))})});
   for(const m of[haste,assento,encosto,pe]){m.castShadow=true;g.add(m)}}
  // outras quadras de futevôlei na areia, uma de cada lado (como o society no condomínio): linhas, rede e postes
  net.material.userData.linear=true; // (a rede da quadra principal já está pronta)
  {const lm=new THREE.MeshBasicMaterial({color:0xeeeeee}),pm=M(0x2b5a7a),bm=M(0xffffff);
   const quadra=(cx,cz)=>{const ln=(x,z,w,d)=>g.add(malha(new THREE.BoxGeometry(w,.02,d),lm,cx+x,.012,cz+z));
     ln(0,-HL,2*HW+.1,.1);ln(0,HL,2*HW+.1,.1);ln(-HW,0,.1,2*HL);ln(HW,0,.1,2*HL);
     const n=net.clone();n.position.set(cx,net.position.y,cz);g.add(n);g.add(malha(new THREE.BoxGeometry(2*HW+1.2,.08,.03),bm,cx,NET,cz));
     for(const sg of[-1,1]){const p=malha(new THREE.CylinderGeometry(.07,.07,2.7,10),pm,cx+sg*(HW+.6),1.35,cz);p.castShadow=true;g.add(p)}};
   quadra(-15,0);quadra(15,0)} /* 4 m de areia entre uma quadra e outra */
  // quiosque de palha à esquerda, no fundo
  {const q=new THREE.Group();q.position.set(-15,0,13);q.rotation.y=.4;
   for(const [x,z] of[[-2,-2],[2,-2],[-2,2],[2,2]])q.add(malha(new THREE.CylinderGeometry(.12,.12,2.8,6),M(0x7a5a38),x,1.4,z));
   const teto=malha(new THREE.ConeGeometry(3.6,1.8,4),M(0xc9a35b),0,3.6,0);teto.rotation.y=Math.PI/4;q.add(teto);
   q.add(malha(new THREE.BoxGeometry(3.6,1.05,1),M(0x8a6a45),0,.52,1.7));q.add(malha(new THREE.BoxGeometry(3.8,.08,1.2),M(0xe8dcc0),0,1.08,1.7));g.add(q)}
  // posto de salva-vidas à direita, perto do mar
  // (madeira nos pés, deck e rampa; cabine de tábuas pintadas de branco, janelas, telhado vermelho, placa, boia e bandeira)
  {const p=new THREE.Group();p.position.set(17,0,-42);p.rotation.y=Math.PI; /* porta e rampa viradas para o mar */
   const madT=tex(128,128,(q,w,h)=>{q.fillStyle='#9a7650';q.fillRect(0,0,w,h);for(let i=0;i<60;i++){q.strokeStyle=`rgba(60,40,20,${rnd2(.1,.3)})`;q.lineWidth=rnd2(.5,1.5);const y=rnd2(0,h);q.beginPath();q.moveTo(0,y);q.bezierCurveTo(w*.3,y+rnd2(-4,4),w*.6,y+rnd2(-4,4),w,y+rnd2(-3,3));q.stroke()}grao(q,w,h,1500,.1)});
   madT.wrapS=madT.wrapT=THREE.RepeatWrapping;const mad=new THREE.MeshStandardMaterial({map:madT,roughness:.9});
   const tabT=tex(256,256,(q,w,h)=>{q.fillStyle='#f4f1ea';q.fillRect(0,0,w,h);for(let y=0;y<h;y+=21){q.fillStyle='rgba(90,80,70,.35)';q.fillRect(0,y,w,2);q.fillStyle='rgba(255,255,255,.6)';q.fillRect(0,y+2,w,1)}
     manchas(q,w,h,25,'120,110,90',.03,.08,10,40);grao(q,w,h,6000,.06)});const tab=new THREE.MeshStandardMaterial({map:tabT,roughness:.8});
   const verm=new THREE.MeshStandardMaterial({color:0xd9232f,roughness:.6}),vidro=new THREE.MeshStandardMaterial({color:0x1b2a33,roughness:.15,metalness:.3}),branco=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.6});
   const cx=(geo,m,x,y,z,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;p.add(o);return o};
   const H=2.6; // altura do deck
   for(const [x,z] of[[-1.5,-1.5],[1.5,-1.5],[-1.5,1.5],[1.5,1.5]])cx(new THREE.BoxGeometry(.2,H,.2),mad,x,H/2,z);
   for(const sg of[-1,1]){const L=Math.hypot(3,H*.8),an=Math.atan2(H*.8,3); // travas em X nas laterais e atrás
     cx(new THREE.BoxGeometry(L,.1,.08),mad,sg*1.5,H*.5,0,an,Math.PI/2,0);cx(new THREE.BoxGeometry(L,.1,.08),mad,sg*1.5,H*.5,0,-an,Math.PI/2,0);
     cx(new THREE.BoxGeometry(L,.1,.08),mad,0,H*.5,1.5,0,0,sg*an)}
   cx(new THREE.BoxGeometry(3.8,.16,3.8),mad,0,H,0);
   // grade em volta do deck (na frente e dos lados)
   for(const [x,z,w,d] of[[0,-1.85,3.8,.08],[-1.85,0,.08,3.8],[1.85,0,.08,3.8]]){cx(new THREE.BoxGeometry(w,.08,d),mad,x,H+.9,z);
     const n=6;for(let i=0;i<=n;i++){const t=i/n-.5;cx(new THREE.BoxGeometry(.06,.9,.06),mad,x+(w>1?t*w:0),H+.45,z+(d>1?t*d:0))}}
   // cabine
   const CH=2.1,cy=H+.08+CH/2;cx(new THREE.BoxGeometry(2.6,CH,2.4),tab,0,cy,.3);
   cx(new THREE.BoxGeometry(2.1,.8,.04),vidro,0,cy+.25,-.92);cx(new THREE.BoxGeometry(2.2,.08,.1),branco,0,cy-.17,-.94); // janelão para o mar
   for(const sg of[-1,1])cx(new THREE.BoxGeometry(.04,.7,1.3),vidro,sg*1.32,cy+.25,.3);
   cx(new THREE.BoxGeometry(.8,1.7,.04),new THREE.MeshStandardMaterial({color:0xb81d27,roughness:.7}),.5,H+.08+.85,1.52); // porta atrás
   // placa SALVA-VIDAS
   const plT=tex(512,96,(q,w,h)=>{q.fillStyle='#d9232f';q.fillRect(0,0,w,h);q.fillStyle='#fff';q.font='bold 62px Nunito, Arial, sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillText('SALVA-VIDAS',w/2,h/2+3)});
   const plM=new THREE.MeshStandardMaterial({map:plT,roughness:.6});cx(new THREE.BoxGeometry(2.4,.42,.06),plM,0,cy+CH/2-.12,-.95);
   cx(new THREE.BoxGeometry(2.4,.42,.06),plM,0,cy+CH/2-.12,1.55,0,Math.PI,0); // (também atrás, para quem está na areia)
   // telhado: pirâmide vermelha com beiral
   const tet=cx(new THREE.ConeGeometry(2.45,1.1,4),verm,0,H+.08+CH+.55,.3,0,Math.PI/4,0);
   cx(new THREE.BoxGeometry(3.4,.08,3.2),verm,0,H+.08+CH+.04,.3);
   // rampa atrás, do deck até a areia, com degraus e corrimão
   {const L=Math.hypot(H,4.2),an=Math.atan2(H,4.2);const r=new THREE.Group();r.position.set(-.9,H/2,1.9+2.1);r.rotation.x=an;p.add(r);
    const add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;r.add(o)};
    add(new THREE.BoxGeometry(1.1,.1,L),mad,0,0,0);for(let i=0;i<9;i++)add(new THREE.BoxGeometry(1.1,.06,.08),mad,0,.08,-L/2+.3+i*(L-.6)/8);
    for(const sg of[-1,1]){add(new THREE.BoxGeometry(.06,.06,L),mad,sg*.55,.9,0);for(let i=0;i<4;i++)add(new THREE.BoxGeometry(.06,.9,.06),mad,sg*.55,.45,-L/2+.2+i*(L-.4)/3)}}
   // boia laranja pendurada na grade da frente e mastro com bandeira no telhado
   const boia=cx(new THREE.TorusGeometry(.32,.09,8,16),new THREE.MeshStandardMaterial({color:0xff6a00,roughness:.6}),-1.1,H+.45,-1.92);
   cx(new THREE.CylinderGeometry(.03,.03,2.2,6),branco,1.1,H+CH+1.1,.3+1);
   const fl=tex(64,32,(q,w,h)=>{q.fillStyle='#e11d2a';q.fillRect(0,0,w,h/2);q.fillStyle='#f5c400';q.fillRect(0,h/2,w,h/2)});
   const band=cx(new THREE.PlaneGeometry(1,.6),new THREE.MeshLambertMaterial({map:fl,side:THREE.DoubleSide}),1.6,H+CH+1.85,1.3);band.castShadow=false;
   g.add(p)}
  linGrupo(g);
  const ond={t:0};g.userData.tick=dt=>{ond.t+=dt;marN.offset.y=(ond.t*.02)%1;marN.offset.x=Math.sin(ond.t*.07)*.05;espT.offset.x=(ond.t*.006)%1;
    espuma.position.z=-61.5+Math.sin(ond.t*.6)*.8;espuma.material.opacity=.65+.3*Math.sin(ond.t*.6+1);
    const b=g.userData.barco;b.position.x=60+Math.sin(ond.t*.03)*12;b.rotation.z=Math.sin(ond.t*.8)*.03};
  scene.add(g);return g}

// ---- condomínio: quadra de areia cercada por muros, prédios em volta e um pedaço do campo society à esquerda ----
function montaCondominio(){
  // planta: muro da direita em x=W, muro do fundo em z=-Z0, alambrado do society em x=ESQ; calçada entre a areia e eles
  const g=new THREE.Group(),W=HW+7.1,Z0=HL+8.2,ESQ=-(HW+5.6);
  // piso de cimento com juntas e a caixa de areia da quadra com borda de madeira
  // piso: placas de concreto de 2 m (cada uma num tom), juntas, manchas e grão (1 bloco da textura = 4 x 4 placas)
  const pisoT=tex(512,512,(q,w,h)=>{const P=w/4;for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=rnd2(-10,10)|0;q.fillStyle=`rgb(${168+v},${163+v},${154+v})`;q.fillRect(i*P,j*P,P,P)}
    manchas(q,w,h,50,'60,55,50',.03,.1,15,60);manchas(q,w,h,20,'255,255,255',.03,.07,20,50);grao(q,w,h,16000,.08);
    q.fillStyle='rgba(55,50,45,.55)';for(let i=0;i<=4;i++){q.fillRect(i*P-1.5,0,3,h);q.fillRect(0,i*P-1.5,w,3)}});
  pisoT.wrapS=pisoT.wrapT=THREE.RepeatWrapping;pisoT.anisotropy=8;pisoT.repeat.set(30,30);
  const piso=new THREE.Mesh(new THREE.PlaneGeometry(240,240),new THREE.MeshStandardMaterial({map:pisoT,roughness:.92}));piso.rotation.x=-Math.PI/2;piso.position.y=-.01;piso.receiveShadow=true;g.add(piso);
  const AW=HW+3.6,AL=HL+4.2;sand.material.userData.linear=true;
  // a mesma areia da quadra, com a textura no mesmo tamanho de grão (a caixa é menor que o areal do estádio)
  const am=areiaMat(2*AW,2*AL,true); /* areia branca (artificial) */
  const areia=new THREE.Mesh(new THREE.PlaneGeometry(2*AW,2*AL),am);areia.rotation.x=-Math.PI/2;areia.position.y=.006;areia.receiveShadow=true;g.add(areia);
  const mad=M(0x8a5a2b),guia=new THREE.MeshStandardMaterial({color:0xc9c3b8,roughness:.95});
  // meio-fio de concreto em volta da areia: as laterais vão de ponta a ponta e as cabeceiras encaixam entre elas (cantos fechados)
  for(const [x,z,w,d] of [[-AW-.1,0,.2,2*AL+.4],[AW+.1,0,.2,2*AL+.4],[0,-AL-.1,2*AW,.2],[0,AL+.1,2*AW,.2]]){const m=malha(new THREE.BoxGeometry(w,.25,d),guia,x,.125,z);m.castShadow=m.receiveShadow=true;g.add(m)}
  // muros: à direita e no fundo (pintura clara e faixa azul); à esquerda, alambrado com o society atrás
  // muro: reboco pintado com grão, marcas de umidade embaixo e trincas; faixa azul desbotada; rodapé de concreto
  const muroT=tex(1024,256,(q,w,h)=>{q.fillStyle='#e6dfcf';q.fillRect(0,0,w,h);manchas(q,w,h,70,'120,110,90',.03,.09,15,60);grao(q,w,h,26000,.07);
    q.fillStyle='#2f6fe0';q.fillRect(0,h*.68,w,h*.1);manchas(q,w,h*.8,30,'255,255,255',.04,.12,10,40);
    const u=q.createLinearGradient(0,h*.55,0,h);u.addColorStop(0,'rgba(80,70,50,0)');u.addColorStop(1,'rgba(80,70,50,.35)');q.fillStyle=u;q.fillRect(0,h*.55,w,h*.45);
    q.fillStyle='#a9a193';q.fillRect(0,h*.9,w,h*.1);grao(q,w,h,4000,.1);
    q.strokeStyle='rgba(90,80,65,.35)';q.lineWidth=1.2;for(let i=0;i<6;i++){let x=rnd2(0,w),y=rnd2(0,h*.5);q.beginPath();q.moveTo(x,y);for(let k=0;k<6;k++){x+=rnd2(-8,8);y+=rnd2(4,12);q.lineTo(x,y)}q.stroke()}});
  const muro=(x,z,L,ry)=>{const t=muroT.clone();t.needsUpdate=true;t.wrapS=THREE.RepeatWrapping;t.repeat.set(L/8,1);const tm=new THREE.MeshStandardMaterial({map:t,roughness:.95}),lado=M(0xd8d0c0);
    const m=malha(new THREE.BoxGeometry(L,3.4,.3),[lado,lado,lado,lado,tm,tm],x,1.7,z);m.rotation.y=ry;m.receiveShadow=true;m.castShadow=true;g.add(m);
    const capa=malha(new THREE.BoxGeometry(L,.12,.42),M(0x9b9384),x,3.46,z);capa.rotation.y=ry;g.add(capa)};
  muro(W,(-Z0+12)/2,Z0+12,Math.PI/2); // à direita: do fundo até antes da câmera
  muro((ESQ+W)/2,-Z0,W-ESQ+.3,0); // no fundo: do alambrado até o muro da direita (não entra no society)
  // grafite no muro do fundo (formas e cores, sem texto)
  {const gt=tex(512,256,(q,w,h)=>{q.clearRect(0,0,w,h);const c=['#e94c89','#f5c400','#14b8c4','#ff7a1a','#7a2bd6'];
     for(let i=0;i<7;i++){q.fillStyle=c[i%5];q.beginPath();q.ellipse(60+i*64,h/2+Math.sin(i)*40,48,70+Math.cos(i*2)*25,i*.4,0,7);q.fill()}
     q.strokeStyle='#111';q.lineWidth=7;for(let i=0;i<7;i++){q.beginPath();q.ellipse(60+i*64,h/2+Math.sin(i)*40,48,70+Math.cos(i*2)*25,i*.4,0,7);q.stroke()}});
   g.add(malha(new THREE.PlaneGeometry(9,2.4),new THREE.MeshLambertMaterial({map:gt,transparent:true,alphaTest:.1}),3,1.6,-Z0+.17))}
  // alambrado (tela de arame) entre a quadra e o society
  const telaT=tex(64,64,(q,w,h)=>{q.clearRect(0,0,w,h);q.strokeStyle='#9aa1a8';q.lineWidth=3;q.beginPath();q.moveTo(0,h/2);q.lineTo(w/2,0);q.lineTo(w,h/2);q.lineTo(w/2,h);q.closePath();q.stroke()});
  const poste=new THREE.MeshStandardMaterial({color:0xb4bbc1,metalness:.35,roughness:.45}),mureta=new THREE.MeshStandardMaterial({color:0xbab3a6,roughness:.95}); // aço galvanizado (cinza) e mureta de concreto
  const tela=(x,z,L,H,ry)=>{const t=telaT.clone();t.needsUpdate=true;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(L*3,H*3);
    const m=malha(new THREE.PlaneGeometry(L,H-.3),new THREE.MeshLambertMaterial({map:t,transparent:true,alphaTest:.3,side:THREE.DoubleSide}),x,.3+(H-.3)/2,z);m.rotation.y=ry;g.add(m);
    const n=Math.max(1,Math.round(L/3));for(let i=0;i<=n;i++){const k=-L/2+i*L/n;g.add(malha(new THREE.CylinderGeometry(.05,.05,H,6),poste,x+Math.cos(ry)*k,H/2,z-Math.sin(ry)*k))}
    const tp=malha(new THREE.CylinderGeometry(.04,.04,L,6),poste,x,H,z);tp.rotation.set(0,ry,Math.PI/2);g.add(tp);
    const bx=malha(new THREE.CylinderGeometry(.035,.035,L,6),poste,x,.32,z);bx.rotation.set(0,ry,Math.PI/2);g.add(bx); // travessa de baixo
    const mu=malha(new THREE.BoxGeometry(L,.3,.22),mureta,x,.15,z);mu.rotation.y=ry;mu.castShadow=mu.receiveShadow=true;g.add(mu)}; // a tela nasce na mureta, no chão
  tela(ESQ,(-Z0+16)/2,Z0+16,4.5,Math.PI/2); // termina no muro do fundo (não atravessa)
  // campo society à esquerda: grama sintética listrada, linhas brancas, gol com rede e o alambrado alto em volta
  {const SX0=ESQ-1,SW=26,SL=34,scx=SX0-SW/2,scz=(-Z0+1+16-1)/2; // o campo cabe entre o muro do fundo e a frente
   // grama sintética: faixas de corte suaves, fiapos claros/escuros e manchas de uso
   const gramaT=tex(512,512,(q,w,h)=>{for(let i=0;i<8;i++){q.fillStyle=i%2?'#3d9438':'#348532';q.fillRect(0,i*h/8,w,h/8)}
     for(let i=0;i<26000;i++){q.strokeStyle=(Math.random()<.5?'rgba(20,60,20,':'rgba(170,220,120,')+rnd2(.08,.25)+')';q.lineWidth=1;const x=rnd2(0,w),y=rnd2(0,h);q.beginPath();q.moveTo(x,y);q.lineTo(x+rnd2(-1.5,1.5),y-rnd2(2,5));q.stroke()}
     manchas(q,w,h,14,'120,140,70',.06,.15,20,60)});
   gramaT.wrapS=gramaT.wrapT=THREE.RepeatWrapping;gramaT.anisotropy=8;gramaT.repeat.set(1,3);
   const gr=new THREE.Mesh(new THREE.PlaneGeometry(SW,SL),new THREE.MeshStandardMaterial({map:gramaT,roughness:.9}));gr.rotation.x=-Math.PI/2;gr.position.set(scx,.008,scz);gr.receiveShadow=true;g.add(gr);
   const lm=new THREE.MeshBasicMaterial({color:0xf4f4f4}),ln=(x,z,w,d)=>g.add(malha(new THREE.BoxGeometry(w,.012,d),lm,x,.016,z));
   ln(scx,scz-SL/2+1,SW-2,.1);ln(scx,scz+SL/2-1,SW-2,.1);ln(SX0-1,scz,.1,SL-2);ln(SX0-SW+1,scz,.1,SL-2);ln(scx,scz,SW-2,.1);
   const circ=new THREE.Mesh(new THREE.RingGeometry(3.4,3.5,40),lm);circ.rotation.x=-Math.PI/2;circ.position.set(scx,.017,scz);g.add(circ);
   const gz=scz-SL/2+1,gm=M(0xffffff);
   for(const s of[-1,1])g.add(malha(new THREE.CylinderGeometry(.06,.06,2,8),gm,scx+s*2.5,1,gz));
   const tr=malha(new THREE.CylinderGeometry(.06,.06,5,8),gm,scx,2,gz);tr.rotation.z=Math.PI/2;g.add(tr);
   const rt=telaT.clone();rt.needsUpdate=true;rt.wrapS=rt.wrapT=THREE.RepeatWrapping;rt.repeat.set(12,5);
   g.add(malha(new THREE.BoxGeometry(5,2,1.4),new THREE.MeshLambertMaterial({map:rt,transparent:true,alphaTest:.3,side:THREE.DoubleSide}),scx,1,gz-.72));
   const XE=SX0-SW-1;tela(XE,(-Z0+16)/2,Z0+16,6,Math.PI/2);tela((ESQ+XE)/2,-Z0,ESQ-XE,6,0);tela((ESQ+XE)/2,16,ESQ-XE,6,0); // alambrado alto em volta do society
   const bt=tex(64,32,(q,w,h)=>{q.fillStyle='#fff';q.fillRect(0,0,w,h);q.fillStyle='#111';for(let i=0;i<6;i++){q.beginPath();q.arc(i*11+5,(i%2)*14+9,5,0,7);q.fill()}});
   g.add(malha(new THREE.SphereGeometry(.22,12,10),new THREE.MeshLambertMaterial({map:bt}),scx+4,.22,scz+6))}
  // prédios em volta: janelas (algumas acesas), sacadas e caixa d'água no alto
  // prédio: a fachada repete em blocos de 12,8 m x 12 m (4 vãos x 4 andares); térreo escuro (portaria), platibanda e caixa d'água
  const predio=(x,z,w,d,h,cor,est=0)=>{const base=fachada(cor,est),mat=L=>{const t=base.clone();t.needsUpdate=true;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.repeat.set(L/12.8,h/12);
      return new THREE.MeshStandardMaterial({map:t,roughness:.8,metalness:.02})};
    const mw=mat(w),md=mat(d),tp=M(0x8d8a84);
    g.add(malha(new THREE.BoxGeometry(w,h,d),[md,md,tp,tp,mw,mw],x,h/2,z));
    g.add(malha(new THREE.BoxGeometry(w+.3,3,d+.3),new THREE.MeshStandardMaterial({color:0x5b5f63,roughness:.6}),x,1.5,z));
    g.add(malha(new THREE.BoxGeometry(w+.2,.9,d+.2),M(0xd9d4ca),x,h+.45,z));
    g.add(malha(new THREE.BoxGeometry(w*.3,2.6,d*.4),M(0xcfc9be),x,h+1.3,z))};
  predio(-14,-38,16,12,34,'#d9cdb7',1);predio(6,-44,18,14,46,'#b9c4cc');predio(26,-34,12,12,28,'#e3b9a0',1);predio(-36,-50,14,14,40,'#c9d3c2');
  predio(30,4,12,18,30,'#d6d0c4',1);predio(46,-18,14,14,52,'#aab6c2');predio(-60,-20,16,16,26,'#e0cfb5',1);
  // árvores junto aos muros e refletores nos cantos
  const copaM=new THREE.MeshStandardMaterial({color:0x3f7d34,flatShading:true,roughness:.9});
  for(const [x,z,s] of [[W+3,-14,1],[W+3,2,1.2],[W+3,14,.9],[-5,-Z0-3.5,1.3],[8,-Z0-3.5,1.1],[ESQ-34,-24,1.4],[ESQ-34,12,1.2]]){ /* (todas do lado de fora dos muros e do alambrado) */
    g.add(malha(new THREE.CylinderGeometry(.18*s,.24*s,3*s,7),M(0x6b4a2b),x,1.5*s,z));
    const c=malha(new THREE.IcosahedronGeometry(2.1*s,1),copaM,x,3.8*s,z);c.scale.y=.85;g.add(c)}
  for(const [x,z] of [[W-.7,-Z0+.7],[ESQ+.6,-Z0+.7]]){ /* (só no fundo: na frente atrapalhavam a câmera) */
    g.add(malha(new THREE.CylinderGeometry(.09,.12,7,8),M(0x5b636b),x,3.5,z));const h=malha(new THREE.BoxGeometry(.9,.5,.3),M(0x2b3138),x,7,z);h.lookAt(0,0,0);g.add(h)}
  // bancos de madeira na lateral direita
  // bancos de praça encostados no muro da direita, de frente para a quadra: assento, encosto e pés de ferro
  for(const z of[-8,4]){const b=new THREE.Group();b.position.set(W-1.1,0,z);const pe=M(0x3b4148);
    b.add(malha(new THREE.BoxGeometry(.45,.06,2.4),mad,0,.45,0));const enc=malha(new THREE.BoxGeometry(.05,.42,2.4),mad,.24,.72,0);enc.rotation.z=-.12;b.add(enc);
    for(const zz of[-1,1]){b.add(malha(new THREE.BoxGeometry(.4,.45,.05),pe,0,.22,zz));b.add(malha(new THREE.BoxGeometry(.05,.5,.05),pe,.22,.62,zz))}
    b.traverse(o=>{if(o.isMesh)o.castShadow=true});g.add(b)}
  linGrupo(g);scene.add(g);return g}

const SKY={dia:AMB.skyM.material.map,noite:null};
function setArena(m,salva=true){
  m=arenaOk(m);const est=m==='dia'||m==='noite';
  if(!est&&!CEN[m])CEN[m]=m==='praia'?montaPraia():montaCondominio();
  for(const k in CEN)CEN[k].visible=k===m;
  if(AMB.est)AMB.est.visible=est;if(AMB.placas)AMB.placas.visible=est;/* (na praia: sem placas; outras quadras dos lados) */if(AMB.cadeira)AMB.cadeira.visible=est; // (juiz só no estádio)
  sand.visible=m!=='condominio';
  AMB.comTorcida=est;AMB.torcidaVol=est?1:m==='praia'?.3:.06;AMB.tick=CEN[m]&&CEN[m].userData.tick||null;
  setLuz(m==='noite');
  if(m==='praia'){scene.fog.near=140;scene.fog.far=480}else if(m==='condominio'){scene.fog.near=80;scene.fog.far=280}
  document.querySelectorAll('#arena .ar').forEach(b=>b.classList.toggle('sel',b.dataset.m===m));
  if(salva)try{localStorage.setItem(ARENA_KEY,m)}catch(e){}
}
// céu, neblina e luzes: de dia ou de noite
function setLuz(n){
  if(n&&!SKY.noite)SKY.noite=skyTex(true);
  AMB.skyM.material.map=n?SKY.noite:SKY.dia;AMB.skyM.material.needsUpdate=true;AMB.moon.visible=n;
  lin(scene.fog.color.set(n?0x0b1226:0xd6e9f6));scene.environment=n?(AMB.envN=AMB.envN||ambiente(0x24304f,0x3a3024)):(AMB.envD=AMB.envD||scene.environment);scene.fog.near=n?110:90;scene.fog.far=n?300:260;
  lin(AMB.hemi.color.set(n?0x8ea0d0:0xffffff));lin(AMB.hemi.groundColor.set(n?0x3a2e22:0xd9b27a));AMB.hemi.intensity=n?.22:.45;
  lin(sun.color.set(n?0xf2f4ff:0xfff1d6));sun.intensity=n?.35:1.25;sun.position.set(n?0:-8,n?30:22,n?4:12); // de noite: a sombra cai quase reta, como sob os refletores
  for(const l of AMB.spots)l.intensity=n?.3:0;
  AMB.glow.opacity=n?1:.5;for(const sp of AMB.glowS)sp.scale.setScalar(n?2.4:1.5);for(const h of AMB.halos)h.visible=n;
  document.body.style.background=n?'#060b18':'#0b3d5c';
}
document.querySelectorAll('#arena .ar').forEach(b=>b.addEventListener('click',()=>setArena(b.dataset.m)));
/* (a arena salva é montada no fim do carregamento, em 22-loop.js, depois de acertar as cores da cena: se montasse aqui, as cores dela eram convertidas duas vezes e tudo ficava escuro) */
