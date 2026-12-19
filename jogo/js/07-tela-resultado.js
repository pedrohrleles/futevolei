// Tela de resultado (fim de partida ou de treino)
// (parte 7 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===== TELA DE RESULTADO (fim de partida ou de treino): aparece na hora, por cima da quadra =====
// o: {tipo, tit, ok, plc:{a,b,pa,pb,ia,ib,ca,cb} | prog:{v,meta,total,rot}, stats:[[rótulo,valor]], atr:{nome,antes,depois},
//     r:{itens,xp,moedas,subiu}, btns:[[texto,fn,principal]]}
function telaFim(o){
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
  const lado=(n,img,cor)=>`<div class="eq">${img?`<img src="${img}" alt="">`:`<i class="cor" style="background:${cor||'#ccc'}"></i>`}<span>${esc(n)}</span></div>`;
  const p=o.plc,g=o.prog,r=o.r||{xp:0,moedas:0,itens:[]};
  // destaque: placar (partida) ou anel de acertos (treino)
  let heroi='';
  if(p)heroi=`<div class="plc">${lado(p.a,p.ia,p.ca)}<div class="pts"><b>${p.pa}</b><i>–</i><b>${p.pb}</b></div>${lado(p.b,p.ib,p.cb)}</div>`;
  else if(g){const C=2*Math.PI*42,fr=Math.min(1,g.v/g.total),mt=g.meta/g.total,a=mt*360-90;
    heroi=`<div class="anel"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" class="fundo"/><circle cx="50" cy="50" r="42" class="prog" style="stroke-dasharray:${C*fr} ${C}"/>
      <line x1="${50+36*Math.cos(a*Math.PI/180)}" y1="${50+36*Math.sin(a*Math.PI/180)}" x2="${50+48*Math.cos(a*Math.PI/180)}" y2="${50+48*Math.sin(a*Math.PI/180)}" class="meta"/></svg>
      <div><b>${g.v}</b><small>de ${g.total}</small></div></div>`}
  const stats=o.stats&&o.stats.length?`<div class="stats">${o.stats.map(([n,v])=>{const L=String(v).length;return`<div class="${L>22?'l3':L>9?'l2':''}"><small>${esc(n)}</small><b>${esc(v)}</b></div>`}).join('')}</div>`:''; // valor comprido (ex.: placar dos sets) ocupa mais espaço, numa linha só
  const atr=o.atr?`<section><h4>Evolução</h4><div class="evo"><span>${esc(o.atr.nome)}</span><i><u style="width:${o.atr.antes}%"></u><s style="left:${o.atr.antes}%;width:${o.atr.depois-o.atr.antes}%"></s></i><b>${o.atr.antes} → ${o.atr.depois}</b></div></section>`:'';
  const nx=xpNivel(PERFIL.nivel),det=(r.itens||[]).filter(([n,x,m])=>x||m);
  const recomp=r.xp||r.moedas?`<section><h4>Recompensas</h4><div class="recs">
      <div class="rec"><small>Experiência</small><b>+${r.xp} XP</b><span class="nvl"><em>Nível ${PERFIL.nivel}</em><i><u style="width:${Math.min(100,PERFIL.xp/nx*100)}%"></u></i><em>${PERFIL.xp}/${nx}</em></span></div>
      <div class="rec"><small>Moedas</small><b><span class="moeda"></span>+${r.moedas}</b><span class="nvl"><em>Total: ${PERFIL.moedas}</em></span></div></div>
      ${det.length>1?`<div class="det">${det.map(([n,x,m])=>`<span>${esc(n)}</span><span>${x?'+'+x+' XP':''}</span><span>${m?'+'+m:''}</span>`).join('')}</div>`:''}</section>`
    :`<section><h4>Recompensas</h4><p class="nada">${esc((r.itens&&r.itens[0]&&r.itens[0][0])||'Sem recompensa desta vez.')}</p></section>`;
  $('fimBox').innerHTML=`<header class="${o.ok?'ok':'no'}"><span>${esc(o.tipo)}</span><h3>${esc(o.tit)}</h3></header>
    <div class="corpo"><div class="topo${p?' col':''}">${heroi}${stats}</div>${atr}${o.extra||''}${recomp}</div>
    <div class="btns">${o.btns.map(([t,,pri],i)=>`<button data-i="${i}" class="${pri?'pri':''}">${esc(t)}</button>`).join('')}</div>`; // (botões fora da rolagem: sempre à vista)
  $('fimBox').querySelectorAll('button').forEach(b=>b.onclick=()=>{$('fimDlg').classList.add('off');const f=o.btns[+b.dataset.i][1];f&&f();
    if(r&&(r.subiu||PERFIL.pontos))setTimeout(()=>abreNivel(r.subiu),250)});
  $('fimDlg').classList.remove('off');
}
const mmss=t=>{t=t|0;return String(t/60|0).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
// lados do placar da tela de resultado
const fimLado=(pl,nome)=>({n:nome,i:pl.lookAtual&&pl.lookAtual.esc!=null?escImgC(pl.lookAtual.esc):null,c:pl.lookAtual&&pl.lookAtual.camisa});
function plcAtual(na,nb){const a=fimLado(P,na),b=fimLado(C1,nb);return{a:a.n,b:b.n,pa:S.ps,pb:S.cs,ia:a.i,ib:b.i,ca:a.c,cb:b.c}}
function mostraRecompensa(r,titulo,placar){
  $('rest').textContent=titulo;$('res').className=r.venceu?'':'derrota';
  $('mtxt').innerHTML=placar+'<div class="ganhos">'+r.itens.map(([n,x,m])=>`<span>${n}</span><b>+${x} XP</b><b>+${m} 🪙</b>`).join('')+
    `<span class="tot">Total</span><b class="tot">+${r.xp} XP</b><b class="tot">+${r.moedas} 🪙</b></div>`;
  if(r.subiu||PERFIL.pontos)setTimeout(()=>abreNivel(r.subiu),700);
}
function abreNivel(subiu){
  if(!PERFIL.pontos)return;
  $('nvtit').textContent=subiu?'Nível '+PERFIL.nivel+'!':'Pontos de atributo';
  $('nvsub').textContent='Escolha um atributo para subir +'+PASSO+'.'+(PERFIL.pontos>1?' Você tem '+PERFIL.pontos+' escolhas.':'');
  $('nvlista').innerHTML=ATRS.map(([k,n,d])=>{const v=PERFIL.atr[k],max=v>=ATR_MAX;
    const [t,tn]=TIER(v);return `<button data-atr="${k}" ${max?'disabled':''}><b>${n} <span class="tier ${t}">${tn}</span></b><small>${d}</small><span class="bar"><i style="width:${v}%;background:${TCOR[t]}"></i></span><em>${v}${max?' · MÁX':' → '+Math.min(ATR_MAX,v+PASSO)}</em></button>`}).join('');
  $('nivelup').classList.remove('off');
}
$('nivelup').addEventListener('click',e=>{const b=e.target.closest('[data-atr]');if(b&&PERFIL.pontos>0){srvEv({tipo:'atributo',atr:b.dataset.atr});PERFIL.atr[b.dataset.atr]=Math.min(ATR_MAX,PERFIL.atr[b.dataset.atr]+PASSO);PERFIL.pontos--;salvaPerfil();perfilLobby();
    if(PERFIL.pontos>0)abreNivel(0);else $('nivelup').classList.add('off')}
  if(e.target.id==='nvdepois')$('nivelup').classList.add('off')});
// efeitos dos atributos no jogo (5 = normal)
const atqMul=pl=>1.12-.024*a10(pl).atq;              // tempo de voo do ataque: 10 = ~13% mais rápido, 1 = ~10% mais lento
const alcMul=pl=>.85+.03*a10(pl).def;                // alcance para receber: 10 = +15%, 1 = -12%
const folMul=pl=>1.25-.05*a10(pl).fol;               // gasto de fôlego: 10 = -25%, 1 = +20%
