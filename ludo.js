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
var NAMES=['Green','Red','Blue','Yellow'],COL=['#0b8a50','#e8351c','#17278f','#f7b519'],HUMAN=3;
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

/* ---------- UI: wooden board, two dice, computer / same phone / online ---------- */
var GEN=0,PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
var CSS='.lw{width:min(94vw,440px);padding:12px;border-radius:10px;background:repeating-linear-gradient(8deg,#e6c18a 0 7px,#d9ae72 7px 9px,#e9c794 9px 17px);box-shadow:0 14px 28px rgba(0,0,0,.4),inset 0 0 0 2px #b98b52}'
+'.lboard{position:relative;aspect-ratio:1;display:grid;grid-template:repeat(15,1fr)/repeat(15,1fr);background:#fff;border:2px solid #222}'
+'.lc{border:.5px solid #333;display:grid;place-items:center;font-size:min(4.6vw,21px);line-height:1;min-width:0;min-height:0}'
+'.lbase{position:absolute;width:40%;height:40%}.lbase b{position:absolute;inset:9%;border-radius:50%;background:#fff}'
+'.lsp{position:absolute;width:6.8%;aspect-ratio:1;border-radius:50%;transform:translate(-50%,-50%);border:5px solid;background:#fff}'
+'.lctr{position:absolute;left:40%;top:40%;width:20%;height:20%;background:conic-gradient(from -45deg,#e8351c 0 90deg,#17278f 0 180deg,#f7b519 0 270deg,#0b8a50 0)}'
+'.lctr s{position:absolute;inset:0;display:grid;place-items:center;text-decoration:none;color:#fff;font:700 9px sans-serif}'
+'.ltk{position:absolute;width:6.4%;transform:translate(-50%,-82%);transition:left .3s,top .3s;z-index:2;filter:drop-shadow(2px 3px 2px rgba(0,0,0,.45))}.ltk svg{display:block;width:100%}'
+'.ltk.can{z-index:3;cursor:pointer;animation:lbob .5s ease-in-out infinite alternate}@keyframes lbob{to{margin-top:-8px;filter:drop-shadow(0 0 5px #000)}}'
+'.ldrow{display:flex;gap:44px;justify-content:center;align-items:center;width:min(94vw,440px);height:132px;border-radius:18px;border:8px solid #8a5a2b;background:radial-gradient(circle,#1f8a55,#0d4f30);box-shadow:inset 0 6px 16px rgba(0,0,0,.55),0 8px 14px rgba(0,0,0,.3);touch-action:none}'
+'.ldie{position:relative;width:56px;height:56px;padding:0;border:0;background:none;cursor:grab;perspective:400px}'
+'.ldie:after{content:"";position:absolute;left:-4px;right:-10px;bottom:-14px;height:14px;border-radius:50%;background:rgba(0,0,0,.4);filter:blur(5px)}'
+'.ltilt,.lcube{position:absolute;inset:0;transform-style:preserve-3d;-webkit-transform-style:preserve-3d}.ltilt{transform:rotateX(-22deg) rotateY(-18deg);z-index:1}'
+'.lface{position:absolute;inset:0;border-radius:11px;background:radial-gradient(circle at 30% 25%,#fff,#f1ead9 60%,#cfc5ad);box-shadow:inset 0 0 5px rgba(90,70,40,.45);display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);padding:7px;backface-visibility:hidden;-webkit-backface-visibility:hidden}'
+'.lface i{border-radius:50%;margin:1px}.lface i.p{background:radial-gradient(circle at 60% 65%,#444,#050505);box-shadow:inset 0 2px 2px #000,0 1px 0 #fff}'
+'.lcore{position:absolute;inset:3px;background:#d8ceb6;border-radius:8px}'
+'.ldie.sel .lface{box-shadow:inset 0 0 0 3px #f6a21e}.ldie.used{opacity:.35}'
+'.lmsg{margin:0;font-weight:600;text-align:center;min-height:2.6em}.lnew{font:inherit;font-weight:600;padding:10px 18px;border-radius:12px;border:3px solid #111;background:#fff;cursor:pointer}';
function pawn(c){return'<svg viewBox="0 0 20 28"><path fill="'+c+'" d="M10 1a5 5 0 0 1 3 9c0 6 3 10 5 13v2c-2 3-14 3-16 0v-2c2-3 5-7 5-13a5 5 0 0 1 3-9z"/><ellipse cx="8" cy="4" rx="1.6" ry="2.2" fill="#fff" opacity=".6"/><path d="M8 11c0 6-2 10-3 13" stroke="#fff" stroke-width="1.5" opacity=".3" fill="none"/></svg>'}
function start(stage,lv,saved,api){
  var gen=++GEN,mp=api.mp,online=mp&&mp.online,S=saved||null,busy=false,els={};
  var alive=function(){return gen===GEN&&root.GD&&root.GD.cur==='ludo'};
  if(!document.getElementById('ludo-css')){var st=document.createElement('style');st.id='ludo-css';st.textContent=CSS;document.head.appendChild(st)}
  var seatOf=function(c){return S.act.length-1-S.act.indexOf(c)};
  var isHuman=function(c){return online?seatOf(c)===mp.seat:mp?true:c===HUMAN};
  var nm=function(c){return online?mp.names[seatOf(c)]:!mp&&c===HUMAN?'You':NAMES[c]};
  var save=function(){api.save(S,online?seatOf(S.turn):0,S.win!=null)};
  function fresh(n){S=newState(n,lv);S.d=[];save();build();loop()}
  function menu(){
    stage.innerHTML='<p>'+(mp?'How many players?':'How many opponents?')+'</p>'+[2,3,4].map(function(n){return'<button class="btn y" data-n="'+n+'">'+(mp?n:n-1)+'</button>'}).join('');
    [].forEach.call(stage.querySelectorAll('button'),function(b){b.onclick=function(){fresh(+b.dataset.n)}})}
  function pct(v){return v/15*100+'%'}
  function build(){
    var h='<div class="lw"><div class="lboard" id="lbd">',r,c,i;
    for(r=0;r<15;r++)for(c=0;c<15;c++){
      if((r<6||r>8)&&(c<6||c>8))continue;if(r>5&&r<9&&c>5&&c<9)continue;
      var bg='#fff',tx='',col='#fff';
      for(i=0;i<52;i++)if(PATH[i][0]===r&&PATH[i][1]===c){var si=START.indexOf(i);if(si>=0){bg=COL[si];tx='\u279c'}if(STAR.indexOf(i)>=0){tx='\u272a';col=COL[STAR.indexOf(i)]}}
      for(var q=0;q<4;q++)for(var j=0;j<5;j++)if(HOME[q][j][0]===r&&HOME[q][j][1]===c)bg=COL[q];
      h+='<div class="lc" style="grid-area:'+(r+1)+'/'+(c+1)+';background:'+bg+';color:'+col+'">'+tx+'</div>'}
    for(var b=0;b<4;b++){var o=BASE0[b];h+='<div class="lbase" style="left:'+pct(o[1])+';top:'+pct(o[0])+';background:'+COL[b]+'"><b></b></div>';
      SPOT.forEach(function(s){h+='<i class="lsp" style="border-color:'+COL[b]+';left:'+pct(o[1]+s[1]+.5)+';top:'+pct(o[0]+s[0]+.5)+'"></i>'})}
    h+='<div class="lctr"><s>HOME</s></div></div></div><p class="lmsg" id="lm"></p><div class="ldrow"><button class="ldie" aria-label="Die 1"></button><button class="ldie" aria-label="Die 2"></button></div>'+(online?'':'<button class="lnew" id="ln">New game</button>');
    stage.innerHTML=h;els={};
    S.act.forEach(function(c){for(var k=0;k<4;k++){var t=document.createElement('i');t.className='ltk';t.innerHTML=pawn(COL[c]);t.onclick=tap.bind(null,c,k);stage.querySelector('#lbd').appendChild(t);els[c+'-'+k]=t}});
    [].forEach.call(stage.querySelectorAll('.ldie'),function(d,i){d.innerHTML=cube();
      var act=function(dx,dy){if(!isHuman(S.turn)||busy||S.win!=null)return;if(S.ph==='roll')roll(dx,dy);else if(S.d[i]){S.sel=i;show()}};
      d.onpointerdown=function(e){var x=e.clientX,y=e.clientY;addEventListener('pointerup',function(u){act(u.clientX-x,u.clientY-y)},{once:true})};
      d.onclick=function(e){if(!e.detail)act()}});
    var n=stage.querySelector('#ln');if(n)n.onclick=function(){gen=++GEN;start(stage,lv,null,api)}}
  function opts(i){if(!S.d[i])return[];S.dice=S.d[i];return legalMoves(S)}
  var ROT=[0,[0,0],[-90,0],[0,-90],[0,90],[90,0],[0,180]],SIDE=[0,'rotateY(0deg)','rotateX(90deg)','rotateY(90deg)','rotateY(-90deg)','rotateX(-90deg)','rotateY(180deg)'];
  function rot(n){return'rotateX('+ROT[n][0]+'deg) rotateY('+ROT[n][1]+'deg)'}
  function cube(){var h='<span class="ltilt"><span class="lcube">';
    for(var o=0;o<3;o++)h+='<span class="lcore" style="transform:'+['','rotateY(90deg)','rotateX(90deg)'][o]+'"></span>';
    for(var n=1;n<7;n++){h+='<span class="lface" style="transform:'+SIDE[n]+' translateZ(28px)">';for(var p=0;p<9;p++)h+='<i'+(PIPS[n].indexOf(p)>=0?' class="p"':'')+'></i>';h+='</span>'}
    return h+'</span></span>'}
  function dice(){[].forEach.call(stage.querySelectorAll('.ldie'),function(d,i){var n=(S.shown||[6,5])[i],on=S.ph==='move';
    d.querySelector('.lcube').style.transform=rot(n);d.setAttribute('aria-label','Die '+(i+1)+' showing '+n);
    d.classList.toggle('used',on&&!S.d[i]);d.classList.toggle('sel',on&&S.sel===i&&!!S.d[i])})}
  function key(){return S.id+':'+S.rn}
  function toss(dx,dy,then){
    busy=true;root.GD.rolled=key();SFX.p('dice');if(navigator.vibrate)navigator.vibrate([20,60,20,90,15]);
    var tray=stage.querySelector('.ldrow');dice();[].forEach.call(tray.children,function(d){d.classList.remove('sel','used')});
    [].forEach.call(tray.children,function(d,i){
      var n=S.shown[i],sx=(i?-1:1)*(Math.random()<.5?1:-1),x=Math.max(-70,Math.min(70,dx||(i?40:-40))),y=Math.max(-40,Math.min(40,dy||-30)),T=1200+i*130;
      d.querySelector('.lcube').animate([{transform:'rotateX('+(ROT[n][0]-1080*sx)+'deg) rotateY('+(ROT[n][1]+720*sx)+'deg) rotateZ('+360*sx+'deg)'},{transform:rot(n)+' rotateZ(0deg)'}],{duration:T,easing:'cubic-bezier(.15,.6,.25,1)'});
      d.animate([{transform:'translate('+(-x)+'px,'+(-y)+'px) scale(1.15)'},{transform:'translate('+x*.5+'px,-48px) scale(1.5)',offset:.28},{transform:'translate('+x*.7+'px,14px) scale(1)',offset:.52},{transform:'translate('+x*.3+'px,-20px) scale(1.18)',offset:.68},{transform:'translate('+x*.1+'px,5px) scale(1)',offset:.82},{transform:'translate(0,-5px)',offset:.91},{transform:'none'}],{duration:T,easing:'linear'})});
    setTimeout(function(){if(!alive())return;busy=false;then()},1380)}
  function place(){
    var mv=S.ph==='move'&&isHuman(S.turn)&&!busy?opts(S.sel):[],g={};
    S.act.forEach(function(c){S.tk[c].forEach(function(rel,k){var p=rel<0?[BASE0[c][0]+SPOT[k][0],BASE0[c][1]+SPOT[k][1]]:rel<=50?PATH[ab(c,rel)]:rel<=55?HOME[c][rel-51]:CEN[c];(g[p]=g[p]||[]).push([c,k,p])})});
    for(var key in g)g[key].forEach(function(x,i){var el=els[x[0]+'-'+x[1]],off=(i-(g[key].length-1)/2)*.25;el.style.left=pct(x[2][1]+.5+off);el.style.top=pct(x[2][0]+.5);el.className='ltk'+(x[0]===S.turn&&mv.indexOf(x[1])>=0?' can':'')})}
  function say(t){stage.querySelector('#lm').textContent=t}
  function show(){dice();place();say((S.msg?S.msg+' ':'')+(isHuman(S.turn)?nm(S.turn)+(S.ph==='roll'?': tap or swipe the dice.':': pick a die, then a token.'):nm(S.turn)+'’s turn…'))}
  function loop(){
    if(!alive())return;
    if(S.win!=null){dice();place();say(nm(S.win)+' won the game!');api.finish(isHuman(S.win)?'win':'loss','Ludo: '+nm(S.win)+' won',S.id);return}
    if(S.ph==='move'&&S.rn&&root.GD.rolled!==key()){place();say(nm(S.turn)+' is rolling…');return toss(0,0,loop)}
    show();
    if(S.ph==='move')step();else if(!mp&&S.turn!==HUMAN)setTimeout(function(){if(alive())roll()},700)}
  function roll(dx,dy){
    if(busy||S.ph!=='roll')return;
    var rnd=function(){return 1+Math.random()*6|0};
    S.d=[rnd(),rnd()];S.shown=S.d.slice();S.six=S.d[0]===6&&S.d[1]===6;S.sel=0;S.ph='move';S.rn=(S.rn||0)+1;S.msg='';root.GD.rolled=key();save();
    say('Rolling…');toss(dx,dy,function(){S.msg='Rolled '+S.d[0]+' and '+S.d[1]+'.';step()})}
  function step(){
    var a=opts(0),b=opts(1);
    if(!a.length&&!b.length){busy=true;show();setTimeout(function(){if(alive())end()},1100);return}
    if(!(S.sel===0?a:b).length)S.sel=a.length?0:1;
    show();
    if(!mp&&S.turn!==HUMAN){busy=true;setTimeout(function(){if(!alive())return;busy=false;var i=a.length&&(!b.length||S.d[0]>=S.d[1])?0:1;S.dice=S.d[i];move(i,aiPick(S,lv,legalMoves(S)))},700)}}
  function tap(c,k){
    if(busy||S.ph!=='move'||c!==S.turn||!isHuman(c))return;
    var i=S.sel;if(opts(i).indexOf(k)<0)i=1-i;if(opts(i).indexOf(k)<0)return;move(i,k)}
  function move(i,k){
    S.dice=S.d[i];var ev=doMove(S,k);S.d[i]=0;if(ev.cap&&root.GD.float)root.GD.float('😂');S.msg=ev.cap?nm(S.turn)+' captured a token!':ev.home?'Token home!':'';
    SFX.p(ev.cap?'capture':'move');save();if(S.win!=null)return loop();step()}
  function end(){
    busy=false;nextTurn(S,S.six);S.msg=S.six?'Double six, roll again!':'';S.d=[];S.ph='roll';save();loop()}
  if(S){S.d=S.d||[];S.shown=S.shown||[6,5];if(S.ph==='move'&&!S.d.some(Boolean))S.ph='roll';build();loop()}else if(online)fresh(mp.names.length);else menu();
}

var API={title:'Ludo',start:start,E:{newState:newState,legalMoves:legalMoves,doMove:doMove,nextTurn:nextTurn,aiPick:aiPick,PATH:PATH,HOME:HOME,START:START}};
if(root.GD)root.GD.mods.ludo=API;
if(typeof module!=='undefined')module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
