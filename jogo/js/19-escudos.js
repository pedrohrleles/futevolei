// Seleções, clubes e escudos (desenhados e por arquivo)
// (parte 19 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===== seleções do torneio: cores do uniforme (principal e reserva) e a bandeira, desenhada aqui (escudos oficiais são marcas registradas) =====
const SELECOES=[
  {id:'bra',nome:'Brasil',cam:'#ffd200',ber:'#1b4fd8',alt:['#1b4fd8','#f4f4f4']},
  {id:'ale',nome:'Alemanha',cam:'#f4f4f4',ber:'#111111',alt:['#111111','#111111']},
  {id:'fra',nome:'França',cam:'#1d3a8a',ber:'#f4f4f4',alt:['#f4f4f4','#1d3a8a']},
  {id:'esp',nome:'Espanha',cam:'#c8102e',ber:'#0b1f4d',alt:['#f2e3b3','#0b1f4d']},
  {id:'ing',nome:'Inglaterra',cam:'#f4f4f4',ber:'#0b1f4d',alt:['#c8102e','#c8102e']},
  {id:'arg',nome:'Argentina',cam:'#75aadb',ber:'#111111',alt:['#1b2a5a','#1b2a5a']},
  {id:'por',nome:'Portugal',cam:'#a50021',ber:'#006a44',alt:['#f4f4f4','#f4f4f4']},
  {id:'ita',nome:'Itália',cam:'#1f5fbf',ber:'#f4f4f4',alt:['#f4f4f4','#1f5fbf']},
];
function bandeira(g,id,x,y,w,h){
  const V=(cs)=>cs.forEach((c,i)=>{g.fillStyle=c;g.fillRect(x+w*i/cs.length,y,w/cs.length+1,h)});
  const Hz=(cs,ws)=>{let yy=y;const t=ws?ws.reduce((a,b)=>a+b):cs.length;cs.forEach((c,i)=>{const hh=h*(ws?ws[i]:1)/t;g.fillStyle=c;g.fillRect(x,yy,w,hh+1);yy+=hh})};
  const cx=x+w/2,cy=y+h/2;
  if(id==='bra'){g.fillStyle='#009c3b';g.fillRect(x,y,w,h);g.fillStyle='#ffdf00';g.beginPath();g.moveTo(cx,y+h*.12);g.lineTo(x+w*.92,cy);g.lineTo(cx,y+h*.88);g.lineTo(x+w*.08,cy);g.fill();
    g.fillStyle='#002776';g.beginPath();g.arc(cx,cy,h*.22,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=h*.035;g.beginPath();g.arc(cx-h*.05,cy+h*.33,h*.35,-2.1,-1.0);g.stroke()}
  else if(id==='ale')Hz(['#000','#dd0000','#ffce00']);
  else if(id==='fra')V(['#002395','#fff','#ed2939']);
  else if(id==='esp')Hz(['#aa151b','#f1bf00','#aa151b'],[1,2,1]);
  else if(id==='ing'){g.fillStyle='#fff';g.fillRect(x,y,w,h);g.fillStyle='#ce1124';g.fillRect(cx-w*.1,y,w*.2,h);g.fillRect(x,cy-h*.1,w,h*.2)}
  else if(id==='arg'){Hz(['#75aadb','#fff','#75aadb']);g.fillStyle='#f6b40e';g.beginPath();g.arc(cx,cy,h*.1,0,7);g.fill();
    g.strokeStyle='#f6b40e';g.lineWidth=h*.025;for(let a=0;a<16;a++){g.beginPath();g.moveTo(cx+Math.cos(a*.39)*h*.11,cy+Math.sin(a*.39)*h*.11);g.lineTo(cx+Math.cos(a*.39)*h*.16,cy+Math.sin(a*.39)*h*.16);g.stroke()}}
  else if(id==='por'){g.fillStyle='#006600';g.fillRect(x,y,w*.4,h);g.fillStyle='#ff0000';g.fillRect(x+w*.4,y,w*.6,h);
    g.fillStyle='#ffe000';g.beginPath();g.arc(x+w*.4,cy,h*.24,0,7);g.fill();g.fillStyle='#ff0000';g.beginPath();g.arc(x+w*.4,cy,h*.16,0,7);g.fill();g.fillStyle='#fff';g.fillRect(x+w*.4-h*.08,cy-h*.1,h*.16,h*.2)}
  else if(id==='ita')V(['#009246','#fff','#ce2b37']);
}
// escudo: bandeira dentro de um brasão com borda dourada (atlas 4x2, 256 px cada)
function escudoPath(g,x,y,w,h){g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y);g.lineTo(x+w,y+h*.55);g.quadraticCurveTo(x+w,y+h*.85,x+w/2,y+h);g.quadraticCurveTo(x,y+h*.85,x,y+h*.55);g.closePath()}
// ===== CLUBES da Carreira (G12): só nome, cores e sigla. Escudo GENÉRICO desenhado aqui (os escudos oficiais são marcas registradas) =====
// pad: desenho do escudo (h = listras deitadas, v = listras em pé, faixa = faixa diagonal, liso = cor com uma faixa), cores do desenho,
// cam/ber: uniforme principal, alt: reserva [camisa, bermuda], f: força (68 a 84, usada na simulação), par: nome do parceiro de dupla no clube
const CLUBES=[
  {id:'fla',sig:'FLA',nome:'Flamengo',pad:'h',cores:['#c8102e','#111111'],n:6,cam:'#c8102e',ber:'#111111',alt:['#f4f4f4','#f4f4f4'],f:84,par:'Bruno Mattos'},
  {id:'flu',sig:'FLU',nome:'Fluminense',pad:'v',cores:['#7a1c2e','#ffffff','#0f7a3a'],n:5,cam:'#7a1c2e',ber:'#f4f4f4',alt:['#f4f4f4','#f4f4f4'],f:75,par:'Caio Lemos'},
  {id:'vas',sig:'VAS',nome:'Vasco',pad:'faixa',cores:['#111111','#ffffff'],cam:'#111111',ber:'#111111',alt:['#f4f4f4','#f4f4f4'],f:70,par:'Diego Paiva'},
  {id:'bot',sig:'BOT',nome:'Botafogo',pad:'h',cores:['#111111','#ffffff'],n:6,cam:'#1e1e1e',ber:'#111111',alt:['#f4f4f4','#f4f4f4'],f:79,par:'Rodrigo Sá'},
  {id:'cor',sig:'COR',nome:'Corinthians',pad:'liso',cores:['#ffffff','#111111'],cam:'#f4f4f4',ber:'#111111',alt:['#111111','#111111'],f:74,par:'Igor Nunes'},
  {id:'pal',sig:'PAL',nome:'Palmeiras',pad:'liso',cores:['#006437','#ffffff'],cam:'#006437',ber:'#f4f4f4',alt:['#f4f4f4','#006437'],f:83,par:'Gabriel Rocha'},
  {id:'sao',sig:'SAO',nome:'São Paulo',pad:'h',cores:['#ffffff','#c8102e','#111111','#ffffff'],n:4,cam:'#f4f4f4',ber:'#f4f4f4',alt:['#c8102e','#111111'],f:76,par:'Lucas Prado'},
  {id:'san',sig:'SAN',nome:'Santos',pad:'v',cores:['#ffffff','#111111'],n:2,cam:'#f4f4f4',ber:'#f4f4f4',alt:['#111111','#111111'],f:68,par:'Marcos Vidal'},
  {id:'gre',sig:'GRE',nome:'Grêmio',pad:'v',cores:['#0d80bf','#111111','#ffffff'],n:5,cam:'#0d80bf',ber:'#111111',alt:['#f4f4f4','#f4f4f4'],f:75,par:'Otávio Kern'},
  {id:'int',sig:'INT',nome:'Internacional',pad:'liso',cores:['#d0021b','#ffffff'],cam:'#d0021b',ber:'#f4f4f4',alt:['#f4f4f4','#f4f4f4'],f:77,par:'Nando Borges'},
  {id:'cam',sig:'CAM',nome:'Atlético-MG',pad:'v',cores:['#111111','#ffffff'],n:8,cam:'#111111',ber:'#f4f4f4',alt:['#f4f4f4','#111111'],f:80,par:'Pedrinho Alves'},
  {id:'cru',sig:'CRU',nome:'Cruzeiro',pad:'liso',cores:['#1d3ec2','#ffffff'],cam:'#1d3ec2',ber:'#f4f4f4',alt:['#f4f4f4','#1d3ec2'],f:73,par:'Leo Antunes'},
];
// escudo genérico do clube: brasão com borda clara, o desenho nas cores do clube e a sigla grande por cima
function escudoClube(g,c,x,y,w,h){
  g.save();escudoPath(g,x,y,w,h);g.fillStyle='#e9edf2';g.fill();
  const ix=x+10,iy=y+10,iw=w-20,ih=h-22;escudoPath(g,ix,iy,iw,ih);g.clip();
  const cs=c.cores;
  if(c.pad==='h'){const n=c.n||cs.length;for(let k=0;k<n;k++){g.fillStyle=cs[k%cs.length];g.fillRect(ix,iy+ih*k/n,iw,ih/n+1)}}
  else if(c.pad==='v'){const n=c.n||cs.length;for(let k=0;k<n;k++){g.fillStyle=cs[k%cs.length];g.fillRect(ix+iw*k/n,iy,iw/n+1,ih)}}
  else if(c.pad==='faixa'){g.fillStyle=cs[0];g.fillRect(ix,iy,iw,ih);g.strokeStyle=cs[1];g.lineWidth=iw*.2;g.beginPath();g.moveTo(ix-20,iy-20);g.lineTo(ix+iw+20,iy+ih*.9);g.stroke()}
  else{g.fillStyle=cs[0];g.fillRect(ix,iy,iw,ih);g.fillStyle=cs[1];g.fillRect(ix,iy+ih*.16,iw,ih*.09)}
  g.restore();
  g.save();escudoPath(g,ix,iy,iw,ih);g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.35)';g.stroke();g.restore();
  g.save();g.textAlign='center';g.textBaseline='middle';g.font="italic 800 84px 'Barlow Condensed', 'Arial Narrow', Arial, sans-serif";
  g.lineJoin='round';g.lineWidth=12;g.strokeStyle='rgba(8,10,14,.9)';g.strokeText(c.sig,x+w/2,y+h*.56,w-36);g.fillStyle='#fff';g.fillText(c.sig,x+w/2,y+h*.56,w-36);g.restore();
}
const ESC_ARQ={}; // escudos que vieram de arquivo (pasta escudos/): esses não são redesenhados
function desenhaClubes(){const g=ESC_C.getContext('2d');CLUBES.forEach((c,k)=>{const i=8+k,ox=(i%8)*256,oy=(i>>3)*256;if(ESC_ARQ[i])return;g.clearRect(ox,oy,256,256);escudoClube(g,c,ox+34,oy+14,188,228)})}
const ESC_CLUBE=k=>8+k; // índice do clube no atlas de escudos
const corClube=k=>{const c=CLUBES[k],claro=h=>{const n=parseInt(h.slice(1),16);return(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255))>200};
  return !claro(c.cam)?c.cam:(c.cores.find(x=>!claro(x))||'#13306b')};
const ESC_C=document.createElement('canvas');ESC_C.width=2048;ESC_C.height=1024; // atlas 8x4: seleções 0-7, clubes 8-19
{const g=ESC_C.getContext('2d');SELECOES.forEach((t,i)=>{const ox=(i%8)*256,oy=(i>>3)*256,x=ox+34,y=oy+14,w=188,h=228;
  g.save();escudoPath(g,x,y,w,h);g.fillStyle='#d4af37';g.fill();escudoPath(g,x+10,y+10,w-20,h-22);g.clip();bandeira(g,t.id,x+10,y+10,w-20,h-22);g.restore();
  g.save();escudoPath(g,x+10,y+10,w-20,h-22);g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.35)';g.stroke();g.restore()})}
desenhaClubes();
const ESC_T=new THREE.CanvasTexture(ESC_C);ESC_T.anisotropy=4;
try{document.fonts.ready.then(()=>{desenhaClubes();ESC_T.needsUpdate=true})}catch(e){} // a sigla usa a fonte do lobby
// escudos por arquivo: se existir jogo/escudos/<sigla>.png (fla, pal, bra, arg...), ele entra no lugar do escudo desenhado
// (no peito, no placar e nas telas). Sem o arquivo, fica o escudo genérico.
function desenhaArq(i,im){const g=ESC_C.getContext('2d'),ox=(i%8)*256,oy=(i>>3)*256,k=Math.min(236/im.width,236/im.height),w=Math.round(im.width*k),h=Math.round(im.height*k);
  let src=im,sw=im.width,sh=im.height;
  while(sw>w*2){const c=document.createElement('canvas');c.width=Math.max(w,Math.round(sw/2));c.height=Math.max(h,Math.round(sh/2));const cg=c.getContext('2d');cg.imageSmoothingQuality='high';cg.drawImage(src,0,0,c.width,c.height);src=c;sw=c.width;sh=c.height}
  g.clearRect(ox,oy,256,256);g.imageSmoothingQuality='high';g.drawImage(src,ox+(256-w)/2,oy+(256-h)/2,w,h)}
for(const [id,i] of [...SELECOES.map((t,k)=>[t.id,k]),...CLUBES.map((c,k)=>[c.id,8+k])]){const im=new Image();
  im.onload=()=>{ESC_ARQ[i]=im;desenhaArq(i,im);ESC_T.needsUpdate=true;for(const k in ESC_IMG)delete ESC_IMG[k];
    clearTimeout(window.__escT);window.__escT=setTimeout(()=>{if(typeof lobbyTiles==='function')lobbyTiles()},250)};im.src='assets/escudos/'+id+'.png'}
function escudoImg(i,px=56){const c=document.createElement('canvas');c.width=px;c.height=px;const cg=c.getContext('2d');cg.imageSmoothingQuality='high';cg.drawImage(ESC_C,(i%8)*256,(i>>3)*256,256,256,0,0,px,px);return c.toDataURL()}
const PARTES={};{const L=new THREE.TextureLoader(),reg=f=>{const t=L.load(f);t.flipY=false;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;return t};
  // personagem 1 (Tripo): máscara regata/bermuda e brilho de referência (linear) da regata branca e da bermuda cinza
  PARTES.p1={reg:reg('assets/texturas/p1_reg.png'),refCam:.80,refBer:.058,esc:[.08,1.41,.05],escS:.095};
  PARTES.p2={reg:reg('assets/texturas/p2_reg.png'),refCam:.80,refBer:.078,esc:[.072,1.345,.05],escS:.08};
  PARTES.p3={reg:reg('assets/texturas/p3_reg.png'),refCam:.68,refBer:.61,esc:[.08,1.38,.05],escS:.09};
}
