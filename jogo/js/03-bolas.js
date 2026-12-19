// Bolas: estilos (cores e desenhos) e a textura da bola
// (parte 3 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===== BOLAS: vários estilos (cores e desenhos), gerados aqui mesmo =====
// tipo 'tri' = triângulos (como a clássica), 'gomos' = gomos verticais alternados (bola de praia), 'faixas' = faixas horizontais
const BOLAS=[
  {id:'classica',nome:'Clássica',sub:'Amarela e preta',tipo:'tri',c:[[246,222,30],[24,24,24]]},
  {id:'rosa',nome:'Rosa',sub:'Rosa e preta',tipo:'tri',c:[[255,64,160],[20,20,20]]},
  {id:'brasil',nome:'Brasil',sub:'Amarela, verde e azul',tipo:'tri',c:[[255,214,0],[0,150,57]],c3:[0,39,118]},
  {id:'oceano',nome:'Oceano',sub:'Branca e azul-marinho',tipo:'tri',c:[[245,247,250],[16,42,96]]},
  {id:'neon',nome:'Neon',sub:'Verde-limão e roxa',tipo:'tri',c:[[198,255,61],[92,34,170]]},
  {id:'fogo',nome:'Fogo',sub:'Laranja com faixas pretas',tipo:'faixas',c:[[255,120,20],[20,20,20],[255,200,40]]},
];
function bolaTex(B){return tex(512,256,(g,w,h)=>{
  const pos=new THREE.IcosahedronGeometry(1,0).attributes.position,faces=[];
  for(let i=0;i<pos.count;i+=3){
    const v=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(pos,i+j).normalize());
    const f=v[0].clone().add(v[1]).add(v[2]).normalize();
    const n=[[0,1],[1,2],[2,0]].map(([a,b])=>{const e=v[a].clone().cross(v[b]).normalize();return e.dot(f)<0?e.negate():e});
    faces.push({f,n});
  }
  const img=g.createImageData(w,h),d=img.data,p=new THREE.Vector3();
  for(let r=0;r<h;r++)for(let c=0;c<w;c++){
    const th=(r+.5)/h*Math.PI,ph=(c+.5)/w*Math.PI*2;
    p.set(-Math.cos(ph)*Math.sin(th),Math.cos(th),Math.sin(ph)*Math.sin(th));
    let col,cost=false;
    if(B.tipo==='tri'){
      let best=null,bd=-2,bi=0;faces.forEach((F,i)=>{const t=F.f.dot(p);if(t>bd){bd=t;best=F;bi=i}});
      const m=Math.min(...best.n.map(e=>e.dot(p)));
      col=m>.17?(B.c3&&bi%3===0?B.c3:B.c[1]):B.c[0];   // triângulo ou gomo (a Brasil alterna verde e azul)
      cost=Math.abs(m-.17)<.007||m<.006;
    }else if(B.tipo==='gomos'){
      const n=8,a=(ph/(Math.PI*2))*n,k=Math.floor(a)%B.c.length;col=B.c[k];
      cost=Math.abs(a-Math.round(a))<.03;if(Math.abs(p.y)>.93)col=B.c[0];    // tampinhas brancas nos polos
    }else{
      const y=p.y,band=Math.abs(y)<.16?2:Math.abs(Math.abs(y)-.5)<.1?1:0;col=B.c[band];
      cost=Math.abs(Math.abs(y)-.16)<.012||Math.abs(Math.abs(Math.abs(y)-.5)-.1)<.012;
    }
    if(cost)col=col.map(x=>x*.78); // costuras
    const k=(r*w+c)*4;d[k]=col[0];d[k+1]=col[1];d[k+2]=col[2];d[k+3]=255;
  }
  g.putImageData(img,0,0);
})}
const BOLA_TEX={};const bolaTexDe=id=>{if(!BOLA_TEX[id]){const t=bolaTex(BOLAS.find(b=>b.id===id)||BOLAS[0]);t.encoding=THREE.sRGBEncoding;BOLA_TEX[id]=t}return BOLA_TEX[id]};
let bolaAtual='classica';try{const v=localStorage.getItem('futevolei.bola');if(BOLAS.some(b=>b.id===v))bolaAtual=v}catch(e){}
const ballT=bolaTexDe(bolaAtual);
const ballM=new THREE.Mesh(new THREE.SphereGeometry(R,24,16),new THREE.MeshLambertMaterial({map:ballT}));ballM.castShadow=true;scene.add(ballM);
const blob=new THREE.Mesh(new THREE.CircleGeometry(R*1.1,20),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.28}));blob.rotation.x=-Math.PI/2;blob.visible=false;scene.add(blob); // sombra falsa desligada: a bola já tem a sombra real do sol
const mark=new THREE.Mesh(new THREE.RingGeometry(.3,.42,32),new THREE.MeshBasicMaterial({color:0xff5a36,transparent:true,opacity:.9,toneMapped:false}));mark.rotation.x=-Math.PI/2;mark.position.y=.02;scene.add(mark); // marca de onde a bola cai: cor pura (sem o filtro de cinema), mais viva na areia
const ringM=(c,a,b)=>{const m=new THREE.Mesh(new THREE.RingGeometry(a,b,32),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.9}));m.rotation.x=-Math.PI/2;m.visible=false;scene.add(m);return m};
const setMk=ringM(0xffd23f,.2,.34),atkMk=ringM(0xff5a36,.25,.4);

// jogadores: você (P) + parceiro (Q) contra a dupla da CPU (C1, C2)
const mk=(team,mesh,hx)=>({team,m:mesh,hx,x:hx,z:team==='p'?6*F:-6*F,vx:0,vz:0,phase:0,act:0,anim:'',ex:0,ez:0,cd:0});
const P=mk('p',person(0xffd23f,0x1b4fd8,0xc68a5a,0x2a1a10),2.3*F);
const Q=mk('p',person(0xffd23f,0x1b4fd8,0xe0b088,0xd9a441),-2.3*F);
const C1=mk('c',person(0xff5a36,0xffffff,0x8d5a3b,0x111111),-2.3*F);
const C2=mk('c',person(0xff5a36,0xffffff,0xd8a074,0x6b3b1d),2.3*F);
P.m.g.rotation.y=Q.m.g.rotation.y=Math.PI;
const ALL=[P,Q,C1,C2],TEAM={p:[P,Q],c:[C1,C2]};
const mate=pl=>TEAM[pl.team][0]===pl?TEAM[pl.team][1]:TEAM[pl.team][0];
const other=t=>t==='p'?'c':'p';
// seta sobre a sua cabeça: triângulo chato apontando para baixo (como no FIFA), sem animação, sempre do mesmo tamanho na tela
const you=new THREE.Sprite(new THREE.SpriteMaterial({map:(()=>{const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d');
  q.fillStyle='#e8205a';q.beginPath();q.moveTo(6,10);q.lineTo(58,10);q.lineTo(32,54);q.closePath();q.fill();const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t})(),
  transparent:true,depthWrite:false,sizeAttenuation:false}));
you.material.userData.u=true;you.material.userData.linear=true;you.scale.set(.02,.02,1);you.renderOrder=20;you.position.y=2.3;P.m.g.add(you);

// estado
const S={ps:0,cs:0,sets:{p:0,c:0},state:'menu',server:'p',srv:{p:0,c:0},side:null,touches:0,lastPl:null,timer:0};
const B={x:0,y:R,z:0,vx:0,vy:0,vz:0,live:false};
const K={};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rnd=(a,b)=>a+Math.random()*(b-a);
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);

// som
let ac=null;
