/* Grid Duel sounds, made in the browser (no audio files) */
(function(){
var ac,off=false;try{off=localStorage.getItem('gd_mute')==='1'}catch(e){}
function hit(at,freq,len,vol){var n=ac.sampleRate*len|0,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);
  for(var i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,4);
  var s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=freq;f.Q.value=1.4;g.gain.value=vol;
  s.connect(f);f.connect(g);g.connect(ac.destination);s.start(ac.currentTime+at)}
var S={move:function(){hit(0,900,.09,2)},capture:function(){hit(0,700,.1,2.5);hit(.07,1300,.08,2)},check:function(){hit(0,1800,.12,2);hit(.12,2400,.15,2)},
  dice:function(){for(var i=0;i<9;i++)hit(i*.06+Math.random()*.03,1500+Math.random()*1800,.045,1.5)},card:function(){hit(0,3500,.13,1.2)},
  win:function(){[500,700,900,1200].forEach(function(f,i){hit(i*.13,f,.3,3)})}};
window.SFX={p:function(n){if(off)return;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume();S[n]()}catch(e){}},
  muted:function(){return off},toggle:function(){off=!off;try{localStorage.setItem('gd_mute',off?'1':'0')}catch(e){}return off}};
})();
