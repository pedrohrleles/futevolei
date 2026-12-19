// Ficha de cada jogador (personagem, cores) e aplicação do visual
// (parte 18 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===== ficha de cada jogador: pele, penteado e cores (base para as skins no futuro) =====
const PAL={
  pele:['#f3d2b3','#e0b088','#c68a5a','#a8703f','#8d5a3b','#6b4226','#4a2c1a'],
  corCabelo:['#1a120c','#3a2414','#6b4423','#a0703c','#d9b45a','#e8e0c8','#b5452a','#2f6bd8'],
  camisa:['#ffd23f','#1b4fd8','#ffffff','#111111','#2fbf71','#ff5a36','#e94c89','#8bd3ff'],
  bermuda:['#1b4fd8','#111111','#ffffff','#ffd23f','#2fbf71','#ff5a36','#6b4423','#8bd3ff'],
  corOlhos:['#5a3a22','#2b1a10','#7a5a2a','#3d6fb8','#5aa0d8','#3f8a4a','#7a8a5a','#6b6b72'],
  corSobr:['#1a120c','#3a2414','#6b4423','#a0703c','#d9b45a','#e8e0c8','#b5452a','#555555']
};
// penteados: careca + os gerados em 3D (aparecem conforme ficam prontos em cabelos.json)
const CABELOS3D=[['cabelo1','Social'],['cabelo2','Raspado'],['cabelo3','Degradê'],['cabelo4','Cacheado'],['cabelo5','Black power'],['cabelo6','Dreads'],['cabelo7','Moicano'],['cabelo8','Liso médio']];
const ESTILOS=[['careca','Careca']];
const FICHA_KEY='futevolei.jogador.v1';
// cada personagem tem duas versões: leve (partida: 20 mil triângulos, textura 2K) e completa (de perto: editor e escolha da seleção)
const PERS=[{arq:'assets/modelos/jogador_lo.json',hi:'assets/modelos/jogador.json',parte:'p1'},{arq:'assets/modelos/jogador2_lo.json',hi:'assets/modelos/jogador2.json',parte:'p2'},{arq:'assets/modelos/jogador3_lo.json',hi:'assets/modelos/jogador3.json',parte:'p3'}],MODELOS=[],MODELOS_HI=[];
// UM craque por conta: um nome só, que vale para qualquer visual (Visual 1, 2 ou 3); trocar o visual não muda nome nem atributos.
// Guardado como { "0": "Pedrão" } (no banco: tabela craques, personagem 0). Sem nome = "Craque".
const CRAQ_KEY='futevolei.craques.v1';let NOME_CRAQ='';
// o nome que aparece em todo lugar (topo, Meu craque, carreira, online) é o nickname da conta
const nickConta=()=>{if(typeof CONTA!=='undefined'&&CONTA.nick)return String(CONTA.nick);try{return localStorage.getItem('futevolei.conta')||''}catch(e){return''}};
const craqueNome=()=>nickConta()||NOME_CRAQ||'Craque';
const salvaNomeCraque=n=>{NOME_CRAQ=n||'';try{localStorage.setItem(CRAQ_KEY,JSON.stringify(NOME_CRAQ?{0:NOME_CRAQ}:{}))}catch(e){}};
const NOME_CRAQ_OK=/^[\p{L}\p{N}][\p{L}\p{N} ._'-]{0,14}[\p{L}\p{N}.]$/u; // igual ao servidor: 2 a 16 letras/números
let myLook={craque:'',uni:'clube',pers:'0',pele:'#c68a5a',estilo:'careca',corCabelo:'#1a120c',camisa:'#ffd23f',bermuda:'#1b4fd8',olhos:'neutro',nariz:'reto',boca:'neutra',corOlhos:'#5a3a22'};
try{const v=JSON.parse(localStorage.getItem(FICHA_KEY)||'null');if(v&&typeof v==='object'){for(const k of Object.keys(myLook))if(typeof v[k]==='string')myLook[k]=v[k];
  if(myLook.craque!=='1'&&Object.keys(v).length)myLook.craque='1'}}catch(e){} // quem já tinha um visual salvo (antes desta mudança) já escolheu o seu craque
// nome: antes cada personagem tinha o seu; fica o do visual que está em uso (ou o primeiro que houver)
try{const v=JSON.parse(localStorage.getItem(CRAQ_KEY)||'null');if(v&&typeof v==='object'){const ok=x=>typeof x==='string'&&x.trim();
  const n=[v[String(+myLook.pers||0)],v['0'],...Object.values(v)].find(ok);NOME_CRAQ=n?n.trim():'';
  if(Object.keys(v).some(k=>k!=='0'))salvaNomeCraque(NOME_CRAQ)}}catch(e){}
const LOOK={
  P:myLook,
  Q:{pers:myLook.pers==='0'?'1':'0',pele:'#e0b088',estilo:'cabelo1',corCabelo:'#d9b45a',camisa:myLook.camisa,bermuda:myLook.bermuda,olhos:'arregalado',nariz:'pequeno',boca:'sorriso',corOlhos:'#3d6fb8'},
  C1:{pers:'2',pele:'#6b4226',estilo:'cabelo2',corCabelo:'#1a120c',camisa:'#ff5a36',bermuda:'#f4f4f4',olhos:'bravo',nariz:'largo',boca:'brava',corOlhos:'#2b1a10'},
  C2:{pers:'1',pele:'#d8a074',estilo:'careca',corCabelo:'#3a2414',camisa:'#ff5a36',bermuda:'#f4f4f4',olhos:'sonolento',nariz:'pontudo',boca:'canto',corOlhos:'#3f8a4a'}
};
// centro da cabeça no modelo (metros; +z é a frente) e o tamanho do crânio
const HEADC=new THREE.Vector3(0,1.722,-.022),HR={x:.104,y:.13,z:.118},HAIRSC=new THREE.Vector3(1.07,1.04,1.13); // penteados feitos na cabeça antiga, ampliados para a nova
const onHead=(az,el,out=0)=>new THREE.Vector3(Math.sin(az)*Math.cos(el)*(HR.x+out),Math.sin(el)*(HR.y+out),Math.cos(az)*Math.cos(el)*(HR.z+out));
// cabelos gerados em 3D (cabelos.json): uma malha por penteado, já no lugar em relação ao ponto de encaixe da cabeça
const HAIR3D={};
fetch('assets/modelos/cabelos.json').then(r=>r.json()).then(j=>{const b=atob(j.glb),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
  new THREE.GLTFLoader().parse(u.buffer,'',g=>{g.scene.traverse(o=>{if(o.isMesh)HAIR3D[o.name]=o});ESTILOS.length=1;for(const c of CABELOS3D)if(HAIR3D[c[0]])ESTILOS.push(c);if(S.state==='edit')drawEditor();for(const k of['P','Q','C1','C2']){const p={P,Q,C1,C2}[k];if(p.rig)applyLook(p,p===P?myLook:LOOK[k])}},()=>{})}).catch(()=>{});
function hair3dMat(src,cor){ // cor escolhida x brilho das mechas (cores nos vértices, normalizadas: mediana 0,5)
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:0,side:THREE.DoubleSide,envMapIntensity:.6});m.userData.u={uCor:{value:new THREE.Color(cor)}};
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,m.userData.u);
    sh.vertexShader='varying vec3 vPh;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n  vPh=position;');
    sh.fragmentShader='uniform vec3 uCor;varying vec3 vPh;\n'+sh.fragmentShader.replace('#include <color_fragment>',
    // fios: listras finas que seguem de frente para trás e descem pelos lados, com variação suave (o cabelo não fica "liso de plástico")
    `float Lh=dot(vColor.rgb,vec3(.299,.587,.114));
    float fio=.5+.5*sin(vPh.x*1300.+sin(vPh.z*60.)*4.+sin(vPh.y*45.)*3.);float fio2=.5+.5*sin(vPh.x*530.-vPh.z*210.+sin(vPh.y*90.)*2.);
    fio=mix(.9,1.06,fio*.6+fio2*.4);
    diffuseColor.rgb=uCor*clamp(mix(1.,Lh/.214,.6),.4,1.7)*fio;`)};
  return m}
function hairPiece(estilo,mat){
  const g=new THREE.Group();
  if(HAIR3D[estilo]){const src=HAIR3D[estilo],m=new THREE.Mesh(src.geometry,hair3dMat(src,mat.color));m.castShadow=true;g.add(m);g.userData.gerado=true;return g}
  if(estilo==='curto'||estilo==='raspado'){ // calota rente, com a linha do cabelo mais alta na testa
    const geo=new THREE.SphereGeometry(1,40,20,0,Math.PI*2,0,estilo==='curto'?1.42:1.3),pos=geo.attributes.position,v=new THREE.Vector3();
    const t=estilo==='curto'?.034:.02;
    for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);const n=1+(estilo==='curto'?.025*Math.sin(v.x*40)*Math.sin(v.z*37)*Math.sin(v.y*33):0);
      pos.setXYZ(i,v.x*(HR.x+t)*n,v.y*(HR.y+t)*n,v.z*(HR.z+t)*n)}
    geo.computeVertexNormals();const m=new THREE.Mesh(geo,mat);m.rotation.x=-.2;m.position.set(0,-.006,-.006);g.add(m);
  }else if(estilo==='black'){ // black power: calota cheia e com volume, mais baixa atrás
    const geo=new THREE.SphereGeometry(.165,32,22),pos=geo.attributes.position,v=new THREE.Vector3();
    for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);const n=1+.03*Math.sin(v.x*80)*Math.sin(v.y*75)*Math.sin(v.z*78);pos.setXYZ(i,v.x*n*1.12,v.y*n*.97,v.z*n*1.05)}
    geo.computeVertexNormals();const m=new THREE.Mesh(geo,mat);m.position.set(0,.065,-.055);g.add(m);
  }else if(estilo==='moicano'){ // crista do meio da testa até a nuca
    for(let a=.85;a>=-1.55;a-=.16){const bell=Math.exp(-((a+.2)**2)/.9),h=.04+.07*bell,b=new THREE.Mesh(new THREE.BoxGeometry(.045,h,.05),mat);
      const p=new THREE.Vector3(0,Math.cos(a)*HR.y,Math.sin(a)*HR.z);b.position.copy(p.multiplyScalar(1+h/2/.125));b.rotation.x=a;g.add(b)}
  }else if(estilo==='dreads'){ // mechas caindo dos lados e de trás
    let k=0;for(let az=-2.6;az<=2.61;az+=.35){if(Math.abs(az)<.95)continue;for(const el of[.25,.6]){
      const root=onHead(az+Math.PI,el,-.005),dir=new THREE.Vector3(root.x*.35,-1,root.z*.35).normalize(),len=.26+((k++*37)%10)/100;
      const c=new THREE.Mesh(new THREE.CylinderGeometry(.018,.014,len,6),mat);c.position.copy(root).addScaledVector(dir,len/2);
      c.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),dir);g.add(c)}}
    for(let az=0;az<6.28;az+=.7){const root=onHead(az,1.2,-.005),dir=new THREE.Vector3(root.x,-.3,root.z-.05).normalize(),c=new THREE.Mesh(new THREE.CylinderGeometry(.018,.014,.22,6),mat);
      c.position.copy(root).addScaledVector(dir,.11);c.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),dir);g.add(c)}
  }else if(estilo==='coque'){ // coque no alto, atrás
    const b=new THREE.Mesh(new THREE.SphereGeometry(.06,12,10),mat);b.position.copy(onHead(Math.PI,.75,.045));g.add(b);
  }
  return g;
}
// logo do clube no peito: cada imagem vira uma textura uma vez só (guardada pelo próprio texto da imagem)
const _logos=new Map();
function texLogo(url){let t=_logos.get(url);if(!t){t=new THREE.TextureLoader().load(url);t.anisotropy=4;_logos.set(url,t)}return t}
function applyLook(p,look){
  p.lookAtual=look;const r=p.rig;if(!r)return;const L=look,col=h=>new THREE.Color(h);
  const hairCol=L.estilo==='careca'?col(L.pele):L.estilo==='raspado'?col(L.pele).lerp(col(L.corCabelo),.55):col(L.corCabelo);
  for(const m of r.mats){const u=m.userData.u;lin(u.uCamisa.value.set(L.camisa));lin(u.uBermuda.value.set(L.bermuda));
    u.uEscOn.value=L.esc!=null?1:0;if(L.esc!=null)u.uEscI.value.set(L.esc%8,L.esc>>3);
    const lg=typeof L.logo==='string'&&L.logo.startsWith('data:image/')?texLogo(L.logo):null;u.uLogoOn.value=lg?1:0;if(lg)u.tLogo.value=lg}
  for(const sm of r.skinned){const i=sm.morphTargetDictionary&&sm.morphTargetDictionary.Careca;if(i!=null)sm.morphTargetInfluences[i]=L.estilo==='curto'?0:1}
  lin(r.hairMat.color.set(L.estilo==='raspado'?col(L.corCabelo).lerp(col(L.pele),.45):col(L.corCabelo)));
  // rosto: vem pronto da cabeça gerada (por enquanto um só)
  while(r.anchor.children.length)r.anchor.remove(r.anchor.children[0]);
  // personagem pronto: o cabelo já vem no modelo
}
// material único do jogador: as regiões (pele, camisa, bermuda, cabelo) saem da posição de repouso, com bordas suaves,
// e o rosto (olhos, sobrancelhas, boca) é pintado por cima
// rosto na base (posição de repouso, metros): altura dos olhos, nariz, boca e sobrancelha; px = metros por pixel de cada folha de peças
const FACE={eyeY:1.700,noseY:1.652,mouthY:1.598,browY:1.734,front:.045,pxO:'.00036',pxN:'.00021',pxB:'.00018',pxS:'.00026'};
// grade do rosto (peças geradas): centro de cada conjunto de olhos/sobrancelhas na imagem 1536x1024
// peças do rosto (folhas 1536x1024, 3 colunas x 2 linhas): [chave, nome, centro x, centro y] de cada peça na imagem
const OLHOS=[['bravo','Bravo',262,314],['triste','Triste',776,320],['neutro','Neutro',1278,311],['puxado','Puxado',262,742],['sonolento','Sonolento',769,744],['arregalado','Arregalado',1280,724]];
const NARIZES=[['pequeno','Pequeno',276,316,177],['reto','Reto',768,308,213],['arrebitado','Arrebitado',1271,316,189],['largo','Largo',275,754,209],['pontudo','Pontudo',768,750,214],['redondo','Redondo',1274,756,210]];
const BOCAS=[['neutra','Neutra',261,282],['sorriso','Sorriso',770,283],['sorrisao','Sorrisão',1283,282],['brava','Brava',260,737],['triste','Triste',772,742],['canto','De canto',1300,747]];
const SOBR_NEUTRA=[383.4,521.2]; // sobrancelha fixa (grade antiga), na cor do cabelo
// material do jogador: a textura gerada dá o sombreado e os detalhes; a máscara de regiões diz o que é camisa, bermuda ou pele,
// e cada região é repintada na cor escolhida mantendo a luz e a sombra da textura. Por cima, as peças do rosto.
// partes do modelo (pelo nome do material): máscara de regiões e cor de referência da pele na textura
