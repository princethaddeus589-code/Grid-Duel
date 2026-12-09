/* Grid Duel - Ludo. You play Blue (bottom-left) against 1-3 computer players. Levels: easy / normal / hard. */
(function(root){
'use strict';
var PATH=[];
function seg(r,c,dr,dc,n){for(var i=0;i<n;i++)PATH.push([r+dr*i,c+dc*i])}
seg(6,1,0,1,5);seg(5,6,-1,0,6);seg(0,7,0,1,2);seg(1,8,1,0,5);seg(6,9,0,1,6);seg(7,14,1,0,2);
seg(8,13,0,-1,5);seg(9,8,1,0,6);seg(14,7,0,-1,2);seg(13,6,-1,0,5);seg(8,5,0,-1,6);seg(7,0,-1,0,2);
var START=[0,13,26,39],SAFE=[0,8,13,21,26,34,39,47],STAR=[8,21,34,47];
var HOME=[[1,2,3,4,5].map(function(c){return[7,c]}),[1,2,3,4,5].map(function(r){return[r,7]}),[13,12,11,10,9].map(function(c){return[7,c]}),[13,12,11,10,9].map(function(r){return[r,7]})];
var CEN=[[7,6],[6,7],[7,8],[8,7]],BASE0=[[0,0],[0,9],[9,9],[9,0]],SPOT=[[1.5,1.5],[1.5,3.5],[3.5,1.5],[3.5,3.5]];
var NAMES=['Red','Green','Yellow','Blue'],COL=['#e53935','#43a047','#fdd835','#1e88e5'],HUMAN=3;
var ACT={2:[1,3],3:[0,1,3],4:[0,1,2,3]};
var isSafe=function(a){return SAFE.indexOf(a)>=0};
var ab=function(c,rel){return(START[c]+rel)%52};

/* ---------- engine ---------- */
function newState(n,lv){
  var tk=[];for(var c=0;c<4;c++)tk.push([-1,-1,-1,-1]);
  return{n:n,act:ACT[n],tk:tk,turn:HUMAN,dice:0,ph:'roll',msg:'',win:null,lv:lv,id:Date.now()}}
function legalMoves(S){
  var out=[],r=S.tk[S.turn];
  for(var k=0;k<4;k++){if(r[k]===-1){if(S.dice===6)out.push(k)}else if(r[k]+S.dice<=56)out.push(k)}
  return out}
function captureAt(S,c,nr){
  var res=[];if(nr<0||nr>50)return res;
  var a=ab(c,nr);if(isSafe(a))return res;
  S.act.forEach(function(o){if(o===c)return;S.tk[o].forEach(function(r,j){if(r>=0&&r<=50&&ab(o,r)===a)res.push([o,j])})});
  return res}
function doMove(S,k){
  var c=S.turn,r=S.tk[c][k],nr=r===-1?0:r+S.dice;
  var caps=captureAt(S,c,nr);
  caps.forEach(function(x){S.tk[x[0]][x[1]]=-1});
  S.tk[c][k]=nr;
  var home=nr===56;
  if(S.tk[c].every(function(x){return x===56}))S.win=c;
  return{cap:caps.length,home:home,out:r===-1,extra:S.dice===6||caps.length>0||home}}
function nextTurn(S,extra){
  if(extra&&S.win==null)return;
  var i=S.act.indexOf(S.turn);S.turn=S.act[(i+1)%S.act.length]}
function threatened(S,c,rel){
  if(rel<0||rel>50)return 0;var a=ab(c,rel);if(isSafe(a))return 0;var n=0;
  S.act.forEach(function(o){if(o===c)return;S.tk[o].forEach(function(r){if(r>=0&&r<=50){var d=(a-ab(o,r)+52)%52;if(d>=1&&d<=6)n++}})});
  return n}
function aiPick(S,lv,ms){
  if(lv==='easy'||ms.length===1)return ms[Math.random()*ms.length|0];
  var c=S.turn,best=-1e9,pick=[];
  ms.forEach(function(k){
    var r=S.tk[c][k],nr=r===-1?0:r+S.dice,s=Math.random();
    var caps=captureAt(S,c,nr);
    if(nr===56)s+=60;
    if(caps.length)s+=50+Math.max.apply(null,caps.map(function(x){return S.tk[x[0]][x[1]]}))*0.5;
    if(r===-1)s+=40;
    if(nr>50)s+=25;
    if(isSafe(ab(c,nr))&&nr<=50)s+=10;
    s+=nr*0.3;
    if(lv==='hard'){
      if(r>=0&&threatened(S,c,r)&&!(nr<=50&&threatened(S,c,nr)))s+=28;
      if(nr<=50)s-=threatened(S,c,nr)*(20+nr*0.4);
      if(r>=0&&nr>50)s+=10}
    if(s>best){best=s;pick=[k]}else if(s===best)pick.push(k)});
  return pick[Math.random()*pick.length|0]}

/* ---------- UI ---------- */
var GEN=0;
function css(id,t){if(typeof document==='undefined'||document.getElementById(id))return;var s=document.createElement('style');s.id=id;s.textContent=t;document.head.appendChild(s)}
var CSS='.lmenu{margin:0;font-weight:600;font-size:1.2rem}.lrow{display:flex;gap:10px;width:100%}'
+'.lbar{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}'
+'.lchip{display:flex;align-items:center;gap:6px;background:#fff;border:3px solid #111;border-radius:12px;padding:4px 10px;font-weight:600;font-size:.9rem;opacity:.6}'
+'.lchip i{width:14px;height:14px;border-radius:50%;border:2px solid #111;display:block}'
+'.lchip.on{opacity:1;box-shadow:0 3px 0 #111;transform:translateY(-2px)}'
+'.lboard{position:relative;width:min(92vw,440px);aspect-ratio:1;display:grid;grid-template-columns:repeat(15,1fr);background:#fff;border:4px solid #111;border-radius:10px;overflow:hidden;box-shadow:0 8px 0 #111}'
+'.lc{border:1px solid rgba(0,0,0,.16);display:grid;place-items:center;font-size:min(3.2vw,13px);color:rgba(0,0,0,.45);background:#fff}'
+'.lb0{background:#e53935}.lb1{background:#43a047}.lb2{background:#fdd835}.lb3{background:#1e88e5}'
+'.lin{background:#fff;border-color:transparent}'
+'.ls0,.lh0{background:#e53935}.ls1,.lh1{background:#43a047}.ls2,.lh2{background:#fdd835}.ls3,.lh3{background:#1e88e5}'
+'.lsp{position:absolute;width:6.6%;aspect-ratio:1;border-radius:50%;transform:translate(-50%,-50%);background:rgba(0,0,0,.12);border:2px solid rgba(0,0,0,.25)}'
+'.lctr{position:absolute;left:40%;top:40%;width:20%;height:20%;background:conic-gradient(from -45deg,#43a047 0 90deg,#fdd835 0 180deg,#1e88e5 0 270deg,#e53935 0);border:1px solid rgba(0,0,0,.3)}'
+'.ltk{position:absolute;width:5.6%;aspect-ratio:1;border-radius:50%;transform:translate(-50%,-50%);transition:left .28s ease,top .28s ease;border:2px solid rgba(0,0,0,.7);box-shadow:0 2px 3px rgba(0,0,0,.45),inset 0 3px 0 rgba(255,255,255,.4),inset 0 -3px 0 rgba(0,0,0,.2);z-index:2}'
+'.ltk.can{z-index:3;cursor:pointer;animation:lpulse .6s ease-in-out infinite alternate}'
+'@keyframes lpulse{from{box-shadow:0 0 0 0 rgba(255,255,255,.95),0 2px 3px rgba(0,0,0,.45)}to{box-shadow:0 0 0 6px rgba(0,0,0,.55),0 2px 3px rgba(0,0,0,.45)}}'
+'.ldrow{display:flex;align-items:center;gap:14px;width:min(92vw,440px)}'
+'.ldie{flex:none;width:72px;height:72px;border-radius:14px;background:#fff;border:3px solid #111;box-shadow:0 5px 0 #111;display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);padding:9px;cursor:pointer}'
+'.ldie i{border-radius:50%;background:#111;visibility:hidden}.ldie i.p{visibility:visible}'
+'.ldie.go{animation:lshake .5s}.ldie:disabled{cursor:default;opacity:.85}'
+'@keyframes lshake{25%{transform:rotate(-14deg) scale(1.08)}50%{transform:rotate(12deg) scale(1.08)}75%{transform:rotate(-8deg)}}'
+'.lmsg{margin:0;font-weight:600;font-size:1.05rem;flex:1}'
+'.lnew{font:inherit;font-weight:600;padding:10px 18px;border-radius:12px;border:3px solid #111;background:#fff;cursor:pointer}';
var PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};

function start(stage,lv,saved,api){
  var gen=++GEN,alive=function(){return gen===GEN&&root.GD&&root.GD.cur==='ludo'};
  var S=saved||null,busy=false,els={},cn=function(c,k){return c+'-'+k};
  css('ludo-css',CSS);
  if(S){S.lv=lv;S.ph='roll';S.dice=0;build();loop()}else menu();

  function menu(){
    stage.innerHTML='<p class="lmenu">How many opponents?</p><div class="lrow"><button class="btn c" data-n="2">1</button><button class="btn y" data-n="3">2</button><button class="btn" data-n="4">3</button></div>';
    [].forEach.call(stage.querySelectorAll('button'),function(b){b.onclick=function(){S=newState(+b.dataset.n,lv);api.save(S);build();loop()}})}
  function build(){
    var h='<div class="lbar" id="lbar"></div><div class="lboard" id="lbd">';
    for(var r=0;r<15;r++)for(var c=0;c<15;c++){
      var cls='lc',txt='',bc=-1;
      if(r<6&&c<6)bc=0;else if(r<6&&c>8)bc=1;else if(r>8&&c>8)bc=2;else if(r>8&&c<6)bc=3;
      if(bc>=0){cls+=' lb'+bc;var o=BASE0[bc];if(r>=o[0]+1&&r<=o[0]+4&&c>=o[1]+1&&c<=o[1]+4)cls+=' lin'}
      else if(r>=6&&r<=8&&c>=6&&c<=8){cls+=' lin'}
      else{
        for(var i=0;i<52;i++)if(PATH[i][0]===r&&PATH[i][1]===c){
          var si=START.indexOf(i);if(si>=0){cls+=' ls'+si}
          if(STAR.indexOf(i)>=0)txt='\u2605';
          }
        for(var q=0;q<4;q++)for(var j=0;j<5;j++)if(HOME[q][j][0]===r&&HOME[q][j][1]===c)cls+=' lh'+q}
      h+='<div class="'+cls+'">'+txt+'</div>'}
    for(var b=0;b<4;b++)SPOT.forEach(function(s,k){var p=[BASE0[b][0]+s[0],BASE0[b][1]+s[1]];h+='<i class="lsp" style="left:'+(p[1]+.5)/15*100+'%;top:'+(p[0]+.5)/15*100+'%"></i>'});
    h+='<i class="lctr"></i></div><div class="ldrow"><button class="ldie" id="ld" aria-label="Roll dice"></button><p class="lmsg" id="lm"></p></div><button class="lnew" id="ln">New game</button>';
    stage.innerHTML=h;
    var bd=stage.querySelector('#lbd');els={};
    S.act.forEach(function(c){for(var k=0;k<4;k++){var t=document.createElement('i');t.className='ltk';t.style.background=COL[c];t.onclick=function(kk,cc){return function(){humanMove(cc,kk)}}(k,c);bd.appendChild(t);els[cn(c,k)]=t}});
    stage.querySelector('#ld').onclick=humanRoll;
    stage.querySelector('#ln').onclick=function(){busy=false;S=null;menu()};
    place();dice(S.dice||0);chips()}
  function chips(){
    stage.querySelector('#lbar').innerHTML=S.act.map(function(c){return'<span class="lchip'+(S.turn===c?' on':'')+'"><i style="background:'+COL[c]+'"></i>'+(c===HUMAN?'You':NAMES[c])+'</span>'}).join('')}
  function place(movable){
    var groups={};
    S.act.forEach(function(c){S.tk[c].forEach(function(rel,k){
      var p=rel<0?[BASE0[c][0]+SPOT[k][0],BASE0[c][1]+SPOT[k][1]]:rel<=50?PATH[ab(c,rel)]:rel<=55?HOME[c][rel-51]:CEN[c];
      var key=p[0]+','+p[1];(groups[key]=groups[key]||[]).push([c,k,p,rel])})});
    Object.keys(groups).forEach(function(key){
      var g=groups[key],n=g.length;
      g.forEach(function(x,i){
        var el=els[cn(x[0],x[1])],off=x[3]<0?0:(i-(n-1)/2)*0.22;
        el.style.left=((x[2][1]+.5+off)/15*100)+'%';el.style.top=((x[2][0]+.5+(x[3]<0?0:-off*0.6))/15*100)+'%';
        el.className='ltk'+(movable&&x[0]===S.turn&&movable.indexOf(x[1])>=0?' can':'')})})}
  function dice(n){
    var d=stage.querySelector('#ld');if(!d)return;
    var h='';for(var i=0;i<9;i++)h+='<i'+((PIPS[n]||[]).indexOf(i)>=0?' class="p"':'')+'></i>';d.innerHTML=h}
  function say(t){var m=stage.querySelector('#lm');if(m)m.textContent=t}
  function nm(c){return c===HUMAN?'You':NAMES[c]}

  function loop(){
    if(!alive())return;
    chips();place();
    if(S.win!=null){
      say(S.win===HUMAN?'You win! All four tokens are home.':NAMES[S.win]+' wins.');
      api.finish(S.win===HUMAN?'win':'loss','Ludo ('+S.lv+'): '+(S.win===HUMAN?'You won':NAMES[S.win]+' won'),S.id);
      var nb=stage.querySelector('#ln');if(nb){nb.textContent='Rematch';nb.onclick=function(){busy=false;S=newState(S.n,lv);api.save(S);build();loop()}}
      return}
    var d=stage.querySelector('#ld');if(d)d.disabled=S.turn!==HUMAN;
    if(S.turn===HUMAN){say(S.msg||'Your turn. Tap the dice.')}
    else{say(S.msg||NAMES[S.turn]+' is rolling…');setTimeout(function(){if(alive())roll()},800)}}
  function humanRoll(){if(S.turn===HUMAN&&S.ph==='roll'&&!busy)roll()}
  function roll(){
    if(busy||S.ph!=='roll'||S.win!=null)return;
    busy=true;var d=stage.querySelector('#ld'),t=0;d.classList.add('go');
    var iv=setInterval(function(){dice(1+Math.random()*6|0);if(++t>=6||!alive()){clearInterval(iv);if(!alive())return;
      d.classList.remove('go');S.dice=1+Math.random()*6|0;S.ph='move';dice(S.dice);busy=false;afterRoll()}},80)}
  function afterRoll(){
    var ms=legalMoves(S),who=nm(S.turn);
    if(!ms.length){S.msg=who+(S.turn===HUMAN?' rolled ':' rolled ')+S.dice+'. No move.';say(S.msg);api.save(S);
      setTimeout(function(){if(!alive())return;nextTurn(S,false);S.dice=0;S.ph='roll';S.msg='';api.save(S);dice(0);loop()},1000);return}
    S.msg='';
    if(S.turn===HUMAN){
      var same=ms.every(function(k){return S.tk[HUMAN][k]===S.tk[HUMAN][ms[0]]});
      if(ms.length===1||same){say('You rolled '+S.dice+'.');setTimeout(function(){if(alive())move(ms[0])},450)}
      else{say('You rolled '+S.dice+'. Tap a glowing token.');place(ms)}
    }else{
      say(NAMES[S.turn]+' rolled '+S.dice+'.');
      setTimeout(function(){if(alive())move(aiPick(S,S.lv,ms))},700)}}
  function humanMove(c,k){
    if(busy||S.turn!==HUMAN||S.ph!=='move'||c!==HUMAN)return;
    if(legalMoves(S).indexOf(k)<0)return;
    move(k)}
  function move(k){
    if(S.ph!=='move')return;
    S.ph='moved';var who=nm(S.turn),ev=doMove(S,k);
    place();
    S.msg=ev.cap?who+' captured '+(ev.cap>1?ev.cap+' tokens':'a token')+'!':ev.home?who+' got a token home!':'';
    say(S.msg||who+' moved.');api.save(S);
    setTimeout(function(){
      if(!alive())return;
      nextTurn(S,ev.extra);S.dice=0;S.ph='roll';
      if(ev.extra&&S.win==null)S.msg=who+' plays again.';else S.msg='';
      api.save(S);dice(0);loop()},650)}
}

var API={title:'Ludo',start:start,E:{newState:newState,legalMoves:legalMoves,doMove:doMove,nextTurn:nextTurn,aiPick:aiPick,PATH:PATH,HOME:HOME,START:START}};
if(root.GD)root.GD.mods.ludo=API;
if(typeof module!=='undefined')module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
