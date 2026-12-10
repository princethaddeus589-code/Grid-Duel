/* Grid Duel - Chess. Full rules (castling, en passant, promotion, check, mate, draws) + AI (easy / normal / hard). */
(function(root){
'use strict';
var KN=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
var KG=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
var DG=[[-1,-1],[-1,1],[1,-1],[1,1]],RK=[[-1,0],[1,0],[0,-1],[0,1]];
var VAL={p:100,n:320,b:330,r:500,q:900,k:0};
var FILES='abcdefgh';
var GL={k:'\u265A\uFE0E',q:'\u265B\uFE0E',r:'\u265C\uFE0E',b:'\u265D\uFE0E',n:'\u265E\uFE0E',p:'\u265F\uFE0E'};
var isW=function(p){return p!==' '&&p===p.toUpperCase()};
var OB=function(r,c){return r<0||r>7||c<0||c>7};
var sqName=function(i){return FILES[i&7]+(8-(i>>3))};

/* ---------- engine ---------- */
function initial(){return{b:('rnbqkbnrpppppppp'+' '.repeat(32)+'PPPPPPPPRNBQKBNR').split(''),t:'w',c:'KQkq',e:-1,h:0,n:1}}
function fromFEN(f){
  var a=f.split(' '),b=[],i;
  for(i=0;i<a[0].length;i++){var ch=a[0][i];if(ch==='/')continue;if(/\d/.test(ch))for(var k=0;k<+ch;k++)b.push(' ');else b.push(ch)}
  return{b:b,t:a[1],c:a[2]==='-'?'':a[2],e:a[3]==='-'?-1:(8-a[3][1])*8+(a[3].charCodeAt(0)-97),h:+a[4]||0,n:+a[5]||1}}
function kingSq(b,t){return b.indexOf(t==='w'?'K':'k')}
function attacked(b,sq,by){
  var r=sq>>3,c=sq&7,w=by==='w',i,d,rr,cc,p;
  var pr=w?r+1:r-1,pp=w?'P':'p';
  for(i=-1;i<=1;i+=2){cc=c+i;if(!OB(pr,cc)&&b[pr*8+cc]===pp)return true}
  var N=w?'N':'n',K=w?'K':'k';
  for(i=0;i<8;i++){rr=r+KN[i][0];cc=c+KN[i][1];if(!OB(rr,cc)&&b[rr*8+cc]===N)return true;
    rr=r+KG[i][0];cc=c+KG[i][1];if(!OB(rr,cc)&&b[rr*8+cc]===K)return true}
  var B=w?'B':'b',R=w?'R':'r',Q=w?'Q':'q';
  for(d=0;d<4;d++){rr=r+DG[d][0];cc=c+DG[d][1];
    while(!OB(rr,cc)){p=b[rr*8+cc];if(p!==' '){if(p===B||p===Q)return true;break}rr+=DG[d][0];cc+=DG[d][1]}}
  for(d=0;d<4;d++){rr=r+RK[d][0];cc=c+RK[d][1];
    while(!OB(rr,cc)){p=b[rr*8+cc];if(p!==' '){if(p===R||p===Q)return true;break}rr+=RK[d][0];cc+=RK[d][1]}}
  return false}
function inCheck(S){return attacked(S.b,kingSq(S.b,S.t),S.t==='w'?'b':'w')}
function pseudo(S){
  var b=S.b,w=S.t==='w',out=[],i,j;
  var add=function(f,t,promo){if(promo){for(var x=0;x<4;x++)out.push({f:f,t:t,pr:'qrbn'[x]})}else out.push({f:f,t:t})};
  for(i=0;i<64;i++){
    var p=b[i];if(p===' '||isW(p)!==w)continue;
    var r=i>>3,c=i&7,k=p.toLowerCase();
    if(k==='p'){
      var dir=w?-1:1,r1=r+dir,promo=r1===0||r1===7,f=r1*8+c;
      if(b[f]===' '){add(i,f,promo);if(r===(w?6:1)&&b[f+dir*8]===' ')out.push({f:i,t:f+dir*8})}
      for(j=-1;j<=1;j+=2){var cc=c+j;if(cc<0||cc>7)continue;var t=r1*8+cc;
        if(b[t]!==' '&&isW(b[t])!==w)add(i,t,promo);else if(t===S.e)out.push({f:i,t:t,ep:1})}
    }else if(k==='n'||k==='k'){
      var L=k==='n'?KN:KG;
      for(j=0;j<8;j++){var rr=r+L[j][0],c2=c+L[j][1];if(OB(rr,c2))continue;var t2=rr*8+c2;if(b[t2]===' '||isW(b[t2])!==w)out.push({f:i,t:t2})}
      if(k==='k'){
        var en=w?'b':'w',home=w?60:4;
        if(i===home&&!attacked(b,i,en)){
          if(S.c.indexOf(w?'K':'k')>=0&&b[home+3]===(w?'R':'r')&&b[home+1]===' '&&b[home+2]===' '&&!attacked(b,home+1,en)&&!attacked(b,home+2,en))out.push({f:i,t:home+2});
          if(S.c.indexOf(w?'Q':'q')>=0&&b[home-4]===(w?'R':'r')&&b[home-1]===' '&&b[home-2]===' '&&b[home-3]===' '&&!attacked(b,home-1,en)&&!attacked(b,home-2,en))out.push({f:i,t:home-2})}}
    }else{
      var dirs=k==='b'?DG:k==='r'?RK:DG.concat(RK);
      for(j=0;j<dirs.length;j++){var r3=r+dirs[j][0],c3=c+dirs[j][1];
        while(!OB(r3,c3)){var t3=r3*8+c3,q=b[t3];
          if(q===' ')out.push({f:i,t:t3});else{if(isW(q)!==w)out.push({f:i,t:t3});break}
          r3+=dirs[j][0];c3+=dirs[j][1]}}}
  }
  return out}
function strip(c,chs){var o='';for(var i=0;i<c.length;i++)if(chs.indexOf(c[i])<0)o+=c[i];return o}
function apply(S,m){
  var b=S.b.slice(),p=b[m.f],w=S.t==='w',cap=b[m.t]!==' ',k=p.toLowerCase();
  b[m.t]=m.pr?(w?m.pr.toUpperCase():m.pr):p;b[m.f]=' ';
  if(m.ep)b[m.t+(w?8:-8)]=' ';
  if(k==='k'&&Math.abs(m.t-m.f)===2){var rf=m.t>m.f?m.f+3:m.f-4,rt=m.t>m.f?m.f+1:m.f-1;b[rt]=b[rf];b[rf]=' '}
  var c=S.c;
  if(p==='K')c=strip(c,'KQ');if(p==='k')c=strip(c,'kq');
  if(m.f===63||m.t===63)c=strip(c,'K');if(m.f===56||m.t===56)c=strip(c,'Q');
  if(m.f===7||m.t===7)c=strip(c,'k');if(m.f===0||m.t===0)c=strip(c,'q');
  return{b:b,t:w?'b':'w',c:c,e:(k==='p'&&Math.abs(m.t-m.f)===16)?(m.f+m.t)/2:-1,h:(k==='p'||cap||m.ep)?0:S.h+1,n:S.n+(w?0:1)}}
function legal(S){
  var en=S.t==='w'?'b':'w',out=[],ms=pseudo(S);
  for(var i=0;i<ms.length;i++){var ns=apply(S,ms[i]);if(!attacked(ns.b,kingSq(ns.b,S.t),en))out.push(ms[i])}
  return out}
function insuff(b){var n=0,minor=0;for(var i=0;i<64;i++){var p=b[i].toLowerCase();if(p===' '||p==='k')continue;if(p==='n'||p==='b')minor++;n++}return n===0||(n===1&&minor===1)}
function status(S){
  var ms=legal(S);
  if(!ms.length)return inCheck(S)?'mate':'stalemate';
  if(S.h>=100)return'fifty';
  if(insuff(S.b))return'insuff';
  return null}
function perft(S,d){if(d===0)return 1;var n=0,ms=legal(S);for(var i=0;i<ms.length;i++)n+=perft(apply(S,ms[i]),d-1);return n}

/* ---------- evaluation + search ---------- */
function ev(S){
  var s=0,b=S.b,qs=0,i;
  for(i=0;i<64;i++)if(b[i]==='q'||b[i]==='Q')qs++;
  for(i=0;i<64;i++){
    var p=b[i];if(p===' ')continue;
    var k=p.toLowerCase(),w=isW(p),r=i>>3,c=i&7,v=VAL[k];
    var cen=3.5-Math.max(Math.abs(r-3.5),Math.abs(c-3.5));
    if(k==='n')v+=cen*10;else if(k==='b')v+=cen*5;else if(k==='q')v+=cen*2;
    else if(k==='p')v+=cen*3+(w?6-r:r-1)*6;
    else if(k==='k')v+=qs===0?cen*8:-cen*8+((w?r===7:r===0)?12:0);
    s+=w?v:-v}
  return S.t==='w'?s:-s}
function order(ms,S){
  var b=S.b;
  ms.forEach(function(m){var v=b[m.t]!==' '?10*VAL[b[m.t].toLowerCase()]-VAL[b[m.f].toLowerCase()]/10:(m.ep?900:0);if(m.pr)v+=800;m.o=v});
  ms.sort(function(a,c){return c.o-a.o})}
function tick(ctx){if((++ctx.nodes&1023)===0&&Date.now()>ctx.dl)ctx.stop=true;return ctx.stop}
function qs(S,alpha,beta,ctx,d){
  if(tick(ctx))return 0;
  var st=ev(S);if(d<=0||st>=beta)return d<=0?st:beta;
  if(st>alpha)alpha=st;
  var ms=legal(S).filter(function(m){return S.b[m.t]!==' '||m.ep||m.pr});order(ms,S);
  for(var i=0;i<ms.length;i++){var sc=-qs(apply(S,ms[i]),-beta,-alpha,ctx,d-1);if(ctx.stop)return 0;if(sc>=beta)return beta;if(sc>alpha)alpha=sc}
  return alpha}
function search(S,depth,alpha,beta,ply,ctx){
  if(tick(ctx))return 0;
  var ms=legal(S);
  if(!ms.length)return inCheck(S)?-30000+ply:0;
  if(S.h>=100)return 0;
  if(depth<=0)return qs(S,alpha,beta,ctx,3);
  order(ms,S);
  for(var i=0;i<ms.length;i++){var sc=-search(apply(S,ms[i]),depth-1,-beta,-alpha,ply+1,ctx);if(ctx.stop)return 0;if(sc>=beta)return beta;if(sc>alpha)alpha=sc}
  return alpha}
function think(S,lv){
  var ms=legal(S);if(!ms.length)return null;
  if(lv==='easy'&&Math.random()<0.4)return ms[Math.random()*ms.length|0];
  var maxD=lv==='hard'?6:lv==='normal'?2:1,ms_=lv==='hard'?1800:lv==='normal'?900:300;
  var ctx={nodes:0,stop:false,dl:Date.now()+ms_};
  order(ms,S);
  var list=ms.map(function(m){return{m:m,s:0}}),exact=lv!=='hard';
  for(var d=1;d<=maxD;d++){
    var a=-100000,res=[];
    for(var i=0;i<list.length;i++){
      var sc=-search(apply(S,list[i].m),d-1,-100000,exact?100000:-a,1,ctx);
      if(ctx.stop)break;
      res.push({m:list[i].m,s:sc});if(sc>a&&!exact)a=sc}
    if(ctx.stop||res.length<list.length)break;
    res.sort(function(x,y){return y.s-x.s});list=res;
    if(Math.abs(list[0].s)>20000)break}
  if(lv!=='hard'){
    var top=list[0].s,band=lv==='easy'?80:12;
    var near=list.filter(function(x){return x.s>=top-band});
    return near[Math.random()*near.length|0].m}
  return list[0].m}

/* ---------- UI ---------- */
var GEN=0;
function css(id,t){if(typeof document==='undefined'||document.getElementById(id))return;var s=document.createElement('style');s.id=id;s.textContent=t;document.head.appendChild(s)}
var CSS='.cm{margin:0;font-weight:600;color:#e8e6e3;font-size:1.2rem}.cmrow{display:flex;gap:12px;width:100%}'
+'.cb1{flex:1;font:inherit;font-weight:600;font-size:1.2rem;padding:18px;border-radius:14px;border:2px solid #555;background:#3a3835;color:#fff;cursor:pointer}'
+'.cwrap{padding:16px;border-radius:12px;background:repeating-linear-gradient(94deg,#3a190e 0 9px,#4a2213 9px 14px,#32150b 14px 23px);box-shadow:0 18px 34px rgba(0,0,0,.55),inset 0 0 0 2px #1d0b05,inset 0 0 0 6px transparent,inset 0 0 0 7px #c9a25a}'
+'.cboard{--s:min(84vw,430px);width:var(--s);height:var(--s);display:grid;grid-template:repeat(8,1fr)/repeat(8,1fr);outline:2px solid #c9a25a;outline-offset:3px}'
+'.sq{position:relative;border:0;padding:0;margin:0;display:grid;place-items:center;cursor:pointer;font:inherit;min-width:0;min-height:0;background:linear-gradient(135deg,#f3dfba,#e2c391)}'
+'.sq.dk{background:linear-gradient(135deg,#6b3420,#44200f)}'
+'.sq.lm{box-shadow:inset 0 0 0 100px rgba(255,200,40,.35)}.sq.sel{box-shadow:inset 0 0 0 100px rgba(60,170,255,.45)}'
+'.sq.ck{box-shadow:inset 0 0 14px 6px #e03131}'
+'.sq.tt::after{content:"";position:absolute;width:28%;height:28%;border-radius:50%;background:rgba(40,130,60,.7)}.sq.tc{box-shadow:inset 0 0 0 4px #2f9e44}'
+'.rk,.fl{position:absolute;font-style:normal;font-size:9px;font-weight:700;pointer-events:none;color:#8a5a35}.rk{top:2px;left:3px}.fl{bottom:1px;right:3px}.dk i{color:#ecd3a6}'
+'.pc{position:absolute;left:2%;bottom:4%;width:96%;height:96%;pointer-events:none;filter:drop-shadow(2px 4px 2px rgba(0,0,0,.5))}'
+'.cwrap.tg,.cwrap.tb,.cwrap.tm{background:#33312e}.cwrap.tg .sq{background:#ebecd0}.cwrap.tg .sq.dk{background:#739552}.cwrap.tb .sq{background:#dee3e6}.cwrap.tb .sq.dk{background:#6f90a8}.cwrap.tm .sq{background:linear-gradient(120deg,#fff,#d9d9d6 55%,#f4f4f2)}.cwrap.tm .sq.dk{background:linear-gradient(120deg,#555f66,#8b949a 50%,#454d53)}.clk{background:#000;color:#fff;border-radius:8px;padding:4px 12px;font-size:1.3rem}'
+'.cinfo{width:min(86vw,440px);display:flex;justify-content:space-between;align-items:center;color:#cfcac2;font-weight:600;min-height:28px}'
+'.cinfo .cp{font-size:1.1rem;letter-spacing:-3px;color:#e8e6e3;font-family:"Segoe UI Symbol","Apple Symbols",system-ui,sans-serif}'
+'.cstat{margin:0;color:#fff;font-size:1.2rem;font-weight:600;text-align:center;min-height:1.6em}'
+'.cbtn{display:flex;gap:10px;width:min(86vw,440px)}'
+'.cbtn button{flex:1;font:inherit;font-weight:600;padding:12px;border-radius:12px;border:2px solid #555;background:#3a3835;color:#fff;cursor:pointer}'
+'.promo{position:fixed;inset:0;background:rgba(0,0,0,.65);display:grid;place-items:center;z-index:8}'
+'.promo div{display:flex;gap:10px;background:#3a3835;padding:14px;border-radius:16px}'
+'.promo button{width:64px;height:64px;font-size:2.4rem;border-radius:12px;border:0;background:#f0d9b5;color:#161616;cursor:pointer;font-family:"Segoe UI Symbol","Apple Symbols",system-ui,sans-serif}';

var SH={p:'<circle cx="22" cy="15" r="6"/><path d="M16 21h12l-3 3c0 6 3 9 6 12H13c3-3 6-6 6-12z"/>',
r:'<path d="M12 8h5v3h3V8h5v3h3V8h5v9l-4 3 2 16H14l2-16-4-3z"/>',
n:'<path d="M13 36c0-8 9-11 8-15l-8 4-4-4 8-10 3-6 3 5c9 2 13 14 8 26z"/><circle cx="19" cy="14" r="1.3" fill="#b8924e"/>',
b:'<circle cx="22" cy="6" r="3"/><path d="M22 8c12 8 9 15 4 18l5 10H13l5-10c-5-3-8-10 4-18z"/><path d="M25 13l-5 8" stroke="#b8924e" stroke-width="2"/>',
q:'<circle cx="22" cy="5" r="3"/><path d="M11 10l6 5 5-8 5 8 6-5-5 12 3 14H13l3-14z"/>',
k:'<path d="M20 2h4v3h4v4h-4v4h-4V9h-4V5h4zM13 14q9-5 18 0l-4 9 4 13H13l4-13z"/>'};
function piece(k,w){return'<svg class="pc" viewBox="0 0 44 46"><g fill="url(#pg'+(w?'w':'b')+')" stroke="'+(w?'#8a6a3c':'#000')+'" stroke-width=".8">'+SH[k]+'<path d="M11 36h22l3 6H8z"/></g><path d="M11 36.5h22" stroke="#d4ac5c" stroke-width="2"/></svg>'}
function grad(id,a,b,c){return'<linearGradient id="'+id+'"><stop offset="0" stop-color="'+a+'"/><stop offset=".35" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></linearGradient>'}
var DEFS='<svg width="0" height="0" style="position:absolute">'+grad('pgw','#e8cf9d','#fff6df','#b9935a')+grad('pgb','#222','#5a534d','#050505')+'</svg>';
function capt(b){
  var have={},i,init={p:8,n:2,b:2,r:2,q:1},k;
  for(i=0;i<64;i++)if(b[i]!==' ')have[b[i]]=(have[b[i]]||0)+1;
  var byW='',byB='',adv=0;
  'qrbnp'.split('').forEach(function(k){
    var lostB=Math.max(0,init[k]-(have[k]||0)),lostW=Math.max(0,init[k]-(have[k.toUpperCase()]||0));
    byW+=GL[k].repeat(lostB);byB+=GL[k].repeat(lostW);adv+=(lostB-lostW)*VAL[k]});
  return{byW:byW,byB:byB,adv:Math.round(adv/100)}}

function start(stage,lv,saved,api){
  var gen=++GEN,alive=function(){return gen===GEN&&root.GD&&root.GD.cur==='chess'};
  var G=saved||null,sel=null,tg=[],busy=false,dT=null,mp=api.mp,on=mp&&mp.online;
  var save=function(){api.save(G,G.S.t==='w'?0:1,!!G.over)};
  var who=function(t){return on?mp.names[t==='w'?0:1]:t==='w'?'White':'Black'};
  css('chess-css',CSS);
  if(G){G.lv=lv;ui()}else if(mp)newGame('w');else menu();

  var tc=G?G.tc:[10,0];
  function menu(){
    var T=[['No clock',null],['5+3',[5,3]],['10+0',[10,0]],['15+10',[15,10]]];
    stage.innerHTML='<p class="cm">Time control</p><div class="cbtn">'+T.map(function(t,i){return'<button data-t="'+i+'">'+t[0]+'</button>'}).join('')+'</div><p class="cm">'+(mp?'Ready?':'Play as')+'</p><div class="cmrow">'+(mp?'<button class="cb1" data-s="w">Start game</button>':'<button class="cb1" data-s="w">White</button><button class="cb1" data-s="b">Black</button>')+'</div>'+(mp?'':'<div class="cmrow"><button class="cb1" id="learn">🎓 Learn with a coach</button></div>');
    var tb=stage.querySelectorAll('[data-t]');
    function mark(){[].forEach.call(tb,function(b){b.style.background=String(T[b.dataset.t][1])===String(tc)?'#5d8a3c':''})}
    [].forEach.call(tb,function(b){b.onclick=function(){tc=T[b.dataset.t][1];mark()}});mark();
    [].forEach.call(stage.querySelectorAll('[data-s]'),function(b){b.onclick=function(){newGame(b.dataset.s)}});
    var l=stage.querySelector('#learn');if(l)l.onclick=function(){G=null;root.GD.coach(stage,API)}}
  var fmt=function(ms){var s=Math.ceil(Math.max(0,ms)/1000);return(s/60|0)+':'+('0'+s%60).slice(-2)};
  function left(t){var i=t==='w'?0:1;return G.clk[i]-(G.ts&&!G.over&&G.S.t===t?Date.now()-G.ts:0)}
  function clock(){
    if(!G||!G.clk)return;
    [].forEach.call(stage.querySelectorAll('.clk'),function(e){e.textContent=fmt(left(e.dataset.c))});
    if(!G.over&&left(G.S.t)<=0){G.clk[G.S.t==='w'?0:1]=0;G.over='time';busy=false;draw();save();SFX.p('win');
      api.finish(G.S.t===G.side?'loss':'win','Chess ('+G.lv+'): lost on time ('+who(G.S.t)+')',G.id)}}
  var iv=setInterval(function(){if(!alive())return clearInterval(iv);clock()},200);
  function newGame(side){clearTimeout(dT);G={S:initial(),tc:tc,clk:tc?[tc[0]*60000,tc[0]*60000]:null,ts:null,side:side,hist:[],last:null,over:null,lv:lv,id:Date.now()};sel=null;tg=[];busy=false;ui();save()}
  function ui(){
    stage.innerHTML=DEFS+'<div class="cinfo" id="ct"></div><div class="cwrap"><div class="cboard" id="cbd"></div></div><div class="cinfo" id="cbm"></div><p class="cstat" id="cst"></p><div class="cbtn"><button id="cu">Undo</button><button id="cn">New game</button><button id="cr" hidden>Rematch</button></div>';
    stage.querySelector('#cu').onclick=undo;stage.querySelector('#cn').onclick=function(){busy=false;menu()};
    stage.querySelector('#cr').onclick=function(){busy=false;newGame(G.side==='w'?'b':'w')};
    if(mp){stage.querySelector('#cu').hidden=true;stage.querySelector('#cn').hidden=!!on}
    if(G.clk)stage.querySelector('#cu').hidden=true;
    var T=[['','Walnut'],['tg','Tournament'],['tb','Ocean'],['tm','Marble']],bar=document.createElement('div');bar.className='cbtn';
    T.forEach(function(t){var b=document.createElement('button');b.textContent=t[1];b.onclick=function(){if(root.GD.owns&&!root.GD.owns(t[0])){b.textContent='🔒 Shop';return}if(on){root.GD.theme=t[0];root.GD.setTheme(mp.id,t[0])}else try{localStorage.setItem('gd_board',t[0])}catch(e){}stage.querySelector('.cwrap').className='cwrap '+t[0]};bar.appendChild(b)});
    stage.appendChild(bar);try{stage.querySelector('.cwrap').className='cwrap '+(on?root.GD.theme||'':localStorage.getItem('gd_board')||'')}catch(e){}
    draw();
    if(on&&G.over)api.finish(G.over==='mate'||G.over==='time'?(G.S.t===G.side?'loss':'win'):'draw','Chess online',G.id);
    if(!mp&&!G.over&&G.S.t!==G.side&&!busy)aiMove();
    if(G.over&&G.over!=='mate'&&G.over!=='time')drawNext()}
  function draw(){
    if(mp)G.side=on?(mp.seat?'b':'w'):G.S.t;
    var S=G.S,b=S.b,flip=(!mp||on)&&G.side==='b',bd=stage.querySelector('#cbd');if(!bd)return;
    var ck=inCheck(S)?kingSq(b,S.t):-1,h='';
    for(var vr=0;vr<8;vr++)for(var vc=0;vc<8;vc++){
      var r=flip?7-vr:vr,c=flip?7-vc:vc,i=r*8+c,p=b[i];
      var cls='sq'+((r+c)%2?' dk':'');
      if(G.last&&(G.last.f===i||G.last.t===i))cls+=' lm';
      if(sel===i)cls+=' sel';
      if(i===ck)cls+=' ck';
      var tm=null;for(var q=0;q<tg.length;q++)if(tg[q].t===i)tm=tg[q];
      if(tm)cls+=(p!==' '||tm.ep)?' tc':' tt';
      h+='<button class="'+cls+'" data-i="'+i+'" aria-label="'+sqName(i)+'">'+(vc===0?'<i class="rk">'+(8-r)+'</i>':'')+(vr===7?'<i class="fl">'+FILES[c]+'</i>':'')+(p!==' '?piece(p.toLowerCase(),isW(p)):'')+'</button>'}
    bd.innerHTML=h;
    [].forEach.call(bd.querySelectorAll('.sq'),function(el){el.onclick=function(){tap(+el.dataset.i)}});
    var cp=capt(b),me=G.side==='w',mine=me?cp.byW:cp.byB,theirs=me?cp.byB:cp.byW,lead=me?cp.adv:-cp.adv;
    stage.querySelector('#ct').innerHTML='<span>Computer · '+G.lv+'</span><span class="cp">'+theirs+'</span>'+(lead<0?'<span>+'+(-lead)+'</span>':'');
    stage.querySelector('#cbm').innerHTML='<span>You</span><span class="cp">'+mine+'</span>'+(lead>0?'<span>+'+lead+'</span>':'');
    var cr=stage.querySelector('#cr');if(cr)cr.hidden=G.over!=='mate'&&G.over!=='time';
    var st=stage.querySelector('#cst'),o=G.over;
    st.textContent=o?(o==='mate'?(S.t===G.side?'Checkmate. Computer wins.':'Checkmate! You win!'):'Draw ('+({stalemate:'stalemate',fifty:'50-move rule',insuff:'not enough pieces',rep:'repetition'}[o])+'). New game starting…'):
      (S.t!==G.side?'Computer is thinking…':(inCheck(S)?'Check! Your move':'Your move'));
    if(mp){st.textContent=o?(o==='mate'?'Checkmate! '+who(S.t==='w'?'b':'w')+' wins.':'Draw.'):(inCheck(S)?'Check! ':'')+who(S.t)+' to move';
      stage.querySelector('#ct').firstChild.textContent=who(flip?'w':'b');stage.querySelector('#cbm').firstChild.textContent=who(flip?'b':'w')};
    extra(flip)}
  function extra(flip){
    var st=stage.querySelector('#cst'),b=flip?'b':'w';
    if(G.over==='time')st.textContent='Time! '+who(G.S.t==='w'?'b':'w')+' wins.';
    if(G.clk){stage.querySelector('#ct').insertAdjacentHTML('beforeend','<b class="clk" data-c="'+(flip?'w':'b')+'"></b>');
      stage.querySelector('#cbm').insertAdjacentHTML('beforeend','<b class="clk" data-c="'+b+'"></b>');clock()}}
  function tap(i){
    if(G.over||busy||G.S.t!==G.side)return;
    var S=G.S,p=S.b[i];
    if(sel!==null){
      var ms=tg.filter(function(m){return m.t===i});
      if(ms.length){if(ms.length>1&&ms[0].pr)return askPromo(ms);return play(ms[0])}}
    if(p!==' '&&isW(p)===(G.side==='w')){sel=i;tg=legal(S).filter(function(m){return m.f===i})}else{sel=null;tg=[]}
    draw()}
  function askPromo(ms){
    var o=document.createElement('div');o.className='promo';
    o.innerHTML='<div>'+['q','r','b','n'].map(function(x){return'<button data-p="'+x+'">'+GL[x]+'</button>'}).join('')+'</div>';
    [].forEach.call(o.querySelectorAll('button'),function(b){b.onclick=function(){o.remove();play(ms.filter(function(m){return m.pr===b.dataset.p})[0])}});
    stage.appendChild(o)}
  function drawNext(){clearTimeout(dT);var g=G;dT=setTimeout(function(){if(!(on&&mp.seat)&&alive()&&G===g&&G.over&&G.over!=='mate')newGame(G.side==='w'?'b':'w')},3500)}
  function key(S){return S.b.join('')+S.t+S.c+S.e}
  function play(m){
    if(G.over)return;
    if(G.clk){var x=G.S.t==='w'?0:1,now=Date.now();if(G.ts){G.clk[x]-=now-G.ts;if(G.clk[x]<=0)return clock()}G.clk[x]+=G.tc[1]*1000;G.ts=now}
    var hit=G.S.b[m.t]!==' '||m.ep;
    G.hist.push({S:G.S,last:G.last});if(G.hist.length>40)G.hist.shift();
    G.S=apply(G.S,m);G.last={f:m.f,t:m.t};sel=null;tg=[];
    var o=status(G.S);
    if(!o){var k=key(G.S),n=0;G.hist.forEach(function(x){if(key(x.S)===k)n++});if(n>=2)o='rep'}
    if(mp&&!on)G.side=G.S.t;G.over=o;draw();save();SFX.p(o?'win':inCheck(G.S)?'check':hit?'capture':'move');
    if(o){api.finish(o==='mate'?(G.S.t===G.side?'loss':'win'):'draw','Chess ('+G.lv+'): '+(o==='mate'?(G.S.t===G.side?'Lost to the computer':'Won by checkmate'):'Draw'),G.id);if(o!=='mate')drawNext();return}
    if(!mp&&G.S.t!==G.side)aiMove()}
  function aiMove(){
    busy=true;var st=stage.querySelector('#cst');if(st)st.textContent='Computer is thinking…';
    setTimeout(function(){
      if(!alive())return;
      var m=think(G.S,G.lv);busy=false;if(m&&!G.over)play(m)},80)}
  function undo(){
    if(busy||!G.hist.length)return;
    do{var h=G.hist.pop();G.S=h.S;G.last=h.last}while(G.hist.length&&G.S.t!==G.side);
    G.over=null;sel=null;tg=[];draw();api.save(G);
    if(G.S.t!==G.side)aiMove()}
}

var API={title:'Chess',css:function(){css('chess-css',CSS)},piece:piece,defs:DEFS,start:start,E:{initial:initial,fromFEN:fromFEN,legal:legal,apply:apply,perft:perft,status:status,think:think,inCheck:inCheck}};
if(root.GD)root.GD.mods.chess=API;
if(typeof module!=='undefined')module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
