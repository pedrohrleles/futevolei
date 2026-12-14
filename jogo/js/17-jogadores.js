// Jogadores: criação, posições, fôlego e movimentos
// (parte 17 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===== jogadores 3D (modelo gerado + esqueleto e animações do Mixamo) =====
// trecho de cada animação (em quadros, 30 por segundo) usado em cada jogada
// pe = saque (chute do Mixamo); as outras são as jogadas feitas pose a pose
const CLIPS={pe:['serve',14,36],pingo:['pingo'],shark:['shark'],fundo:['fundo'],peito:['peito'],chapa:['chapa'],cabset:['cabset']};
// quadro do contato (30 por segundo), velocidade da animação e parte do corpo que toca a bola
const CONTACT={pe:{f:8.5,ts:1.2,part:'rfoot'},pingo:{f:10,part:'head'},shark:{f:12,part:'rfoot'},fundo:{f:13,part:'head'},
  peito:{f:8,part:'chest'},chapa:{f:7,part:'rfoot'},cabset:{f:7,part:'head'}};
for(const c of Object.values(CONTACT)){c.ts=c.ts||1;c.tc=c.f/30/c.ts}
// pulo de cada jogada: altura (m), quando começa e quanto dura (s)
const JUMP={pingo:[.45,.17,.55],shark:[.8,.1,.55],fundo:[.6,.18,.55],cabset:[.1,.15,.3]};
// depois do shark o jogador cai de costas na areia e leva ~1,2 s para levantar: nesse tempo não anda
const caido=p=>p.anim==='shark'&&(p.actT||0)>.5&&(p.actT||0)<1.25;
const jumpAt=(an,t)=>{const J=JUMP[an];if(!J)return 0;const u=(t-J[1])/J[2];return u>0&&u<1?J[0]*Math.sin(Math.PI*u):0};
// onde fica a parte do corpo no contato, em relação ao pé do jogador (olhando para +z); o modelo 3D recalcula ao carregar
const OFF={pe:{x:-.47,y:.14,z:.62},pingo:{x:0,y:1.62,z:.08},shark:{x:-.1,y:1.75,z:.3},fundo:{x:0,y:1.6,z:.22},
  peito:{x:0,y:1.25,z:.2},chapa:{x:-.05,y:.5,z:.25},cabset:{x:0,y:1.72,z:.12}};
const worldOff=(pl,an)=>{const o=(pl.off||OFF)[an]||OFF[an],k=pl.team==='p'?-1:1;return{x:o.x*k,y:o.y,z:o.z*k}};
const ballAt=t=>({x:B.x+B.vx*t,y:B.y+B.vy*t-G/2*t*t,z:B.z+B.vz*t});
// escolhe, entre as jogadas possíveis, a que faz a parte do corpo encontrar a bola no quadro do contato
function plan(pl,cands){
  const s=sideOf(pl),help=pl===P?[.55,6]:[.35,3.2];let best=null;
  for(const mv of cands){
    const an=MOVES[mv].a,c=CONTACT[an],bp=ballAt(c.tc);
    if(bp.y<R||bp.z*s<-.1||!netOk(pl,bp))continue;
    const o=worldOff(pl,an),dy=Math.abs(bp.y-(o.y+jumpAt(an,c.tc))),nx=bp.x-o.x,nz=bp.z-o.z,need=Math.hypot(nx-pl.x,nz-pl.z);
    if(dy>.6||need>help[0]+help[1]*c.tc)continue;
    const sc=dy+need*.3;if(!best||sc<best.sc)best={mv,an,sc};
  }
  return best;
}
// área de alcance em volta do jogador (o "box" da bola)
// bola que vem do adversário: até 4,5 m da rede, só depois de descer abaixo de 1,7 m (nada de "bloqueio" nem
// contra-ataque no alto colado na rede); mais longe, em qualquer altura. Toques dentro da própria dupla são livres.
const netOk=(pl,b)=>{if(S.side===pl.team)return true;const d=b.z*sideOf(pl);return d>4.5||(d>1.5&&b.y<1.7)};
const inBox=(pl,b,r=1.2)=>Math.hypot(b.x-pl.x,b.z-pl.z)<r*alcMul(pl)&&b.y>.05&&b.y<3.4&&b.z*sideOf(pl)>-.25&&netOk(pl,b);
const setFor=y=>y<.9?'chapa':y<1.6?'peito':'cabeca';
// seu toque: se a bola estiver no alcance no quadro do contato, vai; se você apertou em cima da hora, a animação acelera
// a bola estará, no quadro do contato, perto da parte do corpo que toca (pé, peito, cabeça)? (a correção final cobre o resto)
const naParte=(pl,an,bp,t)=>{const o=worldOff(pl,an);return inBox(pl,bp)&&Math.hypot(bp.x-pl.x-o.x,bp.z-pl.z-o.z)<.55&&Math.abs(bp.y-o.y-(an==='cabset'?.1:0)-jumpAt(an,t))<.5};
function planBox(pl,a,pow){
  const cands=a==='set'?SETS:a==='cab'?[headMv(pow)]:['shark'];
  for(const mv of cands){const an=MOVES[mv].a,tc=CONTACT[an].tc,bp=ballAt(tc);
    if(naParte(pl,an,bp,tc)&&(a!=='set'||setFor(bp.y)===mv))return{mv,an,tc,speed:1}}
  const mv0=a==='set'?setFor(B.y):cands[0],an0=MOVES[mv0].a,tc0=CONTACT[an0].tc;
  for(let t=tc0-.03;t>=.04;t-=.03){const bp=ballAt(t),mv=a==='set'?setFor(bp.y):mv0,an=MOVES[mv].a;if(naParte(pl,an,bp,t))return{mv,an,tc:t,speed:CONTACT[an].tc/t}}
  return null;
}
// ===== fôlego (stamina): cada jogada gasta, correr gasta, ficar parado recupera um pouco; volta cheio a cada ponto =====
const CUSTO={shark:.3,fundo:.14,pingo:.08,peito:.05,chapa:.05,cabeca:.05,saque:.05};
const folego=pl=>.55+.45*(pl.st==null?1:pl.st); // com o fôlego no zero, corre a 55% da velocidade
function gasta(pl,c){pl.st=Math.max(0,(pl.st==null?1:pl.st)-c*folMul(pl))}
// no fim do movimento, a bola é puxada até a parte do corpo (pé, cabeça, peito) no quadro do contato, sem frear
function puxaBola(pl,sw,rem,dt){
  const cp=contactPoint(pl,sw.an),r=rem>dt?rem:Math.max(dt,cp.distanceTo(new THREE.Vector3(B.x,B.y,B.z))/Math.max(sw.v0||6,6));
  let vx=(cp.x-B.x)/r,vy=(cp.y-B.y)/r,vz=(cp.z-B.z)/r;
  if(sw.v0==null)sw.v0=Math.hypot(B.vx,B.vy,B.vz);
  const want=Math.hypot(vx,vy,vz),cap=rem>0?sw.v0*1.35+1.5:99; // no máximo um pouco mais rápida do que já vinha: sem tranco
  if(want>cap){vx*=cap/want;vy*=cap/want;vz*=cap/want}
  B.vx=vx;B.vy=vy;B.vz=vz;B.hold=true;
}
function startSwing(pl,sw){
  if(!sw.whiff)gasta(pl,sw.serve?CUSTO.saque:CUSTO[sw.mv]||.04);
  pl.animHold=false;pl.swing={...sw,t:0,tc:sw.tc||CONTACT[sw.an].tc};pl.animSpeed=sw.speed||1;pl.anim=sw.an;pl.act=.35;pl.actN=(pl.actN||0)+1;
  if(ONL.on&&ONL.meu(pl))ONL.manda({t:'golpe',s:slotDe(pl),mv:sw.mv,an:sw.an,tc:+pl.swing.tc.toFixed(3),sp:sw.speed||1,w:sw.whiff||sw.serve?1:0}); // online: o amigo vê o movimento começar junto
}
// posição real da parte do corpo agora (no modelo 3D, pelos ossos)
const _v=new THREE.Vector3();
function boneLocal(root,n){const b=root.userData.bones[n.toLowerCase()];b.getWorldPosition(_v);return root.worldToLocal(_v.clone())}
function partLocal(root,part){
  if(part==='head')return boneLocal(root,'Head').lerp(boneLocal(root,'HeadTop_End'),.5).add(new THREE.Vector3(0,.22,.13)); // centro da bola encostada no alto da testa
  if(part==='chest')return boneLocal(root,'Spine2').add(new THREE.Vector3(0,0,.16));
  const f=sd=>boneLocal(root,sd+'Foot').lerp(boneLocal(root,sd+'ToeBase'),.5);
  if(part==='rfoot')return f('Right');
  const r=f('Right'),l=f('Left');return r.z>l.z?r:l;
}
function contactPoint(pl,an){
  if(pl.rig){const r=pl.rig.root;r.updateMatrixWorld(true);
    if(CONTACT[an].part==='head'){ // cabeça: a bola encosta na superfície da cabeça, do lado de onde vem (nunca "dentro" dela)
      const hc=r.localToWorld(boneLocal(r,'Head').lerp(boneLocal(r,'HeadTop_End'),.5)),d=new THREE.Vector3(B.x,B.y,B.z).sub(hc);
      const L=d.length()||1;d.y=Math.max(d.y,.45*L);if(an!=='cabset')d.y=Math.max(d.y,.2*L);
      return hc.add(d.normalize().multiplyScalar(.11+R));
    }
    return r.localToWorld(partLocal(r,CONTACT[an].part))}
  const o=worldOff(pl,an);return new THREE.Vector3(pl.x+o.x,o.y+jumpAt(an,pl.swing?pl.swing.t:0),pl.z+o.z);
}
function boneMap(root){root.userData.bones={};root.traverse(o=>{if(o.isBone)root.userData.bones[o.name.replace(/[^a-z0-9_]/gi,'').replace(/^mixamorig/i,'').toLowerCase()]=o})}
