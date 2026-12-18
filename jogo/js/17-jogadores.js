// Jogadores: criação, posições, fôlego e movimentos
// (parte 17 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===== jogadores 3D (modelo gerado + esqueleto e animações do Mixamo) =====
// trecho de cada animação (em quadros, 30 por segundo) usado em cada jogada
// pe = saque (chute do Mixamo); as outras são as jogadas feitas pose a pose
const CLIPS={pe:['serve',14,36],pingo:['pingo'],shark:['shark'],fundo:['fundo'],peito:['peito'],chapa:['chapa'],cabset:['cabset']};
// CONTACT (quadro do contato), JUMP/jumpAt (pulo), OFF (parte do corpo no contato), worldOff, setFor e RECUP ficam no núcleo (00-nucleo.js)
// depois do shark o jogador cai de costas na areia e leva ~1,2 s para levantar: nesse tempo não anda
const caido=p=>p.anim==='shark'&&(p.actT||0)>.5&&(p.actT||0)<1.25;
const ballAt=t=>bolaEm(B,t);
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
// seu toque: se a bola estiver no alcance no quadro do contato, vai; se você apertou em cima da hora, a animação acelera
// a bola estará, no quadro do contato, perto da parte do corpo que toca (pé, peito, cabeça)? (a correção final cobre o resto)
// DEFESA de pingo e shark (bola curta e rápida do adversário): dá para pegar um pouco mais longe da bola
const defesaLarga=pl=>S.side!==pl.team&&(S.lastMv==='pingo'||S.lastMv==='shark');
const naParte=(pl,an,bp,t)=>{const o=worldOff(pl,an),lg=defesaLarga(pl);return inBox(pl,bp,lg?1.5:1.2)&&Math.hypot(bp.x-pl.x-o.x,bp.z-pl.z-o.z)<(lg?.85:.55)&&Math.abs(bp.y-o.y-(an==='cabset'?.1:0)-jumpAt(an,t))<(lg?.65:.5)};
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
// a bola é guiada até a parte do corpo (pé, cabeça, peito) do jeito mais natural possível: durante o movimento todo,
// a velocidade vai sendo corrigida aos poucos numa trajetória com gravidade (uma curva leve, nada de "teletransporte");
// só no último instante (ou se o toque atrasar) ela vai reto até o corpo
function puxaBola(pl,sw,rem,dt){
  if(sw.v0==null)sw.v0=Math.hypot(B.vx,B.vy,B.vz);
  if(rem>.06){ // ainda há tempo: trajetória com gravidade até ONDE A PARTE DO CORPO VAI ESTAR no contato
    // (não onde ela está agora: no shark o pé começa lá embaixo e sobe; mirar nele agora puxava a bola para baixo)
    const o=worldOff(pl,sw.an),c=CONTACT[sw.an],cp={x:pl.x+o.x,y:o.y+jumpAt(sw.an,c.f/30),z:pl.z+o.z};
    const r=rem,vx=(cp.x-B.x)/r,vz=(cp.z-B.z)/r,vy=(cp.y-B.y)/r+G/2*r;
    const k=Math.min(1,dt*2.2/r); // correção espalhada pelo tempo que falta: quanto mais perto, mais firme
    let dx=(vx-B.vx)*k,dy=(vy-B.vy)*k,dz=(vz-B.vz)*k;const m=Math.hypot(dx,dy,dz),cap=(sw.v0*.9+4)*dt*6;
    if(m>cap){dx*=cap/m;dy*=cap/m;dz*=cap/m}
    B.vx+=dx;B.vy+=dy;B.vz+=dz;return}
  // reta final (ou esperando a bola encostar): sem gravidade, direto para o corpo, no máximo um pouco mais rápida do que vinha
  const cp=contactPoint(pl,sw.an),r=Math.max(dt,rem>dt?rem:cp.distanceTo(new THREE.Vector3(B.x,B.y,B.z))/Math.max(sw.v0||6,6));
  let vx=(cp.x-B.x)/r,vy=(cp.y-B.y)/r,vz=(cp.z-B.z)/r;
  const want=Math.hypot(vx,vy,vz),cap=sw.v0*1.35+1.5;
  if(want>cap){vx*=cap/want;vy*=cap/want;vz*=cap/want}
  B.vx=vx;B.vy=vy;B.vz=vz;B.hold=true;
}
// o corpo já está livre para outra jogada? (no meio de uma jogada, caído depois do shark ou terminando o pulo: ainda não)
const livre=pl=>!pl.swing&&!(RECUP[pl.anim]&&pl.rig&&(pl.actT||0)*(pl.animSpeed||1)<RECUP[pl.anim]);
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
