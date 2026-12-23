import {FIREBASE,ADMINS,EMAILJS} from './config.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),4200)};
const ok=!String(FIREBASE.apiKey||'').startsWith('PASTE');
const G_URL='https://www.gstatic.com/firebasejs/10.14.1/';
const QRLIB='https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js',PDFLIB='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
const DEF=[['corporate','Corporate'],['graphics','Graphics'],['lifestyle','Lifestyle'],['photoshoots','Photo shoots'],['wedding','Wedding'],['introduction','Introduction'],['birthdays','Birthdays'],['frames','Frames'],['video','Videography']];
const MB3=3*1024*1024,MB50=50*1024*1024,PAYNO='+256 742 779 983';
const fmt=n=>'UGX '+Number(n||0).toLocaleString('en-US');
const pidOf=(a,b)=>[a,b].sort().join('_');
let fb={},auth,db,storage,user=null,me=null,admin=false,tab='home',seg='updates',postLimit=12,flt='all';
let works=[],cats=[],media=[],updates=[],posts=[],reviews=[],stories=[],mine=[],allB=[],chats=[],swarms=[],blocks=[],people=[],groups=[],priv=[],unPosts=null;
const COLORS=['#e07a5f','#3d405b','#81b29a','#c9a227','#6d6875','#2a9d8f'];
const ms=t=>t&&t.toMillis?t.toMillis():Date.now();
const ago=m=>{const x=Math.round((Date.now()-m)/6e4);return x<1?'now':x<60?x+'m':x<1440?Math.round(x/60)+'h':Math.round(x/1440)+'d'};
const hm=m=>new Date(m).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
const catName=id=>(cats.find(c=>c.id===id)||{}).name||(id==='other'?'Something else':id);
const lib=src=>new Promise((r,j)=>{if(lib.c[src])return r();const s=document.createElement('script');s.src=src;s.onload=()=>{lib.c[src]=1;r()};s.onerror=()=>j(new Error('load'));document.head.append(s)});lib.c={};
const extOf=f=>((f.name||'').split('.').pop()||'').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,5)||(f.type.split('/')[1]||'bin').replace(/[^a-z0-9]/g,'').slice(0,5);

// ---------- profiles (cached) ----------
const P=new Map(),PW=new Set();let rt=0;
const later=()=>{clearTimeout(rt);rt=setTimeout(()=>{renderFeed();renderReviews();renderBuzz();renderStories()},150)};
function prof(uid){if(P.has(uid))return P.get(uid);if(db&&!PW.has(uid)){PW.add(uid);fb.getDoc(fb.doc(db,'users',uid)).then(s=>{if(s.exists()){P.set(uid,s.data());later()}}).catch(()=>{})}return null}
async function loadProf(uid){if(!P.has(uid)){try{const s=await fb.getDoc(fb.doc(db,'users',uid));if(s.exists())P.set(uid,s.data())}catch{}}return P.get(uid)||null}
const nm=(uid,f)=>(prof(uid)||{}).username||f||'Bee';
function av(uid,name,sz){
  const p=uid?prof(uid):null,n=(p&&p.username)||name||'Bee',s=mk('span','av');
  if(sz)s.style.cssText='width:'+sz+'px;height:'+sz+'px;font-size:'+Math.round(sz*.4)+'px';
  if(p&&p.photo)s.style.backgroundImage='url("'+p.photo+'")';else{s.textContent=(n.replace(/^Bee/,'')[0]||'B').toUpperCase();s.style.background=COLORS[n.length%6]}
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
  scrollTo(0,0);syncBack();if(t==='admin')loadStats();if(t==='me')renderMe();if(t==='buzz'&&db&&!people.length)loadPeople('');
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
function lightboxMedia(url,video){const l=$('#lb');l.textContent='';l.append(video?Object.assign(mk('video'),{src:url,controls:true,autoplay:true,playsInline:true}):Object.assign(mk('img'),{src:url}));Llb.open()}

// ---------- install ----------
let dp;addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e;$('#inst').hidden=false;$('#inst2').hidden=false});
const doInstall=async()=>{if(dp){dp.prompt();dp=null;$('#inst').hidden=true;$('#inst2').hidden=true}};$('#inst').onclick=doInstall;$('#inst2').onclick=doInstall;
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});

// ---------- images, video and uploads ----------
function shrink(file,max,q,cap=300000){return new Promise((res,rej)=>{const i=new Image(),u=URL.createObjectURL(file);i.onerror=()=>rej(new Error('Could not read that image'));i.onload=()=>{URL.revokeObjectURL(u);let m=max;for(let t=0;t<5;t++){const r=Math.min(1,m/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.width*r));c.height=Math.max(1,Math.round(i.height*r));c.getContext('2d').drawImage(i,0,0,c.width,c.height);for(let k=q;k>=0.35;k-=0.1){const o=c.toDataURL('image/jpeg',k);if(o.length<=cap)return res(o)}m*=.75}rej(new Error('Image is too large'))};i.src=u})}
function imgBlob(file,max,q){return new Promise((res,rej)=>{const i=new Image(),u=URL.createObjectURL(file);i.onerror=()=>rej(new Error('Could not read that image'));i.onload=()=>{URL.revokeObjectURL(u);const r=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.width*r));c.height=Math.max(1,Math.round(i.height*r));c.getContext('2d').drawImage(i,0,0,c.width,c.height);c.toBlob(b=>b?res(b):rej(new Error('Could not process image')),'image/jpeg',q)};i.src=u})}
function vidInfo(file){return new Promise((res,rej)=>{const v=document.createElement('video');v.preload='metadata';v.muted=true;v.playsInline=true;const u=URL.createObjectURL(file);v.src=u;let done=false;const fin=(f,a)=>{if(done)return;done=true;URL.revokeObjectURL(u);f(a)};
  v.onerror=()=>fin(rej,new Error('Could not read this video'));
  v.onloadedmetadata=()=>{if(!isFinite(v.duration)||v.duration>60.5)return fin(rej,new Error('Video must be 1 minute or shorter'));v.currentTime=Math.min(0.5,v.duration/2)};
  v.onseeked=()=>{const c=document.createElement('canvas'),r=720/Math.max(v.videoWidth,v.videoHeight,1);c.width=Math.max(1,Math.round(v.videoWidth*r));c.height=Math.max(1,Math.round(v.videoHeight*r));let t='';try{c.getContext('2d').drawImage(v,0,0,c.width,c.height);t=c.toDataURL('image/jpeg',.7)}catch{}fin(res,{dur:v.duration,thumb:t})};
  setTimeout(()=>fin(rej,new Error('Video took too long to read')),20000)})}
function upload(path,data,type,onp){return new Promise((res,rej)=>{const r=fb.ref(storage,path),t=fb.uploadBytesResumable(r,data,{contentType:type});t.on('state_changed',s=>onp&&onp(s.bytesTransferred/s.totalBytes),rej,async()=>{try{res(await fb.getDownloadURL(r))}catch(e){rej(e)}})})}
const rmObj=p=>p?fb.deleteObject(fb.ref(storage,p)).catch(()=>{}):0;
const upErr=e=>/unauthorized|unauthenticated|retry-limit|unknown|bucket/i.test(e.code||'')?'Uploads are not switched on yet. Turn on Firebase Storage (see SETUP.md).':(e.message||e.code||'failed');

// ---------- work: categories, gallery, owner tools ----------
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,30)||'cat';
function fillSelects(){
  const sel=$('#rabout'),v=sel.value;sel.textContent='';sel.append(new Option('Overall experience','overall'));cats.forEach(c=>sel.append(new Option(c.name,c.id)));if(v)sel.value=v;
  renderServices();renderFees();
}
function renderFilters(){
  const b=$('#flt');b.textContent='';if(flt!=='all'&&!cats.some(c=>c.id===flt))flt='all';
  [['all','All'],...cats.map(c=>[c.id,c.name])].forEach(([k,l])=>{const x=mk('button',k===flt?'on':'',l);x.onclick=()=>{flt=k;renderFilters();renderWork()};b.append(x)});
  $('#delcat').hidden=!(admin&&flt!=='all');$('#feecat').hidden=!(admin&&flt!=='all');
}
function renderWork(){
  const g=$('#grid');g.textContent='';const ids=new Set(cats.map(c=>c.id));
  const items=[...media.map(m=>({...m,db:1})),...works.filter(w=>ids.has(w.cat)).map(w=>({...w,st:1}))].filter(i=>flt==='all'||i.cat===flt);
  if(!items.length){g.style.columns='1';g.append(mk('div','empty',cats.length?'No work in this category yet.':'No categories yet.'));return}
  g.style.columns='';
  items.forEach(it=>{
    const t=mk('div','tile');
    if(it.db){if(it.thumb)t.append(Object.assign(mk('img'),{src:it.thumb,alt:it.title||'',loading:'lazy'}));else t.append(mk('div','ph'));if(it.type==='video')t.append(mk('span','play','▶'))}
    else if(it.type==='youtube'){const d=mk('div','yt');d.style.backgroundImage='url(https://i.ytimg.com/vi/'+encodeURIComponent(it.id)+'/hqdefault.jpg)';t.append(d,mk('span','play','▶'))}
    else if(it.type==='video'){t.append(Object.assign(mk('video'),{src:it.file,preload:'metadata',muted:true}),mk('span','play','▶'))}
    else t.append(Object.assign(mk('img'),{src:it.file,loading:'lazy',alt:it.title||'Bee Shots work'}));
    t.append(mk('span','tag',catName(it.cat)));
    if(admin&&it.db){const d=mk('button','del','✕');d.onclick=e=>{e.stopPropagation();delMedia(it)};t.append(d)}
    t.onclick=()=>openItem(it);g.append(t);
  });
}
const MC=new Map();
async function legacyUrl(m){
  if(MC.has(m.id))return MC.get(m.id);
  const s=await fb.getDocs(fb.query(fb.collection(db,'media',m.id,'chunks'),fb.orderBy('i'))),b64=s.docs.map(d=>d.data().d).join('');let url;
  if(m.type==='photo')url='data:'+m.mime+';base64,'+b64;else{const bin=atob(b64),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);url=URL.createObjectURL(new Blob([a],{type:m.mime}))}
  MC.set(m.id,url);return url;
}
async function openItem(it){
  if(it.st){if(it.type==='youtube'){const l=$('#lb');l.textContent='';l.append(Object.assign(mk('iframe'),{src:'https://www.youtube.com/embed/'+encodeURIComponent(it.id)+'?autoplay=1',allow:'autoplay;fullscreen'}));Llb.open()}else lightboxMedia(it.file,it.type==='video');return}
  if(it.url)return lightboxMedia(it.url,it.type==='video');
  const l=$('#lb');l.textContent='';l.append(mk('p','mute','Loading…'));Llb.open();
  try{const u=await legacyUrl(it);if(l.classList.contains('open')){l.textContent='';l.append(it.type==='video'?Object.assign(mk('video'),{src:u,controls:true,autoplay:true,playsInline:true}):Object.assign(mk('img'),{src:u}))}}catch{l.textContent='';l.append(mk('p','mute','Could not load. Check your connection.'))}
}
async function delMedia(it){
  if(!confirm('Delete this item?'))return;
  try{if(it.path)await rmObj(it.path);else{const s=await fb.getDocs(fb.collection(db,'media',it.id,'chunks'));await Promise.all(s.docs.map(d=>fb.deleteDoc(d.ref)))}await fb.deleteDoc(fb.doc(db,'media',it.id));toast('Deleted')}catch(e){toast('Could not delete: '+(e.code||''))}
}
$('#addcat').onclick=()=>{
  const n=mk('div'),i=mk('input'),f=mk('input'),b=mk('button','btn','Add category');i.placeholder='Category name, e.g. Graduation';i.maxLength=30;f.type='number';f.placeholder='Booking fee in UGX (optional)';f.min=0;
  b.onclick=async()=>{const name=i.value.trim();if(!name)return;let id=slug(name);if(cats.some(c=>c.id===id))id+='-'+Math.floor(Math.random()*90+10);try{const d={name,ts:fb.serverTimestamp()};if(+f.value>0)d.fee=Math.round(+f.value);await fb.setDoc(fb.doc(db,'categories',id),d);Lsheet.close();toast('Category added')}catch(e){toast('Could not add: '+(e.code||''))}};
  n.append(mk('h3','','New category'),i,f,b);sheet(n);
};
$('#feecat').onclick=()=>{
  const c=cats.find(x=>x.id===flt);if(!c)return;const n=mk('div'),f=mk('input'),b=mk('button','btn','Save fee');f.type='number';f.min=0;f.value=c.fee||'';f.placeholder='Fee in UGX';
  b.onclick=async()=>{try{await fb.updateDoc(fb.doc(db,'categories',c.id),{fee:Math.max(0,Math.round(+f.value||0))});Lsheet.close();toast('Fee saved')}catch(e){toast('Could not save: '+(e.code||''))}};
  n.append(mk('h3','','Booking fee: '+c.name),f,mk('p','mute small','Clients pay this fee when they book this service.'),b);sheet(n);
};
$('#delcat').onclick=async()=>{
  const c=cats.find(x=>x.id===flt);if(!c||!confirm('Delete the category "'+c.name+'" and everything you uploaded into it?'))return;
  try{for(const m of media.filter(m=>m.cat===c.id))await delMedia2(m);await fb.deleteDoc(fb.doc(db,'categories',c.id));flt='all';toast('Category deleted')}catch(e){toast('Could not delete: '+(e.code||''))}
};
async function delMedia2(m){if(m.path)await rmObj(m.path);else{const s=await fb.getDocs(fb.collection(db,'media',m.id,'chunks'));await Promise.all(s.docs.map(d=>fb.deleteDoc(d.ref)))}await fb.deleteDoc(fb.doc(db,'media',m.id))}
$('#addmedia').onclick=()=>{
  if(!admin)return;if(!cats.length)return toast('Add a category first');
  const n=mk('div'),s=mk('select'),t=mk('input'),f=Object.assign(mk('input'),{type:'file',accept:'image/*,video/*',multiple:true}),st=mk('p','mute'),pg=mk('div','pg'),bar=mk('i'),b=mk('button','btn','Upload');pg.append(bar);
  cats.forEach(c=>s.append(new Option(c.name,c.id)));if(flt!=='all')s.value=flt;t.placeholder='Title (optional)';t.maxLength=60;
  n.append(mk('h3','','Upload to a category'),s,t,f,mk('p','mute small','Photos keep their full original quality. Photos and videos can be up to 50 MB each. Videos must be 1 minute or shorter.'),st,pg,b);
  b.onclick=async()=>{
    const fs=[...f.files];if(!fs.length)return toast('Choose a photo or video');b.disabled=true;let done=0;
    for(const x of fs){st.textContent='Uploading '+(done+1)+' of '+fs.length+'…';bar.style.width='0';try{await putMedia(x,s.value,t.value.trim(),p=>bar.style.width=Math.round(p*100)+'%');done++}catch(e){toast(x.name+': '+upErr(e))}}
    b.disabled=false;st.textContent=done+' uploaded.';if(done===fs.length)Lsheet.close();
  };
  sheet(n);
};
async function putMedia(file,cat,title,onp){
  const isV=file.type.startsWith('video/');if(!isV&&!file.type.startsWith('image/'))throw new Error('Not a photo or video');if(file.size>MB50)throw new Error('File must be 50 MB or smaller');
  let thumb='';if(isV){const i=await vidInfo(file);thumb=i.thumb;if(thumb.length>55000)thumb=await shrinkDataUrl(thumb)}else thumb=await shrink(file,420,.7,55000);
  const id=fb.doc(fb.collection(db,'media')).id,path='media/'+id+'/orig.'+extOf(file),url=await upload(path,file,file.type||(isV?'video/mp4':'image/jpeg'),onp);
  await fb.setDoc(fb.doc(db,'media',id),{cat,type:isV?'video':'photo',title,mime:file.type,thumb,url,path,ts:fb.serverTimestamp()});
}
function shrinkDataUrl(d){return fetch(d).then(r=>r.blob()).then(b=>shrink(b,420,.6,55000))}
async function loadWorks(){try{works=await (await fetch('works.json')).json()}catch{}renderWork()}

// ---------- updates (owner), community posts, reviews ----------
$$('.seg button').forEach(b=>b.onclick=()=>{seg=b.dataset.f;$$('.seg button').forEach(x=>x.classList.toggle('on',x===b));renderFeed()});
function renderFeed(){
  const f=$('#feed');f.textContent='';
  $('#revbox').hidden=seg!=='reviews';f.hidden=seg==='reviews';
  $('#more').hidden=seg!=='community'||posts.length<postLimit;$('#newpost').hidden=seg!=='community';$('#quotaTxt').hidden=seg!=='community';
  if(seg==='reviews'){renderReviews();return}
  if(seg==='updates'){
    if(!updates.length){f.append(mk('div','empty','No updates yet. Check back soon!'));return}
    updates.forEach(u=>{
      const c=mk('div','card'),h=mk('div','fh');h.append(Object.assign(mk('img'),{src:'icon-192.png',alt:''}),mk('b','','Bee Shots'),mk('small','',ago(ms(u.ts))));
      if(admin){const d=mk('button','pill','Delete');d.style.marginLeft='auto';d.onclick=()=>{if(confirm('Delete this update?'))fb.deleteDoc(fb.doc(db,'updates',u.id))};h.append(d)}
      c.append(h);if(u.text)c.append(mk('p','',u.text));if(u.img)c.append(Object.assign(mk('img','pimg'),{src:u.img,alt:''}));f.append(c);
    });return;
  }
  if(!posts.length){f.append(mk('div','empty','No posts yet. Be the first to share a photo or video!'));return}
  posts.forEach(p=>{
    const c=mk('div','card'),h=mk('div','fh');h.append(av(p.uid,p.username,36),mk('b','',nm(p.uid,p.username)),mk('small','',ago(ms(p.ts))));
    if(user&&(p.uid===user.uid||admin)){const d=mk('button','pill','Delete');d.style.marginLeft='auto';d.onclick=async()=>{if(confirm('Delete this post?')){await fb.deleteDoc(fb.doc(db,'posts',p.id));rmObj(p.opath);rmObj(p.tpath)}};h.append(d)}
    c.append(h);
    if(p.type==='video')c.append(Object.assign(mk('video','pimg'),{src:p.url,poster:p.thumb,controls:true,preload:'metadata',playsInline:true}));
    else{const im=Object.assign(mk('img','pimg'),{src:p.thumb||p.img,alt:'',loading:'lazy'});if(p.url)im.onclick=()=>lightboxMedia(p.url,false);c.append(im)}
    if(p.caption)c.append(mk('p','',p.caption));const cb=mk('button','pbtn','💬 Comments');cb.onclick=()=>openComments(p);c.append(cb);f.append(c);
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
  const isV=f.type.startsWith('video/');if(!isV&&!f.type.startsWith('image/'))return toast('Choose a photo or a video');
  if(f.size>MB50)return toast('Posts must be 50 MB or smaller');
  let info=null;if(isV){try{info=await vidInfo(f)}catch(x){return toast(x.message)}}
  const n=mk('div'),c=mk('input'),st=mk('p','mute small'),pg=mk('div','pg'),bar=mk('i'),b=mk('button','btn','Share post'),u=URL.createObjectURL(f);pg.append(bar);c.placeholder='Write a caption (optional)';c.maxLength=200;
  const pv=isV?Object.assign(mk('video','prev'),{src:u,controls:true,muted:true,playsInline:true}):Object.assign(mk('img','prev'),{src:u});
  b.onclick=async()=>{
    b.disabled=true;let tp='',op='';
    try{const left=await quotaLeft();if(left<=0)throw {code:'limit'};const used=4-left,id=fb.doc(fb.collection(db,'posts')).id,base='posts/'+user.uid+'/'+id;
      const tb=isV?await (await fetch(info.thumb)).blob():await imgBlob(f,1440,.88);tp=base+'/thumb.jpg';op=base+'/orig.'+extOf(f);
      st.textContent='Uploading…';const thumb=await upload(tp,tb,'image/jpeg'),url=await upload(op,f,f.type,p=>bar.style.width=Math.round(p*100)+'%');
      const bt=fb.writeBatch(db);bt.set(fb.doc(db,'posts',id),{uid:user.uid,username:me.username,type:isV?'video':'photo',url,thumb,opath:op,tpath:tp,caption:c.value.trim(),ts:fb.serverTimestamp()});
      bt.set(fb.doc(db,'quota',user.uid+'_'+dayKey()),{uid:user.uid,count:used+1});await bt.commit();Lsheet.close();toast('Posted!');refreshQuota()}
    catch(x){b.disabled=false;rmObj(tp);rmObj(op);toast(x.code==='limit'?'Daily limit reached (4 posts)':upErr(x))}
  };
  n.append(mk('h3','','New post'),pv,c,mk('p','mute small','Photos keep their full quality. Photos and videos up to 50 MB, videos up to 1 minute. 4 posts a day.'),st,pg,b);sheet(n,()=>URL.revokeObjectURL(u));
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

// ---------- Buzzing: swarms (requests), friends, chat, block, report ----------
const swarmWith=uid=>swarms.find(s=>s.id===pidOf(user.uid,uid));
async function sendSwarm(uid){try{await fb.setDoc(fb.doc(db,'swarms',pidOf(user.uid,uid)),{members:[user.uid,uid].sort(),from:user.uid,to:uid,status:'pending',ts:fb.serverTimestamp()});toast('Swarm sent 🐝')}catch(e){toast('Could not send the swarm')}}
const cancelSwarm=id=>fb.deleteDoc(fb.doc(db,'swarms',id)).then(()=>toast('Swarm cancelled')).catch(()=>toast('Could not cancel'));
const acceptSwarm=id=>fb.updateDoc(fb.doc(db,'swarms',id),{status:'accepted'}).then(()=>toast('You are now buzz friends!')).catch(()=>toast('Could not accept'));
function person(uid,fallback,actions){
  const r=mk('div','person'),d=mk('div'),p=prof(uid);d.append(mk('b','',nm(uid,fallback)));if(p&&p.bio)d.append(mk('p','',p.bio));
  r.append(av(uid,fallback,46),d);actions.forEach(([l,fn,c])=>{const b=mk('button',c||'pill',l);b.onclick=fn;r.append(b)});return r;
}
function renderBuzz(){
  if(!user)return;const bl=new Set(blocks.map(b=>b.blocked));
  const inc=swarms.filter(s=>s.status==='pending'&&s.to===user.uid&&!bl.has(s.from)),rq=$('#reqs');rq.textContent='';$('#reqh').hidden=!inc.length;
  inc.forEach(s=>rq.append(person(s.from,'',[['Accept',()=>acceptSwarm(s.id),'btn sm'],['Decline',()=>cancelSwarm(s.id)]])));
  const fr=$('#friends');fr.textContent='';const acc=swarms.filter(s=>s.status==='accepted');
  if(!acc.length)fr.append(mk('div','empty','No buzz friends yet. Send a swarm to someone below.'));
  [...acc].sort((a,b)=>ms((chats.find(c=>c.id===b.id)||{}).lastTs||b.ts)-ms((chats.find(c=>c.id===a.id)||{}).lastTs||a.ts)).forEach(s=>{
    const o=s.members.find(x=>x!==user.uid),c=chats.find(x=>x.id===s.id),b=mk('button','conv'),d=mk('div');
    d.append(mk('b','',nm(o)),mk('p','',c?((c.lastFrom===user.uid?'You: ':'')+(c.last||'')):'Say hi 👋'));if(c)d.append(mk('small','',ago(ms(c.lastTs))));b.append(av(o,'',46),d);b.onclick=()=>openChat(o);fr.append(b);
  });
  renderPeople();
}
function renderPeople(){
  const l=$('#people');l.textContent='';if(!user)return;const bl=new Set(blocks.map(b=>b.blocked));
  const list=people.filter(p=>p.id!==user.uid&&!bl.has(p.id));if(!list.length){l.append(mk('div','empty','No one found.'));return}
  list.forEach(p=>{
    P.set(p.id,p);const s=swarmWith(p.id);let a;
    if(!s)a=[['🐝 Swarm',()=>sendSwarm(p.id),'btn sm']];
    else if(s.status==='accepted')a=[['Message',()=>openChat(p.id),'btn sm']];
    else if(s.from===user.uid)a=[['Cancel swarm',()=>cancelSwarm(s.id)]];
    else a=[['Accept',()=>acceptSwarm(s.id),'btn sm']];
    l.append(person(p.id,p.username,a));
  });
}
async function loadPeople(q){
  q=(q||'').trim().toLowerCase().replace(/\s+/g,'');
  try{
    if(q){const k=q.startsWith('bee')?q:'bee'+q,s=await fb.getDocs(fb.query(fb.collection(db,'usernames'),fb.where(fb.documentId(),'>=',k),fb.where(fb.documentId(),'<',k+'\uf8ff'),fb.limit(20))),ids=s.docs.map(d=>d.data().uid),ps=await Promise.all(ids.map(loadProf));people=ps.map((p,i)=>p&&{id:ids[i],...p}).filter(Boolean)}
    else{const s=await fb.getDocs(fb.query(fb.collection(db,'users'),fb.orderBy('created','desc'),fb.limit(40)));people=s.docs.map(d=>({id:d.id,...d.data()}))}
  }catch{people=[];toast('Could not load people')}
  renderPeople();
}
$('#bgo').onclick=()=>{if(need())loadPeople($('#bq').value)};$('#bq').onkeydown=e=>{if(e.key==='Enter')$('#bgo').click()};
const WM=name=>"url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='90'><text x='8' y='50' fill='white' font-family='sans-serif' font-size='15' transform='rotate(-25 80 45)'>"+name+"</text></svg>\")";
function picEl(src){
  const w=mk('div','pic'),im=Object.assign(mk('img'),{src,alt:'',draggable:false}),h=mk('div','hold','🔒 Press and hold to view'),wm=mk('div','wm');wm.style.backgroundImage=WM(me.username);
  const on=e=>{e.preventDefault();w.classList.add('show')},off=()=>w.classList.remove('show');
  w.addEventListener('pointerdown',on);['pointerup','pointerleave','pointercancel'].forEach(ev=>w.addEventListener(ev,off));w.addEventListener('contextmenu',e=>e.preventDefault());
  w.append(im,wm,h);return w;
}
async function openChat(pid){
  if(!need())return;const sw=swarmWith(pid);if(!sw||sw.status!=='accepted')return toast('Send a swarm first. Chat opens when they accept.');
  await loadProf(pid);const cid=pidOf(user.uid,pid),box=$('#chat');box.textContent='';box.classList.remove('away');
  const top=mk('div','chtop'),back=mk('button','sx','←');back.onclick=()=>Lchat.close();
  const rep=mk('button','sx','⚑'),blk=mk('button','sx red','🚫');rep.title='Report';blk.title='Block';
  top.append(back,av(pid,'',38),mk('b','grow',nm(pid)),rep,blk);
  const list=mk('div','msgs'),row=mk('div','chin'),att=mk('button','att','📷'),i=mk('input'),b=mk('button','btn sm','Send'),cf=Object.assign(mk('input'),{type:'file',accept:'image/*',multiple:true,hidden:true});i.placeholder='Type a message…';i.maxLength=1000;row.append(att,i,b,cf);box.append(top,list,row);
  let un=null,last=[];
  const listen=()=>{if(un)return;un=fb.onSnapshot(fb.query(fb.collection(db,'chats',cid,'messages'),fb.orderBy('ts'),fb.limit(300)),s=>{
    list.textContent='';last=s.docs.map(d=>d.data());if(s.empty)list.append(mk('p','mute','Say hi 👋'));
    s.docs.forEach(d=>{const m=d.data(),x=mk('div','bub'+(m.from===user.uid?' me':''));if(m.img)x.append(picEl(m.img));if(m.text)x.append(document.createTextNode(m.text));x.append(mk('small','',hm(ms(m.ts))));list.append(x)});list.scrollTop=list.scrollHeight;
  },()=>{})};
  if(chats.some(c=>c.id===cid))listen();else list.append(mk('p','mute','Say hi 👋'));
  const head=(t)=>({members:[user.uid,pid].sort(),last:t,lastTs:fb.serverTimestamp(),lastFrom:user.uid});
  const send=async()=>{const t=i.value.trim();if(!t)return;i.value='';const bt=fb.writeBatch(db);
    bt.set(fb.doc(db,'chats',cid),head(t.slice(0,80)),{merge:true});bt.set(fb.doc(fb.collection(db,'chats',cid,'messages')),{from:user.uid,text:t,ts:fb.serverTimestamp()});
    try{await bt.commit();listen()}catch(e){i.value=t;toast('Could not send. They may have blocked you or ended the swarm.')}};
  b.onclick=send;i.onkeydown=e=>{if(e.key==='Enter')send()};att.onclick=()=>cf.click();
  cf.onchange=async()=>{let fs=[...cf.files];cf.value='';if(!fs.length)return;if(fs.length>4){toast('You can share up to 4 pictures at a time');fs=fs.slice(0,4)}
    try{const imgs=[];for(const f of fs)imgs.push(await shrink(f,1280,.8,380000));const bt=fb.writeBatch(db);bt.set(fb.doc(db,'chats',cid),head('📷 Photo'),{merge:true});imgs.forEach(img=>bt.set(fb.doc(fb.collection(db,'chats',cid,'messages')),{from:user.uid,img,ts:fb.serverTimestamp()}));await bt.commit();listen()}
    catch(e){toast('Could not send the pictures')}};
  blk.onclick=async()=>{if(!confirm('Block '+nm(pid)+'? They will not be able to message you and the swarm will end.'))return;
    try{await fb.setDoc(fb.doc(db,'blocks',user.uid+'_'+pid),{blocker:user.uid,blocked:pid,ts:fb.serverTimestamp()});await fb.deleteDoc(fb.doc(db,'swarms',cid)).catch(()=>{});Lchat.close();toast('Blocked')}catch(e){toast('Could not block')}};
  rep.onclick=()=>reportUser(pid,cid,last);
  chatEnd=()=>{if(un)un()};Lchat.open();
}
function reportUser(pid,cid,msgs){
  const n=mk('div'),s=mk('select'),d=mk('textarea'),b=mk('button','btn','Send report');d.rows=3;d.maxLength=300;d.placeholder='Tell us what happened (optional)';
  ['Harassment or bullying','Spam','Inappropriate pictures','Fake account','Something else'].forEach(x=>s.append(new Option(x,x)));
  b.onclick=async()=>{b.disabled=true;try{const ev=(msgs||[]).slice(-10).map(m=>({from:m.from===user.uid?'reporter':'other',text:(m.text||'[picture]').slice(0,200)}));
    await fb.addDoc(fb.collection(db,'reports'),{by:user.uid,target:pid,reason:(s.value+(d.value.trim()?': '+d.value.trim():'')).slice(0,300),evidence:ev,chat:cid,ts:fb.serverTimestamp()});Lsheet.close();toast('Report sent to the Bee Shots team')}catch(e){b.disabled=false;toast('Could not send the report')}};
  n.append(mk('h3','','Report '+nm(pid)),s,d,mk('p','mute small','The last messages in this chat are sent to the Bee Shots owner so they can review what happened. You can also block this person.'),b);sheet(n);
}
document.addEventListener('visibilitychange',()=>$('#chat').classList.toggle('away',document.hidden));addEventListener('blur',()=>$('#chat').classList.add('away'));addEventListener('focus',()=>$('#chat').classList.remove('away'));

// ---------- bookings: fee, payment proof, receipt + QR, owner approval ----------
$('#bdate').min=new Date().toISOString().slice(0,10);
const priced=()=>cats.filter(c=>c.fee>0);
function selected(){return $$('#bsvc input:checked').map(i=>cats.find(c=>c.id===i.value)).filter(Boolean)}
function renderServices(){
  const b=$('#bsvc'),keep=new Set($$('#bsvc input:checked').map(i=>i.value));b.textContent='';
  if(!priced().length){b.append(mk('p','mute','Booking opens soon. The owner is setting the service fees.'))}
  priced().forEach(c=>{const r=mk('label','svc'),i=Object.assign(mk('input'),{type:'checkbox',value:c.id});i.checked=keep.has(c.id);i.onchange=updTotal;r.append(i,mk('span','',c.name),mk('b','',fmt(c.fee)));b.append(r)});updTotal();
}
function updTotal(){const t=selected().reduce((a,c)=>a+(c.fee||0),0);$('#btotal').textContent=fmt(t);$('#bpay').textContent=fmt(t)}
function renderFees(){
  const w=$('#fees');w.textContent='';if(!admin)return;const ins=[];
  cats.forEach(c=>{const r=mk('div','row'),i=Object.assign(mk('input'),{type:'number',min:0,value:c.fee||'',placeholder:'UGX'});r.append(mk('b','',c.name),i);i.dataset.id=c.id;ins.push(i);w.append(r)});
  const b=mk('button','btn sm','Save fees');b.onclick=async()=>{try{await Promise.all(ins.map(i=>fb.updateDoc(fb.doc(db,'categories',i.dataset.id),{fee:Math.max(0,Math.round(+i.value||0))})));toast('Fees saved')}catch(e){toast('Could not save fees')}};w.append(b);
}
$('#bproof').onchange=e=>{const f=e.target.files[0],p=$('#bprev');if(!f){p.hidden=true;return}p.src=URL.createObjectURL(f);p.hidden=false};
async function qrCanvas(text,px=520){await lib(QRLIB);const q=qrcode(0,'M');q.addData(text);q.make();const n=q.getModuleCount(),m=4,s=Math.floor(px/(n+2*m)),c=document.createElement('canvas');c.width=c.height=s*(n+2*m);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))x.fillRect((k+m)*s,(r+m)*s,s,s);return c}
const STAT={pending:'Awaiting approval',confirmed:'Approved ✓',rejected:'Not approved',completed:'Completed'};
async function pdf(b){
  try{
    await lib(PDFLIB);const {jsPDF}=window.jspdf,d=new jsPDF({unit:'mm',format:'a5'}),q=await qrCanvas('BEESHOTS:'+b.id,640);
    d.setFillColor(255,201,51);d.rect(0,0,148,28,'F');d.setTextColor(27,26,23);d.setFont('helvetica','bold');d.setFontSize(22);d.text('BEE SHOTS',10,14);d.setFont('helvetica','normal');d.setFontSize(9);d.text('I unveil beauty through the lens',10,21);d.setFont('helvetica','bold');d.setFontSize(12);d.text('RECEIPT',138,14,{align:'right'});d.setFontSize(9);d.text('No. '+b.id,138,21,{align:'right'});
    d.setFontSize(10);d.setFont('helvetica','normal');let y=38;
    [['Client',b.name+' ('+b.username+')'],['Phone',b.phone||'-'],['Date',b.date+(b.time?' at '+b.time:'')],['Status',STAT[b.status]||b.status]].forEach(([k,v])=>{d.setFont('helvetica','bold');d.text(k+':',10,y);d.setFont('helvetica','normal');d.text(String(v),32,y);y+=6});
    y+=3;d.setDrawColor(200);d.line(10,y,138,y);y+=6;d.setFont('helvetica','bold');d.text('Service',10,y);d.text('Booking fee',138,y,{align:'right'});y+=6;d.setFont('helvetica','normal');
    (b.services||[]).forEach(s=>{d.text(s.name,10,y);d.text(fmt(s.fee),138,y,{align:'right'});y+=6});
    d.line(10,y,138,y);y+=7;d.setFont('helvetica','bold');d.setFontSize(12);d.text('TOTAL BOOKING FEE',10,y);d.text(fmt(b.total),138,y,{align:'right'});y+=7;
    d.setFontSize(8.5);d.setFont('helvetica','normal');d.text('Paid by Mobile Money to '+PAYNO+'. Payment screenshot submitted.',10,y);y+=5;d.text(b.status==='confirmed'||b.status==='completed'?'Payment verified. Booking approved by Bee Shots.':'Payment awaiting verification by Bee Shots.',10,y);
    d.addImage(q.toDataURL('image/png'),'PNG',44,y+6,60,60);d.setFont('helvetica','bold');d.setFontSize(13);d.text(b.id,74,y+72,{align:'center'});
    d.setFont('helvetica','normal');d.setFontSize(8);d.text('Show this QR code when you arrive.  +256 742 779 983  |  andrewleedalton@gmail.com',74,205,{align:'center'});
    d.save('BeeShots-Receipt-'+b.id+'.pdf');
  }catch(e){toast('Could not make the PDF. Check your connection and try again.')}
}
async function showTicket(b){
  const n=mk('div');n.append(mk('h3','','Receipt and QR code'));
  try{const c=await qrCanvas('BEESHOTS:'+b.id);n.append(Object.assign(mk('img','qr'),{src:c.toDataURL('image/png'),alt:'Booking QR code'}))}catch{n.append(mk('p','mute','QR code needs an internet connection.'))}
  n.append(mk('p','',b.id));(b.services||[]).forEach(s=>{const l=mk('div','line');l.append(mk('span','',s.name),mk('span','',fmt(s.fee)));n.append(l)});
  const t=mk('div','line');t.style.fontWeight='700';t.append(mk('span','','Total booking fee'),mk('span','',fmt(b.total)));n.append(t,mk('p','mute',b.date+(b.time?' at '+b.time:'')+' · '+(STAT[b.status]||b.status)));
  const d=mk('button','btn','Download receipt (PDF)');d.onclick=()=>pdf(b);n.append(d);sheet(n);
}
async function emailClient(b,kind,note){
  if(!EMAILJS.key||!EMAILJS.approveTemplate||!b.email)return false;
  try{const r=await fetch('https://api.emailjs.com/api/v1.0/email/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({service_id:EMAILJS.service,template_id:EMAILJS.approveTemplate,user_id:EMAILJS.key,template_params:{to_email:b.email,to_name:(b.name||'there').split(' ')[0],code:b.id,services:(b.services||[]).map(s=>s.name).join(', '),total:fmt(b.total),date:b.date,time:b.time||'',status:kind,note:note||''}})});return r.ok}catch{return false}
}
function bookingCard(b,adm){
  const c=mk('div','card'),h=mk('div','fh');h.append(mk('b','',(b.services||[]).map(s=>s.name).join(', ')||'Booking'),mk('span','chip '+b.status,STAT[b.status]||b.status));h.lastChild.style.marginLeft='auto';
  c.append(h,mk('p','',b.date+(b.time?' at '+b.time:'')+' · '+fmt(b.total)+(adm?'\n'+b.name+' ('+b.username+')\n'+(b.phone||'')+'\n'+(b.email||'')+'\n'+(b.notes||''):'')),mk('small','mute','Code: '+b.id));
  if(b.note)c.append(mk('p','mute','Note: '+b.note));
  const r=mk('div','row'),q=mk('button','btn sm','Receipt / QR');q.onclick=()=>showTicket(b);r.append(q);
  if(adm){
    const exp=(b.services||[]).reduce((a,s)=>a+((cats.find(x=>x.id===s.id)||{}).fee||s.fee||0),0);if(exp!==b.total)c.append(mk('p','',' Warning: the total does not match the current fees ('+fmt(exp)+').'));
    const pf=mk('button','pill','View payment proof');pf.onclick=()=>lightboxMedia(b.proof,false);r.append(pf);
    const setS=async(s,note)=>{try{await fb.updateDoc(fb.doc(db,'bookings',b.id),note?{status:s,note}:{status:s});b.status=s;if(note)b.note=note;const sent=(s==='confirmed'||s==='rejected')?await emailClient(b,s==='confirmed'?'approved':'rejected',note):null;toast('Marked '+s+(sent===true?' and email sent':sent===false?' (email not sent: set up EmailJS)':''));if($('#chkr').contains(c))$('#chkr').replaceChildren(bookingCard(b,true));else renderBookings()}catch(e){toast('Could not update: '+(e.code||''))}};
    const ap=mk('button','btn sm','Approve');ap.onclick=()=>setS('confirmed');const rj=mk('button','pill','Reject');rj.onclick=()=>{const why=prompt('Reason for the client (optional):','');if(why!==null)setS('rejected',why.slice(0,200))};
    const dn=mk('button','pill','Done');dn.onclick=()=>setS('completed');const d=mk('button','pill','Delete');d.onclick=()=>{if(confirm('Delete booking?'))fb.deleteDoc(fb.doc(db,'bookings',b.id)).then(()=>c.remove())};r.append(ap,rj,dn,d);
  }
  c.append(r);return c;
}
function renderBookings(){
  const m=$('#mine');m.textContent='';if(!mine.length)m.append(mk('div','empty','No bookings yet.'));else [...mine].sort((a,b)=>ms(b.ts)-ms(a.ts)).forEach(b=>m.append(bookingCard(b,false)));
  $('#adm').hidden=!admin;const a=$('#all');a.textContent='';if(admin)allB.forEach(b=>a.append(bookingCard(b,true)));
}
const CODE='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',mkCode=()=>[...crypto.getRandomValues(new Uint8Array(8))].map(x=>CODE[x%CODE.length]).join('');
$('#bbtn').onclick=async()=>{
  if(!need())return;const sel=selected();if(!sel.length)return toast('Choose at least one service');const date=$('#bdate').value;if(!date)return toast('Please choose a date');
  const pf=$('#bproof').files[0];if(!pf)return toast('Please upload your payment screenshot');
  const b=$('#bbtn');b.disabled=true;
  try{
    const proof=await shrink(pf,1400,.85,400000),total=sel.reduce((a,c)=>a+c.fee,0),services=sel.map(c=>({id:c.id,name:c.name,fee:c.fee}));
    for(let i=0;i<4;i++){
      const id=mkCode(),bk={uid:user.uid,username:me.username,name:user.displayName||'',email:user.email||'',phone:$('#bphone').value.trim(),services,total,date,time:$('#btime').value,notes:$('#bnotes').value.trim(),proof,status:'pending',ts:fb.serverTimestamp()};
      try{await fb.setDoc(fb.doc(db,'bookings',id),bk);toast('Booking sent! The owner will approve it and email you.');showTicket({...bk,id});$('#bnotes').value='';$('#bproof').value='';$('#bprev').hidden=true;$$('#bsvc input').forEach(x=>x.checked=false);updTotal();break}
      catch(e){if(i===3)throw e}
    }
  }catch(e){toast('Could not book: '+(e.message||e.code))}
  b.disabled=false;
};
$('#chkb').onclick=async()=>{
  const code=$('#chk').value.trim().toUpperCase().replace('BEESHOTS:','');if(!code||!admin)return;const r=$('#chkr');r.textContent='';
  try{const s=await fb.getDoc(fb.doc(db,'bookings',code));r.append(s.exists()?bookingCard({id:s.id,...s.data()},true):mk('div','empty','No booking with that code.'))}catch{toast('Lookup failed')}
};

// ---------- account, profile ----------
async function login(){
  if(!ok)return;const p=new fb.GoogleAuthProvider();
  try{await fb.signInWithPopup(auth,p)}catch(e){if(['auth/popup-blocked','auth/operation-not-supported-in-this-environment'].includes(e.code))fb.signInWithRedirect(auth,p);else if(e.code!=='auth/popup-closed-by-user'&&e.code!=='auth/cancelled-popup-request'){$('#gnote').hidden=false;$('#gnote').textContent='Sign-in failed: '+(e.code||e.message)}}
}
$('#gbtn').onclick=()=>{if(!ok){$('#gnote').hidden=false;$('#gnote').textContent='The app is not connected to Firebase yet. See SETUP.md.';return}login()};
async function saveName(raw){
  const c=raw.trim().replace(/^bee/i,'');if(!/^[A-Za-z0-9_]{2,20}$/.test(c)){toast('Use 2 to 20 letters, numbers or _ after Bee');return false}
  const nu='Bee'+c,old=me.username;if(nu===old)return true;const same=nu.toLowerCase()===old.toLowerCase();
  if(!same){try{await fb.setDoc(fb.doc(db,'usernames',nu.toLowerCase()),{uid:user.uid})}catch{toast('That username is taken. Try another.');return false}}
  try{await fb.updateDoc(fb.doc(db,'users',user.uid),{username:nu})}catch(e){if(!same)fb.deleteDoc(fb.doc(db,'usernames',nu.toLowerCase())).catch(()=>{});toast('Could not save: '+(e.code||''));return false}
  if(!same)fb.deleteDoc(fb.doc(db,'usernames',old.toLowerCase())).catch(()=>{});me.username=nu;P.set(user.uid,{...me});return true;
}
async function editProfile(){
  if(!need())return;let dob='';try{const s=await fb.getDoc(fb.doc(db,'private',user.uid));if(s.exists())dob=s.data().dob||''}catch{}
  let photo=null;const n=mk('div'),pick=Object.assign(mk('input'),{type:'file',accept:'image/*',hidden:true});
  const a=av(user.uid,me.username,90);a.style.cursor='pointer';a.onclick=()=>pick.click();
  pick.onchange=async()=>{const f=pick.files[0];pick.value='';if(!f)return;if(f.size>MB3)return toast('Profile picture must be 3 MB or smaller');try{photo=await shrink(f,320,.8,60000);a.style.backgroundImage='url("'+photo+'")';a.textContent=''}catch(x){toast(x.message)}};
  const un=mk('input'),bio=mk('textarea'),db_=Object.assign(mk('input'),{type:'date'}),sv_=mk('button','btn','Save profile'),row=mk('div','unrow');
  un.value=me.username.replace(/^Bee/,'');un.maxLength=20;un.setAttribute('autocapitalize','off');row.append(mk('b','','Bee'),un);bio.rows=3;bio.maxLength=160;bio.placeholder='A little about you (up to 160 characters)';bio.value=me.bio||'';db_.value=dob;db_.max=new Date().toISOString().slice(0,10);
  sv_.onclick=async()=>{sv_.disabled=true;try{
      if(!(await saveName(un.value))){sv_.disabled=false;return}
      const upd={bio:bio.value.trim().slice(0,160)};if(photo)upd.photo=photo;await fb.updateDoc(fb.doc(db,'users',user.uid),upd);Object.assign(me,upd);P.set(user.uid,{...me});
      await fb.setDoc(fb.doc(db,'private',user.uid),{dob:db_.value||''});localStorage.setItem('bee_me_'+user.uid,JSON.stringify(me));Lsheet.close();toast('Profile saved');renderMe();later()}
    catch(e){sv_.disabled=false;toast('Could not save: '+(e.code||e.message))}};
  n.append(mk('h3','','Edit profile'),mk('p','mute small','Tap the picture to change it (up to 3 MB).'),a,pick,mk('small','mute','Username ("Bee" always stays at the start)'),row,mk('small','mute','Description'),bio,mk('small','mute','Date of birth (only you can see this)'),db_,sv_);sheet(n);
}
async function renderMe(){
  const m=$('#me');m.textContent='';if(!me)return;
  const p=mk('div','panel'),r=mk('div','me-av'),a=av(user.uid,me.username,84);a.onclick=editProfile;
  const t=mk('div');t.append(mk('h3','',me.username),mk('small','mute',user.email||''));if(me.bio){t.append(mk('br'),mk('small','',me.bio))}if(admin){t.append(mk('br'),mk('span','chip confirmed','Owner'))}r.append(a,t);p.append(r);
  const e=mk('button','btn','Edit profile');e.style.marginTop='12px';e.onclick=editProfile;p.append(e);m.append(p);
  if(admin){const o=mk('div','panel');o.append(mk('b','','Owner tools'));const b=mk('button','btn','Open dashboard');b.style.display='block';b.style.marginTop='8px';b.onclick=()=>showTab('admin');o.append(b);m.append(o)}
  if(blocks.length){const bp=mk('div','panel');bp.append(mk('b','','Blocked people'));blocks.forEach(x=>{bp.append(person(x.blocked,'',[['Unblock',()=>fb.deleteDoc(fb.doc(db,'blocks',x.id)).then(()=>{toast('Unblocked');renderMe()})]]))});m.append(bp)}
  const s=mk('div','panel'),st=mk('p','mute','Checking device storage…');s.append(mk('b','','Device storage'),st);m.append(s);
  try{const g=navigator.storage&&navigator.storage.persisted?await navigator.storage.persisted():false,e2=navigator.storage&&navigator.storage.estimate?await navigator.storage.estimate():null;st.textContent=(g?'Allowed ✓ ':'Browser-managed ')+(e2?'· using '+(e2.usage/1048576).toFixed(1)+' MB':'')}catch{st.textContent='Not available on this browser'}
  const h=mk('div','panel');h.append(mk('b','','Install this app'),mk('p','mute','Android (Chrome): tap Install app at the top, or menu ⋮ → Install app.\niPhone/iPad (Safari): tap Share → Add to Home Screen.\nWindows (Edge/Chrome): click the install icon in the address bar.'));h.lastChild.style.whiteSpace='pre-line';m.append(h);
  const o=mk('button','btn ghost','Sign out');o.onclick=()=>{if(confirm('Sign out of Bee Shots?'))fb.signOut(auth)};m.append(o);
}
async function ensureProfile(u){
  const ref=fb.doc(db,'users',u.uid),s=await fb.getDoc(ref);if(s.exists())return s.data();
  const base=((u.displayName||u.email||'Friend').split(/[ @]/)[0].replace(/[^a-zA-Z]/g,'').slice(0,12))||'Friend',cap=base[0].toUpperCase()+base.slice(1).toLowerCase();
  for(let i=0;i<10;i++){
    const name='Bee'+cap+(100+Math.floor(Math.random()*900));
    try{await fb.setDoc(fb.doc(db,'usernames',name.toLowerCase()),{uid:u.uid});const d={username:name,photo:'',created:fb.serverTimestamp()};await fb.setDoc(ref,d);welcome(u,name);return {username:name,photo:''}}catch(e){if(i===9)throw e}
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
    const [mem,po,rv,bk,pend,md,ct,mS,pS,rec,rep]=await Promise.all([cnt(col('users')),cnt(col('posts')),cnt(col('reviews')),cnt(col('bookings')),cnt(fb.query(col('bookings'),fb.where('status','==','pending'))),cnt(col('media')),cnt(col('categories')),series('users','created'),series('posts','ts'),fb.getDocs(fb.query(col('users'),fb.orderBy('created','desc'),fb.limit(15))),fb.getDocs(fb.query(col('reports'),fb.orderBy('ts','desc'),fb.limit(20)))]);
    box.textContent='';const avg=reviews.length?(reviews.reduce((a,r)=>a+r.stars,0)/reviews.length).toFixed(1):'-';
    const g=mk('div','stat');[['Members',mem],['Posts',po],['Reviews',rv+' (avg '+avg+')'],['Bookings',bk],['Awaiting approval',pend],['Work items',md],['Categories',ct],['Reports',rep.size]].forEach(([l,v])=>{const d=mk('div');d.append(mk('b','',String(v)),mk('span','',l));g.append(d)});box.append(g);
    const chart=(title,data)=>{const w=mk('div','panel');w.append(mk('b','',title));const c=mk('div','chart'),mx=Math.max(1,...data);data.forEach(v=>{const d=mk('div');d.style.height=Math.max(3,v/mx*100)+'%';d.append(mk('span','',String(v)));c.append(d)});const lb=mk('div','clab');days.forEach(([s])=>lb.append(mk('span','',s.toLocaleDateString([],{weekday:'short'}))));w.append(c,lb);return w};
    box.append(chart('New members, last 7 days',mS),chart('Community posts, last 7 days',pS));
    const rp=mk('div','panel');rp.append(mk('b','','Reports from members'));if(rep.empty)rp.append(mk('p','mute','No reports. 🎉'));
    rep.docs.forEach(d=>{const x=d.data(),c=mk('div','card');c.style.marginTop='8px';c.append(mk('b','',nm(x.by)+' reported '+nm(x.target)),mk('p','mute',x.reason));(x.evidence||[]).forEach(e=>c.append(mk('small','mute',(e.from==='reporter'?'Reporter: ':'Other: ')+e.text+'\n')));
      const b1=mk('button','pill','Dismiss');b1.onclick=()=>fb.deleteDoc(d.ref).then(loadStats);c.append(b1);rp.append(c)});box.append(rp);
    const rm=mk('div','panel');rm.append(mk('b','','Newest members'));rec.docs.forEach(d=>{P.set(d.id,d.data());const x=d.data(),r=mk('div','fh');r.style.marginTop='8px';r.append(av(d.id,x.username,34),mk('b','',x.username),mk('small','',x.created?new Date(ms(x.created)).toLocaleDateString():''));rm.append(r)});box.append(rm,mk('p','mute small','Emails and sign-in dates are in Firebase, Build → Authentication → Users. To suspend an account, disable it there.'));
  }catch(e){box.textContent='Could not load: '+(e.code||e.message)}
}
$('#refst').onclick=loadStats;

// ---------- start ----------
const sub=(q,fn,keep)=>{const f=fb.onSnapshot(q,s=>fn(s.docs.map(d=>({id:d.id,...d.data()}))),e=>console.warn(e.code));if(keep)priv.push(f);return f};
function subPosts(){if(unPosts)unPosts();unPosts=sub(fb.query(fb.collection(db,'posts'),fb.orderBy('ts','desc'),fb.limit(postLimit)),r=>{posts=r;renderFeed()})}
async function seedCats(){
  try{const s=await fb.getDoc(fb.doc(db,'meta','seeded'));if(s.exists())return;const bt=fb.writeBatch(db);DEF.forEach(([id,name],i)=>bt.set(fb.doc(db,'categories',id),{name,ts:fb.Timestamp.fromMillis(Date.now()+i)}));bt.set(fb.doc(db,'meta','seeded'),{done:true});await bt.commit()}catch(e){console.warn(e.code)}
}
const show=(id,on)=>{$('#'+id).hidden=!on};
function splashMsg(m,retry){$('#spmsg').textContent=m;$('#sprety').hidden=!retry}
$('#sprety').onclick=()=>location.reload();
loadWorks();
if(!ok){show('splash',false);show('gate',true);$('#gnote').hidden=false;$('#gnote').textContent='Demo mode: the app is not connected to Firebase yet. See SETUP.md.'}
else{
  try{
    const [A,Au,F,S]=await Promise.all([import(G_URL+'firebase-app.js'),import(G_URL+'firebase-auth.js'),import(G_URL+'firebase-firestore.js'),import(G_URL+'firebase-storage.js').catch(()=>({}))]);
    fb={...Au,...F,...S};const app=A.initializeApp(FIREBASE);auth=Au.getAuth(app);db=F.initializeFirestore?F.initializeFirestore(app,{experimentalAutoDetectLongPolling:true}):F.getFirestore(app);storage=S.getStorage?S.getStorage(app):null;
    try{await Au.setPersistence(auth,Au.browserLocalPersistence)}catch{}
    Au.getRedirectResult(auth).catch(()=>{});
    fb.onAuthStateChanged(auth,async u=>{
      priv.forEach(f=>f());priv=[];if(unPosts){unPosts();unPosts=null}
      user=u;me=null;admin=false;stories=[];mine=[];allB=[];chats=[];swarms=[];blocks=[];posts=[];updates=[];reviews=[];media=[];cats=[];people=[];
      if(!u){show('splash',false);show('app',false);show('gate',true);return}
      admin=!!u.emailVerified&&ADMINS.map(x=>x.toLowerCase()).includes((u.email||'').toLowerCase());
      let perr='';
      try{me=await ensureProfile(u);localStorage.setItem('bee_me_'+u.uid,JSON.stringify(me))}
      catch(e){perr=(e&&(e.code||e.message))||String(e);const c=localStorage.getItem('bee_me_'+u.uid);if(c){try{me=JSON.parse(c)}catch{}}}
      if(!me){show('gate',false);show('app',false);show('splash',true);splashMsg('Could not load your profile ('+perr+'). You are still signed in. Tap Try again.',true);return}
      P.set(u.uid,{...me});askStorage();
      show('splash',false);show('gate',false);show('app',true);$('#hi').textContent='Hi '+me.username+' 👋';
      $('#composer').hidden=!admin;$('#adm').hidden=!admin;$('#wadm').hidden=!admin;
      sub(fb.query(fb.collection(db,'categories'),fb.orderBy('ts')),r=>{cats=r;fillSelects();renderFilters();renderWork();renderReviews()},1);
      sub(fb.query(fb.collection(db,'media'),fb.orderBy('ts','desc'),fb.limit(300)),r=>{media=r;renderWork()},1);
      sub(fb.query(fb.collection(db,'updates'),fb.orderBy('ts','desc'),fb.limit(30)),r=>{updates=r;renderFeed()},1);
      sub(fb.query(fb.collection(db,'reviews'),fb.orderBy('ts','desc'),fb.limit(100)),r=>{reviews=r;renderReviews()},1);
      sub(fb.query(fb.collection(db,'stories'),fb.where('expireAt','>',fb.Timestamp.now()),fb.orderBy('expireAt'),fb.limit(100)),r=>{stories=r;renderStories()},1);
      sub(fb.query(fb.collection(db,'bookings'),fb.where('uid','==',u.uid)),r=>{mine=r;renderBookings()},1);
      sub(fb.query(fb.collection(db,'chats'),fb.where('members','array-contains',u.uid)),r=>{chats=r;renderBuzz()},1);
      sub(fb.query(fb.collection(db,'swarms'),fb.where('members','array-contains',u.uid)),r=>{swarms=r;renderBuzz()},1);
      sub(fb.query(fb.collection(db,'blocks'),fb.where('blocker','==',u.uid)),r=>{blocks=r;renderBuzz()},1);
      if(admin){sub(fb.query(fb.collection(db,'bookings'),fb.orderBy('ts','desc'),fb.limit(100)),r=>{allB=r;renderBookings()},1);seedCats()}
      subPosts();refreshQuota();renderFeed();renderBookings();renderBuzz();renderStories();renderFilters();
      showTab('home',false);
    });
  }catch(e){show('splash',true);splashMsg('Could not connect. Check your internet and try again.',true)}
}
