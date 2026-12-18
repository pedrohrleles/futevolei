// Jogadores: criação, posições, fôlego e movimentos
// (parte 17 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===== jogadores 3D (modelo gerado + esqueleto e animações do Mixamo) =====
// trecho de cada animação (em quadros, 30 por segundo) usado em cada jogada
// pe = saque (chute do Mixamo); as outras são as jogadas feitas pose a pose
const CLIPS={pe:['serve',14,36],pingo:['pingo'],shark:['shark'],fundo:['fundo'],peito:['peito'],chapa:['chapa'],cabset:['cabset']};
// CONTACT (quadro do contato), JUMP/jumpAt (pulo), OFF (parte do corpo no contato), worldOff, setFor e RECUP ficam no núcleo (00-nucleo.js)
// depois do shark o jogador cai de costas na areia e leva ~1,2 s para levantar: nesse tempo não anda
// saque do PRÓPRIO time ainda indo para o outro lado: ninguém da dupla pode tocar nele (antes dava para dar shark no saque do parceiro)
const saqueMeuTime=pl=>S.state==='play'&&S.lastMv==='saque'&&S.side===pl.team;
// tempo da jogada NO RELÓGIO DA ANIMAÇÃO (o que aparece na tela). Antes contava o tempo real: com a animação acelerada
// (apertou tarde), o boneco já estava de pé na tela mas continuava "caído" (parado) por ~1 s
const tempoAnim=p=>{const r=p.rig,a=r&&CLIPS[p.anim]&&r.acts[p.anim];if(a)return r.one===a&&a.enabled&&a.isScheduled()?a.time:99;return(p.actT||0)*(p.animSpeed||1)};
const caido=p=>p.anim==='shark'&&tempoAnim(p)>.5&&tempoAnim(p)<1.25;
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
  if(sw.passou)return;
  if(sw.v0==null)sw.v0=Math.hypot(B.vx,B.vy,B.vz);
  // a bola JÁ PASSOU do ponto do corpo (apertou tarde): não puxa de volta nem espera ela "voltar" — segue o rumo dela.
  // (antes ela parava, voltava até o corpo depois da animação e só então saía)
  if(rem<=.1){const c=contactPoint(pl,sw.an),dx=c.x-B.x,dy=c.y-B.y,dz=c.z-B.z;
    if(dx*B.vx+dy*B.vy+dz*B.vz<0&&Math.hypot(dx,dy,dz)>.2){sw.passou=true;B.hold=false;return}}
  if(rem>.06){ // ainda há tempo: trajetória com gravidade até ONDE A PARTE DO CORPO VAI ESTAR no contato
    // (não onde ela está agora: no shark o pé começa lá embaixo e sobe; mirar nele agora puxava a bola para baixo).
    // Se o corpo está indo até a bola (corpoAteBola), mira onde o corpo VAI chegar: aí a bola quase não muda de rumo
    const o=worldOff(pl,sw.an),c=CONTACT[sw.an],rx=sw.alvoX!=null?sw.alvoX:pl.x,rz=sw.alvoZ!=null?sw.alvoZ:pl.z,cp={x:rx+o.x,y:o.y+jumpAt(sw.an,c.f/30),z:rz+o.z};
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
// O JOGADOR VAI ATÉ A BOLA (e não a bola até ele): nos instantes antes do contato, o corpo dá o passo/ajuste que falta
// para a parte do corpo (pé, cabeça, peito) estar exatamente onde a bola vai passar, chegando junto com ela.
// A bola segue a trajetória dela; só o que o corpo não alcança (passo de no máximo ~9 m/s) a bola corrige, de leve.
function corpoAteBola(pl,sw,rem,dt){
  if(rem<=0)return;
  // onde a parte do corpo fica em relação ao pé: no começo, a medida da animação (worldOff); perto do contato, a posição
  // real do osso agora (a pose já está quase no quadro do contato) — assim o corpo acerta a bola de verdade
  const o=worldOff(pl,sw.an),w=clamp(1-rem/.35,0,1);
  if(w>0&&pl.rig){const c=contactPoint(pl,sw.an);o.x+=(c.x-pl.x-o.x)*w;o.z+=(c.z-pl.z-o.z)*w}
  const bp=ballAt(rem),tx=bp.x-o.x,tz=bp.z-o.z,dx=tx-pl.x,dz=tz-pl.z,d=Math.hypot(dx,dz);
  const alc=Math.min(d,9*rem); // até onde o corpo chega até o contato
  sw.alvoX=d>1e-3?pl.x+dx/d*alc:pl.x;sw.alvoZ=d>1e-3?pl.z+dz/d*alc:pl.z;sw.corpo=true;
  if(d<.005)return;
  const passo=Math.min(d*Math.min(1,dt/Math.max(rem,dt)),9*dt);
  pl.x+=dx/d*passo;pl.z+=dz/d*passo;pl.vx=dx/d*passo/dt*.3;pl.vz=dz/d*passo/dt*.3}
// a bola vai descer na altura da chapa perto do jogador (dá para alcançar com um passo)? então a chapa "de ataque"
// (procura até ~1 s à frente; o alcance cresce com o tempo, porque o corpo dá o passo até a bola)
// (o contato é quando a bola passa na altura do pé da chapa — antes pegava a bola ainda alta e o pé não alcançava)
function chapaDeAtaque(pl){const s=sideOf(pl),o=worldOff(pl,'chapa');
  // começa quase na hora (bola já baixa, colada no pé: chapa rapidinha) e aceita do chão até um pouco acima do joelho
  // o contato é quando a bola passa NA ALTURA DO PÉ e perto dele (a bola bate no pé de verdade, como na chapa de levantar)
  for(let t=.08;t<=1;t+=.02){const bp=ballAt(t);if(bp.z*s<.2||bp.y<R+.05)break;
    if(Math.abs(bp.y-o.y)<.22&&Math.hypot(bp.x-o.x-pl.x,bp.z-o.z-pl.z)<.45+8*t)return{mv:'chapa',an:'chapa',tc:t,speed:clamp(CONTACT.chapa.tc/t,.5,3.2),lob:true}}
  return null}
// o corpo já está livre para outra jogada? (no meio de uma jogada, caído depois do shark ou terminando o pulo: ainda não)
const livre=pl=>!pl.swing&&!(RECUP[pl.anim]&&pl.rig&&tempoAnim(pl)<RECUP[pl.anim]);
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
