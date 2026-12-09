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
+'.cwrap{padding:10px;background:#3c2f26;border-radius:14px;box-shadow:0 14px 30px rgba(0,0,0,.45)}'
+'.cboard{--s:min(86vw,440px);width:var(--s);height:var(--s);display:grid;grid-template-columns:repeat(8,1fr);border-radius:4px;overflow:hidden}'
+'.sq{position:relative;border:0;padding:0;margin:0;display:grid;place-items:center;cursor:pointer;font:inherit;background:#f0d9b5;overflow:hidden}'
+'.sq.dk{background-color:#b58863}'
+'.sq.lm{box-shadow:inset 0 0 0 100px rgba(255,214,0,.38)}'
+'.sq.sel{box-shadow:inset 0 0 0 100px rgba(60,170,255,.5)}'
+'.sq.ck{background-image:radial-gradient(circle,rgba(255,60,60,.95) 0,rgba(224,49,49,.7) 50%,transparent 76%)}'
+'.sq.tt::after{content:"";position:absolute;width:30%;height:30%;border-radius:50%;background:rgba(20,85,30,.45)}'
+'.sq.tc{box-shadow:inset 0 0 0 calc(var(--s)/8*.1) rgba(20,85,30,.55)}'
+'.rk,.fl{position:absolute;font-style:normal;font-size:calc(var(--s)/8*.2);font-weight:700;opacity:.8;pointer-events:none;line-height:1}'
+'.rk{top:3px;left:3px}.fl{bottom:2px;right:3px}'
+'.sq:not(.dk) .rk,.sq:not(.dk) .fl{color:#b58863}.sq.dk .rk,.sq.dk .fl{color:#f0d9b5}'
+'.pc{font-size:calc(var(--s)/8*.84);line-height:1;font-family:"Segoe UI Symbol","Noto Sans Symbols 2","Apple Symbols",system-ui,sans-serif;pointer-events:none}'
+'.pc.w{color:#fff;text-shadow:0 0 1px #000,0 0 2px #000,0 1px 3px rgba(0,0,0,.8)}'
+'.pc.b{color:#161616;text-shadow:0 0 1px rgba(255,255,255,.35)}'
+'.cinfo{width:min(86vw,440px);display:flex;justify-content:space-between;align-items:center;color:#cfcac2;font-weight:600;min-height:28px}'
+'.cinfo .cp{font-size:1.1rem;letter-spacing:-3px;color:#e8e6e3;font-family:"Segoe UI Symbol","Apple Symbols",system-ui,sans-serif}'
+'.cstat{margin:0;color:#fff;font-size:1.2rem;font-weight:600;text-align:center;min-height:1.6em}'
+'.cbtn{display:flex;gap:10px;width:min(86vw,440px)}'
+'.cbtn button{flex:1;font:inherit;font-weight:600;padding:12px;border-radius:12px;border:2px solid #555;background:#3a3835;color:#fff;cursor:pointer}'
+'.promo{position:fixed;inset:0;background:rgba(0,0,0,.65);display:grid;place-items:center;z-index:8}'
+'.promo div{display:flex;gap:10px;background:#3a3835;padding:14px;border-radius:16px}'
+'.promo button{width:64px;height:64px;font-size:2.4rem;border-radius:12px;border:0;background:#f0d9b5;color:#161616;cursor:pointer;font-family:"Segoe UI Symbol","Apple Symbols",system-ui,sans-serif}';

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
  var G=saved||null,sel=null,tg=[],busy=false,dT=null;
  css('chess-css',CSS);
  if(G){G.lv=lv;ui()}else menu();

  function menu(){
    stage.innerHTML='<p class="cm">Play as</p><div class="cmrow"><button class="cb1" data-s="w">White</button><button class="cb1" data-s="b">Black</button></div>';
    [].forEach.call(stage.querySelectorAll('button'),function(b){b.onclick=function(){newGame(b.dataset.s)}})}
  function newGame(side){clearTimeout(dT);G={S:initial(),side:side,hist:[],last:null,over:null,lv:lv,id:Date.now()};sel=null;tg=[];busy=false;ui();api.save(G)}
  function ui(){
    stage.innerHTML='<div class="cinfo" id="ct"></div><div class="cwrap"><div class="cboard" id="cbd"></div></div><div class="cinfo" id="cbm"></div><p class="cstat" id="cst"></p><div class="cbtn"><button id="cu">Undo</button><button id="cn">New game</button><button id="cr" hidden>Rematch</button></div>';
    stage.querySelector('#cu').onclick=undo;stage.querySelector('#cn').onclick=function(){busy=false;menu()};
    stage.querySelector('#cr').onclick=function(){busy=false;newGame(G.side==='w'?'b':'w')};
    draw();
    if(!G.over&&G.S.t!==G.side&&!busy)aiMove();
    if(G.over&&G.over!=='mate')drawNext()}
  function draw(){
    var S=G.S,b=S.b,flip=G.side==='b',bd=stage.querySelector('#cbd');if(!bd)return;
    var ck=inCheck(S)?kingSq(b,S.t):-1,h='';
    for(var vr=0;vr<8;vr++)for(var vc=0;vc<8;vc++){
      var r=flip?7-vr:vr,c=flip?7-vc:vc,i=r*8+c,p=b[i];
      var cls='sq'+((r+c)%2?' dk':'');
      if(G.last&&(G.last.f===i||G.last.t===i))cls+=' lm';
      if(sel===i)cls+=' sel';
      if(i===ck)cls+=' ck';
      var tm=null;for(var q=0;q<tg.length;q++)if(tg[q].t===i)tm=tg[q];
      if(tm)cls+=(p!==' '||tm.ep)?' tc':' tt';
      h+='<button class="'+cls+'" data-i="'+i+'" aria-label="'+sqName(i)+'">'+(vc===0?'<i class="rk">'+(8-r)+'</i>':'')+(vr===7?'<i class="fl">'+FILES[c]+'</i>':'')+(p!==' '?'<span class="pc '+(isW(p)?'w':'b')+'">'+GL[p.toLowerCase()]+'</span>':'')+'</button>'}
    bd.innerHTML=h;
    [].forEach.call(bd.querySelectorAll('.sq'),function(el){el.onclick=function(){tap(+el.dataset.i)}});
    var cp=capt(b),me=G.side==='w',mine=me?cp.byW:cp.byB,theirs=me?cp.byB:cp.byW,lead=me?cp.adv:-cp.adv;
    stage.querySelector('#ct').innerHTML='<span>Computer · '+G.lv+'</span><span class="cp">'+theirs+'</span>'+(lead<0?'<span>+'+(-lead)+'</span>':'');
    stage.querySelector('#cbm').innerHTML='<span>You</span><span class="cp">'+mine+'</span>'+(lead>0?'<span>+'+lead+'</span>':'');
    var cr=stage.querySelector('#cr');if(cr)cr.hidden=G.over!=='mate';
    var st=stage.querySelector('#cst'),o=G.over;
    st.textContent=o?(o==='mate'?(S.t===G.side?'Checkmate. Computer wins.':'Checkmate! You win!'):'Draw ('+({stalemate:'stalemate',fifty:'50-move rule',insuff:'not enough pieces',rep:'repetition'}[o])+'). New game starting…'):
      (S.t!==G.side?'Computer is thinking…':(inCheck(S)?'Check! Your move':'Your move'))}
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
  function drawNext(){clearTimeout(dT);var g=G;dT=setTimeout(function(){if(alive()&&G===g&&G.over&&G.over!=='mate')newGame(G.side==='w'?'b':'w')},3500)}
  function key(S){return S.b.join('')+S.t+S.c+S.e}
  function play(m){
    G.hist.push({S:G.S,last:G.last});if(G.hist.length>40)G.hist.shift();
    G.S=apply(G.S,m);G.last={f:m.f,t:m.t};sel=null;tg=[];
    var o=status(G.S);
    if(!o){var k=key(G.S),n=0;G.hist.forEach(function(x){if(key(x.S)===k)n++});if(n>=2)o='rep'}
    G.over=o;draw();api.save(G);
    if(o){api.finish(o==='mate'?(G.S.t===G.side?'loss':'win'):'draw','Chess ('+G.lv+'): '+(o==='mate'?(G.S.t===G.side?'Lost to the computer':'Won by checkmate'):'Draw'),G.id);if(o!=='mate')drawNext();return}
    if(G.S.t!==G.side)aiMove()}
  function aiMove(){
    busy=true;var st=stage.querySelector('#cst');if(st)st.textContent='Computer is thinking…';
    setTimeout(function(){
      if(!alive())return;
      var m=think(G.S,G.lv);busy=false;if(m)play(m)},80)}
  function undo(){
    if(busy||!G.hist.length)return;
    do{var h=G.hist.pop();G.S=h.S;G.last=h.last}while(G.hist.length&&G.S.t!==G.side);
    G.over=null;sel=null;tg=[];draw();api.save(G);
    if(G.S.t!==G.side)aiMove()}
}

var API={title:'Chess',start:start,E:{initial:initial,fromFEN:fromFEN,legal:legal,apply:apply,perft:perft,status:status,think:think,inCheck:inCheck}};
if(root.GD)root.GD.mods.chess=API;
if(typeof module!=='undefined')module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
