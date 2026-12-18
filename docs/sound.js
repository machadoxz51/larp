(() => {
  'use strict';
  const intro=document.getElementById('introVideo');
  let ctx,blast=false,lastHover=0;
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  function unlock(){ctx ||= new Audio();if(ctx.state==='suspended')ctx.resume().catch(()=>{});}
  function tone(start,end,duration,volume,offset=0,type='sine'){
    if(!ctx||ctx.state!=='running')return;
    const t=ctx.currentTime+offset,o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+Math.min(.035,duration*.25));g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+duration+.02);
  }
  function click(){tone(630,500,.12,.032);tone(940,710,.19,.026,.035);}
  document.addEventListener('pointerdown',unlock,{passive:true});
  document.addEventListener('keydown',unlock,{passive:true});
  document.querySelectorAll('.link-card').forEach(card=>{
    card.addEventListener('pointerenter',()=>{const t=performance.now();if(t-lastHover<110)return;lastHover=t;tone(740,630,.10,.016);});
    card.addEventListener('click',()=>{unlock();ctx.resume().then(click).catch(()=>{});});
  });
  intro?.addEventListener('timeupdate',()=>{if(!blast&&intro.currentTime>=4.65){blast=true;if(document.body.dataset.scene!=='void'){tone(392,523,.55,.035);tone(659,784,.7,.027,.15);tone(880,1046,.65,.018,.22);}else{tone(140,32,.65,.11);tone(390,56,.5,.024,.04,'triangle');}}});
  intro?.addEventListener('ended',()=>{tone(391.995,391.995,.48,.025);tone(523.25,523.25,.56,.022,.085);tone(783.99,783.99,.63,.015,.17);},{once:true});
})();
