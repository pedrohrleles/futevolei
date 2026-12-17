// Página de login (login.html): entrar ou criar conta. Depois de entrar, abre o jogo (index.html).
// É uma página leve: não carrega o 3D. A parte comum com o jogo (código do login, servidor) fica em js/conta-base.js.
(function(){
const $=id=>document.getElementById(id),el=$('conta');
const escH=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function tela(msg,modo){
  modo=modo||'entrar';
  // progresso que estava neste navegador sem conta (modo antigo): pode ir para a conta nova; o de outra conta, não
  const local=contaLocal(),temLocal=!localStorage.getItem(CONTA_NICK)&&((local.perfil&&((local.perfil.nivel||1)>1||(local.perfil.moedas||0)>0))||!!local.carreira);
  el.innerHTML=`<div class="cbox"><div class="logo">FUTEVÔLEI<span>BEACH</span></div>
    <div class="ctabs"><button type="button" class="${modo==='entrar'?'on':''}" data-conta="entrar">Entrar</button><button type="button" class="${modo==='criar'?'on':''}" data-conta="criar">Criar conta</button></div>
    <form id="contaform" autocomplete="on">
      <label>Nickname<input id="cnick" name="username" autocomplete="username" maxlength="16" placeholder="ex.: Craque_10" required></label>
      <label>Senha<input id="csenha" name="password" type="password" autocomplete="${modo==='criar'?'new-password':'current-password'}" maxlength="100" required></label>
      ${modo==='criar'?`<label>Repita a senha<input id="csenha2" type="password" autocomplete="new-password" maxlength="100" required></label>
        <small class="dica">Nickname: 3 a 16 caracteres (letras, números, ponto, traço ou _). Senha: pelo menos 6 caracteres.</small>
        ${temLocal?`<label class="chk"><input id="cimp" type="checkbox" checked> Levar para a conta o progresso deste navegador (nível ${+local.perfil.nivel||1}, ${+local.perfil.moedas||0} moedas${local.carreira?', carreira':''})</label>`:''}`:''}
      <label class="chk"><input id="cmanter" type="checkbox"> Manter conectado</label>
      <p class="cerro">${escH(msg||'')}</p>
      <button class="pri" type="submit">${modo==='criar'?'Criar conta e jogar':'Entrar'}</button>
    </form></div>`;
  setTimeout(()=>$('cnick')&&$('cnick').focus(),50);
  el.onclick=e=>{const b=e.target.closest('[data-conta]');if(b)tela('',b.dataset.conta)};
  $('contaform').onsubmit=async e=>{e.preventDefault();
    const nick=$('cnick').value.trim(),senha=$('csenha').value,manter=$('cmanter').checked,btn=el.querySelector('button[type=submit]'),erro=t=>el.querySelector('.cerro').textContent=t;
    if(modo==='criar'&&senha!==$('csenha2').value)return erro('As duas senhas não são iguais.');
    btn.disabled=true;btn.textContent='Aguarde…';erro('');
    try{const d=await contaApi(modo==='criar'?'cadastro':'login',{nickname:nick,senha,manter,...(modo==='criar'&&$('cimp')&&$('cimp').checked?{importar:contaLocal()}:{})});
      guardaToken(d.sessao,manter);contaAplica(d);location.replace('index.html')} // entrou: abre o jogo
    catch(err){erro(err.message);btn.disabled=false;btn.textContent=modo==='criar'?'Criar conta e jogar':'Entrar'}}}
// o formulário aparece SEMPRE primeiro (a página nunca fica vazia); as verificações vêm depois
let msg='';try{msg=sessionStorage.getItem('futevolei.loginmsg')||'';sessionStorage.removeItem('futevolei.loginmsg')}catch(e){}
try{tela(msg)}catch(e){console.error('login: erro ao montar a tela',e);el.innerHTML='<div class="cbox"><p class="cerro">Não foi possível abrir a tela de login. Aperte Ctrl+F5.</p></div>'}
(async()=>{
  // sem servidor (arquivo aberto direto ou prévia): não existe login, o jogo abre sem conta
  const ping=await fetch('/api/ping',{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);
  if(!ping||ping.ok!==true)return location.replace('index.html');
  // já tinha entrado antes (Manter conectado): confere se o login ainda vale; se valer, vai para o jogo
  if(contaToken()){
    try{await contaApi('eu');return location.replace('index.html')}
    catch(e){if(e.status===401){apagaToken();const c=el.querySelector('.cerro');if(c&&!c.textContent)c.textContent='Seu login anterior expirou. Entre de novo.'}}}
})();
})();
