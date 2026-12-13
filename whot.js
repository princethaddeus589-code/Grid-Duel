/* Grid Duel - Whot. Rules: match shape or number. 1 Hold on, 2 Pick two, 5 Pick three (same number can be stacked),
   8 Suspension, 14 General market, 20 Whot (choose a shape). First to empty their hand wins. Levels: easy / normal / hard. */
(function(root){
'use strict';
var SHAPES=['circle','triangle','cross','square','star'];
var NUMS={circle:[1,2,3,4,5,7,8,10,11,12,13,14],triangle:[1,2,3,4,5,7,8,10,11,12,13,14],cross:[1,2,3,5,7,10,11,13,14],square:[1,2,3,5,7,10,11,13,14],star:[1,2,3,4,5,7,8]};
var SPECIAL=[1,2,5,8,14,20],SNAME={1:'Hold on',2:'Pick two',5:'Pick three',8:'Suspension',14:'General market',20:'Whot'};
var COLOR={circle:'#c1272d',triangle:'#1f7a3a',cross:'#6a2c91',square:'#1b5fa8',star:'#e08a00'};
var SVG={circle:'<circle cx="12" cy="12" r="9"/>',triangle:'<polygon points="12,3 22,21 2,21"/>',cross:'<path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z"/>',square:'<rect x="3" y="3" width="18" height="18" rx="1.5"/>',star:'<polygon points="12,2 15,9 22,9.5 16.5,14 18.5,21.5 12,17.5 5.5,21.5 7.5,14 2,9.5 9,9"/>'};

/* ---------- engine ---------- */
function deck(){var d=[];SHAPES.forEach(function(s){NUMS[s].forEach(function(n){d.push({s:s,n:n})})});for(var i=0;i<5;i++)d.push({s:'whot',n:20});return d}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.random()*(i+1)|0,t=a[i];a[i]=a[j];a[j]=t}return a}
function label(c){return c.n===20?'Whot 20':c.s+' '+c.n}
function newState(np,lv){
  var d=shuffle(deck()),pl=[],i,r;
  for(i=0;i<np;i++)pl.push({name:i===0?'You':(np===2?'Computer':'Computer '+i),ai:i>0,hand:[]});
  for(r=0;r<6;r++)pl.forEach(function(p){p.hand.push(d.pop())});
  var j=0;while(SPECIAL.indexOf(d[j].n)>=0)j++;
  var first=d.splice(j,1)[0];
  return{pl:pl,draw:d,disc:[first],turn:0,pend:{n:0,t:0},want:null,over:null,msg:'Your turn. Match the shape or the number.',lv:lv,id:Date.now()}}
function top(S){return S.disc[S.disc.length-1]}
function can(S,c){
  if(S.gm&&S.gm.length)return false;
  if(S.pend.n>0)return c.n===S.pend.t;
  if(c.n===20)return true;
  if(S.want)return c.s===S.want;
  var t=top(S);return c.s===t.s||c.n===t.n}
function take(S,p,n){
  var g=0;
  for(var i=0;i<n;i++){
    if(!S.draw.length){if(S.disc.length<=1)break;var t=S.disc.pop();S.draw=shuffle(S.disc);S.disc=[t]}
    p.hand.push(S.draw.pop());g++}
  return g}
/* The game never ends when the market runs out: used cards are reshuffled (see take). Play continues until a player empties their hand. */
function endIfEmpty(S){return false}
var WORDS=['','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen'];
function announce(c,n){return c.n===2||c.n===5?'PICK '+(WORDS[n]||n).toUpperCase()+'!':c.n===1?'HOLD ON!':c.n===8?'SUSPENSION!':c.n===14?'GENERAL MARKET!':c.n===20?'WHOT!':''}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return'&#'+c.charCodeAt(0)+';'})}
function adv(S,skip){S.turn=(S.turn+1+(skip?1:0))%S.pl.length}
function play(S,idx,shape){
  var p=S.pl[S.turn],c=p.hand.splice(idx,1)[0],again=false,skip=false;
  S.disc.push(c);S.want=null;
  S.msg=p.name+' played '+label(c)+(SNAME[c.n]?' - '+SNAME[c.n]+'!':'.');
  if(c.n===1)again=true;
  else if(c.n===2)S.pend={n:S.pend.n+2,t:2};
  else if(c.n===5)S.pend={n:S.pend.n+3,t:5};
  else if(c.n===8)skip=true;
  else if(c.n===14){S.owner=S.turn;S.gm=[];for(var k=1;k<S.pl.length;k++)S.gm.push((S.turn+k)%S.pl.length);again=true}
  else if(c.n===20){S.want=shape||SHAPES[Math.random()*5|0];S.msg+=' Shape: '+S.want+'.'}
  var L=[],an=announce(c,S.pend.n),left=p.hand.length;if(an)L.push(an);if(c.n===20)L.push('I NEED '+String(S.want).toUpperCase()+'!');
  if(left===0)L.push('CHECK UP!');else if(left===1)L.push('LAST CARD!');else if(left===2)L.push('WARNING! TWO CARDS LEFT');
  S.ann=L.length?{id:Math.random(),t:L}:null;
  if(endIfEmpty(S)){S.ann={id:Math.random(),t:L.concat('CHECK UP!')};return}
  if(p.hand.length===0){S.over=S.turn;S.msg=p.name+(S.turn===0?' win!':' wins!');S.wins=S.wins||S.pl.map(function(){return 0});S.wins[S.turn]++;var lo=0,mx=-1;S.pl.forEach(function(q,i){if(i!==S.turn&&q.hand.length>mx){mx=q.hand.length;lo=i}});S.loser=lo;return}
  if(p.hand.length===1)S.msg+=' '+p.name+': last card!';
  if(!again)adv(S,skip);
  if(S.gm&&S.gm.length){S.turn=S.gm[0];S.msg+=' Everyone else: pick one from the market.'}}
function market(S){
  if(S.gm&&S.gm.length){var q=S.pl[S.turn];take(S,q,1);S.msg=q.name+' picked from general market.';S.gm.shift();S.turn=S.gm.length?S.gm[0]:S.owner;endIfEmpty(S);return}
  var p=S.pl[S.turn],n=S.pend.n||1,g=take(S,p,n);
  S.msg=p.name+' picked '+g+' card'+(g===1?'':'s')+'.';S.pend={n:0,t:0};if(endIfEmpty(S))return;adv(S,false)}
function bestShape(hand,skipIdx){
  var cnt={};hand.forEach(function(c,i){if(i!==skipIdx&&c.s!=='whot')cnt[c.s]=(cnt[c.s]||0)+1});
  var best=null,bn=0;Object.keys(cnt).forEach(function(s){if(cnt[s]>bn){bn=cnt[s];best=s}});
  return best||SHAPES[Math.random()*5|0]}
function aiAct(S,lv){
  var p=S.pl[S.turn],opts=[];
  p.hand.forEach(function(c,i){if(can(S,c))opts.push({c:c,i:i})});
  if(!opts.length)return{draw:1};
  if(lv==='easy'){
    if(!S.pend.n&&Math.random()<0.2)return{draw:1};
    var o=opts[Math.random()*opts.length|0];return{idx:o.i,shape:SHAPES[Math.random()*5|0]}}
  var minOpp=99;S.pl.forEach(function(q,i){if(i!==S.turn&&q.hand.length<minOpp)minOpp=q.hand.length});
  var best=-1e9,pick=null;
  opts.forEach(function(o){
    var c=o.c,s=Math.random();
    s+=c.n===20?-30:c.n/3;
    if([1,2,5,8,14].indexOf(c.n)>=0)s+=lv==='hard'?(minOpp<=3?14:4):6;
    var same=0;p.hand.forEach(function(x,i){if(i!==o.i&&x.s===c.s)same++});
    s+=same*(lv==='hard'?2:1);
    if(c.n===20&&(p.hand.length<=2||opts.length===1))s+=40;
    if(S.pend.n>0)s+=20;
    if(lv==='hard'&&c.n===14&&p.hand.length<=3)s+=8;
    if(s>best){best=s;pick=o}});
  return{idx:pick.i,shape:bestShape(p.hand,pick.i)}}

/* ---------- UI ---------- */
var GEN=0;
function css(id,t){if(typeof document==='undefined'||document.getElementById(id))return;var s=document.createElement('style');s.id=id;s.textContent=t;document.head.appendChild(s)}
var CSS='.wmenu{margin:0;font-weight:600;font-size:1.2rem}.wrow{display:flex;gap:10px;width:100%}'
+'.wt{width:100%;display:flex;flex-direction:column;gap:14px;align-items:center}'
+'.wseats{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}'
+'.wseat{background:#fff;border:3px solid #111;border-radius:12px;padding:6px 10px;font-weight:600;font-size:.95rem;min-width:88px;text-align:center;opacity:.75}'
+'.wseat.on{opacity:1;background:#ffb319;box-shadow:0 4px 0 #111}'
+'.wseat small{display:block;font-weight:400}'
+'.wmid{display:flex;gap:22px;align-items:center;justify-content:center}'
+'.wc{width:66px;height:96px;border-radius:10px;background:#fff7ea;border:3px solid #a4161a;position:relative;flex:none;box-shadow:0 3px 0 rgba(0,0,0,.35);font-family:inherit;padding:0;color:#a4161a}'
+'.wc .n{position:absolute;font-weight:700;font-size:15px;line-height:1}.wc .n1{top:4px;left:6px}.wc .n2{bottom:4px;right:6px;transform:rotate(180deg)}'
+'.wc svg{position:absolute;left:50%;top:50%;width:36px;height:36px;transform:translate(-50%,-50%)}'
+'.wc.whot{background:#a4161a;color:#fff;display:grid;place-items:center;font-weight:700;font-size:13px;letter-spacing:1px}'
+'.wc.whot .n{color:#fff}'
+'.wc.back{background:repeating-linear-gradient(45deg,#a4161a 0 8px,#8b1015 8px 16px);color:#fff;display:grid;place-items:center;font-weight:700;font-size:13px;letter-spacing:1px;cursor:pointer}'
+'.wc.back.ok{animation:wpulse .7s ease-in-out infinite alternate}'
+'@keyframes wpulse{from{box-shadow:0 3px 0 rgba(0,0,0,.35)}to{box-shadow:0 3px 0 rgba(0,0,0,.35),0 0 0 6px rgba(255,179,25,.9)}}'
+'.whand{display:flex;gap:8px;overflow-x:auto;padding:16px 10px 12px;width:100%;scroll-snap-type:x proximity;align-items:flex-end}'
+'.whand .wc{cursor:pointer;scroll-snap-align:center}.whand .wc.dim{opacity:.45;cursor:default}.whand .wc.ok{transform:translateY(-10px);box-shadow:0 8px 0 rgba(0,0,0,.25)}'
+'.wmsg{margin:0;font-weight:600;text-align:center;min-height:2.6em;font-size:1.05rem}'
+'.wbadge{font-weight:600;font-size:.9rem;background:#111;color:#fff;border-radius:10px;padding:3px 10px;display:flex;align-items:center;gap:6px}'
+'.wbadge svg{width:16px;height:16px}'
+'.wshape{position:fixed;inset:0;background:rgba(0,0,0,.6);display:grid;place-items:center;z-index:8}'
+'.wshape div{background:#fff;border:4px solid #111;border-radius:16px;padding:14px;display:flex;gap:10px;flex-wrap:wrap;justify-content:center;max-width:320px}'
+'.wshape p{width:100%;margin:0 0 4px;text-align:center;font-weight:700}'
+'.wshape button{width:54px;height:54px;border-radius:12px;border:3px solid #111;background:#fff7ea;cursor:pointer;padding:8px}'
+'.wnew{font:inherit;font-weight:600;padding:10px 18px;border-radius:12px;border:3px solid #111;background:#fff;cursor:pointer}'
+'.wc,.wc.whot{background:#fff;border:1px solid #bbb;color:#7d1f2e;overflow:hidden}.wc .n{font:700 19px Georgia,serif;text-align:center}.wc.whot .n{color:#7d1f2e}.wc .n svg{position:static;display:block;transform:none;width:11px;height:11px;margin:1px auto}.wc>svg{width:52px;height:52px;left:60%;top:56%}.wc.whot{font:700 20px Georgia,serif}'
+'.wc.back{background:#7d1f2e;border:4px solid #fff;color:#fff;font:700 18px Georgia,serif;letter-spacing:0}'
+'.wgo{position:fixed;inset:0;z-index:30;background:rgba(0,0,0,.55);display:grid;place-items:center;padding:16px}.wgp{width:min(92vw,360px);background:linear-gradient(#00b4b0,#007a78 12%,#006a6a);border:4px solid #004d4d;border-radius:28px;padding:16px;text-align:center;color:#fff;box-shadow:0 14px 30px rgba(0,0,0,.5);position:relative;font-weight:700}.wgt{display:block;font:900 2rem Georgia,serif;color:#ffe600;text-shadow:0 3px 0 #7a6a00}.wgx{position:absolute;right:12px;top:12px;width:34px;height:34px;border-radius:10px;border:2px solid #fff;background:#d8252b;color:#fff;font-size:1rem}.wgw{font:900 1.4rem Georgia,serif;color:#35ff3c;text-shadow:0 2px 0 #0a5a0a;margin:12px 0}'
+'.wgr{display:flex;align-items:center;gap:12px;background:#005555;border:2px solid #0fcf8a;border-radius:999px;padding:6px 16px 6px 8px;margin:8px 0;font-size:1.1rem}.wgr span{flex:1;text-align:left}.wgr em{font-style:normal;color:#ffd54a}.wgp small{display:block;margin:10px 0}.wgk{width:70px;height:70px;border-radius:50%;border:4px solid #0a3a6a;background:radial-gradient(circle at 35% 30%,#6fd4ff,#1782d6);color:#fff;font-size:1.3rem;box-shadow:0 5px 0 #0a3a6a}'
+'.wann{position:fixed;left:0;right:0;top:34%;text-align:center;z-index:12;pointer-events:none;font:900 clamp(2.2rem,12vw,4.4rem)/1 Georgia,serif;color:#fff;text-shadow:0 4px 0 #7d1f2e,0 0 22px #000;animation:wan 1.6s ease-out forwards}@keyframes wan{0%{transform:scale(.3);opacity:0}20%{transform:scale(1.15);opacity:1}80%{opacity:1}100%{transform:scale(1);opacity:0}}.wdl{position:absolute;transform:translate(-50%,-50%);color:#fff;font-weight:700;font-size:.8rem;text-align:center}.wdl+.wc{}'
+'.wsh{position:fixed;inset:0;z-index:9;background:rgba(40,20,10,.75);display:grid;place-items:center}.wsh .wc{grid-area:1/1;animation:wsh .45s ease-in-out 4}@keyframes wsh{50%{transform:translateX(var(--x)) rotate(var(--r))}}';

function svg(s,fill){return'<svg viewBox="0 0 24 24" fill="'+(fill||COLOR[s])+'">'+SVG[s]+'</svg>'}
function cardHTML(c){
  if(c.s==='whot')return'<span class="n n1">20</span>Whot<span class="n n2">20</span>';
  return'<span class="n n1">'+c.n+svg(c.s)+'</span>'+svg(c.s)+'<span class="n n2">'+c.n+svg(c.s)+'</span>'}

function start(stage,lv,saved,api){
  var gen=++GEN,alive=function(){return gen===GEN&&root.GD&&root.GD.cur==='whot'};
  var S=saved||null,busy=false,mp=api.mp,on=mp&&mp.online,open=-1;
  var view=function(){return on?mp.seat:mp?S.turn:0};
  var save=function(){api.save(S,S.turn,S.over!=null)};
  function create(n,prev){S=newState(n,lv);if(mp){S.pl.forEach(function(p,i){p.ai=false;p.name=on?mp.names[i]:'Player '+(i+1)});S.msg=S.pl[0].name+' starts. Match the shape or number.'}if(prev){S.wins=prev.wins;S.turn=prev.loser||0;S.msg=S.pl[S.turn].name+' starts: the loser goes first.'}save();build();loop()}
  css('whot-css',CSS);

  function menu(){
    stage.innerHTML='<p class="wmenu">'+(mp?'Opponents (up to 5, so 6 players)':'How many opponents?')+'</p><div class="wrow"><button class="btn c" data-n="2">1</button><button class="btn y" data-n="3">2</button><button class="btn" data-n="4">3</button></div>';
    [].forEach.call(stage.querySelectorAll('button'),function(b){b.onclick=function(){create(+b.dataset.n)}})}
  function build(){
    stage.innerHTML='<div class="wt"><div class="wseats" id="ws"></div><div class="wmid"><button class="wc back" id="wm" aria-label="Pick from market"></button><div class="wc" id="wd"></div></div><div class="wbadge" id="wb" hidden></div><p class="wmsg" id="wg"></p><div class="whand" id="wh"></div><button class="wnew" id="wn">New game</button></div>';
    stage.querySelector('#wm').onclick=humanMarket;
    stage.querySelector('#wn').onclick=function(){busy=false;S=null;menu()};
    draw();
    if(root.GD.shuf!==S.id){root.GD.shuf=S.id;intro()}}
  var dealUntil=0;
  function intro(){
    var o=document.createElement('div'),n=S.pl.length,v=view(),i,r;o.className='wsh';
    for(i=0;i<14;i++)o.innerHTML+='<div class="wc back" style="--x:'+(i%2?90:-90)+'px;--r:'+(i%2?14:-14)+'deg;animation-delay:'+i*.025+'s">Whot</div>';
    stage.appendChild(o);[0,450,900,1350].forEach(function(t){setTimeout(function(){SFX.p('card')},t)});
    var total=1500+n*6*70+700;dealUntil=Date.now()+total;
    setTimeout(function(){
      o.innerHTML='';o.style.display='block';var W=innerWidth,H=innerHeight,P=S.pl.map(function(p,j){var k=(j-v+n)%n,t=(k-1+.5)/Math.max(1,n-1);return k===0?[50,84]:[10+80*t,12+16*(1-Math.sin(Math.PI*t))]});
      P.forEach(function(p,j){var l=document.createElement('div');l.className='wdl';l.style.left=p[0]+'%';l.style.top=p[1]+'%';l.textContent=S.pl[j].name;o.appendChild(l)});
      for(r=0;r<6;r++)S.pl.forEach(function(q,j){var c=document.createElement('div'),d=(r*n+j)*70;c.className='wc back';c.style.cssText='position:absolute;left:50%;top:45%;margin:-48px 0 0 -33px;opacity:0';o.appendChild(c);
        c.animate([{transform:'scale(1)',opacity:1},{transform:'translate('+(P[j][0]-50)/100*W+'px,'+(P[j][1]-45)/100*H+'px) scale(.45) rotate('+(j*37%30-15)+'deg)',opacity:1}],{duration:380,delay:d,fill:'both',easing:'ease-out'});
        if((r*n+j)%2===0)setTimeout(function(){SFX.p('card')},d)})},1500);
    setTimeout(function(){o.remove()},total)}
  function banner(t){var e=document.createElement('div');e.className='wann';e.textContent=t;document.body.appendChild(e);setTimeout(function(){e.remove()},1650);
    if(navigator.vibrate)navigator.vibrate(80);
    try{if(window.speechSynthesis&&!SFX.muted()){speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(t.toLowerCase().replace('!',''));u.rate=1.05;speechSynthesis.speak(u)}}catch(e2){}}
  var dismissed=0;
  function gameOver(){
    if(dismissed===S.id||document.querySelector('.wgo'))return;
    var o=document.createElement('div'),w=S.wins||[],ord=S.pl.map(function(p,i){return i}).sort(function(a,b){return(w[b]||0)-(w[a]||0)}),G=root.GD;
    o.className='wgo';
    o.innerHTML='<div class="wgp"><b class="wgt">Game Over</b><button class="wgx" aria-label="Close">✕</button><p class="wgw">'+esc(S.pl[S.over].name)+' is the Winner</p>'+
      ord.map(function(i){var me=on?i===mp.seat:!mp&&i===0;return'<div class="wgr">'+(G.face?G.face(G.avOf(on?mp.uids[i]:null,S.pl[i].name,me),46):'')+'<span>'+esc(S.pl[i].name)+'</span><em>★ '+(w[i]||0)+'</em></div>'}).join('')+
      '<small>'+esc(S.pl[S.loser||0].name)+' starts the next round.</small><button class="wgk" aria-label="Next round">▶ Next round</button></div>';
    o.querySelector('.wgx').onclick=function(){dismissed=S.id;o.remove()};
    o.querySelector('.wgk').onclick=function(){o.remove();busy=false;open=-1;create(S.pl.length,S)};
    document.body.appendChild(o);SFX.p('win')}
  function banners(l,i){if(i>=l.length)return;banner(l[i]);setTimeout(function(){banners(l,i+1)},1600)}
  function draw(){
    if(S.ann&&root.GD.ann!==S.ann.id){root.GD.ann=S.ann.id;banners([].concat(S.ann.t),0)}
    var $=function(i){return stage.querySelector(i)};if(!$('#ws'))return;
    var v=view(),me=S.turn===v&&S.over==null;
    $('#ws').innerHTML=S.pl.map(function(p,i){return'<div class="wseat'+(S.turn===i&&S.over==null?' on':'')+'">'+esc(p.name)+'<small>'+p.hand.length+' card'+(p.hand.length===1?'':'s')+(p.hand.length===1?' · LAST CARD':'')+'</small></div>'}).join('');
    var t=top(S),d=$('#wd');d.className='wc'+(t.s==='whot'?' whot':'');d.innerHTML=cardHTML(t);
    var m=$('#wm');m.innerHTML='<span>Whot<br><small>'+(S.draw.length||(S.disc.length>1?'↻':0))+'</small></span>';m.className='wc back'+(me?' ok':'');
    var b=$('#wb'),bt='';
    if(S.pend.n>0)bt='Pending: pick '+S.pend.n+' (or stack a '+S.pend.t+')';
    else if(S.want)bt='Shape wanted: '+svg(S.want,'#fff');
    b.hidden=!bt;b.innerHTML=bt;
    $('#wg').textContent=S.msg||'';
    var idx=S.pl[v].hand.map(function(c,i){return{c:c,i:i}});
    idx.sort(function(a,b2){return a.c.s===b2.c.s?a.c.n-b2.c.n:(a.c.s<b2.c.s?-1:1)});
    var h=$('#wh');h.innerHTML='';
    idx.forEach(function(o){
      var ok=me&&can(S,o.c),el=document.createElement('button');
      el.className='wc'+(o.c.s==='whot'?' whot':'')+(ok?' ok':' dim');el.innerHTML=cardHTML(o.c);
      el.onclick=function(){humanPlay(o.i)};h.appendChild(el)})}
  function loop(){
    if(!alive())return;
    draw();
    if(mp&&!on&&S.over==null&&open!==S.turn){var c=document.createElement('div');c.className='wshape';c.innerHTML='<div><p>Pass the phone to '+esc(S.pl[S.turn].name)+'</p><button class="wnew" style="width:auto;height:auto">Show my cards</button></div>';c.querySelector('button').onclick=function(){open=S.turn;c.remove()};stage.appendChild(c)}
    if(S.over!=null){
      api.finish(S.over===view()?'win':'loss','Whot: '+S.pl[S.over].name+' won',S.id);
      var nb=stage.querySelector('#wn');if(nb){nb.textContent='Rematch';nb.onclick=function(){busy=false;open=-1;create(S.pl.length,S)}}
      gameOver();return}
    if(S.pl[S.turn].ai){busy=true;setTimeout(function(){if(!alive())return;busy=false;aiGo()},Math.max(1000,dealUntil-Date.now()+400))}}
  function done(){SFX.p('card');save();loop()}
  function aiGo(){
    var a=aiAct(S,S.lv);
    if(a.draw)market(S);else play(S,a.idx,a.shape);
    done()}
  function humanPlay(i){
    if(busy||S.over!=null||S.turn!==view())return;
    var c=S.pl[S.turn].hand[i];if(!c||!can(S,c))return;
    if(c.n===20)return askShape(i);
    play(S,i);done()}
  function humanMarket(){
    if(busy||S.over!=null||S.turn!==view())return;
    market(S);done()}
  function askShape(i){
    var o=document.createElement('div');o.className='wshape';
    o.innerHTML='<div><p>Choose a shape</p>'+SHAPES.map(function(s){return'<button data-s="'+s+'" aria-label="'+s+'">'+svg(s)+'</button>'}).join('')+'</div>';
    [].forEach.call(o.querySelectorAll('button'),function(b){b.onclick=function(){o.remove();play(S,i,b.dataset.s);done()}});
    stage.appendChild(o)}
if(S){S.lv=lv;build();loop()}else if(on)create(mp.names.length);else menu();
}

var API={title:'Whot',start:start,E:{newState:newState,can:can,play:play,market:market,aiAct:aiAct,top:top}};
if(root.GD)root.GD.mods.whot=API;
if(typeof module!=='undefined')module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
