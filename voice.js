/* Voice talk between two online players (WebRTC). Call setup travels through the game document. */
(function(){
/* If calls do not connect on mobile data, add a TURN server to this list:
   {urls:'turn:YOUR_SERVER:3478',username:'NAME',credential:'PASSWORD'} */
var TURN_API=''; /* BEST FIX: make a free account at metered.ca, then paste its credentials URL here:
   'https://YOURAPP.metered.live/api/v1/turn/credentials?apiKey=YOURKEY' */
var ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']},
 {urls:['turn:openrelay.metered.ca:80','turn:openrelay.metered.ca:443','turns:openrelay.metered.ca:443?transport=tcp'],username:'openrelayproject',credential:'openrelayproject'}];
async function servers(){if(!TURN_API)return ICE;try{var r=await fetch(TURN_API);var l=await r.json();if(Array.isArray(l)&&l.length)return l}catch(e){}return ICE}
var pc=null,mic=null,au=null,gid=null,call=null,myId=null,busy=false,run=0,api;
var $=function(s){return document.querySelector(s)};
function btn(){
  var t=$('#vc');if(!t)return;
  var incoming=!pc&&call&&call.from!==api.uid()&&!call.answer&&Date.now()-call.id<120000;
  t.textContent=pc?'📞 End':incoming?'📞 Join call':'🎤 Talk';
  $('#vm').hidden=!pc;if(mic)$('#vm').textContent=mic.getAudioTracks()[0].enabled?'Mute':'Unmute';
  return incoming}
function stop(tell){
  run++;busy=false;
  if(pc){pc.close();pc=null;if(tell)api.send(gid,null)}
  if(mic){mic.getTracks().forEach(function(t){t.stop()});mic=null}
  if(au)au.srcObject=null;myId=null;btn()}
function gathered(p){return new Promise(function(ok){if(p.iceGatheringState==='complete')return ok();
  p.addEventListener('icegatheringstatechange',function(){if(p.iceGatheringState==='complete')ok()});setTimeout(ok,6000)})}
async function start(){
  if(busy)return;busy=true;var r=++run,join=btn()?call:null;
  au=au||new Audio();au.autoplay=true;
  try{
    var m=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
    if(r!==run){m.getTracks().forEach(function(t){t.stop()});return}
    mic=m;var p=pc=new RTCPeerConnection({iceServers:await servers(),iceCandidatePoolSize:4});setTimeout(function(){if(p===pc&&p.connectionState!=='connected')api.toast('Still connecting… both players need a good signal')},15000);
    m.getTracks().forEach(function(t){p.addTrack(t,m)});
    p.ontrack=function(e){au.srcObject=e.streams[0];au.play().catch(function(){api.toast('Tap the screen to hear your friend');document.addEventListener('pointerdown',function(){au.play()},{once:true})})};
    p.onconnectionstatechange=function(){if(p!==pc)return;
      if(p.connectionState==='connected')api.toast('Voice connected');
      if(p.connectionState==='failed'){api.toast('Call could not connect. Try Wi-Fi.');stop(true)}};
    if(join){await p.setRemoteDescription({type:'offer',sdp:join.offer});await p.setLocalDescription(await p.createAnswer())}
    else await p.setLocalDescription(await p.createOffer());
    await gathered(p);if(r!==run)return;
    myId=join?join.id:Date.now();
    call=join?{id:myId,from:join.from,offer:join.offer,answer:p.localDescription.sdp}:{id:myId,from:api.uid(),offer:p.localDescription.sdp,answer:null};
    await api.send(gid,call);if(!join)api.toast('Calling your friend…')
  }catch(e){stop(false);api.toast(e.name==='NotAllowedError'?'Allow the microphone to talk':'Could not start the call')}
  busy=false;btn()}
window.VOICE={
  init:function(a){api=a;
    $('#vc').onclick=function(){if(pc)stop(true);else start()};
    $('#vm').onclick=function(){var t=mic&&mic.getAudioTracks()[0];if(t){t.enabled=!t.enabled;btn()}}},
  on:function(c,id){
    if(gid!==id){stop(true);gid=id;call=null}
    var old=call;call=c;
    if(pc&&myId){
      if(!c||c.id!==myId)stop(false);
      else if(c.answer&&c.from===api.uid()&&pc.signalingState==='have-local-offer')pc.setRemoteDescription({type:'answer',sdp:c.answer}).catch(function(){stop(true)})}
    if(btn()&&(!old||old.id!==c.id))api.toast('Your friend wants to talk. Tap Join call.')},
  stop:function(){stop(true)}};
})();
