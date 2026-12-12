/* Game voice room (like Free Fire / Call of Duty): tap the mic to join, tap again to mute.
   Everyone who has tapped the mic hears each other. Signalling goes through the game document. */
(function(){
var TURN_API=''; /* BEST FIX for mobile data: free account at metered.ca, then paste its credentials URL here:
   'https://YOURAPP.metered.live/api/v1/turn/credentials?apiKey=YOURKEY' */
var ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']},
 {urls:['turn:openrelay.metered.ca:80','turn:openrelay.metered.ca:443','turns:openrelay.metered.ca:443?transport=tcp'],username:'openrelayproject',credential:'openrelayproject'}];
async function servers(){if(!TURN_API)return ICE;try{var l=await(await fetch(TURN_API)).json();if(Array.isArray(l)&&l.length)return l}catch(e){}return ICE}
var $=function(s){return document.querySelector(s)};
var api,gid=null,mic=null,joined=false,muted=false,busy=false,peers={},J=0,latest=null,SV=ICE;
var me=function(){return api.uid()},key=function(a,b){return[a,b].sort().join('_')};
function label(){var t=$('#vc');if(!t)return;var n=Object.keys(peers).filter(function(k){return peers[k].ok}).length;
  t.textContent=!joined?'🎤 Join voice':muted?'🔇 Muted':'🎙 Live'+(n?' · '+(n+1):'');
  t.className='btn sm '+(!joined?'w':muted?'y':'c');$('#vm').hidden=!joined}
function gathered(p){return new Promise(function(ok){if(p.iceGatheringState==='complete')return ok();
  p.addEventListener('icegatheringstatechange',function(){if(p.iceGatheringState==='complete')ok()});setTimeout(ok,6000)})}
function drop(u){var P=peers[u];if(!P)return;try{P.pc&&P.pc.close()}catch(e){}if(P.au)P.au.srcObject=null;delete peers[u];label()}
function mk(u){
  var p=new RTCPeerConnection({iceServers:SV,iceCandidatePoolSize:4}),au=new Audio();au.autoplay=true;peers[u].au=au;
  mic.getTracks().forEach(function(t){p.addTrack(t,mic)});
  p.ontrack=function(e){au.srcObject=e.streams[0];au.play().catch(function(){api.toast('Tap the screen to hear your friends');document.addEventListener('pointerdown',function(){au.play()},{once:true})})};
  p.onconnectionstatechange=function(){var P=peers[u];if(!P||P.pc!==p)return;
    if(p.connectionState==='connected'){P.ok=true;label()}
    if(p.connectionState==='failed'){api.toast('Voice link failed. Try Wi-Fi.');drop(u)}};
  setTimeout(function(){var P=peers[u];if(P&&P.pc===p&&!P.ok)api.toast('Still connecting voice…')},15000);
  return p}
async function offer(u,k){
  var P=peers[u]={sid:String(Date.now()),done:false};
  try{var p=P.pc=mk(u);await p.setLocalDescription(await p.createOffer());await gathered(p);if(peers[u]!==P)return;
    var o={};o['sig.'+k]={id:P.sid,from:me(),to:u,offer:p.localDescription.sdp,answer:null};await api.upd(gid,o)}catch(e){drop(u)}}
async function answer(u,k,s){
  var P=peers[u]={sid:s.id,done:true};
  try{var p=P.pc=mk(u);await p.setRemoteDescription({type:'offer',sdp:s.offer});await p.setLocalDescription(await p.createAnswer());await gathered(p);if(peers[u]!==P)return;
    var o={};o['sig.'+k]={id:s.id,from:u,to:me(),offer:s.offer,answer:p.localDescription.sdp};await api.upd(gid,o)}catch(e){drop(u)}}
function sync(d){
  if(!joined||!d)return;var vp=d.vp||{},sig=d.sig||{},m=me(),u,s;
  Object.keys(peers).forEach(function(x){if(!vp[x])drop(x)});
  for(u in vp){if(u===m||peers[u])continue;s=sig[key(m,u)];
    if(J>vp[u].j)offer(u,key(m,u));
    else if(s&&s.to===m&&s.from===u&&!s.answer)answer(u,key(m,u),s)}
  for(u in peers){var P=peers[u];s=sig[key(m,u)];
    if(P.pc&&!P.done&&s&&s.id===P.sid&&s.answer&&P.pc.signalingState==='have-local-offer'){P.done=true;P.pc.setRemoteDescription({type:'answer',sdp:s.answer}).catch(function(){drop(u)})}}}
async function join(){
  if(joined||busy||!gid)return;busy=true;
  try{mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    SV=await servers();joined=true;muted=false;J=Date.now();
    var o={};o['vp.'+me()]={j:J};await api.upd(gid,o);label();api.toast('Voice on. Your friends tap 🎤 to join.');sync(latest)}
  catch(e){api.toast(e&&e.name==='NotAllowedError'?'Allow the microphone to use voice':'Could not start voice')}
  busy=false;label()}
function leave(tell){
  if(!joined&&!Object.keys(peers).length)return;
  Object.keys(peers).forEach(drop);if(mic){mic.getTracks().forEach(function(t){t.stop()});mic=null}
  var was=joined;joined=false;muted=false;
  if(tell&&was&&gid){var o={};o['vp.'+me()]=api.del();Object.keys((latest&&latest.sig)||{}).forEach(function(k){if(k.indexOf(me())>=0)o['sig.'+k]=api.del()});api.upd(gid,o)}
  label()}
window.VOICE={
  init:function(a){api=a;
    $('#vc').onclick=function(){if(!joined)return join();var t=mic&&mic.getAudioTracks()[0];if(t){muted=!muted;t.enabled=!muted;label()}};
    $('#vm').onclick=function(){leave(true)};label()},
  on:function(d,id){if(gid!==id){leave(true);gid=id}latest=d;sync(d)},
  stop:function(){leave(true)}};
})();
