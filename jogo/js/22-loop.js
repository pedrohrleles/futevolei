// Laço principal (desenha cada quadro), painel de desempenho e início
// (parte 22 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

let last=performance.now();
// ===== painel de desempenho (teste): quadros por segundo, triângulos e o que aparece na cena =====
const PERF={jog:true,tor:true,som:true,fr:0,t0:performance.now()};
function aplicaPerf(){
  const so=vitrine(); // vitrine: só o seu jogador aparece
  for(const p of ALL){const v=PERF.jog&&(!so||p===P);if(p.rig)p.rig.root.visible=v;p.m.g.visible=v&&!p.rig}
  if(crowd)crowd.m.visible=PERF.tor&&AMB.comTorcida!==false; // (praia e condomínio: sem arquibancada)
  sun.castShadow=PERF.som;
}
$('perf').addEventListener('change',e=>{const k=e.target.dataset.p;if(k){PERF[k]=e.target.checked;aplicaPerf();e.target.blur()}});
// com a tela de login aberta, o 3D fica parado (deixa o computador livre para digitar)
const telaConta=document.getElementById.bind(document,'conta');
function loop(t){const dt=Math.min(.05,(t-last)/1000); // até 20 quadros/s o jogo anda no tempo real (o juiz do online também)
last=t;
  {const c=telaConta();if(c&&c.classList.contains('on')){requestAnimationFrame(loop);return}}
  if(!(typeof PAUSA!=='undefined'&&PAUSA.on&&!ONL.on))step(dt); // pausa contra a CPU: o jogo para (no online continua, com a CPU no seu lugar)
  aplicaPerf();
  if(RES.quer&&RES.quer!==renderer.getPixelRatio()){renderer.setPixelRatio(RES.quer)}RES.quer=0;
  if(typeof nicksTick==='function')nicksTick(); // nomes em cima das cabeças
  renderer.render(scene,cam);
  PERF.fr++;const now=performance.now();if(now-PERF.t0>500){const fps=PERF.fr*1000/(now-PERF.t0);$('fps').textContent=Math.round(fps)+' fps'+(RES.cur<RES.max?' · res '+Math.round(RES.cur/RES.max*100)+'%':'');
    // resolução dinâmica: abaixo de 50 fps por 1 s, desenha menos pixels; acima de 58 por 3 s, volta a subir
    if(fps<45){RES.rapido=0;if(++RES.lento>=4&&RES.cur>RES.max*.6){RES.cur=Math.max(RES.max*.6,RES.cur-.1);RES.quer=RES.cur;RES.lento=0}}
    else if(fps>58){RES.lento=0;if(++RES.rapido>=10&&RES.cur<RES.max){RES.cur=Math.min(RES.max,RES.cur+.1);RES.quer=RES.cur;RES.rapido=0}}
    else{RES.lento=0;RES.rapido=0}
    const i=renderer.info.render;$('pinfo').textContent=(i.triangles/1000).toFixed(0)+' mil triângulos · '+i.calls+' desenhos';PERF.fr=0;PERF.t0=now}
  requestAnimationFrame(loop)}
// tudo que foi montado com cores em hex (estádio, placas, telão, céu...) passa para o espaço linear uma vez,
// para continuar com a mesma cor agora que a saída é sRGB; as texturas de cor viram sRGB
(function linearizaCena(){const vistos=new Set();scene.traverse(o=>{const ms=Array.isArray(o.material)?o.material:[o.material];
  for(const m of ms){if(!m||vistos.has(m)||m.userData.u)continue;vistos.add(m);if(m.color)lin(m.color);if(m.emissive)lin(m.emissive);
    for(const k of['map','emissiveMap'])if(m[k]){m[k].encoding=THREE.sRGBEncoding;m[k].needsUpdate=true}m.needsUpdate=true}})})();
{let m='dia';try{m=localStorage.getItem(ARENA_KEY)||'dia'}catch(e){}setArena(m)} // arena escolhida da última vez (só agora, com as cores da cena já acertadas)
aplicaTeclas();desenhaBolas();hud();perfilLobby();P.x=0;P.z=6*F;wrap.classList.add('nolobby');requestAnimationFrame(loop);
