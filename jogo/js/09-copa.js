// Copa do Mundo: chave, uniformes das seleções e simulação
// (parte 9 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===== COPA DO MUNDO: quartas, semi e final; você joga as partidas da sua seleção, as outras são simuladas =====
const TOR_={on:false,meu:0,adv:0,fase:0,jogos:null};
const FASES=['Quartas de final','Semifinal','Final'];
const parecido=(a,b)=>{const A=new THREE.Color(a),Bc=new THREE.Color(b);return Math.abs(A.r-Bc.r)+Math.abs(A.g-Bc.g)+Math.abs(A.b-Bc.b)<.55};
function uniformes(){
  const me=SELECOES[TOR_.meu],ad=SELECOES[TOR_.adv];
  const [c2,b2]=parecido(me.cam,ad.cam)?ad.alt:[ad.cam,ad.ber]; // camisas parecidas: o adversário usa o uniforme reserva
  const L=(base,cam,ber,esc)=>({...base,camisa:cam,bermuda:ber,esc});
  applyLook(P,L(myLook,me.cam,me.ber,TOR_.meu));applyLook(Q,L(LOOK.Q,me.cam,me.ber,TOR_.meu));
  applyLook(C1,L(LOOK.C1,c2,b2,TOR_.adv));applyLook(C2,L(LOOK.C2,c2,b2,TOR_.adv));
  $('nps').textContent=me.id.toUpperCase();$('ncs').textContent=ad.id.toUpperCase();
}
function uniformesNormais(){
  applyLook(P,lookMeu());applyLook(Q,lookParc());applyLook(C1,LOOK.C1);applyLook(C2,LOOK.C2);$('nps').textContent=usaClube()?CLUBES[CAR.clube].sig:'Você';$('ncs').textContent='CPU';hud();
}
function torneioNovo(meu){
  // chave fixa das quartas (como num sorteio), com a sua seleção no lugar dela
  const ordem=[0,7,1,5,2,6,3,4];
  TOR_.meu=meu;TOR_.fase=0;TOR_.on=false;
  TOR_.jogos=[[0,1,2,3].map(k=>({a:ordem[k*2],b:ordem[k*2+1],pa:null,pb:null})),[],[]];
  torneioChave();
}
const venc=j=>j.pa==null?null:(j.pa>j.pb?j.a:j.b);
function simula(j){const w=Math.random()<.5;const pv=12,pp=Math.floor(Math.random()*11);j.pa=w?pv:pp;j.pb=w?pp:pv}
function meuJogo(){return TOR_.jogos[TOR_.fase].find(j=>j.a===TOR_.meu||j.b===TOR_.meu)}
function proximaFase(){
  const f=TOR_.fase,js=TOR_.jogos[f];if(f>=2)return;
  const ws=js.map(venc);TOR_.jogos[f+1]=[];for(let i=0;i<ws.length;i+=2)TOR_.jogos[f+1].push({a:ws[i],b:ws[i+1],pa:null,pb:null});TOR_.fase=f+1;
}
function linhaTime(t,p,j){
  const v=venc(j),sel=SELECOES[t];
  return `<div class="tm${t===TOR_.meu?' voce':''}${v!=null&&v!==t?' perdeu':''}"><img src="${ESCIMG[t]}" alt="">${sel.nome}<b>${p??''}</b></div>`;
}
let ESCIMG=[];
let selCopa=0;
let VITR_LOOK=null;
function provaUniforme(i){const t=SELECOES[i];VITR_LOOK={...myLook,camisa:t.cam,bermuda:t.ber,esc:i};applyLook(P,VITR_LOOK)}
function torneioEscolha(){
  $('torneio').classList.remove('car');
  ESCIMG=SELECOES.map((_,i)=>escImgC(i));
  // o seu boneco aparece de frente ao lado da lista, vestindo o uniforme da seleção escolhida (arraste para girar)
  S.state='copa';P.x=0;P.z=6*F;P.vx=P.vz=0;editSpin=0;pertoHi();wrap.classList.add('editing');$('torneio').classList.add('lado');
  $('tt').textContent='Copa do Mundo';$('ts').textContent='Escolha a sua seleção. Arraste o jogador para girar.';
  $('tcorpo').innerHTML='<div class="tgrid">'+SELECOES.map((t,i)=>`<button class="tsel${i===selCopa?' on':''}" data-i="${i}"><img src="${ESCIMG[i]}" alt="">${t.nome}</button>`).join('')+'</div>';
  $('tbtns').innerHTML='<button class="pri" data-t="conf">Confirmar seleção</button><button class="sec" data-t="menu">Voltar</button>';
  provaUniforme(selCopa);
  $('menu').classList.add('off');$('torneio').classList.remove('off');
}
function saiVitrine(){CR.escolha=false;VITR_LOOK=null;if(S.state==='copa'){S.state='menu';wrap.classList.remove('editing');applyLook(P,myLook);longeLo()}$('torneio').classList.remove('lado')}
function torneioChave(msg){
  $('torneio').classList.remove('car');
  const J=TOR_.jogos,mj=meuJogo(),fim=TOR_.fase===2&&J[2][0].pa!=null,elim=mj&&mj.pa!=null&&venc(mj)!==TOR_.meu;
  $('tt').textContent=fim&&venc(J[2][0])===TOR_.meu?'Campeão do mundo!':elim?'Eliminado':FASES[TOR_.fase];
  $('ts').textContent=msg||(elim?'Sua seleção caiu. Tente de novo!':fim?'':'Seu próximo jogo: '+SELECOES[TOR_.meu].nome+' x '+SELECOES[mj.a===TOR_.meu?mj.b:mj.a].nome);
  const col=(f)=>`<div class="col"><h4>${FASES[f]}</h4>`+(J[f].length?J[f]:Array(4>>f).fill(null)).map(j=>j?`<div class="jogo${j.a===TOR_.meu||j.b===TOR_.meu?' meu':''}">${linhaTime(j.a,j.pa,j)}${linhaTime(j.b,j.pb,j)}</div>`:'<div class="jogo"><div class="tm">—</div><div class="tm">—</div></div>').join('')+'</div>';
  const camp=fim?venc(J[2][0]):null;
  $('tcorpo').innerHTML='<div class="chave">'+col(0)+col(1)+col(2)+`<div class="col camp"><h4>Campeão</h4>${camp!=null?`<img src="${ESCIMG[camp]}" alt=""><div>${SELECOES[camp].nome}</div>`:'<div>🏆</div>'}</div></div>`;
  $('tbtns').innerHTML=(fim||elim)?'<button class="pri" data-t="novo">Novo torneio</button><button class="sec" data-t="menu">Menu</button>'
    :'<button class="pri" data-t="jogar">Jogar partida</button><button class="sec" data-t="menu">Menu</button>';
  $('menu').classList.add('off');$('torneio').classList.remove('off');
}
function torneioJogar(){
  const mj=meuJogo();TOR_.adv=mj.a===TOR_.meu?mj.b:mj.a;TOR_.on=true;uniformes();
  $('torneio').classList.add('off');start();
}
function torneioFim(){
  const mj=meuJogo(),souA=mj.a===TOR_.meu;mj.pa=souA?S.ps:S.cs;mj.pb=souA?S.cs:S.ps;
  for(const j of TOR_.jogos[TOR_.fase])if(j.pa==null)simula(j);
  const ganhei=venc(mj)===TOR_.meu;TOR_.on=false;uniformesNormais();
  const campeao=ganhei&&TOR_.fase===2;
  TOR_.ultima=recompensa(S.ps,S.cs,campeao?{nome:'Campeão da Copa',xp:150,moedas:150}:null,'copa',SELECOES[TOR_.adv]&&SELECOES[TOR_.adv].nome);
  if(ganhei&&TOR_.fase<2){proximaFase();torneioChave('Vitória! '+SELECOES[TOR_.meu].nome+' avança para a '+FASES[TOR_.fase].toLowerCase()+'.')}
  else torneioChave();
  const r=TOR_.ultima;if(r)$('ts').textContent+=`  ·  +${r.xp} XP  ·  +${r.moedas} moedas`;
  $('torneio').classList.add('off');const ad=mj.a===TOR_.meu?mj.b:mj.a;
  telaFim({tipo:'Copa do Mundo',tit:campeao?'Campeão do mundo!':ganhei?'Vitória!':'Eliminado',ok:ganhei,
    plc:{a:SELECOES[TOR_.meu].nome,b:SELECOES[ad].nome,pa:S.ps,pb:S.cs,ia:escImgC(TOR_.meu),ib:escImgC(ad)},r,btns:[['Continuar',()=>$('torneio').classList.remove('off'),true]]});
}
$('tor').addEventListener('click',()=>{if(TOR_.jogos&&!(TOR_.fase===2&&TOR_.jogos[2][0].pa!=null)&&!(meuJogo().pa!=null))torneioChave();else torneioEscolha()});
$('torneio').addEventListener('mouseover',e=>{const b=e.target.closest('.tsel');if(b&&S.state==='copa')b.dataset.c!=null?provaClube(+b.dataset.c):provaUniforme(+b.dataset.i)});
$('torneio').addEventListener('mouseleave',()=>{if(S.state==='copa')CR.escolha?provaClube(selClube):provaUniforme(selCopa)});
$('torneio').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.i!=null){selCopa=+b.dataset.i;document.querySelectorAll('.tsel').forEach(x=>x.classList.toggle('on',+x.dataset.i===selCopa));return provaUniforme(selCopa)}
  const t=b.dataset.t;
  if(t==='conf'){saiVitrine();return torneioNovo(selCopa)}
  if(t==='menu'){saiVitrine();$('torneio').classList.add('off');noLobby()}
  else if(t==='jogar')torneioJogar();else if(t==='novo')torneioEscolha()});
