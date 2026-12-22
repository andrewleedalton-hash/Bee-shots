import {FIREBASE,ADMINS,EMAILJS} from './config.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),3800)};
const ok=!String(FIREBASE.apiKey||'').startsWith('PASTE');
const G_URL='https://www.gstatic.com/firebasejs/10.14.1/';
const QRLIB='https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js',PDFLIB='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
const DEF=[['corporate','Corporate'],['graphics','Graphics'],['lifestyle','Lifestyle'],['photoshoots','Photo shoots'],['wedding','Wedding'],['introduction','Introduction'],['birthdays','Birthdays'],['frames','Frames'],['video','Videography']];
const MB3=3*1024*1024;
let fb={},auth,db,user=null,me=null,admin=false,tab='home',seg='updates',postLimit=12,flt='all';
let works=[],cats=[],media=[],updates=[],posts=[],reviews=[],stories=[],mine=[],allB=[],chats=[],groups=[],priv=[],unPosts=null;
const COLORS=['#e07a5f','#3d405b','#81b29a','#c9a227','#6d6875','#2a9d8f'];
const ms=t=>t&&t.toMillis?t.toMillis():Date.now();
const ago=m=>{const x=Math.round((Date.now()-m)/6e4);return x<1?'now':x<60?x+'m':x<1440?Math.round(x/60)+'h':Math.round(x/1440)+'d'};
const hm=m=>new Date(m).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
const catName=id=>(cats.find(c=>c.id===id)||{}).name||(id==='other'?'Something else':id);
const lib=src=>new Promise((r,j)=>{if(lib.c[src])return r();const s=document.createElement('script');s.src=src;s.onload=()=>{lib.c[src]=1;r()};s.onerror=()=>j(new Error('load'));document.head.append(s)});lib.c={};

// ---------- profiles (cached) ----------
const P=new Map(),PW=new Set();let rt=0;
const later=()=>{clearTimeout(rt);rt=setTimeout(()=>{renderFeed();renderReviews();renderConvs();renderStories()},150)};
function prof(uid){if(P.has(uid))return P.get(uid);if(db&&!PW.has(uid)){PW.add(uid);fb.getDoc(fb.doc(db,'users',uid)).then(s=>{if(s.exists()){P.set(uid,s.data());later()}}).catch(()=>{})}return null}
async function loadProf(uid){if(!P.has(uid)){try{const s=await fb.getDoc(fb.doc(db,'users',uid));if(s.exists())P.set(uid,s.data())}catch{}}return P.get(uid)||null}
const nm=(uid,f)=>(prof(uid)||{}).username||f||'Bee';
function av(uid,name,sz){
  const p=uid?prof(uid):null,n=(p&&p.username)||name||'Bee',s=mk('span','av');
  if(sz)s.style.cssText='width:'+sz+'px;height:'+sz+'px;font-size:'+Math.round(sz*.4)+'px';
  if(p&&p.photo)s.style.backgroundImage='url("'+p.photo+'")';else{s.textContent=(n.replace(/^Bee/,'')[0]||'B').toUpperCase();s.style.background=COLORS[n.length%COLORS.length]}
  return s;
}

// ---------- navigation: tabs, layers, back button ----------
const ov=[];let exitArmed=false,exitT=0;
const layer=(el,onClose)=>({open(){if(!el.classList.contains('open')){el.classList.add('open');ov.push(()=>{el.classList.remove('open');onClose&&onClose()});history.pushState({ov:ov.length,t:tab},'');syncBack()}},close(){if(el.classList.contains('open'))history.back()}});
let sheetEnd=null,chatEnd=null;
const Lstory=layer($('#story'),()=>{clearTimeout(sv.t);$('#story').textContent=''});
const Llb=layer($('#lb'),()=>{$('#lb').textContent=''});
const Lsheet=layer($('#sheet'),()=>{if(sheetEnd){sheetEnd();sheetEnd=null}});
const Lchat=layer($('#chat'),()=>{if(chatEnd){chatEnd();chatEnd=null}});
function syncBack(){$('#back').hidden=tab==='home'&&!ov.length}
function showTab(t,push=true){
  if(push&&t!==tab)history.pushState({t},'');
  tab=t;$$('.tab').forEach(s=>s.hidden=s.id!=='t-'+t);
  $$('.bar button').forEach(b=>b.classList.toggle('on',b.dataset.t===(t==='admin'?'me':t)));
  scrollTo(0,0);syncBack();if(t==='admin')loadStats();if(t==='me')renderMe();
}
history.replaceState({base:1},'');history.pushState({t:'home'},'');
addEventListener('popstate',e=>{
  const s=e.state||{base:1},depth=s.ov||0;
  while(ov.length>depth)ov.pop()();
  if(s.base){
    if(exitArmed){exitArmed=false;history.back();return}
    exitArmed=true;toast('Press back again to exit');clearTimeout(exitT);exitT=setTimeout(()=>exitArmed=false,2500);
    history.pushState({t:'home'},'');if(tab!=='home')showTab('home',false);syncBack();return;
  }
  if(s.t&&s.t!==tab)showTab(s.t,false);else syncBack();
});
$('#back').onclick=()=>history.back();
$$('.bar button').forEach(b=>b.onclick=()=>showTab(b.dataset.t));
function need(){if(!ok){toast('The app is not connected yet. See SETUP.md');return false}if(!user||!me){toast('Please sign in first');return false}return true}
function sheet(node,onEnd){const s=$('#sheet');s.textContent='';const c=mk('div','box'),x=mk('button','x','×');x.onclick=()=>Lsheet.close();c.append(x,node);s.append(c);sheetEnd=onEnd||null;Lsheet.open()}
$('#sheet').onclick=e=>{if(e.target.id==='sheet')Lsheet.close()};
$('#lb').onclick=e=>{if(e.target.id==='lb')Llb.close()};

// ---------- install ----------
let dp;addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e;$('#inst').hidden=false;$('#inst2').hidden=false});
const doInstall=async()=>{if(dp){dp.prompt();dp=null;$('#inst').hidden=true;$('#inst2').hidden=true}};$('#inst').onclick=doInstall;$('#inst2').onclick=doInstall;
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});

// ---------- images and video helpers ----------
function shrink(file,max,q,cap=300000){return new Promise((res,rej)=>{const i=new Image(),u=URL.createObjectURL(file);i.onerror=()=>rej(new Error('Could not read that image'));i.onload=()=>{URL.revokeObjectURL(u);let m=max;for(let t=0;t<5;t++){const r=Math.min(1,m/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.width*r));c.height=Math.max(1,Math.round(i.height*r));c.getContext('2d').drawImage(i,0,0,c.width,c.height);for(let k=q;k>=0.35;k-=0.1){const o=c.toDataURL('image/jpeg',k);if(o.length<=cap)return res(o)}m*=.75}rej(new Error('Image is too large'))};i.src=u})}
const B64=f=>new Promise((r,j)=>{const x=new FileReader();x.onload=()=>r(String(x.result).split(',')[1]);x.onerror=j;x.readAsDataURL(f)});
function vidInfo(file){return new Promise((res,rej)=>{const v=document.createElement('video');v.preload='metadata';v.muted=true;v.playsInline=true;const u=URL.createObjectURL(file);v.src=u;let done=false;const fin=(f,a)=>{if(done)return;done=true;URL.revokeObjectURL(u);f(a)};
  v.onerror=()=>fin(rej,new Error('Could not read this video'));
  v.onloadedmetadata=()=>{if(!isFinite(v.duration)||v.duration>=60)return fin(rej,new Error('Video must be shorter than 1 minute'));v.currentTime=Math.min(0.5,v.duration/2)};
  v.onseeked=()=>{const c=document.createElement('canvas'),r=360/Math.max(v.videoWidth,v.videoHeight,1);c.width=Math.max(1,Math.round(v.videoWidth*r));c.height=Math.max(1,Math.round(v.videoHeight*r));let t='';try{c.getContext('2d').drawImage(v,0,0,c.width,c.height);t=c.toDataURL('image/jpeg',.6)}catch{}fin(res,{dur:v.duration,thumb:t})};
  setTimeout(()=>fin(rej,new Error('Video took too long to read')),15000)})}

// ---------- work: categories, gallery, owner tools ----------
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,30)||'cat';
function fillSelects(){
  const opts=(sel,extra)=>{const v=sel.value;sel.textContent='';(extra||[]).forEach(([k,l])=>sel.append(new Option(l,k)));cats.forEach(c=>sel.append(new Option(c.name,c.id)));if(v)sel.value=v};
  opts($('#rabout'),[['overall','Overall experience']]);
  const b=$('#bservice'),v=b.value;b.textContent='';cats.forEach(c=>b.append(new Option(c.name,c.id)));b.append(new Option('Something else','other'));if(v)b.value=v;
}
function renderFilters(){
  const b=$('#flt');b.textContent='';if(flt!=='all'&&!cats.some(c=>c.id===flt))flt='all';
  [['all','All'],...cats.map(c=>[c.id,c.name])].forEach(([k,l])=>{const x=mk('button',k===flt?'on':'',l);x.onclick=()=>{flt=k;renderFilters();renderWork()};b.append(x)});
  $('#delcat').hidden=!(admin&&flt!=='all');
}
function renderWork(){
  const g=$('#grid');g.textContent='';const ids=new Set(cats.map(c=>c.id));
  const items=[...media.map(m=>({...m,db:1})),...works.filter(w=>ids.has(w.cat)).map(w=>({...w,st:1}))].filter(i=>flt==='all'||i.cat===flt);
  if(!items.length){g.style.columns='1';g.append(mk('div','empty',cats.length?'No work in this category yet.':'No categories yet.'));return}
  g.style.columns='';
  items.forEach(it=>{
    const t=mk('div','tile');
    if(it.db){if(it.thumb)t.append(Object.assign(mk('img'),{src:it.thumb,alt:it.title||''}));else t.append(mk('div','ph'));if(it.type==='video')t.append(mk('span','play','▶'))}
    else if(it.type==='youtube'){const d=mk('div','yt');d.style.backgroundImage='url(https://i.ytimg.com/vi/'+encodeURIComponent(it.id)+'/hqdefault.jpg)';t.append(d,mk('span','play','▶'))}
    else if(it.type==='video'){t.append(Object.assign(mk('video'),{src:it.file,preload:'metadata',muted:true}),mk('span','play','▶'))}
    else t.append(Object.assign(mk('img'),{src:it.file,loading:'lazy',alt:it.title||'Bee Shots work'}));
    t.append(mk('span','tag',catName(it.cat)));
    if(admin&&it.db){const d=mk('button','del','✕');d.onclick=e=>{e.stopPropagation();delMedia(it)};t.append(d)}
    t.onclick=()=>openItem(it);g.append(t);
  });
}
const MC=new Map();
async function mediaUrl(m){
  if(MC.has(m.id))return MC.get(m.id);
  const s=await fb.getDocs(fb.query(fb.collection(db,'media',m.id,'chunks'),fb.orderBy('i'))),b64=s.docs.map(d=>d.data().d).join('');let url;
  if(m.type==='photo')url='data:'+m.mime+';base64,'+b64;else{const bin=atob(b64),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);url=URL.createObjectURL(new Blob([a],{type:m.mime}))}
  MC.set(m.id,url);return url;
}
async function openItem(it){
  const l=$('#lb');l.textContent='';
  if(!it.db){let e;if(it.type==='youtube')e=Object.assign(mk('iframe'),{src:'https://www.youtube.com/embed/'+encodeURIComponent(it.id)+'?autoplay=1',allow:'autoplay;fullscreen'});else if(it.type==='video')e=Object.assign(mk('video'),{src:it.file,controls:true,autoplay:true,playsInline:true});else e=Object.assign(mk('img'),{src:it.file});l.append(e);Llb.open();return}
  l.append(mk('p','mute','Loading…'));Llb.open();
  try{const u=await mediaUrl(it);if(!l.classList.contains('open'))return;l.textContent='';l.append(it.type==='video'?Object.assign(mk('video'),{src:u,controls:true,autoplay:true,playsInline:true}):Object.assign(mk('img'),{src:u}))}
  catch{l.textContent='';l.append(mk('p','mute','Could not load. Check your connection.'))}
}
async function delChunks(id){const s=await fb.getDocs(fb.collection(db,'media',id,'chunks'));await Promise.all(s.docs.map(d=>fb.deleteDoc(d.ref)))}
async function delMedia(it){if(!confirm('Delete this item?'))return;try{await delChunks(it.id);await fb.deleteDoc(fb.doc(db,'media',it.id));MC.delete(it.id);toast('Deleted')}catch(e){toast('Could not delete: '+(e.code||''))}}
$('#addcat').onclick=()=>{
  const n=mk('div'),i=mk('input'),b=mk('button','btn','Add category');i.placeholder='Category name, e.g. Graduation';i.maxLength=30;
  b.onclick=async()=>{const name=i.value.trim();if(!name)return;let id=slug(name);if(cats.some(c=>c.id===id))id+='-'+Math.floor(Math.random()*90+10);try{await fb.setDoc(fb.doc(db,'categories',id),{name,ts:fb.serverTimestamp()});Lsheet.close();toast('Category added')}catch(e){toast('Could not add: '+(e.code||''))}};
  n.append(mk('h3','','New category'),i,b);sheet(n);
};
$('#delcat').onclick=async()=>{
  const c=cats.find(x=>x.id===flt);if(!c||!confirm('Delete the category "'+c.name+'" and everything you uploaded into it?'))return;
  try{for(const m of media.filter(m=>m.cat===c.id)){await delChunks(m.id);await fb.deleteDoc(fb.doc(db,'media',m.id))}await fb.deleteDoc(fb.doc(db,'categories',c.id));flt='all';toast('Category deleted')}catch(e){toast('Could not delete: '+(e.code||''))}
};
$('#addmedia').onclick=()=>{
  if(!cats.length)return toast('Add a category first');
  const n=mk('div'),s=mk('select'),t=mk('input'),f=Object.assign(mk('input'),{type:'file',accept:'image/*,video/*',multiple:true}),st=mk('p','mute'),b=mk('button','btn','Upload');
  cats.forEach(c=>s.append(new Option(c.name,c.id)));if(flt!=='all')s.value=flt;t.placeholder='Title (optional)';t.maxLength=60;
  n.append(mk('h3','','Upload to a category'),s,t,f,mk('p','mute small','Photos are compressed automatically. Videos must be shorter than 1 minute and 3 MB or less.'),st,b);
  b.onclick=async()=>{
    const fs=[...f.files];if(!fs.length)return toast('Choose a photo or video');b.disabled=true;let done=0;
    for(const x of fs){st.textContent='Uploading '+(done+1)+' of '+fs.length+'…';try{await putMedia(x,s.value,t.value.trim());done++}catch(e){toast(x.name+': '+(e.message||e.code||'failed'))}}
    b.disabled=false;st.textContent=done+' uploaded.';if(done===fs.length)Lsheet.close();
  };
  sheet(n);
};
async function putMedia(file,cat,title){
  const isV=file.type.startsWith('video/');let b64,mime,thumb;
  if(isV){if(file.size>MB3)throw new Error('Video must be 3 MB or smaller');const i=await vidInfo(file);thumb=i.thumb;mime=file.type||'video/mp4';b64=await B64(file)}
  else{if(!file.type.startsWith('image/'))throw new Error('Not a photo or video');b64=(await shrink(file,1600,.82,1100000)).split(',')[1];mime='image/jpeg';thumb=await shrink(file,360,.7,50000)}
  const id=fb.doc(fb.collection(db,'media')).id,n=Math.ceil(b64.length/700000);
  for(let i=0;i<n;i++)await fb.setDoc(fb.doc(db,'media',id,'chunks',String(i).padStart(3,'0')),{i,d:b64.slice(i*700000,(i+1)*700000)});
  await fb.setDoc(fb.doc(db,'media',id),{cat,type:isV?'video':'photo',title,mime,thumb:thumb||'',n,ts:fb.serverTimestamp()});
}
async function loadWorks(){try{works=await (await fetch('works.json')).json()}catch{}renderWork()}

// ---------- updates (owner) and community posts ----------
$$('.seg button').forEach(b=>b.onclick=()=>{seg=b.dataset.f;$$('.seg button').forEach(x=>x.classList.toggle('on',x===b));renderFeed()});
function renderFeed(){
  const f=$('#feed');f.textContent='';$('#more').hidden=seg!=='community'||posts.length<postLimit;
  $('#newpost').hidden=seg!=='community';$('#quotaTxt').hidden=seg!=='community';
  if(seg==='updates'){
    if(!updates.length){f.append(mk('div','empty','No updates yet. Check back soon!'));return}
    updates.forEach(u=>{
      const c=mk('div','card'),h=mk('div','fh');h.append(Object.assign(mk('img'),{src:'icon-192.png',alt:''}),mk('b','','Bee Shots'),mk('small','',ago(ms(u.ts))));
      if(admin){const d=mk('button','pill','Delete');d.style.marginLeft='auto';d.onclick=()=>{if(confirm('Delete this update?'))fb.deleteDoc(fb.doc(db,'updates',u.id))};h.append(d)}
      c.append(h);if(u.text)c.append(mk('p','',u.text));if(u.img)c.append(Object.assign(mk('img','pimg'),{src:u.img,alt:''}));f.append(c);
    });return;
  }
  if(!posts.length){f.append(mk('div','empty','No posts yet. Be the first to share a photo!'));return}
  posts.forEach(p=>{
    const c=mk('div','card'),h=mk('div','fh');h.append(av(p.uid,p.username,36),mk('b','',nm(p.uid,p.username)),mk('small','',ago(ms(p.ts))));
    if(user&&(p.uid===user.uid||admin)){const d=mk('button','pill','Delete');d.style.marginLeft='auto';d.onclick=()=>{if(confirm('Delete this post?'))fb.deleteDoc(fb.doc(db,'posts',p.id))};h.append(d)}
    c.append(h,Object.assign(mk('img','pimg'),{src:p.img,alt:''}));if(p.caption)c.append(mk('p','',p.caption));
    const cb=mk('button','pbtn','💬 Comments');cb.onclick=()=>openComments(p);c.append(cb);f.append(c);
  });
}
$('#moreb').onclick=()=>{postLimit+=12;subPosts()};
$('#upost').onclick=async()=>{
  if(!admin)return;const text=$('#utext').value.trim(),f=$('#uimg').files[0];if(!text&&!f)return toast('Write something or add a photo');
  const b=$('#upost');b.disabled=true;
  try{const d={text,by:user.uid,ts:fb.serverTimestamp()};if(f)d.img=await shrink(f,1000,.8,330000);await fb.addDoc(fb.collection(db,'updates'),d);$('#utext').value='';$('#uimg').value='';toast('Update posted')}
  catch(e){toast('Could not post: '+(e.message||e.code))}b.disabled=false;
};
const dayKey=()=>{const d=new Date();return d.getUTCFullYear()+'-'+(d.getUTCMonth()+1)+'-'+d.getUTCDate()};
async function quotaLeft(){try{const s=await fb.getDoc(fb.doc(db,'quota',user.uid+'_'+dayKey()));return 4-(s.exists()?s.data().count:0)}catch{return 4}}
async function refreshQuota(){if(!user)return;const n=await quotaLeft();$('#quotaTxt').textContent=n>0?n+' of 4 posts left today':'You have used your 4 posts for today. Come back tomorrow!'}
$('#newpost').onclick=async()=>{if(!need())return;if(await quotaLeft()<=0){refreshQuota();return toast('You have used your 4 posts for today')}$('#pf').click()};
$('#pf').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f||!need())return;
  let img;try{img=await shrink(f,1080,.75,330000)}catch(x){return toast(x.message)}
  const n=mk('div'),c=mk('input'),b=mk('button','btn','Share post');c.placeholder='Write a caption (optional)';c.maxLength=200;
  b.onclick=async()=>{
    b.disabled=true;
    try{const left=await quotaLeft();if(left<=0)throw {code:'limit'};const used=4-left,bt=fb.writeBatch(db);
      bt.set(fb.doc(fb.collection(db,'posts')),{uid:user.uid,username:me.username,img,caption:c.value.trim(),ts:fb.serverTimestamp()});
      bt.set(fb.doc(db,'quota',user.uid+'_'+dayKey()),{uid:user.uid,count:used+1});await bt.commit();Lsheet.close();toast('Posted!');refreshQuota()}
    catch(x){b.disabled=false;toast(x.code==='limit'?'Daily limit reached (4 posts)':'Could not post. Check your phone date/time and try again.')}
  };
  n.append(mk('h3','','New post'),Object.assign(mk('img','prev'),{src:img}),c,mk('p','mute small','Pictures only. 4 posts a day. Posts stay on Bee Shots.'),b);sheet(n);
};
function openComments(p){
  const n=mk('div'),list=mk('div'),row=mk('div','row'),i=mk('input'),b=mk('button','btn sm','Send');i.placeholder='Add a comment…';i.maxLength=300;
  n.append(mk('h3','','Comments'),list,row);row.append(i,b);
  const un=fb.onSnapshot(fb.query(fb.collection(db,'posts',p.id,'comments'),fb.orderBy('ts')),s=>{
    list.textContent='';if(s.empty)list.append(mk('p','mute','No comments yet.'));
    s.docs.forEach(d=>{const c=d.data(),r=mk('div','cm'),bx=mk('div');bx.append(mk('b','',nm(c.uid,c.username)+' '),mk('small','',ago(ms(c.ts))),mk('p','',c.text));
      if(user&&(c.uid===user.uid||admin)){const x=mk('button','pbtn','🗑');x.onclick=()=>fb.deleteDoc(d.ref);bx.append(x)}r.append(av(c.uid,c.username,32),bx);list.append(r)});
  },()=>{});
  b.onclick=async()=>{const t=i.value.trim();if(!t||!need())return;i.value='';try{await fb.addDoc(fb.collection(db,'posts',p.id,'comments'),{uid:user.uid,username:me.username,text:t,ts:fb.serverTimestamp()})}catch(e){i.value=t;toast('Could not comment: '+(e.code||''))}};
  sheet(n,un);
}

// ---------- stories ----------
function buildGroups(){const m=new Map();[...stories].sort((a,b)=>ms(a.ts)-ms(b.ts)).forEach(s=>{if(!m.has(s.uid))m.set(s.uid,{uid:s.uid,username:s.username,items:[]});m.get(s.uid).items.push(s)});groups=[...m.values()].sort((a,b)=>((b.uid===user?.uid)-(a.uid===user?.uid))||ms(b.items.at(-1).ts)-ms(a.items.at(-1).ts))}
function renderStories(){
  const r=$('#stories');r.textContent='';buildGroups();
  const add=mk('button','st'),ring=mk('span','ring add','+');add.append(ring,mk('small','','Add story'));add.onclick=()=>{if(need())$('#sf').click()};r.append(add);
  groups.forEach((g,i)=>{const b=mk('button','st'),rg=mk('span','ring');rg.append(av(g.uid,g.username,56));b.append(rg,mk('small','',nm(g.uid,g.username)));b.onclick=()=>openStory(i);r.append(b)});
}
let sv={g:0,i:0,t:0};
function openStory(g){sv.g=g;sv.i=0;Lstory.open();play()}
function step(d){const g=groups[sv.g];if(!g)return Lstory.close();sv.i+=d;if(sv.i<0){sv.g=Math.max(0,sv.g-1);sv.i=0}else if(sv.i>=g.items.length){sv.g++;sv.i=0}play()}
function play(){
  clearTimeout(sv.t);const g=groups[sv.g];if(!g)return Lstory.close();const s=g.items[sv.i],b=$('#story');b.textContent='';
  const bars=mk('div','bars');g.items.forEach((_,k)=>bars.append(mk('i',k<sv.i?'done':k===sv.i?'run':'')));
  const top=mk('div','stop');top.append(av(g.uid,g.username,34),mk('b','',nm(g.uid,g.username)),mk('small','',ago(ms(s.ts))));
  if(user&&(s.uid===user.uid||admin)){const d=mk('button','sx','🗑');d.onclick=async()=>{if(confirm('Delete this story?')){await fb.deleteDoc(fb.doc(db,'stories',s.id));Lstory.close()}};top.append(d)}
  const cl=mk('button','sx','×');cl.onclick=()=>Lstory.close();top.append(cl);
  const l=mk('div','tap l'),r=mk('div','tap r');l.onclick=()=>step(-1);r.onclick=()=>step(1);
  b.append(Object.assign(mk('img'),{src:s.img,alt:''}),bars,top,l,r);if(s.caption)b.append(mk('div','scap',s.caption));
  sv.t=setTimeout(()=>step(1),5000);
}
$('#sf').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f||!need())return;
  let img;try{img=await shrink(f,900,.8,300000)}catch(x){return toast(x.message)}
  const n=mk('div'),c=mk('input'),b=mk('button','btn','Share to story');c.placeholder='Add a caption (optional)';c.maxLength=150;
  b.onclick=async()=>{b.disabled=true;try{await fb.addDoc(fb.collection(db,'stories'),{uid:user.uid,username:me.username,img,caption:c.value.trim(),ts:fb.serverTimestamp(),expireAt:fb.Timestamp.fromMillis(Date.now()+864e5)});Lsheet.close();toast('Story shared. It disappears in 24 hours.')}catch(x){b.disabled=false;toast('Could not share: '+(x.code||'error'))}};
  n.append(mk('h3','','New story'),Object.assign(mk('img','prev'),{src:img}),c,mk('p','mute small','Stories are photos and last 24 hours.'),b);sheet(n);
};

// ---------- reviews ----------
let rstars=5;function drawRst(){const b=$('#rst');b.textContent='';for(let i=1;i<=5;i++){const x=mk('button','pick'+(i<=rstars?' on':''),'★');x.type='button';x.onclick=()=>{rstars=i;drawRst()};b.append(x)}}drawRst();
function renderReviews(){
  const l=$('#rlist');l.textContent='';
  const own=user&&reviews.find(r=>r.id===user.uid);if(own&&!$('#rtext').dataset.f){$('#rtext').value=own.text;rstars=own.stars;$('#rabout').value=own.about||'overall';drawRst();$('#rtext').dataset.f=1;$('#rbtn').textContent='Update my review'}
  if(!reviews.length){l.append(mk('div','empty','No reviews yet. Be the first to share your experience.'));return}
  reviews.forEach(r=>{
    const c=mk('div','card'),h=mk('div','fh');h.append(av(r.id,r.username,34),mk('b','',nm(r.id,r.username)),mk('small','',ago(ms(r.ts))));
    if(user&&(r.id===user.uid||admin)){const d=mk('button','pill','Delete');d.style.marginLeft='auto';d.onclick=async()=>{if(confirm('Delete this review?')){await fb.deleteDoc(fb.doc(db,'reviews',r.id));if(r.id===user.uid){$('#rtext').value='';delete $('#rtext').dataset.f;$('#rbtn').textContent='Post review'}}};h.append(d)}
    c.append(h,mk('div','stars','★'.repeat(r.stars)+'☆'.repeat(5-r.stars)));if(r.about&&r.about!=='overall')c.append(mk('small','mute','About: '+catName(r.about)));c.append(mk('p','',r.text));l.append(c);
  });
}
$('#rbtn').onclick=async()=>{
  if(!need())return;const text=$('#rtext').value.trim();if(!text)return toast('Please write your remarks');
  const b=$('#rbtn');b.disabled=true;
  try{await fb.setDoc(fb.doc(db,'reviews',user.uid),{username:me.username,stars:rstars,about:$('#rabout').value||'overall',text,ts:fb.serverTimestamp()});$('#rtext').dataset.f=1;b.textContent='Update my review';$('#rnote').textContent='Thank you! Your review is live.'}
  catch(e){toast('Could not post: '+(e.code||e.message))}b.disabled=false;
};

// ---------- Buzzing (chat) ----------
function renderConvs(){
  const l=$('#convs');l.textContent='';
  if(!chats.length){l.append(mk('div','empty','No buzzes yet. Find a friend by username above and say hi!'));return}
  [...chats].sort((a,b)=>ms(b.lastTs)-ms(a.lastTs)).forEach(c=>{
    const pid=c.members.find(x=>x!==user.uid),b=mk('button','conv'),d=mk('div');
    d.append(mk('b','',nm(pid)),mk('p','',(c.lastFrom===user.uid?'You: ':'')+(c.last||'')),mk('small','',ago(ms(c.lastTs))));b.append(av(pid,'',46),d);b.onclick=()=>openChat(pid);l.append(b);
  });
}
$('#bgo').onclick=async()=>{
  if(!need())return;let q=$('#bq').value.trim().toLowerCase().replace(/\s+/g,'');if(!q)return;if(!q.startsWith('bee'))q='bee'+q;
  const r=$('#bres');r.textContent='Searching…';
  try{const s=await fb.getDoc(fb.doc(db,'usernames',q));if(!s.exists()){r.textContent='';return toast('No one found with that username')}
    const uid=s.data().uid;if(uid===user.uid){r.textContent='';return toast("That's you!")}
    const p=await loadProf(uid);r.textContent='';const b=mk('button','conv'),d=mk('div');d.append(mk('b','',p?p.username:q),mk('p','','Tap to start buzzing'));b.append(av(uid,'',46),d);b.onclick=()=>openChat(uid);r.append(b)}
  catch{r.textContent='';toast('Search failed. Try again.')}
};
async function openChat(pid){
  if(!need())return;await loadProf(pid);const cid=[user.uid,pid].sort().join('_'),box=$('#chat');box.textContent='';
  const top=mk('div','chtop'),back=mk('button','sx','←');back.onclick=()=>Lchat.close();top.append(back,av(pid,'',38),mk('b','',nm(pid)));
  const list=mk('div','msgs'),row=mk('div','chin'),i=mk('input'),b=mk('button','btn sm','Send');i.placeholder='Type a message…';i.maxLength=1000;row.append(i,b);box.append(top,list,row);
  let un=null;
  const listen=()=>{if(un)return;un=fb.onSnapshot(fb.query(fb.collection(db,'chats',cid,'messages'),fb.orderBy('ts'),fb.limit(300)),s=>{
    list.textContent='';if(s.empty)list.append(mk('p','mute','Say hi 👋'));
    s.docs.forEach(d=>{const m=d.data(),x=mk('div','bub'+(m.from===user.uid?' me':''),m.text);x.append(mk('small','',hm(ms(m.ts))));list.append(x)});list.scrollTop=list.scrollHeight;
  },()=>{})};
  if(chats.some(c=>c.id===cid))listen();else list.append(mk('p','mute','Say hi 👋'));
  const send=async()=>{const t=i.value.trim();if(!t)return;i.value='';const bt=fb.writeBatch(db);
    bt.set(fb.doc(db,'chats',cid),{members:[user.uid,pid].sort(),last:t.slice(0,80),lastTs:fb.serverTimestamp(),lastFrom:user.uid},{merge:true});
    bt.set(fb.doc(fb.collection(db,'chats',cid,'messages')),{from:user.uid,text:t,ts:fb.serverTimestamp()});
    try{await bt.commit();listen()}catch(e){i.value=t;toast('Could not send: '+(e.code||''))}};
  b.onclick=send;i.onkeydown=e=>{if(e.key==='Enter')send()};
  chatEnd=()=>{if(un)un()};Lchat.open();
}

// ---------- bookings, QR and PDF ----------
$('#bdate').min=new Date().toISOString().slice(0,10);
async function qrCanvas(text,px=520){await lib(QRLIB);const q=qrcode(0,'M');q.addData(text);q.make();const n=q.getModuleCount(),m=4,s=Math.floor(px/(n+2*m)),c=document.createElement('canvas');c.width=c.height=s*(n+2*m);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))x.fillRect((k+m)*s,(r+m)*s,s,s);return c}
async function pdf(b){
  try{
    await lib(PDFLIB);const {jsPDF}=window.jspdf,d=new jsPDF({unit:'mm',format:'a5'}),q=await qrCanvas('BEESHOTS:'+b.id,640);
    d.setFillColor(255,201,51);d.rect(0,0,148,30,'F');d.setTextColor(27,26,23);d.setFont('helvetica','bold');d.setFontSize(24);d.text('BEE SHOTS',12,16);d.setFont('helvetica','normal');d.setFontSize(10);d.text('I unveil beauty through the lens',12,23);
    d.setFontSize(15);d.setFont('helvetica','bold');d.text('Booking confirmation',12,44);d.setFontSize(11);
    [['Name',b.name],['Username',b.username],['Service',catName(b.service)],['Date',b.date+(b.time?' at '+b.time:'')],['Phone',b.phone],['Status',b.status]].forEach(([k,v],i)=>{d.setFont('helvetica','bold');d.text(k+':',12,55+i*8);d.setFont('helvetica','normal');d.text(String(v||'-'),40,55+i*8)});
    d.addImage(q.toDataURL('image/png'),'PNG',34,106,80,80);d.setFont('helvetica','bold');d.setFontSize(15);d.text(b.id,74,194,{align:'center'});
    d.setFont('helvetica','normal');d.setFontSize(9);d.text('Show this QR code when you arrive.',74,200,{align:'center'});d.text('+256 742 779 983  |  +256 746 498 208  |  andrewleedalton@gmail.com',74,206,{align:'center'});
    d.save('BeeShots-Booking-'+b.id+'.pdf');
  }catch(e){toast('Could not make the PDF. Check your connection and try again.')}
}
async function showTicket(b){
  const n=mk('div');n.append(mk('h3','','Your booking'));
  try{const c=await qrCanvas('BEESHOTS:'+b.id);n.append(Object.assign(mk('img','qr'),{src:c.toDataURL('image/png'),alt:'Booking QR code'}))}catch{n.append(mk('p','mute','QR code needs an internet connection.'))}
  n.append(mk('p','',b.id),mk('p','mute',catName(b.service)+' · '+b.date+(b.time?' at '+b.time:'')));
  const d=mk('button','btn','Download PDF');d.onclick=()=>pdf(b);n.append(d);sheet(n);
}
function bookingCard(b,adm){
  const c=mk('div','card'),h=mk('div','fh');h.append(mk('b','',catName(b.service)),mk('span','chip '+b.status,b.status));h.lastChild.style.marginLeft='auto';
  c.append(h,mk('p','',b.date+(b.time?' at '+b.time:'')+(adm?'\n'+b.name+' ('+b.username+')\n'+(b.phone||'')+'\n'+(b.notes||''):'')),mk('small','mute','Code: '+b.id));
  const r=mk('div','row'),q=mk('button','btn sm','QR / PDF');q.onclick=()=>showTicket(b);r.append(q);
  if(adm){[['confirmed','Confirm'],['completed','Done']].forEach(([s,l])=>{const x=mk('button','pill',l);x.onclick=()=>fb.updateDoc(fb.doc(db,'bookings',b.id),{status:s}).then(()=>{b.status=s;toast('Marked '+s);if($('#chkr').contains(c))$('#chkr').replaceChildren(bookingCard(b,true))});r.append(x)});const d=mk('button','pill','Delete');d.onclick=()=>{if(confirm('Delete booking?'))fb.deleteDoc(fb.doc(db,'bookings',b.id)).then(()=>c.remove())};r.append(d)}
  c.append(r);return c;
}
function renderBookings(){
  const m=$('#mine');m.textContent='';if(!mine.length)m.append(mk('div','empty','No bookings yet.'));else [...mine].sort((a,b)=>ms(b.ts)-ms(a.ts)).forEach(b=>m.append(bookingCard(b,false)));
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

// ---------- account, profile picture, username ----------
async function login(){
  if(!ok)return;const p=new fb.GoogleAuthProvider();
  try{await fb.signInWithPopup(auth,p)}catch(e){if(['auth/popup-blocked','auth/operation-not-supported-in-this-environment'].includes(e.code))fb.signInWithRedirect(auth,p);else if(e.code!=='auth/popup-closed-by-user'&&e.code!=='auth/cancelled-popup-request'){$('#gnote').hidden=false;$('#gnote').textContent='Sign-in failed: '+(e.code||e.message)}}
}
$('#gbtn').onclick=()=>{if(!ok){$('#gnote').hidden=false;$('#gnote').textContent='The app is not connected to Firebase yet. See SETUP.md.';return}login()};
async function saveName(raw){
  const c=raw.trim().replace(/^bee/i,'');if(!/^[A-Za-z0-9_]{2,20}$/.test(c))return toast('Use 2 to 20 letters, numbers or _ after Bee');
  const nu='Bee'+c,old=me.username;if(nu===old)return;const same=nu.toLowerCase()===old.toLowerCase();
  if(!same){try{await fb.setDoc(fb.doc(db,'usernames',nu.toLowerCase()),{uid:user.uid})}catch{return toast('That username is taken. Try another.')}}
  try{await fb.updateDoc(fb.doc(db,'users',user.uid),{username:nu})}catch(e){if(!same)fb.deleteDoc(fb.doc(db,'usernames',nu.toLowerCase())).catch(()=>{});return toast('Could not save: '+(e.code||''))}
  if(!same)fb.deleteDoc(fb.doc(db,'usernames',old.toLowerCase())).catch(()=>{});
  me.username=nu;P.set(user.uid,{...me});toast('Username updated');renderMe();
}
$('#pp').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f||!need())return;
  if(f.size>MB3)return toast('Profile picture must be 3 MB or smaller');
  try{const photo=await shrink(f,320,.8,60000);await fb.updateDoc(fb.doc(db,'users',user.uid),{photo});me.photo=photo;P.set(user.uid,{...me});toast('Profile picture updated');renderMe();later()}
  catch(x){toast(x.message||'Could not update picture')}
};
async function renderMe(){
  const m=$('#me');m.textContent='';if(!me)return;
  const p=mk('div','panel'),r=mk('div','me-av'),a=av(user.uid,me.username,84);a.title='Change picture';a.onclick=()=>$('#pp').click();
  const t=mk('div');t.append(mk('h3','',me.username),mk('small','mute',(user.email||'')),mk('br'),mk('small','mute','Tap the picture to change it (up to 3 MB)'));if(admin){t.append(mk('br'),mk('span','chip confirmed','Owner'))}r.append(a,t);p.append(r);
  const u=mk('div','unrow'),inp=mk('input');inp.value=me.username.replace(/^Bee/,'');inp.maxLength=20;inp.setAttribute('autocapitalize','off');const sv_=mk('button','btn sm','Save');sv_.onclick=()=>saveName(inp.value);u.append(mk('b','','Bee'),inp,sv_);
  p.append(mk('small','mute','Change your username. "Bee" always stays at the start.'),u);m.append(p);
  if(admin){const o=mk('div','panel');o.append(mk('b','','Owner tools'));const b=mk('button','btn','Open dashboard');b.style.display='block';b.style.marginTop='8px';b.onclick=()=>showTab('admin');o.append(b);m.append(o)}
  const s=mk('div','panel'),st=mk('p','mute','Checking device storage…');s.append(mk('b','','Device storage'),st);m.append(s);
  try{const g=navigator.storage&&navigator.storage.persisted?await navigator.storage.persisted():false,e=navigator.storage&&navigator.storage.estimate?await navigator.storage.estimate():null;st.textContent=(g?'Allowed ✓ ':'Browser-managed ')+(e?'· using '+(e.usage/1048576).toFixed(1)+' MB':'')}catch{st.textContent='Not available on this browser'}
  const h=mk('div','panel');h.append(mk('b','','Install this app'),mk('p','mute','Android (Chrome): tap Install app at the top, or menu ⋮ → Install app.\niPhone/iPad (Safari): tap Share → Add to Home Screen.\nWindows (Edge/Chrome): click the install icon in the address bar.'));h.lastChild.style.whiteSpace='pre-line';m.append(h);
  const o=mk('button','btn ghost','Sign out');o.onclick=()=>fb.signOut(auth);m.append(o);
}
async function ensureProfile(u){
  const ref=fb.doc(db,'users',u.uid),s=await fb.getDoc(ref);if(s.exists())return s.data();
  const base=((u.displayName||u.email||'Friend').split(/[ @]/)[0].replace(/[^a-zA-Z]/g,'').slice(0,12))||'Friend',cap=base[0].toUpperCase()+base.slice(1).toLowerCase();
  for(let i=0;i<10;i++){
    const name='Bee'+cap+(100+Math.floor(Math.random()*900));
    try{await fb.setDoc(fb.doc(db,'usernames',name.toLowerCase()),{uid:u.uid});const d={username:name,photo:'',created:fb.serverTimestamp()};await fb.setDoc(ref,d);welcome(u,name);return d}catch(e){if(i===9)throw e}
  }
}
async function welcome(u,name){
  if(!EMAILJS.key||!u.email)return;
  try{await fetch('https://api.emailjs.com/api/v1.0/email/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({service_id:EMAILJS.service,template_id:EMAILJS.template,user_id:EMAILJS.key,template_params:{to_email:u.email,to_name:(u.displayName||'friend').split(' ')[0],username:name}})})}catch{}
}
const askStorage=()=>{try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch{}};

// ---------- owner dashboard ----------
async function loadStats(){
  if(!admin)return;const box=$('#stats');box.textContent='Loading…';
  const cnt=async q=>(await fb.getCountFromServer(q)).data().count,col=n=>fb.collection(db,n);
  try{
    const days=[...Array(7).keys()].reverse().map(i=>{const s=new Date();s.setHours(0,0,0,0);s.setDate(s.getDate()-i);const e=new Date(s);e.setDate(e.getDate()+1);return [s,e]});
    const series=(c,f)=>Promise.all(days.map(([s,e])=>cnt(fb.query(col(c),fb.where(f,'>=',fb.Timestamp.fromDate(s)),fb.where(f,'<',fb.Timestamp.fromDate(e))))));
    const [mem,po,rv,bk,pend,md,ct,mS,pS,rec]=await Promise.all([cnt(col('users')),cnt(col('posts')),cnt(col('reviews')),cnt(col('bookings')),cnt(fb.query(col('bookings'),fb.where('status','==','pending'))),cnt(col('media')),cnt(col('categories')),series('users','created'),series('posts','ts'),fb.getDocs(fb.query(col('users'),fb.orderBy('created','desc'),fb.limit(15)))]);
    box.textContent='';const avg=reviews.length?(reviews.reduce((a,r)=>a+r.stars,0)/reviews.length).toFixed(1):'-';
    const g=mk('div','stat');[['Members',mem],['Posts',po],['Reviews',rv+' (avg '+avg+')'],['Bookings',bk],['Pending',pend],['Work items',md],['Categories',ct]].forEach(([l,v])=>{const d=mk('div');d.append(mk('b','',String(v)),mk('span','',l));g.append(d)});box.append(g);
    const chart=(title,data)=>{const w=mk('div','panel');w.append(mk('b','',title));const c=mk('div','chart'),mx=Math.max(1,...data);data.forEach(v=>{const d=mk('div');d.style.height=Math.max(3,v/mx*100)+'%';d.append(mk('span','',String(v)));c.append(d)});const lb=mk('div','clab');days.forEach(([s])=>lb.append(mk('span','',s.toLocaleDateString([],{weekday:'short'}))));w.append(c,lb);return w};
    box.append(chart('New members, last 7 days',mS),chart('Community posts, last 7 days',pS));
    const rm=mk('div','panel');rm.append(mk('b','','Newest members'));rec.docs.forEach(d=>{P.set(d.id,d.data());const x=d.data(),r=mk('div','fh');r.style.marginTop='8px';r.append(av(d.id,x.username,34),mk('b','',x.username),mk('small','',x.created?new Date(ms(x.created)).toLocaleDateString():''));rm.append(r)});box.append(rm,mk('p','mute small','Emails and sign-in dates are in Firebase, Build → Authentication → Users.'));
  }catch(e){box.textContent='Could not load: '+(e.code||e.message)}
}
$('#refst').onclick=loadStats;

// ---------- start ----------
const sub=(q,fn,keep)=>{const f=fb.onSnapshot(q,s=>fn(s.docs.map(d=>({id:d.id,...d.data()}))),e=>console.warn(e.code));if(keep)priv.push(f);return f};
function subPosts(){if(unPosts)unPosts();unPosts=sub(fb.query(fb.collection(db,'posts'),fb.orderBy('ts','desc'),fb.limit(postLimit)),r=>{posts=r;renderFeed()})}
async function seedCats(){
  try{const s=await fb.getDoc(fb.doc(db,'meta','seeded'));if(s.exists())return;const bt=fb.writeBatch(db);DEF.forEach(([id,name],i)=>bt.set(fb.doc(db,'categories',id),{name,ts:fb.Timestamp.fromMillis(Date.now()+i)}));bt.set(fb.doc(db,'meta','seeded'),{done:true});await bt.commit()}catch(e){console.warn(e.code)}
}
loadWorks();
if(!ok){$('#gnote').hidden=false;$('#gnote').textContent='Demo mode: the app is not connected to Firebase yet. See SETUP.md.'}
else{
  try{
    const [A,Au,F]=await Promise.all([import(G_URL+'firebase-app.js'),import(G_URL+'firebase-auth.js'),import(G_URL+'firebase-firestore.js')]);
    fb={...Au,...F};const app=A.initializeApp(FIREBASE);auth=Au.getAuth(app);db=F.getFirestore(app);
    fb.onAuthStateChanged(auth,async u=>{
      priv.forEach(f=>f());priv=[];if(unPosts){unPosts();unPosts=null}
      user=u;me=null;admin=false;stories=[];mine=[];allB=[];chats=[];posts=[];updates=[];reviews=[];media=[];cats=[];
      if(!u){$('#app').hidden=true;$('#gate').hidden=false;return}
      admin=!!u.emailVerified&&ADMINS.map(x=>x.toLowerCase()).includes((u.email||'').toLowerCase());
      try{me=await ensureProfile(u)}catch(e){$('#gnote').hidden=false;$('#gnote').textContent='Could not set up your account: '+(e.code||e.message);return}
      P.set(u.uid,{...me});askStorage();
      $('#gate').hidden=true;$('#app').hidden=false;$('#hi').textContent='Hi '+me.username+' 👋';
      $('#composer').hidden=!admin;$('#adm').hidden=!admin;$('#wadm').hidden=!admin;
      sub(fb.query(fb.collection(db,'categories'),fb.orderBy('ts')),r=>{cats=r;fillSelects();renderFilters();renderWork();renderReviews()},1);
      sub(fb.query(fb.collection(db,'media'),fb.orderBy('ts','desc'),fb.limit(300)),r=>{media=r;renderWork()},1);
      sub(fb.query(fb.collection(db,'updates'),fb.orderBy('ts','desc'),fb.limit(30)),r=>{updates=r;renderFeed()},1);
      sub(fb.query(fb.collection(db,'reviews'),fb.orderBy('ts','desc'),fb.limit(100)),r=>{reviews=r;renderReviews()},1);
      sub(fb.query(fb.collection(db,'stories'),fb.where('expireAt','>',fb.Timestamp.now()),fb.orderBy('expireAt'),fb.limit(100)),r=>{stories=r;renderStories()},1);
      sub(fb.query(fb.collection(db,'bookings'),fb.where('uid','==',u.uid)),r=>{mine=r;renderBookings()},1);
      sub(fb.query(fb.collection(db,'chats'),fb.where('members','array-contains',u.uid)),r=>{chats=r;renderConvs()},1);
      if(admin){sub(fb.query(fb.collection(db,'bookings'),fb.orderBy('ts','desc'),fb.limit(100)),r=>{allB=r;renderBookings()},1);seedCats()}
      subPosts();refreshQuota();renderFeed();renderBookings();renderConvs();renderStories();renderFilters();
      showTab('home',false);
    });
  }catch(e){$('#gnote').hidden=false;$('#gnote').textContent='Could not connect. Check your internet and reload.'}
}
