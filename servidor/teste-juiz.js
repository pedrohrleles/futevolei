// Teste do juiz da partida, sem navegador: saque, toques, 4 toques, bola fora, toque atrasado e toque "de longe".
// Uso: node teste-juiz.js
let N;try{N=require('./nucleo.js')}catch(e){N=require('../jogo/js/00-nucleo.js')}
const { Juiz } = require('./juiz.js');
let ok=0,falhas=0;const confere=(nome,c,info='')=>{if(c){ok++;console.log('  ok  ',nome)}else{falhas++;console.log('  FALHOU',nome,info)}};
const avisos=[];const j=new Juiz(N,(m)=>avisos.push(m));
const anda=s=>{for(let t=0;t<s;t+=1/60)j.passo(1/60)};
const bola=(b,T)=>{const f=T==='B'?-1:1;return[f*b.x,b.y,f*b.z,f*b.vx,b.vy,f*b.vz]};
// toque de alguém do time T no "lado" dele, mandando a bola para (tx,tz) no lado do juiz
const toca=(s,de,para,extra={})=>{const T=s[0],v=N.shoot(de.x,de.y,de.z,para.x,para.z,4);return j.toque({t:'toque',T,s,b:bola({...de,...v},T),...extra},extra.atraso||0)};

console.log('Juiz da partida — teste sem navegador');
j.zera('A');
confere('começa esperando o saque do time A',j.estado==='saque'&&j.saca==='A');
confere('saque do time errado é recusado',toca('B-esq',{x:0,y:.2,z:-11},{x:0,z:6},{saque:true})===false);
confere('saque do time A é aceito',toca('A-esq',{x:-2,y:.2,z:11},{x:1,z:-6},{saque:true})===true&&j.estado==='jogo');
anda(3);
const p1=avisos.pop();
confere('bola caiu no campo B: ponto do A',p1&&p1.t==='ponto'&&p1.W==='A'&&p1.por==='dentro'&&j.placar.A===1,JSON.stringify(p1));
anda(1.6);confere('depois do ponto, volta para o saque (A continua sacando)',j.estado==='saque'&&j.saca==='A');

// rali: saque A, B devolve com 3 toques válidos e o 4º vira ponto
toca('A-dir',{x:2,y:.2,z:11},{x:0,z:-5},{saque:true});anda(.9);
const perto=()=>({x:j.b.x,y:j.b.y,z:j.b.z});
confere('1º toque do B (perto da bola) aceito',toca('B-esq',perto(),{x:0,z:-3})===true&&j.lado==='B'&&j.toques===1);
anda(.3);confere('mesmo jogador de novo é recusado',toca('B-esq',perto(),{x:0,z:-3})===false);
confere('2º toque (parceiro) aceito',toca('B-dir',perto(),{x:1,z:-3})===true&&j.toques===2);
anda(.3);confere('3º toque aceito',toca('B-esq',perto(),{x:1,z:-3})===true&&j.toques===3);
anda(.3);confere('4º toque vira ponto do A',toca('B-dir',perto(),{x:1,z:-3})==='ponto'&&avisos.pop().por==='4toques'&&j.placar.A===2);

// toque "de longe" (2,5 m+) é recusado; a bola segue a do juiz
anda(1.6);toca('A-esq',{x:-2,y:.2,z:11},{x:0,z:-6},{saque:true});anda(.5);
confere('toque longe da bola é recusado',toca('B-esq',{x:j.b.x+4,y:j.b.y,z:j.b.z},{x:0,z:-3})===false);

// bola fora: perde quem tocou por último
anda(3);avisos.length=0;anda(1.6);
toca('A-esq',{x:-2,y:.2,z:11},{x:9,z:-6},{saque:true});anda(3);
const p2=avisos.pop();confere('saque para fora: ponto do B',p2&&p2.W==='B'&&p2.por==='fora',JSON.stringify(p2));
confere('time B recupera o saque',j.saca==='B');

// toque que chega atrasado (internet ruim) logo depois da bola cair ainda vale
anda(1.6);toca('B-esq',{x:0,y:.2,z:-11},{x:0,z:5},{saque:true});
let t=0;while(j.b.live&&t<4){j.passo(1/60);t+=1/60}
const caiu={x:j.b.x,y:N.R+.3,z:j.b.z};j.passo(1/60); // a bola acabou de cair (o juiz ainda espera a janela)
const atras=toca('A-esq',caiu,{x:0,z:-5},{atraso:.05});
confere('toque atrasado logo depois da queda é aceito (sem ponto)',atras===true&&j.estado==='jogo');

console.log(`\n${ok} ok, ${falhas} falhas`);process.exit(falhas?1:0);
