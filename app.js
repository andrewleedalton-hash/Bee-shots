import {FIREBASE,ADMINS,EMAILJS} from './config.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),3800)};
const ok=!String(FIREBASE.apiKey||'').startsWith('PASTE');
const G_URL='https://www.gstatic.com/firebasejs/10.14.1/';
const QRLIB='https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js',PDFLIB='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
const SERVICES=[['corporate','Corporate'],['graphics','Graphics'],['lifestyle','Lifestyle'],['photoshoots','Photo shoot'],['video','Videography'],['other','Something else']];
const LBL=Object.fromEntries(SERVICES);
let fb={},auth,db,user=null,me=null,admin=false;
let works=[],flt='all',updates=[],reviews=[],stories=[],mine=[],allB=[],priv=[],groups=[];
const COLORS=['#e07a5f','#3d405b','#81b29a','#c9a227','#6d6875','#2a9d8f'];
const ms=t=>t&&t.toMillis?t.toMillis():Date.now();
const ago=m=>{const x=Math.round((Date.now()-m)/6e4);return x<1?'now':x<60?x+'m':x<1440?Math.round(x/60)+'h':Math.round(x/1440)+'d'};
const avatar=n=>{const a=mk('span','av',((n||'Bee').replace(/^Bee/,'')[0]||'B').toUpperCase());a.style.background=COLORS[(n||'').length%COLORS.length];return a};
const lib=src=>new Promise((r,j)=>{if(lib.c[src])return r();const s=document.createElement('script');s.src=src;s.onload=()=>{lib.c[src]=1;r()};s.onerror=()=>j(new Error('Could not load '+src));document.head.append(s)});lib.c={};

// ---------- navigation ----------
function show(t){$$('.tab').forEach(s=>s.hidden=s.id!=='t-'+t);$$('.bar button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));scrollTo(0,0)}
$$('.bar button').forEach(b=>b.onclick=()=>show(b.dataset.t));
$$('[data-go]').forEach(b=>b.onclick=()=>show(b.dataset.go));
function need(){if(!ok){toast('The app is not connected yet. See SETUP.md');return false}if(!user||!me){toast('Please sign in with Google first');show('me');return false}return true}
function sheet(node){const s=$('#sheet');s.textContent='';const c=mk('div','box'),x=mk('button','x','×');x.onclick=closeSheet;c.append(x,node);s.append(c);s.classList.add('open')}
function closeSheet(){$('#sheet').classList.remove('open')}
$('#sheet').onclick=e=>{if(e.target.id==='sheet')closeSheet()};

// ---------- install ----------
let dp;addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e;$('#inst').hidden=false});
$('#inst').onclick=async()=>{if(dp){dp.prompt();dp=null;$('#inst').hidden=true}};
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});

// ---------- images ----------
function shrink(file,max,q){return new Promise((res,rej)=>{const i=new Image(),u=URL.createObjectURL(file);i.onload=()=>{const r=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*r);c.height=Math.round(i.height*r);c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);let o=c.toDataURL('image/jpeg',q);for(let k=q;o.length>300000&&k>0.3;k-=0.1)o=c.toDataURL('image/jpeg',k);o.length>380000?rej(new Error('big')):res(o)};i.onerror=()=>rej(new Error('bad'));i.src=u})}

// ---------- work gallery ----------
const FL=[['all','All'],...SERVICES.slice(0,5)];
function drawFilters(){const b=$('#flt');b.textContent='';FL.forEach(([k,l])=>{const x=mk('button',k===flt?'on':'',l);x.onclick=()=>{flt=k;drawFilters();drawWork()};b.append(x)})}
function lightbox(el){const l=$('#lb');l.textContent='';l.append(el);l.classList.add('open')}
$('#lb').onclick=e=>{if(e.target.id==='lb'){e.currentTarget.classList.remove('open');e.currentTarget.textContent=''}};
function drawWork(){
  const g=$('#grid');g.textContent='';const list=works.filter(w=>flt==='all'||w.cat===flt);
  if(!list.length){g.style.columns='1';g.append(mk('div','empty','New work is on its way.'));return}
  g.style.columns='';
  list.forEach(w=>{
    const t=mk('div','tile');let big;
    if(w.type==='youtube'){const d=mk('div','yt');d.style.backgroundImage='url(https://i.ytimg.com/vi/'+encodeURIComponent(w.id)+'/hqdefault.jpg)';t.append(d);big=()=>Object.assign(mk('iframe'),{src:'https://www.youtube.com/embed/'+encodeURIComponent(w.id)+'?autoplay=1',allow:'autoplay;fullscreen'})}
    else if(w.type==='video'){t.append(Object.assign(mk('video'),{src:w.file,preload:'metadata',muted:true}));big=()=>Object.assign(mk('video'),{src:w.file,controls:true,autoplay:true})}
    else{t.append(Object.assign(mk('img'),{src:w.file,loading:'lazy',alt:w.title||'Bee Shots work'}));big=()=>Object.assign(mk('img'),{src:w.file})}
    t.append(mk('span','tag',LBL[w.cat]||'Work'));t.onclick=()=>lightbox(big());g.append(t);
  });
}
async function loadWorks(){try{works=await (await fetch('works.json')).json()}catch{}drawFilters();drawWork()}

// ---------- updates feed ----------
function renderFeed(){
  const f=$('#feed');f.textContent='';
  if(!ok){f.append(mk('div','empty','Company updates will appear here.'));return}
  if(!updates.length){f.append(mk('div','empty','No updates yet. Check back soon!'));return}
  updates.forEach(u=>{
    const c=mk('div','card'),h=mk('div','fh');h.append(Object.assign(mk('img'),{src:'icon-192.png',alt:''}),mk('b','','Bee Shots'),mk('small','',ago(ms(u.ts))));
    if(admin){const d=mk('button','pill','Delete');d.style.marginLeft='auto';d.onclick=()=>{if(confirm('Delete this update?'))fb.deleteDoc(fb.doc(db,'updates',u.id))};h.append(d)}
    c.append(h);if(u.text)c.append(mk('p','',u.text));if(u.img)c.append(Object.assign(mk('img','fi'),{src:u.img,alt:''}));f.append(c);
  });
}
$('#upost').onclick=async()=>{
  if(!admin)return;const text=$('#utext').value.trim(),f=$('#uimg').files[0];if(!text&&!f)return toast('Write something or add a photo');
  const b=$('#upost');b.disabled=true;
  try{const d={text,by:user.uid,ts:fb.serverTimestamp()};if(f)d.img=await shrink(f,1000,.8);await fb.addDoc(fb.collection(db,'updates'),d);$('#utext').value='';$('#uimg').value='';toast('Update posted')}
  catch(e){toast('Could not post: '+(e.code||e.message))}b.disabled=false;
};

// ---------- stories (photos, 24 hours) ----------
function buildGroups(){
  const m=new Map();[...stories].sort((a,b)=>ms(a.ts)-ms(b.ts)).forEach(s=>{if(!m.has(s.uid))m.set(s.uid,{uid:s.uid,username:s.username,items:[]});m.get(s.uid).items.push(s)});
  groups=[...m.values()].sort((a,b)=>((b.uid===user?.uid)-(a.uid===user?.uid))||ms(b.items.at(-1).ts)-ms(a.items.at(-1).ts));
}
function renderStories(){
  const r=$('#stories');r.textContent='';buildGroups();
  const add=mk('button','st'),ring=mk('span','ring add','+');add.append(ring,mk('small','','Add story'));add.onclick=()=>{if(need())$('#sf').click()};r.append(add);
  if(!user){r.append(mk('small','hint','Sign in to see and share stories'));return}
  groups.forEach((g,i)=>{const b=mk('button','st'),rg=mk('span','ring');rg.append(avatar(g.username));b.append(rg,mk('small','',g.username));b.onclick=()=>openStory(i);r.append(b)});
}
let sv={g:0,i:0,t:0};const sbox=()=>$('#story');
function openStory(g){sv.g=g;sv.i=0;sbox().classList.add('open');play()}
function closeStory(){clearTimeout(sv.t);sbox().classList.remove('open');sbox().textContent=''}
function step(d){const g=groups[sv.g];if(!g)return closeStory();sv.i+=d;if(sv.i<0){sv.g=Math.max(0,sv.g-1);sv.i=0}else if(sv.i>=g.items.length){sv.g++;sv.i=0}play()}
function play(){
  clearTimeout(sv.t);const g=groups[sv.g];if(!g)return closeStory();const s=g.items[sv.i],b=sbox();b.textContent='';
  const bars=mk('div','bars');g.items.forEach((_,k)=>bars.append(mk('i',k<sv.i?'done':k===sv.i?'run':'')));
  const top=mk('div','stop');top.append(avatar(g.username),mk('b','',g.username),mk('small','',ago(ms(s.ts))));
  if(user&&(s.uid===user.uid||admin)){const d=mk('button','sx','🗑');d.onclick=async()=>{if(confirm('Delete this story?')){await fb.deleteDoc(fb.doc(db,'stories',s.id));closeStory()}};top.append(d)}
  const cl=mk('button','sx','×');cl.onclick=closeStory;top.append(cl);
  const l=mk('div','tap l'),r=mk('div','tap r');l.onclick=()=>step(-1);r.onclick=()=>step(1);
  b.append(Object.assign(mk('img'),{src:s.img,alt:''}),bars,top,l,r);if(s.caption)b.append(mk('div','scap',s.caption));
  sv.t=setTimeout(()=>step(1),5000);
}
$('#sf').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f||!need())return;
  let img;try{img=await shrink(f,900,.8)}catch{return toast('Could not use that photo. Try another.')}
  const n=mk('div'),c=mk('input'),b=mk('button','btn','Share to story');c.placeholder='Add a caption (optional)';c.maxLength=150;
  b.onclick=async()=>{b.disabled=true;try{await fb.addDoc(fb.collection(db,'stories'),{uid:user.uid,username:me.username,img,caption:c.value.trim(),ts:fb.serverTimestamp(),expireAt:fb.Timestamp.fromMillis(Date.now()+864e5)});closeSheet();toast('Story shared. It disappears in 24 hours.')}catch(x){b.disabled=false;toast('Could not share: '+(x.code||'error'))}};
  n.append(mk('h3','','New story'),Object.assign(mk('img','prev'),{src:img}),c,mk('p','mute','Stories are photos and last 24 hours.'),b);sheet(n);
};

// ---------- reviews ----------
const rsel=$('#rabout');[['overall','Overall experience'],...SERVICES.slice(0,5)].forEach(([k,l])=>rsel.append(new Option(l,k)));
let rstars=5;function drawRst(){const b=$('#rst');b.textContent='';for(let i=1;i<=5;i++){const x=mk('button','pick'+(i<=rstars?' on':''),'★');x.type='button';x.onclick=()=>{rstars=i;drawRst()};b.append(x)}}drawRst();
function renderReviews(){
  const l=$('#rlist');l.textContent='';
  const own=user&&reviews.find(r=>r.id===user.uid);if(own&&!$('#rtext').dataset.f){$('#rtext').value=own.text;rstars=own.stars;rsel.value=own.about||'overall';drawRst();$('#rtext').dataset.f=1;$('#rbtn').textContent='Update my review'}
  if(!ok){l.append(mk('div','empty','Reviews will appear here.'));return}
  if(!reviews.length){l.append(mk('div','empty','No reviews yet. Be the first to share your experience.'));return}
  reviews.forEach(r=>{
    const c=mk('div','card'),h=mk('div','fh');h.append(avatar(r.username),mk('b','',r.username),mk('small','',ago(ms(r.ts))));
    if(user&&(r.id===user.uid||admin)){const d=mk('button','pill','Delete');d.style.marginLeft='auto';d.onclick=async()=>{if(confirm('Delete this review?')){await fb.deleteDoc(fb.doc(db,'reviews',r.id));if(r.id===user.uid){$('#rtext').value='';delete $('#rtext').dataset.f;$('#rbtn').textContent='Post review'}}};h.append(d)}
    c.append(h,mk('div','stars','★'.repeat(r.stars)+'☆'.repeat(5-r.stars)));if(r.about&&r.about!=='overall')c.append(mk('small','mute','About: '+(LBL[r.about]||r.about)));c.append(mk('p','',r.text));l.append(c);
  });
}
$('#rbtn').onclick=async()=>{
  if(!need())return;const text=$('#rtext').value.trim();if(!text)return toast('Please write your remarks');
  const b=$('#rbtn');b.disabled=true;
  try{await fb.setDoc(fb.doc(db,'reviews',user.uid),{username:me.username,stars:rstars,about:rsel.value,text,ts:fb.serverTimestamp()});$('#rtext').dataset.f=1;b.textContent='Update my review';$('#rnote').textContent='Thank you! Your review is live.'}
  catch(e){toast('Could not post: '+(e.code||e.message))}b.disabled=false;
};

// ---------- bookings, QR and PDF ----------
const bs=$('#bservice');SERVICES.forEach(([k,l])=>bs.append(new Option(l,k)));$('#bdate').min=new Date().toISOString().slice(0,10);
async function qrCanvas(text,px=520){await lib(QRLIB);const q=qrcode(0,'M');q.addData(text);q.make();const n=q.getModuleCount(),m=4,s=Math.floor(px/(n+2*m)),c=document.createElement('canvas');c.width=c.height=s*(n+2*m);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))x.fillRect((k+m)*s,(r+m)*s,s,s);return c}
async function pdf(b){
  try{
    await lib(PDFLIB);const {jsPDF}=window.jspdf,d=new jsPDF({unit:'mm',format:'a5'}),q=await qrCanvas('BEESHOTS:'+b.id,640);
    d.setFillColor(255,201,51);d.rect(0,0,148,30,'F');d.setTextColor(27,26,23);d.setFont('helvetica','bold');d.setFontSize(24);d.text('BEE SHOTS',12,16);d.setFont('helvetica','normal');d.setFontSize(10);d.text('I unveil beauty through the lens',12,23);
    d.setFontSize(15);d.setFont('helvetica','bold');d.text('Booking confirmation',12,44);d.setFontSize(11);
    [['Name',b.name],['Username',b.username],['Service',LBL[b.service]||b.service],['Date',b.date+(b.time?' at '+b.time:'')],['Phone',b.phone],['Status',b.status]].forEach(([k,v],i)=>{d.setFont('helvetica','bold');d.text(k+':',12,55+i*8);d.setFont('helvetica','normal');d.text(String(v||'-'),40,55+i*8)});
    d.addImage(q.toDataURL('image/png'),'PNG',34,106,80,80);d.setFont('helvetica','bold');d.setFontSize(15);d.text(b.id,74,194,{align:'center'});
    d.setFont('helvetica','normal');d.setFontSize(9);d.text('Show this QR code when you arrive.',74,200,{align:'center'});d.text('+256 742 779 983  |  +256 746 498 208  |  andrewleedalton@gmail.com',74,206,{align:'center'});
    d.save('BeeShots-Booking-'+b.id+'.pdf');
  }catch(e){toast('Could not make the PDF. Check your connection and try again.')}
}
async function showTicket(b){
  const n=mk('div');n.append(mk('h3','','Your booking'));
  try{const c=await qrCanvas('BEESHOTS:'+b.id);n.append(Object.assign(mk('img','qr'),{src:c.toDataURL('image/png'),alt:'Booking QR code'}))}catch{n.append(mk('p','mute','QR code needs an internet connection.'))}
  n.append(mk('p','',b.id),mk('p','mute',(LBL[b.service]||b.service)+' · '+b.date+(b.time?' at '+b.time:'')));
  const d=mk('button','btn','Download PDF');d.onclick=()=>pdf(b);n.append(d);sheet(n);
}
function bookingCard(b,adm){
  const c=mk('div','card'),h=mk('div','fh');h.append(mk('b','',(LBL[b.service]||b.service)),mk('span','chip '+b.status,b.status));h.lastChild.style.marginLeft='auto';
  c.append(h,mk('p','',b.date+(b.time?' at '+b.time:'')+(adm?'\n'+b.name+' ('+b.username+')\n'+(b.phone||'')+'\n'+(b.notes||''):'')),mk('small','mute','Code: '+b.id));
  const r=mk('div','row'),q=mk('button','btn sm','QR / PDF');q.onclick=()=>showTicket(b);r.append(q);
  if(adm){[['confirmed','Confirm'],['completed','Done']].forEach(([s,l])=>{const x=mk('button','pill',l);x.onclick=()=>fb.updateDoc(fb.doc(db,'bookings',b.id),{status:s}).then(()=>{b.status=s;toast('Marked '+s);if($('#chkr').contains(c))$('#chkr').replaceChildren(bookingCard(b,true))});r.append(x)});const d=mk('button','pill','Delete');d.onclick=()=>{if(confirm('Delete booking?'))fb.deleteDoc(fb.doc(db,'bookings',b.id)).then(()=>c.remove())};r.append(d)}
  c.append(r);return c;
}
function renderBookings(){
  const m=$('#mine');m.textContent='';if(!user){m.append(mk('div','empty','Sign in to book and see your bookings.'));}else if(!mine.length)m.append(mk('div','empty','No bookings yet.'));else [...mine].sort((a,b)=>ms(b.ts)-ms(a.ts)).forEach(b=>m.append(bookingCard(b,false)));
  $('#adm').hidden=!admin;const a=$('#all');a.textContent='';if(admin)allB.forEach(b=>a.append(bookingCard(b,true)));
}
const CODE='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',mkCode=()=>[...crypto.getRandomValues(new Uint8Array(8))].map(x=>CODE[x%CODE.length]).join('');
$('#bbtn').onclick=async()=>{
  if(!need())return;const date=$('#bdate').value;if(!date)return toast('Please choose a date');
  const b=$('#bbtn');b.disabled=true;
  for(let i=0;i<4;i++){
    const id=mkCode(),bk={uid:user.uid,username:me.username,name:user.displayName||'',email:user.email||'',phone:$('#bphone').value.trim(),service:$('#bservice').value,date,time:$('#btime').value,notes:$('#bnotes').value.trim(),status:'pending',ts:fb.serverTimestamp()};
    try{await fb.setDoc(fb.doc(db,'bookings',id),bk);toast('Booked! Your QR code is ready.');showTicket({...bk,id});$('#bnotes').value='';break}
    catch(e){if(i===3)toast('Could not book: '+(e.code||e.message))}
  }
  b.disabled=false;
};
$('#chkb').onclick=async()=>{
  const code=$('#chk').value.trim().toUpperCase().replace('BEESHOTS:','');if(!code||!admin)return;const r=$('#chkr');r.textContent='';
  try{const s=await fb.getDoc(fb.doc(db,'bookings',code));r.append(s.exists()?bookingCard({id:s.id,...s.data()},true):mk('div','empty','No booking with that code.'))}catch{toast('Lookup failed')}
};

// ---------- account ----------
async function login(){
  if(!ok)return toast('The app is not connected yet. See SETUP.md');
  const p=new fb.GoogleAuthProvider();
  try{await fb.signInWithPopup(auth,p)}catch(e){if(['auth/popup-blocked','auth/operation-not-supported-in-this-environment'].includes(e.code))fb.signInWithRedirect(auth,p);else if(e.code!=='auth/popup-closed-by-user'&&e.code!=='auth/cancelled-popup-request')toast('Sign-in failed: '+(e.code||e.message))}
}
function renderMe(){
  const m=$('#me');m.textContent='';
  const p=mk('div','panel');
  if(user&&me){
    p.append(avatar(me.username),mk('h3','',me.username),mk('p','mute',(user.displayName||'')+' · '+(user.email||'')));if(admin)p.append(mk('span','chip confirmed','Owner'));
    const o=mk('button','btn ghost','Sign out');o.style.display='block';o.style.marginTop='12px';o.onclick=()=>fb.signOut(auth);p.append(o);
  }else{
    p.append(mk('h3','','Join Bee Shots'),mk('p','mute','Sign in with Google to post stories, leave reviews and book shoots. A "Bee" username is created for you automatically.'));
    const b=mk('button','btn','Continue with Google');b.onclick=login;p.append(b);
  }
  const h=mk('div','panel');h.append(mk('b','','Install this app'),mk('p','mute','Android (Chrome): tap Install app at the top, or menu ⋮ → Install app.\niPhone/iPad (Safari): tap Share → Add to Home Screen.\nWindows (Edge/Chrome): click the install icon in the address bar, or menu → Install Bee Shots.'));h.lastChild.style.whiteSpace='pre-line';
  m.append(p,h);
}
async function ensureProfile(u){
  const ref=fb.doc(db,'users',u.uid),s=await fb.getDoc(ref);if(s.exists())return s.data();
  const base=((u.displayName||u.email||'Friend').split(/[ @]/)[0].replace(/[^a-zA-Z]/g,'').slice(0,12))||'Friend',cap=base[0].toUpperCase()+base.slice(1).toLowerCase();
  for(let i=0;i<10;i++){
    const name='Bee'+cap+(100+Math.floor(Math.random()*900));
    try{await fb.setDoc(fb.doc(db,'usernames',name.toLowerCase()),{uid:u.uid});const d={username:name,name:u.displayName||'',created:fb.serverTimestamp()};await fb.setDoc(ref,d);welcome(u,name);return d}catch(e){if(i===9)throw e}
  }
}
async function welcome(u,name){
  if(!EMAILJS.key||!u.email)return;
  try{await fetch('https://api.emailjs.com/api/v1.0/email/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({service_id:EMAILJS.service,template_id:EMAILJS.template,user_id:EMAILJS.key,template_params:{to_email:u.email,to_name:(u.displayName||'friend').split(' ')[0],username:name}})})}catch{}
}
const sub=(q,fn,priv_)=>{const f=fb.onSnapshot(q,s=>fn(s.docs.map(d=>({id:d.id,...d.data()}))),e=>console.warn(e.code));if(priv_)priv.push(f)};

// ---------- start ----------
loadWorks();renderStories();renderFeed();renderReviews();renderBookings();renderMe();
if(!ok){$('#demo').hidden=false}
else{
  try{
    const [A,Au,F]=await Promise.all([import(G_URL+'firebase-app.js'),import(G_URL+'firebase-auth.js'),import(G_URL+'firebase-firestore.js')]);
    fb={...Au,...F};const app=A.initializeApp(FIREBASE);auth=Au.getAuth(app);db=F.getFirestore(app);
    sub(fb.query(fb.collection(db,'updates'),fb.orderBy('ts','desc'),fb.limit(30)),r=>{updates=r;renderFeed()});
    sub(fb.query(fb.collection(db,'reviews'),fb.orderBy('ts','desc'),fb.limit(100)),r=>{reviews=r;renderReviews()});
    fb.onAuthStateChanged(auth,async u=>{
      priv.forEach(f=>f());priv=[];user=u;me=null;admin=false;stories=[];mine=[];allB=[];
      if(u){
        admin=!!u.emailVerified&&ADMINS.map(x=>x.toLowerCase()).includes((u.email||'').toLowerCase());
        try{me=await ensureProfile(u)}catch(e){toast('Could not set up your account: '+(e.code||e.message))}
        if(me){
          sub(fb.query(fb.collection(db,'stories'),fb.where('expireAt','>',fb.Timestamp.now()),fb.orderBy('expireAt'),fb.limit(100)),r=>{stories=r;renderStories()},1);
          sub(fb.query(fb.collection(db,'bookings'),fb.where('uid','==',u.uid)),r=>{mine=r;renderBookings()},1);
          if(admin)sub(fb.query(fb.collection(db,'bookings'),fb.orderBy('ts','desc'),fb.limit(100)),r=>{allB=r;renderBookings()},1);
        }
      }
      $('#composer').hidden=!admin;$('#adm').hidden=!admin;
      renderMe();renderStories();renderReviews();renderBookings();renderFeed();
    });
  }catch(e){toast('Could not connect. Check your internet and reload.')}
}
