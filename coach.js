/* Chess school: pick a coach, learn by moving pieces */
(function(){
var C=[{f:'👩🏾‍🏫',n:'coach Emily',d:'Calm and patient',ok:'Well done. That is exactly right.',no:'Not quite. Take your time and try again.',p:1.1},
 {f:'🧔🏾',n:'Coach charles',d:'Energetic',ok:'Boom! Great move, champion!',no:'Shake it off and go again!',p:.8},
 {f:'👵🏾',n:'coach rose',d:'Warm and wise',ok:'Beautiful, my dear.',no:'Easy now. Look at the board once more.',p:1.3}];
var L=[['Pawn','7k/8/8/8/8/8/4P3/K7 w - -','P','Pawns walk forward one square, or two on their first move. They capture diagonally. Move the pawn.'],
 ['Knight','7k/8/8/8/4N3/8/8/K7 w - -','N','The knight moves in an L shape and can jump over pieces. Move the knight.'],
 ['Bishop','7k/8/8/8/4B3/8/8/K7 w - -','B','The bishop slides diagonally, as far as the path is clear. Move the bishop.'],
 ['Rook','7k/8/8/8/4R3/8/8/K7 w - -','R','The rook slides straight: up, down or sideways. Move the rook.'],
 ['Queen','7k/8/8/8/4Q3/8/8/K7 w - -','Q','The queen moves like a rook and a bishop together. Move the queen.'],
 ['King','7k/8/8/8/4K3/8/8/8 w - -','K','The king moves one square any way, and never into danger. Move the king.'],
 ['Castling','4k3/8/8/8/8/8/8/4K2R w K -','castle','Castling keeps your king safe. Tap the king, then move it two squares towards the rook.'],
 ['Check','4k3/8/8/8/8/8/8/R5K1 w - -','check','Check means the king is attacked. Put the black king in check.'],
 ['Checkmate','6k1/5ppp/8/8/8/8/8/R5K1 w - -','mate','Checkmate: the king is attacked and cannot escape. Win in one move.']];
window.GD.coach=function(st,A){
  var E=A.E,who,i=0,S,sel=null,done=false,note='';
  st.innerHTML='<p class="cm">Choose your coach</p>'+C.map(function(c,k){return'<button class="cb1" style="width:100%" data-k="'+k+'">'+c.f+' '+c.n+'<br><small>'+c.d+'</small></button>'}).join('');
  [].forEach.call(st.querySelectorAll('button'),function(b){b.onclick=function(){who=C[+b.dataset.k];load(0)}});
  function talk(t){if(!window.speechSynthesis||SFX.muted())return;speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(t);u.pitch=who.p;speechSynthesis.speak(u)}
  function load(n){i=n;S=E.fromFEN(L[i][1]);sel=null;done=false;note=L[i][3];draw();talk(note)}
  function draw(){
    var l=L[i],ms=E.legal(S).filter(function(m){return m.f===sel}),h='';
    for(var q=0;q<64;q++){var p=S.b[q],hint=l[2].length===1&&ms.some(function(m){return m.t===q});
      h+='<button class="sq'+(((q>>3)+(q&7))%2?' dk':'')+(sel===q?' sel':'')+(hint?(p===' '?' tt':' tc'):'')+'" data-i="'+q+'">'+(p!==' '?A.piece(p.toLowerCase(),p===p.toUpperCase()):'')+'</button>'}
    st.innerHTML=A.defs+'<p class="cstat">'+who.f+' '+who.n+' · '+l[0]+' ('+(i+1)+'/'+L.length+')</p><p class="cm" style="font-size:1rem">'+note+'</p><div class="cwrap"><div class="cboard">'+h+'</div></div><div class="cbtn"><button id="ag">Again</button><button id="nx">'+(i<L.length-1?'Next lesson':'Start over')+'</button></div>';
    st.querySelector('#ag').onclick=function(){load(i)};st.querySelector('#nx').onclick=function(){load((i+1)%L.length)};
    [].forEach.call(st.querySelectorAll('.sq'),function(b){b.onclick=function(){tap(+b.dataset.i)}})}
  function tap(q){
    if(done)return;var g=L[i][2],m=E.legal(S).filter(function(x){return x.f===sel&&x.t===q})[0];
    if(!m){sel=S.b[q]!==' '&&S.b[q]===S.b[q].toUpperCase()?q:null;return draw()}
    var N=E.apply(S,m),k=S.b[m.f],ok=g==='castle'?k==='K'&&m.t===62:g==='check'?E.inCheck(N):g==='mate'?E.status(N)==='mate':k===g;
    sel=null;if(ok){S=N;done=true;note=who.ok;SFX.p('move')}else note=who.no;
    draw();talk(note)}
};
})();
