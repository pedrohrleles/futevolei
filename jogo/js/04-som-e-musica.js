// Som: botão liga/desliga, som da torcida, toques e a música do lobby
// (parte 4 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===== botão de som: começa mudo; M ou o botão liga/desliga tudo (torcida e toques) =====
let mudo=true;
function aplicaSom(){$('som').textContent=mudo?'🔇':'🔊';if($('pzSomi'))$('pzSomi').textContent=mudo?'OFF':'ON';if($('cfgsomi')){$('cfgsomi').textContent=mudo?'OFF':'ON';$('cfgsomt').textContent=(mudo?'Clique para ligar':'Clique para desligar')+' · atalho '+(()=>{try{return nomeTecla(TEC.som)}catch(e){return'M'}})()}$('som').title=mudo?'Ligar som (M)':'Desligar som (M)';
  if(!ac&&!mudo){try{ac=new (window.AudioContext||window.webkitAudioContext)();torcidaSom()}catch(e){}}
  if(ac){try{mudo?ac.suspend():ac.resume()}catch(e){}}}
function alternaSom(){mudo=!mudo;aplicaSom()}
// ===== som da torcida: murmúrio contínuo (ruído filtrado que "respira") que vira grito e palmas a cada ponto =====
let TOR=null;
function torcidaSom(){
  if(!ac||TOR)return;
  try{
    const sr=ac.sampleRate,len=sr*4,buf=ac.createBuffer(2,len,sr);
    for(let c=0;c<2;c++){const d=buf.getChannelData(c);let b0=0,b1=0,b2=0;
      for(let i=0;i<len;i++){const w=Math.random()*2-1;b0=.997*b0+w*.029;b1=.985*b1+w*.032;b2=.95*b2+w*.048;d[i]=(b0+b1+b2+w*.02)*.9}} // ruído rosa
    const src=ac.createBufferSource();src.buffer=buf;src.loop=true;
    const bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=650;bp.Q.value=.55;
    const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2600;
    const mur=ac.createGain();mur.gain.value=0;        // volume do murmúrio
    const vz=ac.createGain();vz.gain.value=1;           // "respiração" (vozes indo e vindo)
    const master=ac.createGain();master.gain.value=.9;
    src.connect(bp).connect(lp).connect(vz).connect(mur).connect(master).connect(ac.destination);src.start();
    // grito: outra camada, mais aguda e cheia, que só abre nos pontos
    const src2=ac.createBufferSource();src2.buffer=buf;src2.loop=true;src2.playbackRate.value=1.3;
    const bp2=ac.createBiquadFilter();bp2.type='bandpass';bp2.frequency.value=1100;bp2.Q.value=.7;
    const gr=ac.createGain();gr.gain.value=0;src2.connect(bp2).connect(gr).connect(master);src2.start();
    TOR={mur,vz,gr,bp,buf,master,next:0,clapT:0};
  }catch(e){TOR=null}
}
function palma(){ // uma palma: estalo curto de ruído agudo
  const t=ac.currentTime+Math.random()*.03,s=ac.createBufferSource();s.buffer=TOR.buf;
  const hp=ac.createBiquadFilter();hp.type='bandpass';hp.frequency.value=1500+Math.random()*1500;hp.Q.value=1.2;
  const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.09+Math.random()*.08,t+.004);g.gain.exponentialRampToValueAtTime(.001,t+.07);
  const p=ac.createStereoPanner?ac.createStereoPanner():null;
  if(p){p.pan.value=Math.random()*2-1;s.connect(hp).connect(g).connect(p).connect(TOR.master)}else s.connect(hp).connect(g).connect(TOR.master);
  s.start(t,Math.random()*3,.1);
}

// ===== MÚSICA DO LOBBY: bossa praiana gerada na hora (sem arquivo), só fora da partida =====
// acordes Cmaj7 · Am7 · Dm7 · G7(13), 92 bpm: pad suave, baixo de bossa, violão dedilhado, chocalho e aro
let MUS=null;
const MUS_ACORDES=[[48,[60,64,67,71]],[45,[57,60,64,67]],[50,[57,60,62,65]],[43,[59,62,65,64]]];
const mtof=n=>440*Math.pow(2,(n-69)/12);
function musicaIni(){
  if(!ac||MUS)return;
  try{
    const out=ac.createGain();out.gain.value=0;out.connect(ac.destination);
    const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3800;lp.connect(out);
    const dl=ac.createDelay(1);dl.delayTime.value=60/92*.75;const fb=ac.createGain();fb.gain.value=.28;const wet=ac.createGain();wet.gain.value=.22;
    dl.connect(fb).connect(dl);dl.connect(wet).connect(lp);
    const len=ac.sampleRate*.5,nb=ac.createBuffer(1,len,ac.sampleRate),d=nb.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
    MUS={out,bus:lp,dl,nb,next:ac.currentTime+.1,step:0,vol:0};
  }catch(e){MUS=null}
}
function mNota(t,f,dur,vol,tipo,eco){const o=ac.createOscillator(),g=ac.createGain();o.type=tipo;o.frequency.value=f;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+dur);
  o.connect(g).connect(MUS.bus);if(eco)g.connect(MUS.dl);o.start(t);o.stop(t+dur+.02)}
function mPad(t,notas,dur){for(const n of notas){const o=ac.createOscillator(),g=ac.createGain(),f=ac.createBiquadFilter();o.type='triangle';o.frequency.value=mtof(n);o.detune.value=(Math.random()-.5)*8;
  f.type='lowpass';f.frequency.value=1100;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.022,t+.6);g.gain.setValueAtTime(.022,t+dur-.5);g.gain.linearRampToValueAtTime(0,t+dur);
  o.connect(f).connect(g).connect(MUS.bus);o.start(t);o.stop(t+dur+.05)}}
function mRuido(t,dur,vol,fq,tipo){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=MUS.nb;f.type=tipo;f.frequency.value=fq;f.Q.value=1.2;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(f).connect(g).connect(MUS.bus);s.start(t,Math.random()*.3,dur+.02)}
function mBumbo(t){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(45,t+.18);
  g.gain.setValueAtTime(.32,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.connect(g).connect(MUS.bus);o.start(t);o.stop(t+.27)}
function musicaTick(){
  if(!ac||mudo)return;if(!MUS)musicaIni();if(!MUS)return;
  const jogo=S.state==='play'||S.state==='serve'||S.state==='point'||S.state==='over'||(typeof TR!=='undefined'&&TR.on);
  const alvo=jogo?0:.55,t=ac.currentTime;
  if(Math.abs(MUS.vol-alvo)>.01){MUS.vol=alvo;MUS.out.gain.setTargetAtTime(alvo,t,jogo?.35:1.2)}
  if(jogo&&MUS.out.gain.value<.005){MUS.next=t+.1;return} // em partida: silêncio e nada agendado
  const s16=60/92/4;
  while(MUS.next<t+.25){const tt=MUS.next,st=MUS.step,b=Math.floor(st/16)%4,p=st%16,[raiz,ac4]=MUS_ACORDES[b];
    if(p===0)mPad(tt,ac4,s16*16+.3);
    if(p===0||p===6||p===8||p===14){const n=(p===6||p===14)?raiz+7:raiz;mNota(tt,mtof(n-12),.42,.2,'sine')}   // baixo: 1, "2e", 3, "4e"
    if([0,3,6,10,12].includes(p)){const n=ac4[[0,2,1,3,2][[0,3,6,10,12].indexOf(p)]]+12;mNota(tt,mtof(n),.55,.05,'triangle',true)} // violão
    if(p%2===0||Math.random()<.4)mRuido(tt,.05,p%4===0?.05:.025,7000,'highpass');                    // chocalho
    if([0,3,6,10,13].includes(p)&&(b%2===0||p<8))mRuido(tt,.03,.06,2400,'bandpass');                   // aro (clave da bossa)
    if(p===0||p===8)mBumbo(tt);
    MUS.next+=s16;MUS.step++}
}
// som dos botões do lobby: um "tic" curto e macio
function clique(forte){if(!ac||mudo)return;try{const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='sine';
  o.frequency.setValueAtTime(forte?740:1100,t);o.frequency.exponentialRampToValueAtTime(forte?1480:1650,t+.05);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(forte?.16:.09,t+.004);g.gain.exponentialRampToValueAtTime(.0008,t+(forte?.14:.07));
  o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.16)}catch(e){}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#lobby button,#torneio button,#ladoDlg button,#nivelup button,#res button');
  if(!b)return;clique(b.id==='go'||b.id==='ladoOk'||b.classList.contains('pri')||b.classList.contains('go'))},true);
function torcidaTick(dt){
  if(!TOR)return;const t=ac.currentTime,jogo=S.state==='play'||S.state==='serve'||S.state==='point'||S.state==='over';
  const lobby=!jogo&&!(typeof TR!=='undefined'&&TR.on);
  const base=(lobby?0:jogo?(S.state==='play'?.32:.24):.12)*(AMB.torcidaVol??1); // (praia: pouca gente; condomínio: quase silêncio) // no lobby a torcida fica em silêncio (só a música)          // bola em jogo: um pouco mais de expectativa
  TOR.mur.gain.setTargetAtTime(lobby?0:base+(cheer>0?.25:0),t,lobby?.25:.4);
  TOR.gr.gain.setTargetAtTime(cheer>0?.55*Math.min(1,cheer/1.2):0,t,cheer>0?.12:.6); // o grito sobe rápido e some devagar
  if(t>TOR.next){TOR.next=t+.25+Math.random()*.5;TOR.vz.gain.setTargetAtTime(.75+Math.random()*.5,t,.3);TOR.bp.frequency.setTargetAtTime(520+Math.random()*300,t,.5)}
  if(cheer>.3){TOR.clapT-=dt;while(TOR.clapT<0){TOR.clapT+=.012+Math.random()*.03;palma()}}
}
function thump(f){if(!ac)return;try{const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(f,ac.currentTime);o.frequency.exponentialRampToValueAtTime(f*.5,ac.currentTime+.12);g.gain.setValueAtTime(.35,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.15);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.16)}catch(e){}}
