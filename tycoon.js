/* Naija Tycoon: an original property trading game */
(function(){
const NM='GO|Aba|Community|Owerri|Tax|North Rail|Jos|Chance|Ilorin|Akure|Jail|Enugu|Power Co|Benin|Uyo|East Rail|Kano|Community|Kaduna|Warri|Free Rest|Calabar|Chance|Ibadan|Asaba|South Rail|Kumasi|Accra|Water Co|Port Harcourt|Go to Jail|Nairobi|Cairo|Community|Kigali|West Rail|Chance|Ikoyi|Luxury Tax|Banana Island'.split('|');
const SETS=[[1,3],[6,8,9],[11,13,14],[16,18,19],[21,23,24],[26,27,29],[31,32,34],[37,39]],COL=['#8b4a2b','#9ed8f5','#d63a8c','#f28c1b','#e32b2b','#f5d800','#1c9b50','#1d49a8'];
const PR=[60,60,100,100,120,140,140,160,180,180,200,220,220,240,260,260,280,300,300,320,350,400],price={},set={};let k=0;
SETS.forEach((s,i)=>s.forEach(p=>{price[p]=PR[k++];set[p]=i}));[5,15,25,35].forEach(p=>price[p]=200);price[12]=price[28]=150;
const CARDS=[['Bank pays you ₦100',100],['School fees: pay ₦50',-50],['You won a talent show: ₦150',150],['Generator repair: pay ₦100',-100],['Birthday money: ₦40',40],['Advance to GO',0,0],['Trip to Banana Island',0,39],['Go to Jail',0,'J']];
const TOK=['🚗','🎩','🐕','⛵'],esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const CSS='.ty{display:grid;grid-template:repeat(11,1fr)/repeat(11,1fr);width:min(97vw,500px);aspect-ratio:1;background:#cfe6cf;border:3px solid #222;color:#111}.ty>i{border:1px solid #555;position:relative;font:600 7px/1 sans-serif;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;min-width:0;min-height:0;cursor:pointer}.ty>i u{width:100%;height:24%;text-decoration:none;font-size:7px}.ty>i b{font-size:11px}.tym{grid-area:2/2/11/11;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;padding:8px;font-weight:600}.tym h3{margin:0;background:#c3202a;color:#fff;padding:4px 14px;border-radius:6px;transform:rotate(-8deg)}.tyd{font-size:52px;line-height:1;color:#111}';
const cell=p=>p<=10?[11,11-p]:p<20?[21-p,1]:p<=30?[1,p-19]:[p-29,11];
let gen=0;
function start(stage,lv,saved,api){const g=++gen,mp=api.mp,on=mp&&mp.online;let S=saved;
 const alive=()=>g===gen&&GD.cur==='tycoon';
 if(!document.getElementById('ty-css')){const s=document.createElement('style');s.id='ty-css';s.textContent=CSS;document.head.append(s)}
 const save=()=>api.save(S,S.t,S.win!=null);
 const begin=n=>{S={p:[...Array(n)].map((_,i)=>({n:on?mp.names[i]:mp?'Player '+(i+1):i?'Computer '+i:'You',m:1500,pos:0,jail:0,ai:!mp&&i>0})),own:{},h:{},t:0,ph:'roll',d:[1,1],dbl:0,msg:'Roll to start.',id:Date.now()};save();run()};
 if(S)run();else if(on)begin(mp.names.length);else{stage.innerHTML='<p>How many players?</p>'+[2,3,4].map(n=>`<button class="btn y" data-n="${n}">${n}</button>`).join('');stage.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>begin(+b.dataset.n))}
 const me=()=>S.p[S.t],full=(pos,o)=>set[pos]!=null&&SETS[set[pos]].every(x=>S.own[x]===o);
 function rent(pos){const o=S.own[pos],cnt=a=>a.filter(x=>S.own[x]===o).length;
  if(pos%10===5)return 25<<(cnt([5,15,25,35])-1);if(pos===12||pos===28)return(S.d[0]+S.d[1])*(cnt([12,28])>1?10:4);
  const base=Math.round(price[pos]/10-4),h=S.h[pos]||0;return h?base*[0,5,15,45,62,75][h]:base*(full(pos,o)?2:1)}
 function pay(amt,to){const p=me();p.m-=amt;if(to!=null)S.p[to].m+=amt;
  for(const x in S.h)while(p.m<0&&S.own[x]===S.t&&S.h[x]){S.h[x]--;p.m+=25*(1+(x/10|0))}
  for(const x in S.own)if(p.m<0&&S.own[x]===S.t){delete S.own[x];delete S.h[x];p.m+=price[x]/2}
  if(p.m<0){p.out=true;S.msg+=' '+p.n+' is bankrupt!';for(const x in S.own)if(S.own[x]===S.t){delete S.own[x];delete S.h[x]}
   const left=S.p.filter(q=>!q.out);if(left.length===1)S.win=S.p.indexOf(left[0])}}
 const jail=()=>{const p=me();p.pos=10;p.jail=3;S.dbl=0};
 function land(){const p=me(),x=p.pos;
  if(x===30){jail();S.msg+=' Go to Jail!'}else if(x===4||x===38){const v=x===4?200:100;S.msg+=' Tax ₦'+v+'.';pay(v)}
  else if([2,7,17,22,33,36].includes(x)){const c=CARDS[Math.random()*CARDS.length|0];S.msg+=' Card: '+c[0]+'.';SFX.p('card');
   if(c[2]==='J')jail();else if(c[2]!=null){if(c[2]===0)p.m+=200;p.pos=c[2];if(c[2])land()}else if(c[1]>0)p.m+=c[1];else pay(-c[1])}
  else if(price[x]&&S.own[x]!=null&&S.own[x]!==S.t){const r=rent(x);S.msg+=' Rent ₦'+r+' to '+S.p[S.own[x]].n+'.';pay(r,S.own[x])}}
 function roll(){const p=me(),d=[1+Math.random()*6|0,1+Math.random()*6|0],dbl=d[0]===d[1];S.d=d;SFX.p('dice');S.msg=p.n+' rolled '+(d[0]+d[1])+'.';S.ph='act';
  if(p.jail){if(dbl)p.jail=0;else if(--p.jail){S.msg+=' Still in Jail.';S.dbl=0;return done()}else pay(50);S.dbl=0}else S.dbl=dbl?S.dbl+1:0;
  if(!p.out){if(S.dbl===3){jail();S.msg+=' Three doubles: Jail!'}else{const to=p.pos+d[0]+d[1];if(to>=40){p.m+=200;S.msg+=' Collected ₦200.'}p.pos=to%40;S.msg+=' '+NM[p.pos]+'.';land()}}done()}
 function done(){save();run()}
 function buy(){const p=me();S.own[p.pos]=S.t;p.m-=price[p.pos];S.msg=p.n+' bought '+NM[p.pos]+'.';SFX.p('move');done()}
 const cost=x=>50*(1+(x/10|0)),builds=()=>Object.keys(price).map(Number).filter(x=>full(x,S.t)&&(S.h[x]||0)<5&&me().m>=cost(x));
 function build(x){me().m-=cost(x);S.h[x]=(S.h[x]||0)+1;S.msg=me().n+' built on '+NM[x]+'.';SFX.p('move');done()}
 function end(){if(!(S.dbl&&!me().out&&!me().jail)){do S.t=(S.t+1)%S.p.length;while(S.p[S.t].out);S.dbl=0}S.ph='roll';done()}
 function run(){if(!alive())return;draw();
  if(S.win!=null)return api.finish((on?S.win===mp.seat:mp||S.win===0)?'win':'loss','Naija Tycoon: '+S.p[S.win].n+' won',S.id);
  if(me().ai)setTimeout(()=>{if(!alive())return;const p=me(),x=p.pos;if(S.ph==='roll')return roll();if(!p.out&&price[x]&&S.own[x]==null&&p.m-price[x]>=150)return buy();const b=builds()[0];if(b&&p.m>500)return build(b);end()},900)}
 function draw(){const p=me(),mine=S.win==null&&!p.ai&&(!on||mp.seat===S.t),x=p.pos;
  let h='';for(let i=0;i<40;i++){const [r,c]=cell(i),o=S.own[i],n=S.h[i]||0;
   h+=`<i data-i="${i}" style="grid-area:${r}/${c};${o!=null?'box-shadow:inset 0 0 0 2px '+['red','blue','green','purple'][o]:''}"><u style="background:${set[i]!=null?COL[set[i]]:'transparent'}">${n>4?'🏨':'▪'.repeat(n)}</u>${NM[i]}<b>${S.p.map((q,j)=>!q.out&&q.pos===i?TOK[j]:'').join('')}</b></i>`}
  const act=!mine?'':S.ph==='roll'?'<button class="btn y sm" id="r">Roll dice</button>':(price[x]&&S.own[x]==null&&p.m>=price[x]&&!p.out?`<button class="btn c sm" id="b">Buy ${NM[x]} ₦${price[x]}</button>`:'')+'<button class="btn w sm" id="e">End turn</button>';
  stage.innerHTML='<div class="ty">'+h+`<div class="tym"><h3>NAIJA TYCOON</h3><div class="tyd">${'⚀⚁⚂⚃⚄⚅'[S.d[0]-1]} ${'⚀⚁⚂⚃⚄⚅'[S.d[1]-1]}</div><div>${esc(S.win!=null?S.p[S.win].n+' wins!':S.msg)}</div>${act}</div></div><p>`+S.p.map((q,j)=>`${j===S.t?'▶ ':''}${TOK[j]} ${esc(q.n)} ₦${q.m}${q.out?' (out)':''}`).join('<br>')+'</p>'+(mine?builds().map(b=>`<button class="btn w sm" data-b="${b}">Build ${NM[b]} ₦${cost(b)}</button>`).join(''):'');
  const on1=(q,f)=>{const e=stage.querySelector(q);if(e)e.onclick=f};on1('#r',roll);on1('#b',buy);on1('#e',end);
  stage.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>build(+b.dataset.b));
  stage.querySelectorAll('[data-i]').forEach(c=>c.onclick=()=>{const i=+c.dataset.i;toast(NM[i]+(price[i]?' · ₦'+price[i]+(S.own[i]!=null?' · '+S.p[S.own[i]].n+' · rent ₦'+rent(i):''):''))})}}
GD.mods.tycoon={title:'Naija Tycoon',start};
})();
