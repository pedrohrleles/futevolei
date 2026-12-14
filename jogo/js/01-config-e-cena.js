// Medidas da quadra e da bola, renderizador 3D, cena, câmera e utilitários básicos
// (parte 1 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

var CR={jogo:false,treino:false,escolha:false,adv:0}; // Carreira: partida/treino em andamento (ver CARREIRA)
const F=1.2, HW=4.5*F, HL=9*F, // quadra 20% maior que a oficial (18x9)
      NET=2.2, NETB=1.2, R=0.15 /* bola um pouco maior que a real (22 cm) para ficar visível de longe */, G=13.5, WIN=5; // partida até 5 pontos
const $=id=>document.getElementById(id);
const wrap=$('game');
const renderer=new THREE.WebGLRenderer({antialias:true});
const RES={max:Math.min(devicePixelRatio,1.25),cur:Math.min(devicePixelRatio,1.25),lento:0,rapido:0};renderer.setPixelRatio(RES.cur); // resolução: no máximo 1,25x; baixa sozinha se os quadros caírem
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
// cor e luz "de verdade": saída em sRGB e exposição de cinema (ACES); as cores escritas em hex continuam valendo (ver linearizaCena)
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.82;
const lin=c=>c.convertSRGBToLinear();
wrap.prepend(renderer.domElement);
const scene=new THREE.Scene();
scene.fog=new THREE.Fog(0xd6e9f6,90,260);
const cam=new THREE.PerspectiveCamera(55,1,0.1,400);
cam.position.set(0,8.4,HL+9.8);
const CAM={y:7.4,d:6.4,ly:0,lz:2.4}; // câmera da partida: altura, distância atrás da linha de fundo e ponto para onde olha
function resize(){const w=wrap.clientWidth,h=wrap.clientHeight;renderer.setSize(w,h);cam.aspect=w/h;cam.fov=w/h<1?78:55;cam.updateProjectionMatrix()}
const ro=new ResizeObserver(resize);ro.observe(wrap);resize();

// luzes
const AMB={};
AMB.hemi=new THREE.HemisphereLight(0xffffff,0xd9b27a,0.45);scene.add(AMB.hemi);
// luz de ambiente (reflexos suaves de céu e areia) para os materiais "realistas" dos jogadores
function ambiente(ceu,chao){
  const es=new THREE.Scene(),g=new THREE.SphereGeometry(10,32,16),cs=[],c1=lin(new THREE.Color(ceu)),c2=lin(new THREE.Color(chao)),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const t=THREE.MathUtils.smoothstep(p.getY(i)/10,-.25,.35);const c=c2.clone().lerp(c1,t);cs.push(c.r,c.g,c.b)}
  g.setAttribute('color',new THREE.Float32BufferAttribute(cs,3));
  es.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
  const pm=new THREE.PMREMGenerator(renderer),t=pm.fromScene(es,.02).texture;pm.dispose();return t}
scene.environment=ambiente(0xbfe0ff,0xd9b27a);
const sun=new THREE.DirectionalLight(0xfff1d6,1.25);lin(sun.color);lin(AMB.hemi.color);lin(AMB.hemi.groundColor);
sun.position.set(-8,22,12);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.025;
Object.assign(sun.shadow.camera,{left:-12,right:12,top:15,bottom:-15,near:1,far:70});sun.shadow.camera.updateProjectionMatrix(); // só a quadra e arredores: mesma resolução numa área menor = sombra mais nítida
scene.add(sun);
// holofotes dos refletores (apagados de dia)
AMB.spots=[[-24,-29],[24,-29],[-24,15],[24,15]].map(([x,z])=>{const l=new THREE.SpotLight(0xfff4dc,0,0,.62,.55);l.position.set(x,28.6,z);l.target.position.set(x*.12,0,z<0?-2:2);scene.add(l,l.target);return l});

const tex=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);return t};
const M=c=>new THREE.MeshLambertMaterial({color:c});
