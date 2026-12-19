// Estádio: areia, quadra, rede, placas, arquibancada, torcida 3D, cobertura, juiz e telão
// (parte 2 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===== estádio =====
// as arenas do jogo (o cenário de cada uma é montado em 14-lado-e-arenas.js)
const ARENAS=[{id:'dia',nome:'Arena Dia',sub:'De dia, céu aberto'},{id:'noite',nome:'Arena Noite',sub:'Sob os refletores'},
  {id:'praia',nome:'Praia',sub:'Pé na areia, beira-mar'},{id:'condominio',nome:'Condomínio',sub:'A quadra do prédio'}];
const arenaOk=m=>ARENAS.some(a=>a.id===m)?m:'dia';
const nomeArena=m=>(ARENAS.find(a=>a.id===m)||ARENAS[0]).nome;
// ===== estádio =====
// céu com nuvens: uma esfera grande com textura gerada aqui (gradiente + nuvens de ruído)
function skyTex(night){
  const W=1024,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  const gr=g.createLinearGradient(0,0,0,H/2);
  if(night){gr.addColorStop(0,'#02040c');gr.addColorStop(.6,'#0a1430');gr.addColorStop(1,'#1c2a4e')}
  else{gr.addColorStop(0,'#2468c8');gr.addColorStop(.75,'#86c3ef');gr.addColorStop(1,'#e4f2fb')}
  g.fillStyle=gr;g.fillRect(0,0,W,H/2);g.fillStyle=night?'#1c2a4e':'#e4f2fb';g.fillRect(0,H/2,W,H/2);
  if(night){ // estrelas (mais densas no alto, somem perto do horizonte)
    let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
    for(let i=0;i<1400;i++){const x=rnd()*W,y=Math.pow(rnd(),1.6)*H*.42,b=rnd(),a=(.35+b*.65)*(1-y/(H*.45));
      g.fillStyle=`rgba(255,${235+b*20|0},${210+b*45|0},${a})`;g.fillRect(x,y,b>.93?2:1,b>.93?2:1)}}
  const hsh=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
  const vn=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
    const a=hsh(xi%64,yi),b=hsh((xi+1)%64,yi),cc=hsh(xi%64,yi+1),d=hsh((xi+1)%64,yi+1);return a+(b-a)*u+(cc-a)*v+(a-b-cc+d)*u*v};
  const img=g.getImageData(0,0,W,H/2),D=img.data;
  for(let y=0;y<H/2;y++)for(let x=0;x<W;x++){
    let n=0,amp=.5,f=1;for(let o=0;o<5;o++){n+=vn(x/W*16*f,y/H*14*f)*amp;amp*=.5;f*=2}
    const band=Math.min(1,Math.max(0,(y/(H/2)-.25)*2.2)); // nuvens mais perto do horizonte
    const cl=Math.max(0,Math.min(1,(n-.52)*3.2))*band;const i=(y*W+x)*4;
    if(night){const k=cl*.55;D[i]+=(38-D[i])*k;D[i+1]+=(44-D[i+1])*k;D[i+2]+=(64-D[i+2])*k} // nuvens escuras, cobrindo estrelas
    else{D[i]+=(255-D[i])*cl*.92;D[i+1]+=(255-D[i+1])*cl*.92;D[i+2]+=(255-D[i+2])*cl*.92}
  }
  g.putImageData(img,0,0);
  return new THREE.CanvasTexture(c);
}
AMB.skyM=new THREE.Mesh(new THREE.SphereGeometry(320,48,24),new THREE.MeshBasicMaterial({map:skyTex(false),side:THREE.BackSide,fog:false}));
scene.add(AMB.skyM);
{ // lua (só aparece à noite)
  const t=tex(128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,20,64,64,64);gr.addColorStop(0,'rgba(220,230,255,.35)');gr.addColorStop(1,'rgba(220,230,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);
    g.fillStyle='#f3efe2';g.beginPath();g.arc(64,64,22,0,7);g.fill();g.fillStyle='rgba(180,175,160,.35)';for(const [x,y,r] of[[58,58,5],[71,67,4],[62,73,3]]){g.beginPath();g.arc(x,y,r,0,7);g.fill()}});
  AMB.moon=new THREE.Sprite(new THREE.SpriteMaterial({map:t,fog:false,depthWrite:false}));AMB.moon.position.set(40,165,-250);AMB.moon.scale.set(40,40,1);AMB.moon.visible=false;scene.add(AMB.moon);
}
// AREIA: textura e relevo gerados aqui (1 bloco = ~9 m). Sem montinhos de verdade (o chão continua plano): o EFEITO vem
// do relevo de luz (normal map) — ondulações de areia fofa em várias escalas, covinhas de pisadas e grãos — e da cor que
// clareia nas cristas e escurece nas baixadas, com grãos claros/escuros e conchinhas
const AREIA=(()=>{const S=1024,h=new Float32Array(S*S),md=(v,n)=>((v%n)+n)%n;
  // ruído suave que se repete sem emenda (cel = tamanho da mancha em pixels); soma em 'o' com peso amp
  const ruido=(cel,amp,o=h)=>{const n=S/cel,gr=new Float32Array(n*n);for(let i=0;i<n*n;i++)gr[i]=Math.random();
    for(let y=0;y<S;y++){const fy=y/cel,y0=fy|0,ty=fy-y0,sy=ty*ty*(3-2*ty),r0=(y0%n)*n,r1=((y0+1)%n)*n;
      for(let x=0;x<S;x++){const fx=x/cel,x0=fx|0,tx=fx-x0,sx=tx*tx*(3-2*tx),c0=x0%n,c1=(x0+1)%n;
        const a=gr[r0+c0]+(gr[r0+c1]-gr[r0+c0])*sx,b=gr[r1+c0]+(gr[r1+c1]-gr[r1+c0])*sx;o[y*S+x]+=amp*(a+(b-a)*sy)}}};
  // base: areia fofa, ondulada em várias escalas
  ruido(256,1);ruido(128,.55);ruido(64,.3);ruido(32,.16);ruido(16,.08);ruido(8,.05);ruido(4,.04);ruido(2,.03);
  // pisoteio: baixadas irregulares e suaves (como areia remexida por pés), com borda arredondada — na quadra inteira
  const pis=new Float32Array(S*S);ruido(64,1,pis);ruido(32,.5,pis);ruido(16,.25,pis);
  const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
  for(let i=0;i<S*S;i++){const p=pis[i]/1.75,cova=ss(.42,.78,p),borda=ss(.3,.45,p)*(1-ss(.45,.6,p));h[i]+=-cova*.34+borda*.07}
  let mn=1e9,mx=-1e9;for(const v of h){if(v<mn)mn=v;if(v>mx)mx=v}for(let i=0;i<h.length;i++)h[i]=(h[i]-mn)/(mx-mn);
  // cor: base areia; cristas mais claras (secas, pegando sol), baixadas um pouco mais escuras; grãos e conchinhas
  const cc=document.createElement('canvas');cc.width=cc.height=S;const q=cc.getContext('2d'),im=q.createImageData(S,S),d=im.data;
  const base=[214,178,112],claro=[238,212,160],escuro=[186,148,90];
  for(let i=0;i<S*S;i++){const t=h[i],k=i*4;let c;if(t>.5){const f=(t-.5)*2;c=[0,1,2].map(j=>base[j]+(claro[j]-base[j])*f*.8)}else{const f=(.5-t)*2;c=[0,1,2].map(j=>base[j]+(escuro[j]-base[j])*f*.85)}
    const g=(Math.random()-.5)*16;d[k]=c[0]+g;d[k+1]=c[1]+g;d[k+2]=c[2]+g*.8;d[k+3]=255}
  q.putImageData(im,0,0);
  for(let i=0;i<26000;i++){const r=Math.random();q.fillStyle=r<.4?'rgba(150,112,60,.35)':r<.85?'rgba(255,246,222,.45)':r<.97?'rgba(110,84,52,.4)':'rgba(250,250,245,.8)';
    q.fillRect(Math.random()*S,Math.random()*S,Math.random()<.9?1:2,Math.random()<.9?1:2)}
  for(let i=0;i<14;i++){q.fillStyle=Math.random()<.5?'rgba(245,238,225,.9)':'rgba(200,180,150,.85)';q.beginPath();q.ellipse(Math.random()*S,Math.random()*S,1.5+Math.random()*2,1+Math.random(),Math.random()*3,0,7);q.fill()}
  // relevo de luz a partir da altura
  const cn=document.createElement('canvas');cn.width=cn.height=S;const qn=cn.getContext('2d'),imn=qn.createImageData(S,S),dn=imn.data,K=8;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const dx=(h[y*S+md(x+1,S)]-h[y*S+md(x-1,S)])*K,dy=(h[md(y+1,S)*S+x]-h[md(y-1,S)*S+x])*K,L=Math.hypot(dx,dy,1),k=(y*S+x)*4;
    dn[k]=(-dx/L*.5+.5)*255;dn[k+1]=(dy/L*.5+.5)*255;dn[k+2]=(1/L*.5+.5)*255;dn[k+3]=255}
  qn.putImageData(imn,0,0);
  const map=new THREE.CanvasTexture(cc),nor=new THREE.CanvasTexture(cn);
  for(const t of[map,nor]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.repeat.set(14,14)}
  // versão BRANCA (areia artificial de quadra, ex.: condomínio): mesma textura, quase sem amarelo e mais clara
  let br=null;const branca=()=>{if(br)return br;const c2=document.createElement('canvas');c2.width=c2.height=S;const q2=c2.getContext('2d');q2.drawImage(cc,0,0);
    const im2=q2.getImageData(0,0,S,S),e=im2.data;for(let i=0;i<e.length;i+=4){const l=.3*e[i]+.59*e[i+1]+.11*e[i+2];
      e[i]=Math.min(255,(l+(e[i]-l)*.25)*1.02+4);e[i+1]=Math.min(255,(l+(e[i+1]-l)*.25)*1.02+2);e[i+2]=Math.min(255,(l+(e[i+2]-l)*.25)*1.02)}
    q2.putImageData(im2,0,0);br=new THREE.CanvasTexture(c2);br.wrapS=br.wrapT=THREE.RepeatWrapping;br.anisotropy=8;br.encoding=THREE.sRGBEncoding;return br};
  // MÁSCARA de manchas bem grandes: mistura duas leituras da textura (uma girada e em outra escala) e varia o tom,
  // para a areia não mostrar o "ladrilho" repetido em áreas grandes (praia)
  const cm=document.createElement('canvas');cm.width=cm.height=256;const qm=cm.getContext('2d'),imm=qm.createImageData(256,256),dm=imm.data;
  const vn=(cel,seed)=>{const n=256/cel,g=[];for(let i=0;i<n*n;i++)g.push(Math.random());return(x,y)=>{const fx=x/cel,fy=y/cel,x0=fx|0,y0=fy|0,tx=fx-x0,ty=fy-y0,
    sx=tx*tx*(3-2*tx),sy=ty*ty*(3-2*ty),a=g[(y0%n)*n+x0%n],b=g[(y0%n)*n+(x0+1)%n],c=g[((y0+1)%n)*n+x0%n],d=g[((y0+1)%n)*n+(x0+1)%n];return a+(b-a)*sx+(c-a+(a-b+d-c)*sx)*sy}};
  const n1=vn(64),n2=vn(32),n3=vn(128),n4=vn(32);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){const k=(y*256+x)*4;dm[k]=(n1(x,y)*.7+n2(x,y)*.3)*255;dm[k+1]=(n3(x,y)*.7+n4(x,y)*.3)*255;dm[k+2]=0;dm[k+3]=255}
  qm.putImageData(imm,0,0);const mask=new THREE.CanvasTexture(cm);mask.wrapS=mask.wrapT=THREE.RepeatWrapping;
  // aplica no material (troca a leitura da textura e do relevo no shader)
  const semRepetir=m=>{m.onBeforeCompile=sh=>{sh.uniforms.tMask={value:mask};
    sh.fragmentShader='uniform sampler2D tMask;\nfloat aW;\n'+sh.fragmentShader
      .replace('#include <map_fragment>',`
        vec2 aUv2=mat2(.8,-.6,.6,.8)*vUv*.61+vec2(.37,.11);
        aW=smoothstep(.38,.62,texture2D(tMask,vUv*.071).r);
        vec4 texelColor=mix(texture2D(map,vUv),texture2D(map,aUv2),aW);
        texelColor=mapTexelToLinear(texelColor);
        texelColor.rgb*=.9+.2*texture2D(tMask,vUv*.027+.5).g;
        diffuseColor*=texelColor;`)
      .replace('#include <normal_fragment_maps>',THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vUv ).xyz * 2.0 - 1.0;',`
        vec3 aN1=texture2D(normalMap,vUv).xyz*2.-1.,aN2=texture2D(normalMap,mat2(.8,-.6,.6,.8)*vUv*.61+vec2(.37,.11)).xyz*2.-1.;
        aN2.xy=mat2(.8,.6,-.6,.8)*aN2.xy;
        vec3 mapN=normalize(mix(aN1,aN2,aW));`))};m.customProgramCacheKey=()=>'areia-sem-repetir';return m};
  return{map,nor,branca,semRepetir}})();
const sandT=AREIA.map;
// (o material de PBR responde à luz do sol: as ondulações e pisadas ficam com luz e sombra de verdade)
const sand=new THREE.Mesh(new THREE.PlaneGeometry(130,130),new THREE.MeshStandardMaterial({map:AREIA.map,normalMap:AREIA.nor,normalScale:new THREE.Vector2(2,2),roughness:1,metalness:0,envMapIntensity:.35,color:0xdcd0bd}) /* (cor um tom abaixo: o material novo reflete mais luz que o antigo) */);
AREIA.semRepetir(sand.material);sand.rotation.x=-Math.PI/2;sand.receiveShadow=true;scene.add(sand);

// placas de publicidade em volta da quadra (VERSE, IP Control, Polaris RH)
const _PL0=scene.children.length; // (o que vem daqui até a cadeira do juiz é o ESTÁDIO: some nas arenas praia e condomínio)
const BX=HW+3.2,BZ=HL+3.2,BH=1;
const tl=new THREE.TextureLoader(),BRANDS=['assets/texturas/placa_verse.png','assets/texturas/placa_ipcontrol.png','assets/texturas/placa_polaris.png'];
const brandMat=BRANDS.map(f=>{const t=tl.load(f);t.anisotropy=4;return new THREE.MeshBasicMaterial({map:t})});
const boardBack=M(0x1c2230);let bi=0;
function board(x,z,ry){const m=new THREE.Mesh(new THREE.BoxGeometry(4,BH,.12),[boardBack,boardBack,boardBack,boardBack,brandMat[bi++%3],boardBack]);m.position.set(x,BH/2,z);m.rotation.y=ry;m.rotation.x=0;scene.add(m)}
for(let z=-BZ+2;z<=BZ-1.9;z+=4){board(-BX,z,Math.PI/2);board(BX,z,-Math.PI/2)}
for(let x=-BX+2.3;x<=BX-2.2;x+=4.2)board(x,-BZ,0);
const _PL1=scene.children.length;

// ===== arquibancada em anel, com cantos arredondados (aberta atrás da câmera) =====
const ROWS=12,RD=.85,RH=.48,DT=ROWS*RD,HT=ROWS*RH;          // profundidade e altura de cada degrau
const AX=BX+1.9,AZ=BZ+1.9,RC=7,NEARZ=AZ-3.5;                 // contorno interno do anel
const path=[];
{
  const st=.5,push=(x,z,nx,nz)=>path.push({x,z,nx,nz});
  for(let z=NEARZ;z>-AZ+RC;z-=st)push(-AX,z,-1,0);
  for(let a=Math.PI;a<=1.5*Math.PI+1e-6;a+=st/RC)push(-AX+RC+Math.cos(a)*RC,-AZ+RC+Math.sin(a)*RC,Math.cos(a),Math.sin(a));
  for(let x=-AX+RC+st;x<AX-RC;x+=st)push(x,-AZ,0,-1);
  for(let a=1.5*Math.PI;a<=2*Math.PI+1e-6;a+=st/RC)push(AX-RC+Math.cos(a)*RC,-AZ+RC+Math.sin(a)*RC,Math.cos(a),Math.sin(a));
  for(let z=-AZ+RC+st;z<=NEARZ;z+=st)push(AX,z,1,0);
  let s=0;path.forEach((p,i)=>{if(i)s+=Math.hypot(p.x-path[i-1].x,p.z-path[i-1].z);p.s=s});
}
const at=(p,d,h)=>new THREE.Vector3(p.x+p.nx*d,h,p.z+p.nz*d);
// faixa que acompanha o contorno: f(p) dá as duas bordas; uv: u ao longo do caminho (metros), v de 0 a 1
function ribbon(f,pts=path,uScale=1){
  const pos=[],uv=[],idx=[];
  pts.forEach((p,i)=>{const [a,b]=f(p);pos.push(a.x,a.y,a.z,b.x,b.y,b.z);uv.push(p.s*uScale,0,p.s*uScale,1);if(i){const k=i*2;idx.push(k-2,k,k-1,k-1,k,k+1)}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
const DS=THREE.DoubleSide,mat=(c,o={})=>new THREE.MeshLambertMaterial({color:c,side:DS,...o});
{
  const tread=mat(0xcfc9bf),riser=mat(0xa9a39a);
  for(let r=0;r<ROWS;r++){
    scene.add(new THREE.Mesh(ribbon(p=>[at(p,r*RD,(r+1)*RH),at(p,(r+1)*RD,(r+1)*RH)]),tread));
    if(r!==6)scene.add(new THREE.Mesh(ribbon(p=>[at(p,r*RD,r*RH),at(p,r*RD,(r+1)*RH)]),riser));
  }
  // parede da frente (azul-escuro, com faixa amarela) e paredão de trás
  scene.add(new THREE.Mesh(ribbon(p=>[at(p,-.02,0),at(p,-.02,RH)]),mat(0x1d2a44)));
  scene.add(new THREE.Mesh(ribbon(p=>[at(p,-.02,RH-.06),at(p,-.02,RH)]),mat(0xffd23f)));
  scene.add(new THREE.Mesh(ribbon(p=>[at(p,DT,0),at(p,DT,HT+2.6)]),mat(0x24324f)));
  // painel de LED com as marcas, contornando o meio da arquibancada (no degrau 6)
  const lc=document.createElement('canvas');lc.width=1536;lc.height=128;const lt=new THREE.CanvasTexture(lc);lt.wrapS=THREE.RepeatWrapping;
  const ims=BRANDS.map(f=>{const im=new Image();im.onload=()=>{const g=lc.getContext('2d');ims.forEach((m,i)=>{if(m.complete&&m.naturalWidth)g.drawImage(m,i*512,0,512,128)});lt.needsUpdate=true};im.src=f;return im});
  scene.add(new THREE.Mesh(ribbon(p=>[at(p,6*RD,6*RH),at(p,6*RD,7*RH)],path,1/(3*RH*4)),new THREE.MeshBasicMaterial({map:lt,side:DS})));
  // fechamento lateral das pontas (o perfil em escada)
  const sh=new THREE.Shape();sh.moveTo(0,0);for(let r=0;r<ROWS;r++){sh.lineTo(r*RD,(r+1)*RH);sh.lineTo((r+1)*RD,(r+1)*RH)}sh.lineTo(DT,HT+2.6);sh.lineTo(DT,0);sh.lineTo(0,0);
  for(const s of[-1,1]){const g=new THREE.ShapeGeometry(sh);g.applyMatrix4(new THREE.Matrix4().set(s,0,0,s*AX,0,1,0,0,0,0,1,NEARZ,0,0,0,1));scene.add(new THREE.Mesh(g,mat(0x8d877e)))}
  // corrimão de metal na frente e no alto
  const rail=(d,h)=>{const pts=path.map(p=>at(p,d,h));scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),path.length*2,.035,6),M(0xd6dbe0)))};
  rail(-.02,RH+.55);rail(DT-.1,HT+1.1);
  for(let i=0;i<path.length;i+=4){const p=path[i],a=at(p,-.02,RH),post=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.55,5),M(0xd6dbe0));post.position.set(a.x,RH+.27,a.z);scene.add(post)}
}
// corredores com escada (a cada 9 m) e as cadeiras (assento + encosto, viradas para a quadra)
const AISLE=9,seats=[];
{
  const steps=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.03,RD),M(0xe8e3da),Math.ceil(path[path.length-1].s/AISLE+1)*ROWS*2);let n=0;const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
  for(let s0=0;s0<path[path.length-1].s;s0+=AISLE){const p=path.reduce((a,b)=>Math.abs(b.s-s0-.5)<Math.abs(a.s-s0-.5)?b:a);
    for(let r=0;r<ROWS;r++)for(const hh of[0,.5]){q.setFromEuler(e.set(0,Math.atan2(-p.nx,-p.nz),0));m4.compose(new THREE.Vector3(p.x+p.nx*(r*RD+RD/2),r*RH+RH*(hh?1:.5)+.015,p.z+p.nz*(r*RD+RD/2)),q,new THREE.Vector3(1,1,hh?1:.5));steps.setMatrixAt(n++,m4)}}
  steps.count=n;scene.add(steps);
}
// cadeiras a cada 0,56 m ao longo do contorno, pulando os corredores
{
  const L=path[path.length-1].s;let j=0;
  for(let r=0;r<ROWS;r++){if(r===6)continue;j=0;
    for(let s=.3;s<L;s+=.56){const sm=s%AISLE;if(sm<1.15||sm>AISLE-.15)continue;
      while(j<path.length-2&&path[j+1].s<s)j++;const a=path[j],b=path[j+1],t=(s-a.s)/Math.max(1e-6,b.s-a.s);
      const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,nx=a.nx+(b.nx-a.nx)*t,nz=a.nz+(b.nz-a.nz)*t,nl=Math.hypot(nx,nz);
      seats.push({x:x+nx/nl*(r*RD+.45),y:(r+1)*RH,z:z+nz/nl*(r*RD+.45),yaw:Math.atan2(-nx/nl,-nz/nl),r})}}
}
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_c=new THREE.Color(),_s1=new THREE.Vector3(1,1,1);
const seatMatrix=(s,dy=0)=>_m.compose(new THREE.Vector3(s.x,s.y+dy,s.z),_q.setFromEuler(_e.set(0,s.yaw,0)),_s1);
{
  const pan=new THREE.BoxGeometry(.46,.07,.4);pan.translate(0,.4,.02);
  const back=new THREE.BoxGeometry(.46,.42,.06);back.translate(0,.62,-.2);back.rotateX(-.12);
  const leg=new THREE.BoxGeometry(.3,.38,.06);leg.translate(0,.19,-.05);
  const parts=[pan,back,leg].map((g,k)=>new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial(k===2?{color:0x555b66}:{}),seats.length));
  seats.forEach((s,i)=>{seatMatrix(s);const col=s.r<6?0xffd23f:0x1b4fd8;parts.forEach((pm,k)=>{pm.setMatrixAt(i,_m);if(k<2)pm.setColorAt(i,_c.setHex(col))})});
  parts.forEach(pm=>scene.add(pm));
}
// ===== torcida: tronco, cabeça e braços (para baixo ou para cima) =====
function mergeG(gs){ // junta geometrias simples (mesmos atributos) numa só
  const pos=[],nor=[],idx=[];let off=0;
  for(const g of gs){const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i))}
    const ix=g.index.array;for(let i=0;i<ix.length;i++)idx.push(ix[i]+off);off+=p.count}
  const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));r.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));r.setIndex(idx);return r;
}
const fanG={
  torso:(()=>{const g=new THREE.CylinderGeometry(.15,.19,.5,8);g.translate(0,.72,0);return g})(),
  legs:(()=>{const g=new THREE.BoxGeometry(.34,.16,.42);g.translate(0,.48,.12);return g})(),
  head:(()=>{const g=new THREE.SphereGeometry(.115,10,8);g.translate(0,1.1,0);return g})(),
  down:(()=>{const a=new THREE.CylinderGeometry(.045,.04,.46,6);a.translate(.21,.68,.02);const b=a.clone();b.translate(-.42,0,0);return mergeG([a,b])})(),
  up:(()=>{const a=new THREE.CylinderGeometry(.045,.04,.48,6);a.rotateZ(-.35);a.translate(.27,1.2,0);const b=new THREE.CylinderGeometry(.045,.04,.48,6);b.rotateZ(.35);b.translate(-.27,1.2,0);return mergeG([a,b])})()
};
// ===== torcida: o corpo do jogador em duas poses (sentado e comemorando), com ~600 triângulos cada =====
const coarse=(()=>{try{return matchMedia('(pointer:coarse)').matches}catch(e){return false}})();
const fans=seats.filter(()=>Math.random()<(coarse?.6:.82)).map(s=>({...s,ph:Math.random()*6.3,sp:1.3+Math.random()*2,wild:Math.random()<.1,h:.93+Math.random()*.12}));
const SHIRT=['#ffd23f','#ffd23f','#ffd23f','#1b4fd8','#1b4fd8','#ffffff','#2fbf71','#ff5a36','#111111','#8bd3ff','#e94c89','#ff9a3c'],
  SKIN=['#8d5a3b','#c68a5a','#e0b088','#6b4226','#d8a074','#f1c9a5','#a8703f'],PANTS=['#1d2a44','#2c2c2c','#3b5b8a','#e8e3da','#6b4423'],
  HAIR=['#1a120c','#1a120c','#3a2414','#6b4423','#d9b45a','#a0703c'];
// cada torcedor recebe suas cores (pela "região" marcada em cada vértice: pele/camisa/bermuda/cabelo)
// e um valor de 0 (sentado) a 1 (em pé comemorando): o desenho mistura as duas poses vértice a vértice
const fanMat=new THREE.MeshPhongMaterial({color:0xffffff,flatShading:true,shininess:0,specular:0x000000});
fanMat.onBeforeCompile=sh=>{
  sh.vertexShader='attribute vec3 region;attribute vec3 _posup;attribute vec3 _poscr;attribute float iUp;attribute float iCr;attribute vec3 iSkin;attribute vec3 iShirt;attribute vec3 iPants;attribute vec3 iHair;varying vec3 vReg;\n'+
    sh.vertexShader.replace('#include <begin_vertex>','vec3 transformed = mix( mix( vec3( position ), _posup, iUp ), _poscr, iCr );\n  vReg=region.r*iSkin+region.g*iShirt+region.b*iPants+max(0.,1.-region.r-region.g-region.b)*iHair;');
  sh.fragmentShader='varying vec3 vReg;\n'+sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );','vec4 diffuseColor = vec4( diffuse*vReg, opacity );');
};
let crowd=null,cheer=0;const refSeat=new THREE.Group();
function buildCrowd(gltf){
  let src=null;gltf.scene.traverse(o=>{if(o.isMesh&&o.geometry.attributes._posup)src=o});if(!src)return;
  const n=fans.length,col={iSkin:new Float32Array(n*3),iShirt:new Float32Array(n*3),iPants:new Float32Array(n*3),iHair:new Float32Array(n*3)};
  fans.forEach((f,i)=>{const pick=(a,k)=>a[(i*k+f.r*3)%a.length];f.u=0;f.dl=Math.random()*.45;
    lin(_c.set(pick(SKIN,5))).toArray(col.iSkin,i*3);lin(_c.set(pick(SHIRT,7))).toArray(col.iShirt,i*3);lin(_c.set(pick(PANTS,3))).toArray(col.iPants,i*3);
    lin(_c.set(i%9===0?pick(SKIN,5):pick(HAIR,11))).toArray(col.iHair,i*3)});
  const G=src.geometry.clone();if(G.attributes.color){G.setAttribute('region',G.attributes.color);G.deleteAttribute('color')}
  // em pé, o torcedor dá um passo à frente da cadeira (senão as pernas atravessam o assento)
  for(const k of['_posup','_poscr'])if(G.attributes[k]){const P=G.attributes[k];for(let i=0;i<P.count;i++)P.setZ(i,P.getZ(i)+.36)}
  // juiz: o mesmo modelo, sentado na cadeira alta (camisa preta, bermuda preta)
  {const R=G.clone(),one=c=>new THREE.InstancedBufferAttribute(new Float32Array(lin(_c.set(c)).toArray()),3);
   R.setAttribute('iSkin',one('#c68a5a'));R.setAttribute('iShirt',one('#151515'));R.setAttribute('iPants',one('#151515'));R.setAttribute('iHair',one('#1a120c'));
   R.setAttribute('iUp',new THREE.InstancedBufferAttribute(new Float32Array(1),1));R.setAttribute('iCr',new THREE.InstancedBufferAttribute(new Float32Array(1),1));
   const rm=new THREE.InstancedMesh(R,fanMat,1);rm.setMatrixAt(0,new THREE.Matrix4());rm.frustumCulled=false;
   rm.position.set(.12,0,0);rm.rotation.y=-Math.PI/2;refSeat.add(rm)}
  for(const k in col)G.setAttribute(k,new THREE.InstancedBufferAttribute(col[k],3));
  const up=new THREE.InstancedBufferAttribute(new Float32Array(n),1);up.setUsage(THREE.DynamicDrawUsage);G.setAttribute('iUp',up);
  const cr=new THREE.InstancedBufferAttribute(new Float32Array(n),1);cr.setUsage(THREE.DynamicDrawUsage);G.setAttribute('iCr',cr);
  const m=new THREE.InstancedMesh(G,fanMat,n);
  fans.forEach((f,i)=>{_m.compose(new THREE.Vector3(f.x,f.y,f.z),_q.setFromEuler(_e.set(0,f.yaw+(Math.random()-.5)*.25,0)),new THREE.Vector3(f.h,f.h,f.h));m.setMatrixAt(i,_m)});
  m.userData.base=Float32Array.from(m.instanceMatrix.array);m.frustumCulled=false;scene.add(m);
  crowd={m,up,cr};
}
fetch('assets/modelos/torcida.json').then(r=>r.json()).then(j=>{const b=atob(j.glb),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
  new THREE.GLTFLoader().parse(u.buffer,'',buildCrowd,()=>{})}).catch(()=>{});
let cheerT=0;
let crowdFr=0,crowdDt=0;
function crowdTick(dt,t){
  if(cheer>0)cheerT+=dt;else cheerT=0;cheer=Math.max(0,cheer-dt);if(!crowd)return;
  crowdDt+=dt;if((crowdFr++&1)&&dt>0)return;dt=crowdDt;crowdDt=0; // a torcida mexe a cada 2 quadros (ninguém percebe; poupa o processador)
  const A=crowd.m.instanceMatrix.array,base=crowd.m.userData.base,U=crowd.up.array,C=crowd.cr.array,k=Math.min(1,dt*3.2);
  for(let i=0;i<fans.length;i++){
    const f=fans[i],j=i*16+13;
    // alvo: no ponto quase todos levantam (cada um com seu atraso); durante o jogo, alguns agitam de vez em quando
    const tgt=cheer>0?(cheerT>f.dl&&Math.sin(f.ph*3)>-.6?1:0):(f.wild&&Math.sin(t*.7+f.ph)>.55?1:0);
    f.u+=(tgt-f.u)*k;const e=f.u*f.u*(3-2*f.u); // suaviza o começo e o fim do movimento
    U[i]=e;
    // pulo em ciclo: no ar estica o corpo; no chão dobra os joelhos (amortece e toma impulso)
    const s=Math.sin(t*f.sp*2.6+f.ph),air=Math.max(0,s),ground=Math.max(0,-s);
    const jumping=cheer>0?e:0;
    const hop=(cheer>0?air*air*.22:Math.max(0,Math.sin(t*f.sp+f.ph))*.012)*Math.max(e,.15);
    // ao levantar ou sentar, passa pela pose agachada no meio (como gente de verdade)
    const mid=Math.sin(Math.PI*e)*.75;
    C[i]=Math.min(1,Math.max(mid,jumping*Math.pow(ground,.7)*.85));
    A[j]=base[j]+hop;
  }
  crowd.m.instanceMatrix.needsUpdate=true;crowd.up.needsUpdate=true;crowd.cr.needsUpdate=true;
}
crowdTick(0,0);

// ===== cobertura curva com treliças, sobre o fundo e os cantos =====
{
  const roofPts=path.filter(p=>p.nz<-.25);
  const roofH=d=>HT+3.4+(DT-d)/(DT+2.6)*1.5; // sobe um pouco em direção à quadra
  const roof=new THREE.Mesh(ribbon(p=>[at(p,DT+.3,roofH(DT+.3)),at(p,-2.4,roofH(-2.4))],roofPts),new THREE.MeshLambertMaterial({color:0xf4f5f7,side:DS,transparent:true,opacity:.93}));
  scene.add(roof);
  scene.add(new THREE.Mesh(ribbon(p=>[at(p,-2.4,roofH(-2.4)-.35),at(p,-2.4,roofH(-2.4))],roofPts),mat(0x1d2a44)));
  const steel=M(0xb8c0c8),beam=(a,b,r=.07)=>{const d=new THREE.Vector3().subVectors(b,a),m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),6),steel);
    m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());scene.add(m)};
  for(let i=0;i<roofPts.length;i+=6){const p=roofPts[i];
    const back0=at(p,DT+.3,0),backT=at(p,DT+.3,roofH(DT+.3)),front=at(p,-2.4,roofH(-2.4)-.05),mid=at(p,DT*.45,roofH(DT*.45)-.05);
    beam(back0,backT,.16);beam(at(p,DT+.3,roofH(DT+.3)-.1),front,.08);beam(at(p,DT+.3,HT+1.2),mid,.06);beam(mid,at(p,DT*.15,roofH(DT*.15)-.05),.05)}
}
// refletores: base, mastro em dois segmentos, braço, moldura com 24 luminárias (carcaça, lente e aba), plataforma com guarda-corpo e brilho
{
  const TOW=[[-24,-29],[24,-29],[-24,15],[24,15]],steel=M(0x9aa3ad),dark=M(0x2b313b),COLS=6,LR=4,n=TOW.length*COLS*LR;
  const glowT=tex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,252,235,1)');gr.addColorStop(.25,'rgba(255,248,220,.5)');gr.addColorStop(1,'rgba(255,248,220,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)});
  const glowM=new THREE.SpriteMaterial({map:glowT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.5,fog:false});AMB.glow=glowM;AMB.glowS=[];
  const housing=new THREE.InstancedMesh((()=>{const g=new THREE.CylinderGeometry(.29,.36,.44,14);g.rotateX(Math.PI/2);return g})(),dark,n);
  const lens=new THREE.InstancedMesh(new THREE.CircleGeometry(.26,18),new THREE.MeshBasicMaterial({color:0xfffbe8}),n);
  const visor=new THREE.InstancedMesh(new THREE.BoxGeometry(.66,.04,.32),dark,n);
  const loc=new THREE.Matrix4();let k=0;
  for(const [x,z] of TOW){
    const H=27;
    const base=new THREE.Mesh(new THREE.CylinderGeometry(.95,1.15,.8,12),M(0xbdb7ad));base.position.set(x,.4,z);scene.add(base);
    const m1=new THREE.Mesh(new THREE.CylinderGeometry(.42,.62,H*.55,14),steel);m1.position.set(x,H*.275,z);scene.add(m1);
    const m2=new THREE.Mesh(new THREE.CylinderGeometry(.3,.42,H*.45,14),steel);m2.position.set(x,H*.775,z);scene.add(m2);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.46,.06,6,18),dark);ring.rotation.x=Math.PI/2;ring.position.set(x,H*.55,z);scene.add(ring);
    const head=new THREE.Group();head.position.set(x,H+1.6,z);head.lookAt(0,1,0);scene.add(head);head.updateMatrixWorld(true);
    const W=COLS*.78+.4,Hh=LR*.78+.3;
    for(const [fx,fy,fw,fh] of [[0,Hh/2,W,.12],[0,-Hh/2,W,.12],[-W/2,0,.12,Hh],[W/2,0,.12,Hh]]){const b=new THREE.Mesh(new THREE.BoxGeometry(fw,fh,.2),steel);b.position.set(fx,fy,-.1);head.add(b)}
    for(let c=1;c<COLS;c++){const b=new THREE.Mesh(new THREE.BoxGeometry(.06,Hh,.1),steel);b.position.set(-W/2+.2+c*.78,0,-.15);head.add(b)}
    const arm=new THREE.Mesh(new THREE.BoxGeometry(.32,.32,1.5),steel);arm.position.set(0,-.3,-.85);head.add(arm);
    const brace=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,2.2),steel);brace.position.set(0,-1.1,-.6);brace.rotation.x=.75;head.add(brace);
    const plat=new THREE.Mesh(new THREE.BoxGeometry(W+.4,.08,1.1),M(0x6b737e));plat.position.set(0,-Hh/2-.35,.15);head.add(plat);
    const rl=new THREE.Mesh(new THREE.BoxGeometry(W+.4,.05,.05),steel);rl.position.set(0,-Hh/2+.42,.68);head.add(rl);
    for(let c=-W/2-.15;c<=W/2+.2;c+=.85){const p=new THREE.Mesh(new THREE.BoxGeometry(.04,.78,.04),steel);p.position.set(c,-Hh/2+.03,.68);head.add(p)}
    for(let r=0;r<LR;r++)for(let c=0;c<COLS;c++){
      const lx=-W/2+.59+c*.78,ly=Hh/2-.54-r*.78;
      loc.makeTranslation(lx,ly,.2);housing.setMatrixAt(k,_m.multiplyMatrices(head.matrixWorld,loc));
      loc.makeTranslation(lx,ly,.425);lens.setMatrixAt(k,_m.multiplyMatrices(head.matrixWorld,loc));
      loc.makeTranslation(lx,ly+.34,.36);visor.setMatrixAt(k,_m.multiplyMatrices(head.matrixWorld,loc));
      const sp=new THREE.Sprite(glowM);sp.position.copy(new THREE.Vector3(lx,ly,.6).applyMatrix4(head.matrixWorld));sp.scale.set(1.5,1.5,1);scene.add(sp);AMB.glowS.push(sp);k++}
  }
  scene.add(housing,lens,visor);
  // halo grande de cada refletor (só à noite)
  const haloT=tex(128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,248,225,.9)');gr.addColorStop(.2,'rgba(255,240,200,.35)');gr.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)});
  AMB.halos=TOW.map(([x,z])=>{const h=new THREE.Sprite(new THREE.SpriteMaterial({map:haloT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));
    const d=new THREE.Vector3(-x,-27,-z).normalize();h.position.set(x,28.6,z).addScaledVector(d,1.2);h.scale.set(16,16,1);h.visible=false;scene.add(h);return h});
}
// agrupa: placas (AMB.placas) e o resto do estádio (AMB.est): arquibancada, cobertura, torres de luz
{const junta=(a,b)=>{const G=new THREE.Group(),L=scene.children.slice(a,b);for(const o of L){scene.remove(o);G.add(o)}scene.add(G);return G};
 const fim=scene.children.length;AMB.est=junta(_PL1,fim);AMB.placas=junta(_PL0,_PL1)}
// cadeira do árbitro, ao lado da rede: plataforma funda, escada na frente, e o juiz sentado com as pernas para fora
{
  const g=new THREE.Group();g.position.set(HW+1.35,0,0);scene.add(g);AMB.cadeira=g;const mt=M(0xe8e8e8),az=M(0x1d2a44);
  for(const [x,z] of [[-.22,-.32],[.2,-.32],[-.22,.32],[.2,.32]]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1.7,6),mt);l.position.set(x,.85,z);g.add(l)}
  const pl=new THREE.Mesh(new THREE.BoxGeometry(.46,.06,.8),az);pl.position.set(-.01,1.7,0);g.add(pl);
  const bk=new THREE.Mesh(new THREE.BoxGeometry(.6,.55,.05),az);bk.position.set(.16,2.02,0);bk.rotation.y=Math.PI/2;g.add(bk);
  for(let y=.3;y<1.6;y+=.33){const s=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.64,5),mt);s.rotation.x=Math.PI/2;s.position.set(-.22,y,0);g.add(s)}
  refSeat.position.set(-.06,1.73-.42+.14,0);g.add(refSeat);
  // sem apoio de pés na frente: ele encostava no poste da rede
}

// telão com o placar (centralizado em cima da arquibancada do fundo, de frente para a câmera)
const telC=document.createElement('canvas');telC.width=640;telC.height=320;const telT=new THREE.CanvasTexture(telC);
function telao(){
  const g=telC.getContext('2d');g.fillStyle='#0a1020';g.fillRect(0,0,640,320);g.textAlign='center';
  g.font='bold 40px Nunito, sans-serif';g.fillStyle='#ffd23f';const nm=nomesPlacar();g.fillText(nm[0].toUpperCase(),150,62,290);g.fillStyle='#ff9a85';g.fillText(nm[1].toUpperCase(),490,62,290);
  g.fillStyle='#fff';g.font='bold 130px Nunito, sans-serif';g.fillText(String(S.ps),150,190);g.fillText(String(S.cs),490,190);
  g.font='bold 64px Nunito, sans-serif';g.fillText('x',320,170);
  // linha de baixo: de quem é o saque, ou os toques da sua dupla
  g.fillStyle='#16213a';g.fillRect(0,236,640,84);
  if(S.state==='serve'){const sv=server();g.fillStyle='#fff';g.font='bold 38px Nunito, sans-serif';g.fillText(sv===P?'SEU SAQUE':sv===Q?'SAQUE DO PARCEIRO':advN()==='CPU'?'SAQUE DA CPU':'SAQUE DO ADVERSÁRIO',320,292)}
  else{const n=S.side==='p'?S.touches:0;g.fillStyle='#cfd8e8';g.font='bold 32px Nunito, sans-serif';g.fillText('TOQUES',250,290);
    for(let k=0;k<3;k++){g.beginPath();g.arc(360+k*42,279,13,0,7);g.fillStyle=k<n?'#ffd23f':'#3a4560';g.fill()}}
  telT.needsUpdate=true;
}
if(0){// telão no teto: tirado (com a câmera mais perto ele não aparecia); o placar agora fica flutuando no canto da tela
 const d=2,roofY=HT+3.4+(DT-d)/(DT+2.6)*1.5,bottom=roofY+.6;
 const g=new THREE.Group();g.position.set(0,bottom+1.6,-AZ-d);scene.add(g);
 const fr=new THREE.Mesh(new THREE.BoxGeometry(6.5,3.4,.4),M(0x1c2230));g.add(fr);
 const sc=new THREE.Mesh(new THREE.PlaneGeometry(6.2,3.1),new THREE.MeshBasicMaterial({map:telT}));sc.position.z=.21;g.add(sc);
 const st=M(0x8f98a3);
 for(const x of[-2.2,2.2]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.25,.9,.25),st);leg.position.set(x,-1.6-.4,-.1);g.add(leg);
   const br=new THREE.Mesh(new THREE.BoxGeometry(.12,1.1,.12),st);br.position.set(x,-1.6-.35,-.55);br.rotation.x=.7;g.add(br)}}


// linhas
const lineM=new THREE.MeshBasicMaterial({color:0xffffff});
const line=(x,z,w,d)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,0.02,d),lineM);m.position.set(x,0.012,z);scene.add(m)};
line(-HW,0,0.1,HL*2);line(HW,0,0.1,HL*2);line(0,-HL,HW*2+0.1,0.1);line(0,HL,HW*2+0.1,0.1);

// rede
const netT=tex(32,32,(g)=>{g.strokeStyle='#1d2630';g.lineWidth=3;g.strokeRect(0,0,32,32)});
netT.wrapS=netT.wrapT=THREE.RepeatWrapping;netT.repeat.set(80,8);
const net=new THREE.Mesh(new THREE.PlaneGeometry(2*HW+1.2,NET-NETB),new THREE.MeshBasicMaterial({map:netT,transparent:true,side:THREE.DoubleSide,alphaTest:.3}));
net.position.set(0,(NET+NETB)/2,0);scene.add(net);
const band=new THREE.Mesh(new THREE.BoxGeometry(2*HW+1.2,0.08,0.03),M(0xffffff));band.position.set(0,NET,0);scene.add(band);
for(const s of[-1,1]){
  const post=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,2.7,10),M(0x2b5a7a));post.position.set(s*(HW+.6),1.35,0);post.castShadow=true;scene.add(post);
  const ant=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.9,6),M(0xff5a36));ant.position.set(s*HW,NET+.45,0);scene.add(ant);
}

// personagem provisório
function person(shirt,shorts,skin,hair){
  const g=new THREE.Group(),sk=M(skin),parts={};
  const up=new THREE.Group();up.position.y=.95;g.add(up);
  const add=(par,geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;par.add(m);return m};
  add(up,new THREE.BoxGeometry(.5,.62,.28),M(shirt),0,.33,0);
  add(up,new THREE.SphereGeometry(.17,16,12),sk,0,.83,0);
  add(up,new THREE.SphereGeometry(.175,16,8,0,Math.PI*2,0,Math.PI/2.2),M(hair),0,.85,-.01);
  add(g,new THREE.BoxGeometry(.48,.25,.27),M(shorts),0,.93,0);
  const limb=(par,x,y,len,w,mat,top)=>{const p=new THREE.Group();p.position.set(x,y,0);par.add(p);add(p,new THREE.BoxGeometry(w,len,w),mat,0,-len/2,0);if(top)add(p,new THREE.BoxGeometry(w+.03,.24,w+.03),top,0,-.1,0);return p};
  parts.legL=limb(g,-.12,.88,.86,.15,sk,M(shorts));parts.legR=limb(g,.12,.88,.86,.15,sk,M(shorts));
  parts.armL=limb(up,-.32,.6,.6,.11,sk,M(shirt));parts.armR=limb(up,.32,.6,.6,.11,sk,M(shirt));
  parts.g=g;parts.up=up;scene.add(g);return parts;
}
// bola
// bola de futevôlei: gomos amarelos com triângulos pretos (um em cada face de um icosaedro)
