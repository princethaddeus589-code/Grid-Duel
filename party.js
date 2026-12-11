/* Avatar maker + Truth or Dare */
(function(){
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const O={skin:['#8d5524','#5c3317','#c68642','#e0ac69','#ffdbac'],hair:['#111','#5a3216','#c9962c','#a02020','#2b4bd1'],style:['Short','Afro','Long','Bald','Cap'],top:['#e8351c','#0b8a50','#17278f','#f7b519','#222'],extra:['None','Glasses','Beard','Earrings']};
let av={skin:0,hair:0,style:0,top:1,extra:0};try{av=JSON.parse(localStorage.getItem('gd_av'))||av}catch{}
function face(a,s=44){const h=O.hair[a.hair],y=O.style[a.style],x=O.extra[a.extra];
 return`<svg width="${s}" height="${s}" viewBox="0 0 100 100" style="border-radius:50%;background:#cfe8ff;flex:none">${y==='Afro'?`<circle cx="50" cy="40" r="35" fill="${h}"/>`:y==='Long'?`<rect x="21" y="20" width="58" height="68" rx="26" fill="${h}"/>`:''}<path d="M18 100c2-36 62-36 64 0z" fill="${O.top[a.top]}"/><circle cx="50" cy="48" r="25" fill="${O.skin[a.skin]}"/>${y==='Bald'?'':y==='Cap'?`<path d="M24 40c2-30 50-30 52 0h14v5H24z" fill="${O.top[a.top]}"/>`:`<path d="M25 44c0-33 50-33 50 0-8-17-42-17-50 0z" fill="${h}"/>`}<circle cx="41" cy="48" r="3"/><circle cx="59" cy="48" r="3"/><path d="M40 60q10 9 20 0" stroke="#3a1c10" stroke-width="3" fill="none"/>${x==='Glasses'?'<g fill="none" stroke="#111" stroke-width="2.5"><circle cx="41" cy="48" r="8"/><circle cx="59" cy="48" r="8"/><path d="M49 48h2"/></g>':x==='Beard'?`<path d="M29 56q21 34 42 0-4 12-21 12T29 56z" fill="${h}"/>`:x==='Earrings'?'<g fill="#ffd34d"><circle cx="25" cy="59" r="4"/><circle cx="75" cy="59" r="4"/></g>':''}</svg>`}
GD.face=face;
const sec=document.createElement('div');sec.id='avatar';sec.className='screen';document.body.append(sec);
const open=document.createElement('button');open.className='btn w';open.textContent='🙂 My avatar';document.querySelector('#bHist').before(open);
function edit(){sec.innerHTML='<button class="back">‹ Back</button><h2>My avatar</h2><div style="text-align:center">'+face(av,160)+'</div><div class="list">'+Object.keys(O).map(k=>`<button class="btn w" data-k="${k}">Change ${k}</button>`).join('')+'<button class="btn y" data-k="ok">Save</button></div>';
 sec.querySelector('.back').onclick=()=>show('splash');
 sec.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k;if(k!=='ok'){av[k]=(av[k]+1)%O[k].length;return edit()}
  try{localStorage.setItem('gd_av',JSON.stringify(av))}catch{}
  if(fb&&user)fb.fs.setDoc(fb.fs.doc(fb.db,'stats',user.uid),{av,name:uname||'player'},{merge:true}).catch(()=>toast('Saved on this phone only'));
  toast('Avatar saved');show('splash')});show('avatar')}
open.onclick=edit;
const bar=document.createElement('div');bar.style.cssText='display:flex;gap:18px;justify-content:center;align-items:center;font-weight:700;margin:6px';document.querySelector('#stage').before(bar);
GD.header=async mp=>{if(!mp||!mp.online){bar.innerHTML=face(av);return}
 const L=await Promise.all(mp.uids.map(async u=>{try{return(await fb.fs.getDoc(fb.fs.doc(fb.db,'stats',u))).data()?.av}catch{}}));
 bar.innerHTML=L.map((a,i)=>face(a||{skin:0,hair:0,style:0,top:i,extra:0})+esc(mp.names[i])).join(' vs ')};

/* Truth or Dare */
const D={Friends:{Truth:'What is the most embarrassing thing you have done?|What lie did you tell to escape trouble?|Who was your first crush?|What childish thing do you still do?|What is your biggest fear?|What is the weirdest food you have eaten?|What is the worst gift you ever got?|Which celebrity do you secretly like?|What is your biggest regret?|What habit of yours annoys people?|Who here would you call at 3am, and why?|What did you last search on your phone?|When did you last cry?|What are you secretly proud of?',
 Dare:'Dance with no music for 30 seconds.|Talk in a funny accent for 3 rounds.|Do 10 push-ups.|Sing the chorus of your favourite song.|Imitate someone until another player guesses who.|Make a funny face until your next turn.|Do your best chicken dance.|Give a 1 minute comedy show.|Speak like a news reader until your next turn.|Try to lick your elbow.|Say a tongue twister three times fast.|Pay every player a sweet compliment.|Walk like a model across the room.|Act like a baby for 20 seconds.'},
Couples:{Truth:'What did you first notice about me?|What is your favourite memory of us?|What is your love language?|What would your perfect date night be?|What do I do that always makes you smile?|What do you wish we did more often?|What outfit of mine do you like most?|How do you like to be comforted?|What is something you have never told me?|Where do you see us in 10 years?|What is your dream trip with me?',
 Dare:'Give me your sweetest compliment.|Hold eye contact for 60 seconds.|Sing me a love song.|Act out how we first met.|Give a 1 minute shoulder rub.|Slow dance with me, or describe our dance if apart.|Send me a voice note saying why you love me.|Plan our next date out loud.|Do your best impression of me.'}};
const CSS='.tc{width:min(76vw,290px);aspect-ratio:5/7;border-radius:20px;background:#201d22;color:#fff;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:18px;padding:20px;text-align:center;box-shadow:0 12px 24px rgba(0,0,0,.45);border:6px solid #fff;animation:tf .6s}.tc b{background:#e4232c;padding:8px 20px;border-radius:10px;font-size:1.7rem}.tc p{font-size:1.25rem;font-weight:600}@keyframes tf{from{transform:rotateY(180deg) scale(.7)}}';
let gen=0;
function start(stage,lv,saved,api){const g=++gen,mp=api.mp,on=mp&&mp.online;let S=saved;
 if(!document.getElementById('tod-css')){const s=document.createElement('style');s.id='tod-css';s.textContent=CSS;document.head.append(s)}
 const save=()=>api.save(S,S.i%2,false);
 const begin=(names,deck)=>{S={names,deck,i:0,q:null,pts:names.map(()=>0),used:[]};save();draw()};
 if(S)draw();else{stage.innerHTML=(on?'':'<input id="tn" placeholder="Names, e.g. Ada, Tobi, Zee">')+'<p>Choose a deck</p><button class="btn y" data-d="Friends">Friends</button><button class="btn c" data-d="Couples">Couples</button>';
  stage.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{let n=on?mp.names:stage.querySelector('#tn').value.split(',').map(x=>x.trim()).filter(Boolean);if(n.length<2)n=['Player 1','Player 2'];begin(n,b.dataset.d)})}
 function draw(){if(g!==gen)return;const n=S.names.length,me=!on||mp.seat===S.i,who=esc(S.names[S.i]),asker=esc(S.names[(S.i+n-1)%n]),q=S.q;
  stage.innerHTML=`<p><b>${asker}</b> asks <b>${who}</b>: Truth or Dare?</p><div class="tc"><b>${q?q.k:'Truth or Dare'}</b><p>${q?esc(q.t):'?'}</p></div>`+(q?(me?'<button class="btn y" data-a="1">Done ✔</button><button class="btn w" data-a="0">Skip</button>':'')+'<button class="btn w" data-a="own">✍ Ask my own</button>':me?'<button class="btn c" data-k="Truth">Truth</button><button class="btn y" data-k="Dare">Dare</button>':'<p>Waiting for '+who+'…</p>')+'<p>'+S.names.map((x,i)=>esc(x)+': '+S.pts[i]).join(' · ')+'</p>';
  stage.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k,all=D[S.deck][k].split('|');let f=all.filter(t=>!S.used.includes(t));if(!f.length){S.used=[];f=all}const t=f[Math.random()*f.length|0];S.used.push(t);S.q={k,t};SFX.p('card');save();draw()});
  stage.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{if(b.dataset.a==='own'){const t=prompt('Your question or dare');if(!t)return;S.q.t=t.slice(0,160)}else{S.pts[S.i]+=+b.dataset.a;S.i=(S.i+1)%n;S.q=null}save();draw()})}}
GD.mods.tod={title:'Truth or Dare',start};
})();
