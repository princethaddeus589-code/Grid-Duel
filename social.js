/* Fun zone: leaderboard, daily puzzle, coin shop, tournaments, watching, reactions */
(function(){
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const doc=(...p)=>fb.fs.doc(fb.db,...p),week=()=>Math.floor((Date.now()/864e5+3)/7);
const sec=document.createElement('div');sec.id='fun';sec.className='screen';
sec.innerHTML='<button class="back">‹ Back</button><h2></h2><div class="list" id="fz"></div>';document.body.append(sec);
const F=sec.querySelector('#fz'),H=sec.querySelector('h2');
const btn=(t,fn,c='w')=>{const b=document.createElement('button');b.className='btn '+c;b.textContent=t;b.onclick=fn;F.append(b);return b};
const line=(...a)=>F.append(row(...a));
function page(t){H.textContent=t;F.innerHTML='';sec.querySelector('.back').onclick=t==='Fun zone'?()=>show('splash'):home;show('fun')}
const online=()=>fb&&user?true:(toast('Log in and connect to use this'),false);
function home(){page('Fun zone');line('Your coins: '+get('gd_coins',0));
  btn('🏆 Tournaments',tours,'y');btn('📊 Leaderboard',board,'c');btn('🧩 Daily puzzle',puzzle);btn('🛍 Shop',shop);btn('👁 Watch a game',()=>{const c=prompt('Paste the watch code');if(c&&online())watch(c.trim())})}
const open=document.createElement('button');open.className='btn y';open.textContent='🏆 Fun zone';open.onclick=home;document.querySelector('#bHist').before(open);

/* coins, rating, tournament results */
GD.reward=async g=>{
  if(g.loc||g.mode==='local')return;
  const net=g.o||g.mode==='online',won=g.result==='win',draw=g.result==='draw',c=won?(net?25:10):draw?5:0;
  if(c){put('gd_coins',get('gd_coins',0)+c);toast('+'+c+' coins')}
  if(won)GD.float('🎉');
  if(!net||!fb||!user)return;
  const tag=G&&G.tour;
  try{const r=doc('stats',user.uid),s={rating:1000,wins:0,games:0,weekWins:0,...(await fb.fs.getDoc(r)).data()},w=week();
    await fb.fs.setDoc(r,{name:uname||'player',rating:s.rating+(won?16:draw?2:-12),wins:s.wins+(won?1:0),games:s.games+1,week:w,weekWins:(s.week===w?s.weekWins:0)+(won?1:0),streak:won?(s.streak||0)+1:0},{merge:true});
    if(tag){const t=doc('tours',tag.id),d=(await fb.fs.getDoc(t)).data();
      if(!d.results[tag.key])await fb.fs.updateDoc(t,{['results.'+tag.key]:draw?'draw':won?user.uid:tag.key.split('_').find(x=>x!==user.uid)})}
  }catch{toast('Could not save your result')}};
async function friends(){return(await fb.fs.getDocs(fb.fs.collection(fb.db,'users',user.uid,'friends'))).docs.map(d=>({id:d.id,n:d.data().username}))}
async function board(){
  if(!online())return;page('Leaderboard');
  const all=await Promise.all([{id:user.uid},...await friends()].map(async f=>(await fb.fs.getDoc(doc('stats',f.id))).data()));
  const L=all.filter(s=>s&&s.games).sort((a,b)=>b.rating-a.rating),w=week(),top=L.filter(s=>s.week===w&&s.weekWins).sort((a,b)=>b.weekWins-a.weekWins)[0];
  line(top?'⭐ This week: '+top.name+' ('+top.weekWins+' wins)':'No wins yet this week');
  L.forEach((s,i)=>line((i+1)+'. '+s.name+' · '+s.rating,null,null,s.wins+'/'+s.games+' won · streak '+(s.streak||0)));
  if(!L.length)line('Play an online game to get ranked.')}

/* daily puzzle: mate in one */
const P=['6k1/5ppp/8/8/8/8/8/R5K1','7k/R7/8/8/8/8/8/1R4K1','7k/8/5K2/8/8/8/8/6Q1','r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR','6rk/6pp/8/6N1/8/8/8/6K1','k7/8/1K6/8/8/8/8/7R'];
function puzzle(){
  const A=GD.mods.chess,E=A.E,day=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
  let S=E.fromFEN(P[day%P.length]+' w - -'),sel=null,st=get('gd_puz',{day:0,n:0});
  A.css();page('Daily puzzle');
  const draw=msg=>{F.innerHTML=A.defs+'<p style="text-align:center">'+msg+'</p><div class="cwrap" style="align-self:center"><div class="cboard">'+S.b.map((p,i)=>'<button class="sq'+(((i>>3)+(i&7))%2?' dk':'')+(sel===i?' sel':'')+'" data-i="'+i+'">'+(p!==' '?A.piece(p.toLowerCase(),p===p.toUpperCase()):'')+'</button>').join('')+'</div></div>';
    F.querySelectorAll('.sq').forEach(b=>b.onclick=()=>tap(+b.dataset.i))};
  function tap(i){
    if(st.day===day)return;
    const m=E.legal(S).find(m=>m.f===sel&&m.t===i);
    if(!m){sel=i;return draw('White to move. Checkmate in one.')}
    const N=E.apply(S,m);sel=null;
    if(E.status(N)!=='mate'){SFX.p('check');return draw('Not mate. Try again.')}
    S=N;st={day,n:st.day===day-1?st.n+1:1};put('gd_puz',st);put('gd_coins',get('gd_coins',0)+15);SFX.p('win');draw('Solved! +15 coins. Streak: '+st.n)}
  draw(st.day===day?'Solved today. Streak: '+st.n+'. Come back tomorrow.':'White to move. Checkmate in one.')}

/* shop */
const ITEMS=[['tb','Ocean chess board',50],['tm','Marble chess board',100],['k1','Blue card back',60,'#17278f'],['k2','Black and gold card back',120,'#161616']];
GD.owns=id=>!ITEMS.some(i=>i[0]===id)||get('gd_own',[]).includes(id);
function skin(){const it=ITEMS.find(i=>i[0]===get('gd_back',''));let s=document.getElementById('skin');if(!s){s=document.createElement('style');s.id='skin';document.head.append(s)}
  s.textContent=it?'.wc.back{background:'+it[3]+'!important;border-color:#d4ac5c!important}':''}
skin();
function shop(){page('Shop');line('Coins: '+get('gd_coins',0));
  ITEMS.forEach(([id,n,cost,col])=>{const own=GD.owns(id);btn(n+' · '+(own?(col?'Use':'Owned'):cost+' coins'),()=>{
    if(!own){const c=get('gd_coins',0);if(c<cost)return toast('Not enough coins yet');put('gd_coins',c-cost);put('gd_own',[...get('gd_own',[]),id])}
    if(col){put('gd_back',id);skin();toast('Card back selected')}shop()})})}

/* tournaments: everyone plays everyone */
const key=(a,b)=>[a,b].sort().join('_'),NAMES={ttt:'Grid Duel',chess:'Chess',ludo:'Ludo',whot:'Whot'};
async function tours(){
  if(!online())return;page('Tournaments');btn('+ New tournament',create,'y');
  const q=await fb.fs.getDocs(fb.fs.query(fb.fs.collection(fb.db,'tours'),fb.fs.where('players','array-contains',user.uid)));
  q.docs.sort((a,b)=>b.data().t-a.data().t).forEach(d=>line(NAMES[d.data().game]+' · '+d.data().players.length+' players','Open',()=>view(d.id)))}
async function create(){
  page('New tournament');const fr=await friends(),pick=new Set();let game='chess';
  const gs=Object.keys(NAMES).map(g=>btn(NAMES[g],()=>{game=g;gs.forEach((b,i)=>b.className='btn '+(Object.keys(NAMES)[i]===g?'c':'w'))},g===game?'c':'w'));
  line('Pick 3 to 7 friends');
  fr.forEach(f=>{const b=btn(f.n,()=>{pick.has(f)?pick.delete(f):pick.add(f);b.className='btn '+(pick.has(f)?'y':'w')})});
  btn('Start',async()=>{
    if(pick.size<3||pick.size>7)return toast('Pick 3 to 7 friends');
    const names={[user.uid]:uname||'player'};pick.forEach(f=>names[f.id]=f.n);
    try{const r=await fb.fs.addDoc(fb.fs.collection(fb.db,'tours'),{game,players:Object.keys(names),names,results:{},t:Date.now()});view(r.id)}catch{toast('Could not create it. Check your Firebase rules.')}},'')}
async function view(id){
  const d=(await fb.fs.getDoc(doc('tours',id))).data(),R=Object.values(d.results),p=d.players;
  page(NAMES[d.game]+' tournament');
  const pts=u=>Object.entries(d.results).reduce((s,[k,w])=>s+(w===u?3:w==='draw'&&k.includes(u)?1:0),0);
  const table=[...p].sort((a,b)=>pts(b)-pts(a)),total=p.length*(p.length-1)/2;
  if(R.length===total)line('🏆 Champion: '+table.filter(u=>pts(u)===pts(table[0])).map(u=>d.names[u]).join(' & '));
  table.forEach(u=>line(d.names[u],null,null,pts(u)+' pts'));
  p.forEach((a,i)=>p.slice(i+1).forEach(b=>{const k=key(a,b),w=d.results[k],mine=a===user.uid||b===user.uid,o=a===user.uid?b:a;
    line(d.names[a]+' vs '+d.names[b],!w&&mine?'Play':null,()=>{
      const old=Object.entries(games).find(([,g])=>!g.over&&g.tour&&g.tour.id===id&&g.tour.key===k);if(old)return openGame(old[0]);
      GD.tour={id,key:k};pending={uid:o,name:d.names[o]};createGame('X',null,d.game)},w?(w==='draw'?'Draw':d.names[w]+' won'):'Not played')}))}

/* watching */
function watch(id){
  let last=null;if(G&&G.un)G.un();
  const un=fb.fs.onSnapshot(doc('games',id),s=>{
    const d=s.data();if(!d||!['chess','ludo'].includes(d.game)||!d.state)return toast('Only started Chess and Ludo games can be watched');
    if(d.state===last)return;last=d.state;G={un};GD.watch=true;GD.theme=d.theme||'';
    openStage(d.game,'normal',JSON.parse(d.state),{online:true,seat:0,names:[d.names.X,d.names.O],id});
    document.querySelector('#stage').style.pointerEvents='none'},()=>toast('Cannot watch. Check the code.'))}
const inv=document.createElement('button');inv.className='btn y sm';inv.textContent='👁 Copy watch code';
inv.onclick=()=>navigator.clipboard.writeText(G.gid).then(()=>toast('Code copied. Send it to a friend.'),()=>prompt('Watch code',G.gid));
document.querySelector('#chat').prepend(inv);

/* online rooms: 3 to 6 players */
GD.room=game=>{
  const cap={whot:6,tod:6,ludo:4,tycoon:4}[game];if(!cap||!pending||!fb||!user)return false;
  page('Add more players');const first=pending,pick=new Set();
  friends().then(fr=>{
    line('Playing with '+first.name+'. Add up to '+(cap-2)+' more:');
    fr.filter(f=>f.id!==first.uid).forEach(f=>{const b=btn(f.n,()=>{if(pick.has(f))pick.delete(f);else if(pick.size<cap-2)pick.add(f);b.className='btn '+(pick.has(f)?'y':'w')})});
    btn('Start game',async()=>{
      const all=[{uid:user.uid,name:uname||'player'},{uid:first.uid,name:first.name},...[...pick].map(f=>({uid:f.id,name:f.n}))],uids={},names={};
      all.forEach((p,i)=>{uids[KEYS[i]]=p.uid;names[KEYS[i]]=p.name});
      try{const r=await fb.fs.addDoc(fb.fs.collection(fb.db,'games'),{players:all.map(p=>p.uid),uids,names,board:'---------',turn:'X',over:false,winner:null,by:user.uid,from:null,game,tour:null,t:Date.now()});pending=null;openGame(r.id)}
      catch{toast('Could not start the game')}},'y')});
  return true};

/* floating reactions */
GD.float=e=>{const s=document.createElement('div');s.textContent=e;s.style.cssText='position:fixed;left:'+(20+Math.random()*60)+'%;bottom:12%;font-size:3.5rem;z-index:20;pointer-events:none';document.body.append(s);
  s.animate([{transform:'scale(.3)',opacity:0},{transform:'translateY(-30vh) scale(1.4)',opacity:1},{transform:'translateY(-60vh) rotate(20deg)',opacity:0}],1800).onfinish=()=>s.remove()};
})();
