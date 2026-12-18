// NÚCLEO DA PARTIDA: medidas, jogadas e física da bola, sem nada de tela, 3D ou som.
// É o mesmo arquivo no navegador e no servidor do online (Node): o servidor usa estas regras para ser o "juiz" da partida.
// Regra deste arquivo: só números e contas. Nada de document, THREE, sons ou variáveis do jogo (B, S, P...):
// tudo o que ele precisa chega por parâmetro.
// (parte 0 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===== medidas =====
const F=1.2, HW=4.5*F, HL=9*F, // quadra 20% maior que a oficial (18x9)
      NET=2.2, NETB=1.2, R=0.15 /* bola um pouco maior que a real (22 cm) para ficar visível de longe */, G=13.5, WIN=5; // partida até 5 pontos

// ===== jogadas =====
// lo/hi = faixa de altura da bola em que o toque sai bem feito
const MOVES={
  peito:{k:'set',lo:.8,hi:1.75,n:'Peito',a:'peito',up:1.8,s:110},
  cabeca:{k:'set',lo:1.45,hi:2.8,n:'Cabeça',a:'cabset',up:2.6,s:190},
  chapa:{k:'set',lo:0,hi:1.05,n:'Chapa',a:'chapa',up:2.6,s:150},
  shark:{k:'atk',lo:1.25,hi:2.8,n:'Shark attack',a:'shark',s:130},
  pingo:{k:'atk',lo:1.45,hi:2.8,n:'Pingo',a:'pingo',s:210},
  fundo:{k:'atk',lo:1.3,hi:2.8,n:'Ataque de fundo',a:'fundo',s:170}
};
const fits=(m,y)=>y>=m.lo&&y<=m.hi;
const PINGO=.2; // até 20% da barra (um toquinho) = pingo
const headMv=pow=>pow<PINGO?'pingo':'fundo';
const setFor=y=>y<.9?'chapa':y<1.6?'peito':'cabeca'; // levantada certa para a altura da bola
// quadro do contato (30 por segundo), velocidade da animação e parte do corpo que toca a bola
const CONTACT={pe:{f:8.5,ts:1.2,part:'rfoot'},pingo:{f:10,part:'head'},shark:{f:12,part:'rfoot'},fundo:{f:10,part:'head'},
  peito:{f:8,part:'chest'},chapa:{f:7,part:'rfoot'},cabset:{f:7,part:'head'}};
// (ataque de fundo: o toque é no quadro em que a cabeça está mais à frente, batendo na bola — estava no quadro 13,
// quando a cabeça já tinha voltado ~37 cm para trás, e a bola era puxada até ela. A levantada de cabeça fica no 7:
// no 8 a CPU passava a tentar receber saque curto de cabeça e a bola passava)
for(const c of Object.values(CONTACT)){c.ts=c.ts||1;c.tc=c.f/30/c.ts}
// pulo de cada jogada: altura (m), quando começa e quanto dura (s, no tempo da animação)
const JUMP={pingo:[.45,.17,.55],shark:[.8,.1,.55],fundo:[.6,.06,.55],cabset:[.1,.15,.3]};
const jumpAt=(an,t)=>{const J=JUMP[an];if(!J)return 0;const u=(t-J[1])/J[2];return u>0&&u<1?J[0]*Math.sin(Math.PI*u):0};
// tempo (no relógio da animação) até o corpo ficar livre para outra jogada (o shark inclui cair e levantar)
const RECUP={shark:1.3,fundo:.75,pingo:.7,cabset:.5,peito:.5,chapa:.45,pe:.45};
// onde fica a parte do corpo no contato, em relação ao pé do jogador (olhando para +z).
// OFF é o padrão; OFF_PERS tem o valor medido em cada personagem (o navegador mede de novo ao carregar o 3D;
// o servidor, que não tem 3D, usa estes números)
const OFF={pe:{x:-.47,y:.14,z:.62},pingo:{x:0,y:1.62,z:.08},shark:{x:-.1,y:1.75,z:.3},fundo:{x:0,y:1.6,z:.22},
  peito:{x:0,y:1.25,z:.2},chapa:{x:-.05,y:.5,z:.25},cabset:{x:0,y:1.72,z:.12}};
const OFF_PERS=[
  {pe:{x:-.433,y:.182,z:.771},pingo:{x:0,y:1.822,z:.098},shark:{x:-.131,y:1.428,z:.394},fundo:{x:0,y:1.924,z:.435},peito:{x:0,y:1.08,z:.057},chapa:{x:-.054,y:.435,z:.346},cabset:{x:0,y:1.974,z:.044}},
  {pe:{x:-.444,y:.166,z:.739},pingo:{x:0,y:1.812,z:.085},shark:{x:-.153,y:1.365,z:.378},fundo:{x:0,y:1.91,z:.44},peito:{x:0,y:1.04,z:.061},chapa:{x:-.078,y:.418,z:.33},cabset:{x:0,y:1.95,z:.03}},
  {pe:{x:-.461,y:.111,z:.589},pingo:{x:0,y:1.785,z:.089},shark:{x:-.16,y:1.483,z:.277},fundo:{x:0,y:1.888,z:.436},peito:{x:0,y:1.063,z:.045},chapa:{x:-.052,y:.459,z:.342},cabset:{x:0,y:1.94,z:.031}}
];
// lado do campo de cada dupla: 'p' joga no z positivo, 'c' no negativo
const sideOf=pl=>pl.team==='p'?1:-1;
// parte do corpo no contato, no mundo, para um jogador {team,x,z,off}
const worldOff=(pl,an)=>{const o=(pl.off||OFF)[an]||OFF[an],k=pl.team==='p'?-1:1;return{x:o.x*k,y:o.y,z:o.z*k}};

// ===== trajetórias =====
// até um ponto no chão com altura máxima "apex" (sobe a altura se precisar passar a rede)
function shoot(fx,fy,fz,tx,tz,apex){
  apex=Math.max(apex,fy+.4);let v;
  for(let i=0;i<15;i++){
    const vy=Math.sqrt(2*G*(apex-fy)),T=vy/G+Math.sqrt(2*(apex-R)/G);
    v={vx:(tx-fx)/T,vy,vz:(tz-fz)/T};
    if((fz>0)!==(tz>0)){const tc=-fz/v.vz,yc=fy+vy*tc-G/2*tc*tc;if(yc<NET+.4){apex+=.3;continue}}
    break;
  }
  return v;
}
// ataque por tempo de voo: a bola pode sair para baixo (chute de cima), só fica mais lenta se precisar passar a rede
function shootT(fx,fy,fz,tx,tz,T){
  let v;
  for(let i=0;i<30;i++,T+=.05){
    v={vx:(tx-fx)/T,vy:(R-fy)/T+G*T/2,vz:(tz-fz)/T};
    if((fz>0)!==(tz>0)){const tc=-fz/v.vz,yc=fy+v.vy*tc-G/2*tc*tc;if(yc<NET+.3)continue}
    break;
  }
  return v;
}
// onde a bola b vai estar daqui a t segundos (sem quicar)
const bolaEm=(b,t)=>({x:b.x+b.vx*t,y:b.y+b.vy*t-G/2*t*t,z:b.z+b.vz*t});
// quando e onde a bola b desce até a altura yt (null se não chega)
function previsao(b,yt){
  const d=b.vy*b.vy+2*G*(b.y-yt);if(d<0)return null;
  const t=(b.vy+Math.sqrt(d))/G;return{x:b.x+b.vx*t,z:b.z+b.vz*t,t};
}

// ===== física da bola =====
// um passinho de h segundos: gravidade (menos quando b.hold: reta final até o corpo), movimento e rede.
// Devolve true se bateu na rede (para o som).
function bolaPasso(b,h){
  if(!b.hold)b.vy-=G*h;const pz=b.z;
  b.x+=b.vx*h;b.y+=b.vy*h;b.z+=b.vz*h;
  if((pz>0)!==(b.z>0)&&Math.abs(b.x)<HW+.6&&b.y<NET+R){b.z=pz>0?R:-R;b.vz*=-.25;b.vx*=.5;return true}
  return false;
}
const bolaLonge=b=>Math.abs(b.x)>HW+7||Math.abs(b.z)>HL+7||b.y>30;        // foi parar na arquibancada
const noCampo=b=>Math.abs(b.x)<=HW+.05&&Math.abs(b.z)<=HL+.05;            // quicou dentro da quadra
const quica=b=>{b.y=R;b.vy=Math.abs(b.vy)*.3;b.vx*=.6;b.vz*=.6;if(b.vy<.5)b.vy=0};

// no servidor (Node), o mesmo arquivo vira um módulo
if(typeof module!=='undefined'&&module.exports)module.exports={F,HW,HL,NET,NETB,R,G,WIN,MOVES,fits,PINGO,headMv,setFor,CONTACT,JUMP,jumpAt,RECUP,
  OFF,OFF_PERS,sideOf,worldOff,shoot,shootT,bolaEm,previsao,bolaPasso,bolaLonge,noCampo,quica};
