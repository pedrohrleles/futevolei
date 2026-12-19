// CLUBES: cada jogador pode estar num clube (dono, gerente ou membro).
// Criar: nome, as duas cores do uniforme (camisa e bermuda) e uma logo em PNG.
// Dono e gerentes: convidam, expulsam, promovem/rebaixam, mudam nome, cores e logo. Só o dono exclui o clube.
// No online: dupla do mesmo clube = nome do clube no placar e uniforme do clube; o ícone da pessoa fica listrado
// com as cores do clube. Partida clube x clube vai também para o histórico do clube (API: /api/clube).
// A tela usa a mesma janela do online (#onBox), com os botões marcados por data-k.

const CLUBE={meu:null,papel:null,dados:null,tela:'inicio',form:null,aba:'membros',conf:'',err:'',ocupado:false};
const corDoClube=v=>typeof v==='string'&&/^#[0-9a-fA-F]{6}$/.test(v);
// o clube que vai na mensagem "oi" do online (sem a logo: ela é grande demais para a rede da partida)
function clubeOi(){const c=CLUBE.meu;return c?{id:c.id,n:c.n,c1:c.c1,c2:c.c2}:null}
// clube recebido de outra pessoa no online (confere tudo)
function clubeOk(c){return c&&typeof c==='object'&&Number.isInteger(c.id)&&typeof c.n==='string'&&corDoClube(c.c1)&&corDoClube(c.c2)?{id:c.id,n:c.n.slice(0,24),c1:c.c1,c2:c.c2}:null}
function aplicaClube(d){CLUBE.dados=d||null;const c=d&&d.clube;CLUBE.papel=(d&&d.papel)||null;
  CLUBE.meu=c?{id:c.id,n:c.nome,c1:c.cor1,c2:c.cor2,logo:c.logo||null}:null;
  // se estiver numa sala do online, os outros ficam sabendo do clube novo
  if(typeof ONL!=='undefined'&&ONL.ws&&ONL.papel)try{ONL.oi()}catch(e){}
  // quem escolheu o uniforme do clube no Meu craque: veste agora (o clube chega depois da página abrir)
  try{if(typeof P!=='undefined'&&P.rig&&(S.state==='menu'||S.state==='edit')){applyLook(P,lookMeu());applyLook(Q,lookParc())}}catch(e){}}
function carregaClube(){if(typeof contaToken!=='function'||!contaToken())return Promise.resolve(null);
  return contaApi('clube').then(d=>{aplicaClube(d);return d})}
// logo de outro clube (para vestir os jogadores dele no online): busca uma vez e guarda
const LOGOS_CLUBE={};
function logoDoClube(id){if(CLUBE.meu&&CLUBE.meu.id===id)return Promise.resolve(CLUBE.meu.logo||null);
  if(!(id in LOGOS_CLUBE))LOGOS_CLUBE[id]=contaApi('clube-logo?id='+(+id)).then(d=>d&&typeof d.logo==='string'&&d.logo.startsWith('data:image/png')?d.logo:null).catch(()=>null);
  return LOGOS_CLUBE[id]}
// quando a conta termina de carregar, já busca o clube (o online precisa dele)
if(typeof CONTA_INICIO!=='undefined')CONTA_INICIO.then(()=>{if(CONTA.on)carregaClube().catch(()=>{})}).catch(()=>{});

// ---- desenhos ----
const CORES_CLUBE=['#e11d2a','#111111','#ffffff','#1b4fd8','#0e9f4f','#f5c400','#f07c1a','#7a2bd6','#e94c89','#14b8c4','#6b3a1e','#9aa3ad'];
// camisa (cor 1) e bermuda (cor 2), com a logo no peito: como o boneco entra em quadra
function camisaSvg(c1,c2,logo){
  return`<svg class="cam" viewBox="0 0 100 120" aria-hidden="true">
    <path d="M32 8 L43 4 Q50 13 57 4 L68 8 L92 26 L81 42 L72 35 L72 74 L28 74 L28 35 L19 42 L8 26 Z" fill="${c1}" stroke="#0006" stroke-width="1.5"/>
    <path d="M43 4 Q50 13 57 4" fill="none" stroke="${c2}" stroke-width="3"/>
    <path d="M8 26 L19 42 M92 26 L81 42" stroke="${c2}" stroke-width="3"/>
    ${logo?`<image href="${logo}" x="52" y="20" width="15" height="15"/>`:''}
    <path d="M28 76 L72 76 L74 112 L53 112 L50 92 L47 112 L26 112 Z" fill="${c2}" stroke="#0006" stroke-width="1.5"/></svg>`}
// escudo do clube: a logo; sem logo, um círculo listrado com a inicial
function escudoHtml(c,tam){const s=tam||48;
  if(c&&c.logo)return`<img class="esc" src="${c.logo}" alt="" style="width:${s}px;height:${s}px">`;
  const c1=c&&corDoClube(c.c1||c.cor1)?(c.c1||c.cor1):'#5b6b7d',c2=c&&corDoClube(c.c2||c.cor2)?(c.c2||c.cor2):'#2a3440';
  return`<span class="esc sem" style="width:${s}px;height:${s}px;background:repeating-linear-gradient(90deg,${c1} 0 20%,${c2} 20% 40%);font-size:${Math.round(s*.45)}px">${escH(String((c&&(c.n||c.nome))||'?').trim()[0]||'?').toUpperCase()}</span>`}
const NOME_PAPEL={dono:'Dono',gerente:'Gerente',membro:'Membro'};

// ---- telas ----
function abreClube(){CLUBE.err='';CLUBE.conf='';
  if(typeof contaToken!=='function'||!contaToken())return clubeTela('semConta');
  clubeTela('carregando');carregaClube().then(()=>clubeTela(CLUBE.meu?'clube':'inicio')).catch(e=>{CLUBE.err=e.message||'Não consegui carregar o clube.';clubeTela('erro')})}
function clubeTela(est){CLUBE.tela=est;const b=$('onBox');$('onDlg').classList.remove('off');b.className='olob clb';
  const d=CLUBE.dados||{},c=d.clube,manda=CLUBE.papel==='dono'||CLUBE.papel==='gerente';
  const err=CLUBE.err?`<div class="aviso">${escH(CLUBE.err)}</div>`:'';CLUBE.err='';
  const topo=(tit,dir='')=>`<div class="topo"><div><h2>${tit}</h2></div><div class="acoes">${dir}<button class="x" data-k="fechar" aria-label="Fechar">✕</button></div></div>`;
  const conf=(k,txt,txtConf,cls)=>`<button class="${cls||'sec'}${CLUBE.conf===k?' perigo':''}" data-k="${k}">${CLUBE.conf===k?txtConf:txt}</button>`;
  if(est==='semConta'){b.innerHTML=topo('Clube')+`<div class="vazio"><div class="ic">🔒</div><b>Entre na sua conta</b><small>O clube fica guardado na sua conta.</small></div>`;return}
  if(est==='carregando'){b.innerHTML=topo('Clube')+`<div class="vazio"><div class="spin"></div></div>`;return}
  if(est==='erro'){b.innerHTML=topo('Clube')+err+`<div class="vazio"><div class="ic">📡</div><b>Não consegui carregar o clube</b><small>${typeof location!=='undefined'&&/^https?:$/.test(location.protocol)?'Tente de novo em instantes.':'O clube só funciona no site do jogo.'}</small><button class="sec" data-k="recarrega">Tentar de novo</button></div>`;return}
  if(est==='inicio'){ // sem clube: convites recebidos e criar
    const cv=(d.convites||[]).map(x=>`<div class="convite">${escudoHtml({...x.clube,n:x.clube.nome},44)}<div class="ci"><b>${escH(x.clube.nome)}</b><small>Convite de ${escH(x.por||'alguém do clube')}</small></div>
      <button class="sec" data-k="recusar" data-v="${x.id}">Recusar</button><button class="pri" data-k="aceitar" data-v="${x.id}">Entrar</button></div>`).join('');
    b.innerHTML=topo('Clube')+err+`<div class="clbIni">${cv?`<section><h5>Convites</h5>${cv}</section>`:''}
      <div class="vazio"><div class="ic">🛡️</div><b>Você ainda não tem clube</b><small>Crie o seu e chame a galera, ou espere um convite.</small><button class="pri" data-k="novo">＋ Criar clube</button></div></div>`;return}
  if(est==='form'){const F=CLUBE.form,novo=!F.id;
    const sw=k=>CORES_CLUBE.map(x=>`<button class="sw${F[k].toLowerCase()===x?' on':''}" style="background:${x}!important" data-k="cor" data-c="${k}" data-v="${x}" aria-label="${x}"></button>`).join('')+
      `<label class="sw outra" title="Outra cor"><input type="color" data-c="${k}" value="${F[k]}"></label>`;
    b.innerHTML=topo(novo?'Criar clube':'Editar clube',`<button class="sec" data-k="${novo?'inicio':'ver'}">‹ Voltar</button>`)+err+`<div class="clbForm">
      <div class="campos">
        <label class="cp"><small>Nome do clube</small><input id="clbNome" maxlength="24" value="${escH(F.nome)}" autocomplete="off" spellcheck="false" placeholder="Ex.: Areia FC"></label>
        <div class="cp"><small>Cor 1 · camisa</small><div class="sws">${sw('cor1')}</div></div>
        <div class="cp"><small>Cor 2 · bermuda e listras</small><div class="sws">${sw('cor2')}</div></div>
        <div class="cp"><small>Logo (PNG)</small><div class="logoLin">${F.logo?`<img src="${F.logo}" alt="">`:'<span class="semlogo">Sem logo</span>'}
          <label class="sec arq">Escolher imagem<input type="file" accept="image/png" id="clbLogo" hidden></label>${F.logo?'<button class="sec" data-k="semLogo">Tirar</button>':''}</div></div>
      </div>
      <div class="prev"><small>Uniforme</small>${camisaSvg(F.cor1,F.cor2,F.logo)}<div class="ico"><small>No online</small>${avatar((CONTA.nick||'?'),F.cor1,false,'g',[F.cor1,F.cor2])}</div></div>
    </div><div class="rodape"><button class="pri grande" data-k="salvar"${CLUBE.ocupado?' disabled':''}>${novo?'Criar clube ▸':'Salvar ▸'}</button></div>`;return}
  // meu clube
  const eu=String(CONTA.nick||'').toLowerCase(),aba=CLUBE.aba==='hist'?'hist':'membros';
  const sub=`<span class="pill">${NOME_PAPEL[CLUBE.papel]||''}</span><span class="pill">${(c.membros||[]).length} ${(c.membros||[]).length===1?'membro':'membros'}</span>`;
  const cab=`<div class="clbCab">${escudoHtml({...c,n:c.nome},64)}<div><h2>${escH(c.nome)}</h2><div class="sub">${sub}</div></div></div>`;
  const abas=`<div class="abas"><button class="${aba==='membros'?'on':''}" data-k="aba" data-v="membros">Membros</button><button class="${aba==='hist'?'on':''}" data-k="aba" data-v="hist">Histórico do clube</button></div>`;
  let corpo='';
  if(aba==='membros'){
    const lin=m=>{const sou=m.nick.toLowerCase()===eu,pode=manda&&!sou&&m.papel!=='dono';
      return`<div class="mb">${avatar(m.nick,c.cor1,m.papel==='dono','',[c.cor1,c.cor2])}<div class="mi"><b>${escH(m.nick)}${sou?' <em>você</em>':''}</b><small>Nível ${+m.nivel||1}</small></div>
        <div class="est" title="Partidas clube x clube"><span><b>${+m.jogos||0}</b><small>Jogos</small></span><span><b>${+m.vitorias||0}</b><small>Vitórias</small></span><span><b>${+m.pontos||0}</b><small>Pontos</small></span></div>
        <span class="pp ${m.papel}">${NOME_PAPEL[m.papel]||m.papel}</span>
        ${manda?`<div class="acs">${pode?`<button class="sec mini" data-k="papel" data-n="${escH(m.nick)}" data-v="${m.papel==='gerente'?'membro':'gerente'}">${m.papel==='gerente'?'Tornar membro':'Promover a gerente'}</button>
          ${conf('exp:'+m.nick,'Expulsar','Confirmar expulsão','sec mini')}`:''}</div>`:''}</div>`};
    const conv=manda?`<div class="conv"><input id="clbConv" maxlength="16" placeholder="Nickname para convidar" autocomplete="off" spellcheck="false"><button class="pri" data-k="convidar">Convidar</button></div>
      ${(c.enviados||[]).length?`<div class="env"><small>Convites enviados:</small>${c.enviados.map(n=>`<span class="tag">${escH(n)}<button data-k="cancelar" data-n="${escH(n)}" aria-label="Cancelar convite">✕</button></span>`).join('')}</div>`:''}`:'';
    corpo=`<div class="clbLista">${conv}${(c.membros||[]).map(lin).join('')}</div>`;
  }else{
    const L=c.partidas||[];
    corpo=`<div class="hist">${!L.length?`<div class="vazio"><div class="ic">🏆</div><b>Nenhuma partida de clube ainda</b><small>Partidas online em que as duas duplas são de clubes (um contra o outro) aparecem aqui.</small></div>`:
      `<div class="resumo"><span><b>${L.length}</b> partidas</span><span><b>${L.filter(p=>p.v).length}</b> vitórias</span><span><b>${L.filter(p=>!p.v).length}</b> derrotas</span></div>`+L.map(p=>{const o=p.on||{},ns=o.ns||1,sets=Array.isArray(o.sets)?o.sets:[];
        const q=t=>(Array.isArray(t)?t:[]).map(n=>escH(n)).join(' e ');
        const quando=(()=>{try{return new Date(p.em).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).replace(',',' ·')}catch(e){return''}})();
        return`<div class="hl ${p.v?'v':'d'}"><span class="res">${p.v?'V':'D'}</span><div class="mt"><div class="du"><b>${escH(c.nome)}</b> <em>vs</em> <b>${escH(p.adv||'Clube')}</b></div><small>${q(o.nos)} <i>vs</i> ${q(o.eles)} · ${quando}</small></div>
          <div class="pc"><b>${+p.pj||0} <i>x</i> ${+p.pa||0}</b>${ns>1?`<small class="u">sets</small><small>${sets.map(x=>x[0]+'-'+x[1]).join(' · ')}</small>`:''}</div></div>`}).join('')}</div>`;
  }
  const pe=`<div class="rodape clbPe">${manda?'<button class="sec" data-k="editar">✎ Editar clube</button>':''}<span class="esp"></span>
    ${CLUBE.papel==='dono'?conf('excluir','Excluir clube','Confirmar: excluir o clube para todos'):conf('sair','Sair do clube','Confirmar: sair do clube')}</div>`;
  b.innerHTML=`<div class="topo">${cab}<div class="acoes"><button class="x" data-k="fechar" aria-label="Fechar">✕</button></div></div>`+abas+err+corpo+pe;
}
// pede ao servidor e redesenha com a resposta (que traz o estado do clube inteiro)
function clubeAcao(o,depois){if(CLUBE.ocupado)return;CLUBE.ocupado=true;CLUBE.conf='';
  return contaApi('clube',o).then(d=>{CLUBE.ocupado=false;aplicaClube(d);if(depois)depois();clubeTela(CLUBE.meu?(CLUBE.tela==='form'?'clube':CLUBE.tela==='inicio'?'clube':'clube'):'inicio')})
    .catch(e=>{CLUBE.ocupado=false;CLUBE.err=e.message||'Não deu certo. Tente de novo.';clubeTela(CLUBE.tela)})}
// logo: qualquer PNG vira um quadrado de 128 px (cabe inteiro, centralizado), para ficar leve no banco
function lerLogo(arq){return new Promise((ok,no)=>{if(!arq)return no(new Error('Nenhuma imagem.'));if(arq.size>8e6)return no(new Error('Imagem grande demais (máx. 8 MB).'));
  const fr=new FileReader();fr.onerror=()=>no(new Error('Não consegui ler a imagem.'));
  fr.onload=()=>{const im=new Image();im.onerror=()=>no(new Error('Esse arquivo não é uma imagem.'));
    im.onload=()=>{const S=128,cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d'),k=Math.min(S/im.width,S/im.height),w=im.width*k,h=im.height*k;
      g.imageSmoothingQuality='high';g.drawImage(im,(S-w)/2,(S-h)/2,w,h);ok(cv.toDataURL('image/png'))};im.src=fr.result};fr.readAsDataURL(arq)})}

// ---- cliques e campos (só quando a janela está mostrando o clube) ----
const naClube=()=>$('onBox').classList.contains('clb');
$('onBox').addEventListener('click',e=>{if(!naClube())return;const bt=e.target.closest('[data-k]');if(!bt)return;const k=bt.dataset.k,F=CLUBE.form;
  const guarda=()=>{const n=$('clbNome');if(n&&F)F.nome=n.value};
  if(k==='fechar'){$('onDlg').classList.add('off');$('onBox').classList.remove('clb');return}
  if(k==='recarrega')return abreClube();
  if(k==='novo'){CLUBE.form={nome:'',cor1:'#e11d2a',cor2:'#111111',logo:null};return clubeTela('form')}
  if(k==='editar'){const c=CLUBE.dados.clube;CLUBE.form={id:c.id,nome:c.nome,cor1:c.cor1,cor2:c.cor2,logo:c.logo||null,logo0:c.logo||null};return clubeTela('form')}
  if(k==='inicio')return clubeTela('inicio');
  if(k==='ver')return clubeTela('clube');
  if(k==='aba'){CLUBE.aba=bt.dataset.v;CLUBE.conf='';return clubeTela('clube')}
  if(k==='cor'){guarda();F[bt.dataset.c]=bt.dataset.v;return clubeTela('form')}
  if(k==='semLogo'){guarda();F.logo=null;return clubeTela('form')}
  if(k==='salvar'){guarda();const o={nome:F.nome,cor1:F.cor1,cor2:F.cor2};
    if(!F.id)return clubeAcao({acao:'criar',...o,logo:F.logo});
    if(F.logo!==F.logo0)o.logo=F.logo; // a logo só vai se mudou (é a parte pesada)
    return clubeAcao({acao:'editar',...o})}
  if(k==='aceitar'||k==='recusar')return clubeAcao({acao:'responder',convite:+bt.dataset.v,aceitar:k==='aceitar'},()=>{CLUBE.aba='membros'});
  if(k==='convidar'){const n=($('clbConv')||{}).value||'';if(!n.trim()){CLUBE.err='Digite o nickname de quem você quer convidar.';return clubeTela('clube')}
    return clubeAcao({acao:'convidar',nick:n.trim()})}
  if(k==='cancelar')return clubeAcao({acao:'cancelar',nick:bt.dataset.n});
  if(k==='papel')return clubeAcao({acao:'papel',nick:bt.dataset.n,papel:bt.dataset.v});
  // ações que não têm volta: primeiro clique pede confirmação (o botão muda), o segundo faz
  if(k.startsWith('exp:')||k==='sair'||k==='excluir'){
    if(CLUBE.conf!==k){CLUBE.conf=k;return clubeTela('clube')}
    if(k.startsWith('exp:'))return clubeAcao({acao:'expulsar',nick:k.slice(4)});
    return clubeAcao({acao:k},()=>{CLUBE.aba='membros'})}
});
$('onBox').addEventListener('input',e=>{if(!naClube()||!CLUBE.form)return;const t=e.target;
  if(t.type==='color'&&t.dataset.c){const n=$('clbNome');if(n)CLUBE.form.nome=n.value;CLUBE.form[t.dataset.c]=t.value;
    // atualiza só a prévia (redesenhar tudo fecharia o seletor de cor)
    const p=document.querySelector('#onBox .prev');if(p)p.innerHTML=`<small>Uniforme</small>${camisaSvg(CLUBE.form.cor1,CLUBE.form.cor2,CLUBE.form.logo)}<div class="ico"><small>No online</small>${avatar((CONTA.nick||'?'),CLUBE.form.cor1,false,'g',[CLUBE.form.cor1,CLUBE.form.cor2])}</div>`}});
$('onBox').addEventListener('change',e=>{if(!naClube()||!CLUBE.form)return;const t=e.target;
  if(t.type==='color'&&t.dataset.c){CLUBE.form[t.dataset.c]=t.value;return clubeTela('form')}
  if(t.id==='clbLogo'){const n=$('clbNome');if(n)CLUBE.form.nome=n.value;
    lerLogo(t.files&&t.files[0]).then(u=>{CLUBE.form.logo=u;clubeTela('form')}).catch(er=>{CLUBE.err=er.message;clubeTela('form')})}});
$('onBox').addEventListener('keydown',e=>{if(!naClube())return;if(e.key==='Enter'&&e.target.id==='clbConv'){e.preventDefault();const b=document.querySelector('#onBox [data-k=convidar]');if(b)b.click()}});
// a aba "Clube" do lobby abre a janela do clube (não troca a aba de baixo)
{const t=document.querySelector('#ltabs [data-tab=clube]');if(t)t.addEventListener('click',e=>{e.stopImmediatePropagation();abreClube()},true)}
