// Seleções, clubes e escudos (desenhados e por arquivo)
// (parte 19 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// as seleções (SELECOES) ficam em dados/01-selecoes.js; aqui só a bandeira, desenhada (escudos oficiais são marcas registradas)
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
// os clubes (CLUBES) ficam em dados/: um arquivo por liga. Escudo GENÉRICO desenhado aqui quando não há o arquivo do escudo.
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
// atlas 8x4 (256 px cada): 0-7 seleções, 8-19 os 12 clubes do Brasil (fixos), 20-31 lugares que os outros clubes
// usam quando aparecem numa partida (o que ficou mais tempo sem uso dá a vez)
const ESC_FIXOS=12,ESC_DIN=[20,21,22,23,24,25,26,27,28,29,30,31],SLOT_K={},K_SLOT={},SLOT_USO={};let escUso=0;
function desenhaClubes(){const g=ESC_C.getContext('2d');CLUBES.slice(0,ESC_FIXOS).forEach((c,k)=>{const i=8+k,ox=(i%8)*256,oy=(i>>3)*256;if(ESC_ARQ[i])return;g.clearRect(ox,oy,256,256);escudoClube(g,c,ox+34,oy+14,188,228)});
  for(const i in SLOT_K)desenhaSlot(+i)}
function desenhaSlot(i){const k=SLOT_K[i],g=ESC_C.getContext('2d'),ox=(i%8)*256,oy=(i>>3)*256,f=ESC_FILE[k];
  if(f&&f.ok)desenhaArq(i,f.im);else{g.clearRect(ox,oy,256,256);escudoClube(g,CLUBES[k],ox+34,oy+14,188,228)}}
const ESC_CLUBE=k=>{if(k<ESC_FIXOS)return 8+k; // índice do clube no atlas de escudos
  let i=K_SLOT[k];
  if(i==null){const emUso=new Set((typeof ALL!=='undefined'?ALL:[]).map(p=>p.lookAtual&&p.lookAtual.esc));
    i=ESC_DIN.filter(x=>!emUso.has(x)).sort((a,b)=>(SLOT_USO[a]||0)-(SLOT_USO[b]||0))[0]??ESC_DIN[0];
    if(SLOT_K[i]!=null)delete K_SLOT[SLOT_K[i]];SLOT_K[i]=k;K_SLOT[k]=i;escArquivo(k);desenhaSlot(i);if(typeof ESC_T!=='undefined')ESC_T.needsUpdate=true}
  SLOT_USO[i]=++escUso;return i};
// escudo por arquivo dos clubes de fora do Brasil: só é procurado quando o clube aparece (na tela ou numa partida)
const ESC_FILE={},ESC_GEN={};let escAtualiza=null;
function escArquivo(k){if(k<ESC_FIXOS||ESC_FILE[k])return;const im=new Image(),f=ESC_FILE[k]={im,ok:false};
  im.onload=()=>{f.ok=true;const i=K_SLOT[k];if(i!=null){desenhaSlot(i);ESC_T.needsUpdate=true}
    clearTimeout(escAtualiza);escAtualiza=setTimeout(()=>{if(typeof lobbyTiles==='function')lobbyTiles();if(typeof carRedesenha==='function')carRedesenha()},300)};
  im.src='assets/escudos/'+CLUBES[k].id+'.png'}
// imagem do escudo de qualquer clube, para as telas: o arquivo, se existir; senão, o genérico desenhado
function escUrlK(k){if(k<ESC_FIXOS)return escImgC(8+k);escArquivo(k);const f=ESC_FILE[k];if(f&&f.ok)return f.im.src;
  if(!ESC_GEN[k]){const c=document.createElement('canvas');c.width=c.height=192;const g=c.getContext('2d');g.scale(.75,.75);escudoClube(g,CLUBES[k],34,14,188,228);ESC_GEN[k]=c.toDataURL()}
  return ESC_GEN[k]}
const corClube=k=>{const c=CLUBES[k],claro=h=>{const n=parseInt(h.slice(1),16);return(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255))>200};
  return !claro(c.cam)?c.cam:(c.cores.find(x=>!claro(x))||'#13306b')};
const ESC_C=document.createElement('canvas');ESC_C.width=2048;ESC_C.height=1024; // atlas 8x4: seleções 0-7, Brasil 8-19, outros 20-31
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
for(const [id,i] of [...SELECOES.map((t,k)=>[t.id,k]),...CLUBES.slice(0,ESC_FIXOS).map((c,k)=>[c.id,8+k])]){const im=new Image();
  im.onload=()=>{ESC_ARQ[i]=im;desenhaArq(i,im);ESC_T.needsUpdate=true;for(const k in ESC_IMG)delete ESC_IMG[k];
    clearTimeout(window.__escT);window.__escT=setTimeout(()=>{if(typeof lobbyTiles==='function')lobbyTiles()},250)};im.src='assets/escudos/'+id+'.png'}
function escudoImg(i,px=56){const c=document.createElement('canvas');c.width=px;c.height=px;const cg=c.getContext('2d');cg.imageSmoothingQuality='high';cg.drawImage(ESC_C,(i%8)*256,(i>>3)*256,256,256,0,0,px,px);return c.toDataURL()}
const PARTES={};{const L=new THREE.TextureLoader(),reg=f=>{const t=L.load(f);t.flipY=false;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;return t};
  // personagem 1 (Tripo): máscara regata/bermuda e brilho de referência (linear) da regata branca e da bermuda cinza
  PARTES.p1={reg:reg('assets/texturas/p1_reg.png'),refCam:.81,refBer:.78,esc:[.08,1.40,.05],escS:.095};
  PARTES.p2={reg:reg('assets/texturas/p2_reg.png?v=2'),refCam:.66,refBer:.64,esc:[.072,1.345,.05],escS:.08,pele:[.56,.3,.2],refPel:.57,ombro:1}; // (pele/refPel: o tecido que sobrou no ombro vira pele)
  PARTES.p3={reg:reg('assets/texturas/p3_reg.png'),refCam:.68,refBer:.61,esc:[.08,1.38,.05],escS:.09,escR:.04}; // (escR: giro do escudo para ficar reto no corpo em pé; o padrão é .2)
}
