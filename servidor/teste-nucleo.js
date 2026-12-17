// Teste do núcleo da partida rodando FORA do navegador (como vai rodar no servidor de SP).
// Uso: node servidor/teste-nucleo.js
let N;try{N=require('./nucleo.js')}catch(e){N=require('../jogo/js/00-nucleo.js')}
let ok=0,falhas=0;
const confere=(nome,cond,info='')=>{if(cond){ok++;console.log('  ok  ',nome)}else{falhas++;console.log('  FALHOU',nome,info)}};
// simula a bola com o mesmo passo do jogo (3 passinhos por quadro de 1/60 s) até quicar
function voa(b){let t=0,rede=false;while(b.y>N.R&&t<10){for(let i=0;i<3;i++)rede=N.bolaPasso(b,1/180)||rede;t+=1/60}return{b,t,rede}}

console.log('Núcleo da partida — teste sem navegador');
confere('medidas carregadas',Math.abs(N.HW-5.4)<1e-9&&Math.abs(N.HL-10.8)<1e-9&&N.NET===2.2);
confere('3 personagens com o ponto de contato medido',N.OFF_PERS.length===3&&N.OFF_PERS.every(o=>o&&o.shark&&o.peito));

// 1) levantada/ataque com altura máxima: cai onde mirou (no seu campo e passando a rede)
for(const [fx,fz,tx,tz,ap] of [[0,5,1,2,4],[1,3,-2,-6,3.5],[-2,8,3,-9,5]]){
  const v=N.shoot(fx,1.5,fz,tx,tz,ap),r=voa({x:fx,y:1.5,z:fz,...v});
  confere(`shoot (${fx},${fz}) → (${tx},${tz})`,Math.hypot(r.b.x-tx,r.b.z-tz)<.15&&!r.rede,`caiu em ${r.b.x.toFixed(2)},${r.b.z.toFixed(2)}`)}

// 2) ataque por tempo de voo
{const v=N.shootT(0,2,2,1,-7,.7),r=voa({x:0,y:2,z:2,...v});confere('shootT passa a rede e cai no alvo',!r.rede&&Math.hypot(r.b.x-1,r.b.z+7)<.2,`${r.b.x.toFixed(2)},${r.b.z.toFixed(2)}`)}

// 3) bola baixa bate na rede e volta
{const b={x:0,y:1.2,z:2,vx:0,vy:0,vz:-8},r=voa(b);confere('bola baixa bate na rede',r.rede&&r.b.z>0)}

// 4) previsão e posição futura batem com a simulação
{const b0={x:0,y:3,z:4,vx:1,vy:2,vz:-1},p=N.previsao(b0,N.R),r=voa({...b0});
 confere('previsão de onde a bola cai',Math.hypot(p.x-r.b.x,p.z-r.b.z)<.1&&Math.abs(p.t-r.t)<.03,`${p.x.toFixed(2)},${p.z.toFixed(2)} x ${r.b.x.toFixed(2)},${r.b.z.toFixed(2)}`);
 const e=N.bolaEm(b0,.5);confere('posição da bola daqui a 0,5 s',Math.abs(e.y-(3+1-N.G/8))<1e-9)}

// 5) quique e regras de campo
{const b={x:0,y:N.R,z:3,vx:2,vy:-6,vz:1};N.quica(b);confere('quique perde força',b.vy>1.7&&b.vy<1.9&&Math.abs(b.vx-1.2)<1e-9)}
confere('dentro / fora da quadra',N.noCampo({x:5.4,z:10.8})&&!N.noCampo({x:5.6,z:0}));
confere('bola na arquibancada',N.bolaLonge({x:0,y:1,z:20})&&!N.bolaLonge({x:3,y:5,z:9}));

// 6) jogadas
confere('pingo/fundo pela força',N.headMv(.1)==='pingo'&&N.headMv(.5)==='fundo');
confere('levantada pela altura',N.setFor(.5)==='chapa'&&N.setFor(1.2)==='peito'&&N.setFor(2)==='cabeca');
confere('pulo do shark no meio',Math.abs(N.jumpAt('shark',.375)-.8)<1e-9&&N.jumpAt('shark',1)===0);
{const w=N.worldOff({team:'p',off:N.OFF_PERS[0]},'shark');confere('ponto de contato espelhado no lado p',Math.abs(w.x-.131)<1e-9&&Math.abs(w.z+.394)<1e-9)}

console.log(`\n${ok} ok, ${falhas} falhas`);process.exit(falhas?1:0);
