/* Globale Player web app (iPhone / any browser). No channels included. */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem('gp.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){localStorage.setItem('gp.'+k,JSON.stringify(v))}};

/* ---------- i18n ---------- */
const T={
en:{live:'Live TV',movies:'Movies',series:'Series',favorites:'Favorites',search:'Search',settings:'Settings',home:'Home',
 add:'Add playlist',xtream:'Xtream Codes',m3u:'M3U link',stalker:'Stalker / MAC',portal:'Portal URL',mac:'MAC address',subs:'Subscription',until:'until',daysleft:'days left',unlimited:'Unlimited',expired:'Expired',waking:'Connecting… the first start can take up to a minute.',stalkernote:'Works with http portals too. Login goes through our secure Globale server. The first connection can take up to a minute.',errportal:'The portal did not answer. Check the portal address, or the portal may block this MAC.',server:'Server URL',user:'Username',pass:'Password',m3uurl:'Playlist URL',name:'Name (optional)',
 save:'Save and open',categories:'categories',channels:'channels',items:'items',all:'All',searchcat:'Search category',searchall:'Search channels, movies, series',
 loading:'Loading…',empty:'Nothing here yet.',nofav:'Tap ☆ on a channel or movie to add it here.',back:'Back',
 theme:'Theme',mode:'Appearance',system:'System',light:'Light',dark:'Dark',style:'Interface style',classic:'Classic',modern:'Modern',d3:'Extra 3D',language:'Language',
 accounts:'Playlists',remove:'Remove',active:'Active',use:'Use',addnew:'Add another playlist',
 pin:'Adult content lock',setpin:'Set PIN',pinask:'Enter PIN',pinnew:'New 4-digit PIN (empty = off)',locked:'Locked',
 season:'Season',episode:'Episode',play:'Play',
 errmixed:'Your provider uses an http:// address. iPhone and browsers block http inside web apps on https pages. Ask your provider for an https:// link, or use the Android app.',
 errnet:'Could not reach the server. It may block web apps (CORS) or be offline. Check the address, or ask your provider for an https link that allows web players.',
 errlogin:'Login failed. Check server, username and password.',
 errplay:'This stream cannot play in the browser (format or http). Try another channel.',
 disclaimer:'Globale Player is a player only. It contains no channels, playlists or subscriptions. Use it only with content you are allowed to watch.',
 install:'Install on iPhone',installtxt:'In Safari tap Share ⬆︎ then "Add to Home Screen". It opens full screen like an app.',
 welcome:'Free player for your own playlist',now:'Now',next:'Next',about:'About',testver:'Test version'},
tr:{live:'Canlı TV',movies:'Filmler',series:'Diziler',favorites:'Favoriler',search:'Ara',settings:'Ayarlar',home:'Ana sayfa',
 add:'Liste ekle',xtream:'Xtream Codes',m3u:'M3U linki',stalker:'Stalker / MAC',portal:'Portal adresi',mac:'MAC adresi',subs:'Abonelik',until:'tarihine kadar',daysleft:'gün kaldı',unlimited:'Süresiz',expired:'Süresi doldu',waking:'Bağlanıyor… ilk açılış bir dakikaya kadar sürebilir.',stalkernote:'http portallar da çalışır. Giriş güvenli Globale sunucumuz üzerinden yapılır. İlk bağlantı bir dakikaya kadar sürebilir.',errportal:'Portal cevap vermedi. Portal adresini kontrol et veya portal bu MAC\'i engelliyor olabilir.',server:'Sunucu adresi',user:'Kullanıcı adı',pass:'Şifre',m3uurl:'Liste adresi',name:'Ad (isteğe bağlı)',
 save:'Kaydet ve aç',categories:'kategori',channels:'kanal',items:'içerik',all:'Tümü',searchcat:'Kategori ara',searchall:'Kanal, film, dizi ara',
 loading:'Yükleniyor…',empty:'Burada henüz bir şey yok.',nofav:'Bir kanal veya filmde ☆ simgesine dokun, buraya eklenir.',back:'Geri',
 theme:'Tema',mode:'Görünüm',system:'Sistem',light:'Açık',dark:'Koyu',style:'Arayüz stili',classic:'Klasik',modern:'Modern',d3:'Ekstra 3D',language:'Dil',
 accounts:'Listeler',remove:'Sil',active:'Aktif',use:'Kullan',addnew:'Başka liste ekle',
 pin:'Yetişkin içerik kilidi',setpin:'PIN ayarla',pinask:'PIN gir',pinnew:'Yeni 4 haneli PIN (boş = kapalı)',locked:'Kilitli',
 season:'Sezon',episode:'Bölüm',play:'Oynat',
 errmixed:'Sağlayıcın http:// adresi kullanıyor. iPhone ve tarayıcılar https sayfalardaki web uygulamalarında http bağlantısını engelliyor. Sağlayıcından https:// link iste veya Android uygulamasını kullan.',
 errnet:'Sunucuya ulaşılamadı. Sunucu web uygulamalarını engelliyor (CORS) veya kapalı olabilir. Adresi kontrol et ya da sağlayıcından web oynatıcılara izin veren https link iste.',
 errlogin:'Giriş başarısız. Sunucu, kullanıcı adı ve şifreyi kontrol et.',
 errplay:'Bu yayın tarayıcıda oynatılamıyor (format veya http). Başka bir kanal dene.',
 disclaimer:'Globale Player yalnızca bir oynatıcıdır. Kanal, liste veya abonelik içermez. Sadece izleme hakkın olan içerikle kullan.',
 install:'iPhone\'a yükle',installtxt:'Safari\'de Paylaş ⬆︎ simgesine, sonra "Ana Ekrana Ekle"ye dokun. Uygulama gibi tam ekran açılır.',
 welcome:'Kendi listen için ücretsiz oynatıcı',now:'Şimdi',next:'Sonra',about:'Hakkında',testver:'Test sürümü'}};
Object.assign(T,window.GP_LANGS||{});
const LANGS=[['en','🇬🇧','English'],['tr','🇹🇷','Türkçe'],['de','🇩🇪','Deutsch'],['fr','🇫🇷','Français'],['es','🇪🇸','Español'],['it','🇮🇹','Italiano'],['nl','🇳🇱','Nederlands'],['ru','🇷🇺','Русский'],['ar','🇸🇦','العربية']];
let lang=LS.get('lang',(()=>{const n=(navigator.language||'en').slice(0,2).toLowerCase();return T[n]?n:'en'})());
const t=k=>(T[lang]&&T[lang][k])||T.en[k]||k;

/* ---------- theme ---------- */
const THEMES={ocean:['Ocean blue','#2f6bff'],amber:['Amber','#f59e0b'],violet:['Violet','#8b5cf6'],emerald:['Emerald','#10b981'],crimson:['Crimson','#e11d48'],graphite:['Graphite','#64748b']};
function applyTheme(){
  const th=LS.get('theme','ocean'),mode=LS.get('mode','system'),st=LS.get('style','modern');
  const r=document.documentElement;r.style.setProperty('--acc',THEMES[th][1]);
  const dark=mode==='dark'||(mode==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);
  r.classList.toggle('dark',dark);r.classList.remove('s-classic','s-modern','s-3d');r.classList.add('s-'+st);
  document.querySelector('meta[name=theme-color]').content=dark?'#0b1020':'#f2f4f8';r.lang=lang;r.dir=lang==='ar'?'rtl':'ltr';
}
matchMedia('(prefers-color-scheme: dark)').addEventListener&&matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme);

/* ---------- accounts & data ---------- */
let accounts=LS.get('accounts',[]),activeId=LS.get('active',null);accounts.forEach(a=>{if(a.type==='stalker')a.token=''});
const acc=()=>accounts.find(a=>a.id===activeId)||accounts[0];
let favs=LS.get('favs',{}); // key -> item
const favKey=it=>it.kind+':'+it.id;
const DATA={}; // cache per account: {live:{cats,items}, movie:{...}, series:{...}}

class NetErr extends Error{constructor(code){super(code);this.code=code}}
const upg=u=>location.protocol==='https:'?String(u).replace(/^http:\/\//i,'https://'):u; // try https automatically
function checkMixed(url){if(location.protocol==='https:'&&/^http:\/\//i.test(url))throw new NetErr('errmixed')}
async function getJSON(url){const o=url;url=upg(url);let r;try{r=await fetch(url)}catch(e){throw new NetErr(o!==url?'errmixed':'errnet')}
  if(!r.ok)throw new NetErr(r.status===401||r.status===403?'errlogin':'errnet');try{return await r.json()}catch(e){throw new NetErr('errlogin')}}
async function getText(url){const o=url;url=upg(url);let r;try{r=await fetch(url)}catch(e){throw new NetErr(o!==url?'errmixed':'errnet')}if(!r.ok)throw new NetErr('errnet');return r.text()}
const normBase=s=>{s=s.trim().replace(/\/+$/,'');if(!/^https?:\/\//i.test(s))s='http://'+s;return s.replace(/\/(player_api\.php|get\.php).*$/i,'')};

function xApi(a,action,extra){return `${a.base}/player_api.php?username=${encodeURIComponent(a.user)}&password=${encodeURIComponent(a.pass)}${action?'&action='+action:''}${extra||''}`}
/* Stalker (MAC portal): best effort, many portals block browsers */
function stkBase(u){u=normBase(u).replace(/\/c\/?$/,'').replace(/\/(portal\.php|server\/load\.php|stalker_portal.*)$/,'');return u}
const SP=(window.GP_SP||'https://globale-stats.onrender.com')+'/sp';
async function stkCall(a,q){const target=a.ep+'?'+q+'&JsHttpRequest=1-xml&mac='+encodeURIComponent(a.mac);
  const url=SP+'/call?u='+encodeURIComponent(target)+'&mac='+encodeURIComponent(a.mac)+(a.token?'&t='+encodeURIComponent(a.token):'');let r;
  try{r=await fetch(url)}catch(e){throw new NetErr('errnet')}
  if(r.status===502)throw new NetErr('errportal');if(!r.ok)throw new NetErr('errnet');let j;try{j=await r.json()}catch(e){throw new NetErr('errportal')}return j&&j.js}
async function stkLogin(a){const b=stkBase(a.portal);let last;fetch(SP+'/ping').catch(()=>{});
  const eps=[b+'/portal.php',b+'/stalker_portal/server/load.php',b+'/server/load.php'];if(a.ep&&eps.includes(a.ep)){eps.splice(eps.indexOf(a.ep),1);eps.unshift(a.ep)}
  for(const ep of eps){
    try{a.ep=ep;a.token='';const h=await stkCall(a,'type=stb&action=handshake&token=&prehash=0');if(h&&h.token){a.token=h.token;
      const p=await stkCall(a,'type=stb&action=get_profile&hd=1&ver=ImageDescription%3A%200.2.18-r23-250%3B&num_banks=2&stb_type=MAG250&image_version=218&video_out=hdmi&auth_second_step=1&hw_version=1.7-BD-00&not_valid_token=0');
      if(p&&p.blocked==='1')throw new NetErr('errlogin');a.pexp=p&&p.expire_billing_date;saveEp(a);return a}}catch(e){last=e}}
  throw (last&&last.code==='errportal'?last:new NetErr('errlogin'))}
const STY={live:'itv',movie:'vod',series:'series'};
function setExp(a,v){const x=accounts.find(y=>y.id===a.id);if(!x)return;x.exp=v;a.exp=v;LS.set('accounts',accounts.map(y=>({...y,token:''})))}
function subText(a){const e=a&&a.exp;if(e==null||e==='')return '';if(e==='unl')return t('subs')+': '+t('unlimited');
  const d=new Date(typeof e==='number'?e:String(e).replace(' ','T'));if(isNaN(d))return t('subs')+': '+esc(String(e));
  const left=Math.ceil((d-Date.now())/864e5);return t('subs')+': '+d.toLocaleDateString()+' '+t('until')+(left>=0?' · '+left+' '+t('daysleft'):' · '+t('expired'))}
async function refreshSub(a){try{
  if(a.type==='xtream'){const j=await getJSON(xApi(a,''));const ui=j&&j.user_info;if(ui)setExp(a,ui.exp_date&&+ui.exp_date?+ui.exp_date*1000:'unl')}
  else if(a.type==='stalker'){if(!a.token)await stkLogin(a);const m=await stkCall(a,'type=account_info&action=get_main_info').catch(()=>null);
    const v=(a.pexp&&a.pexp!=='0000-00-00 00:00:00'&&a.pexp)||(m&&(m.end_date||m.expire_billing_date))||(m&&m.phone&&/\d{4}|\d{2}[.\/-]\d{2}/.test(m.phone)?m.phone:'');if(v)setExp(a,v)}
  }catch(e){}}
function stkItem(kind,x){const ty=STY[kind];
  if(kind==='live')return {kind:'live',id:String(x.id),name:x.name,cat:String(x.tv_genre_id),logo:x.logo||'',cmd:x.cmd,stk:'itv'};
  return {kind,id:'s'+x.id,sid:String(x.id),name:x.name,cat:String(x.category_id),logo:x.screenshot_uri||x.screenshot||'',cmd:x.cmd,stk:ty,year:x.year||'',rating:x.rating_imdb||''}}
async function stkLoad(a,kind){if(!a.token)await stkLogin(a);const ty=STY[kind];
  const g=await stkCall(a,'type='+ty+'&action='+(kind==='live'?'get_genres':'get_categories'));
  return {lazy:true,cats:(g||[]).filter(x=>x.id!=='*').map(x=>({id:String(x.id),name:x.title})),items:[],byCat:{}}}
// one category, page by page (lists stay small and fast even on huge portals)
async function stkCat(a,kind,cat,onFirst,extra){if(!a.token)await stkLogin(a);const ty=STY[kind];
  const q='type='+ty+'&action=get_ordered_list&'+(kind==='live'?'genre=':'category=')+encodeURIComponent(cat)+(kind==='live'?'&sortby=number':'&sortby=added')+(extra||'')+'&p=';
  const first=await stkCall(a,q+1);let items=((first&&first.data)||[]).map(x=>stkItem(kind,x));onFirst&&onFirst(items);
  const per=+(first&&first.max_page_items)||14,total=+(first&&first.total_items)||items.length,pages=Math.min(Math.ceil(total/per),60);
  for(let p=2;p<=pages;p+=10){const batch=[];for(let k=p;k<p+10&&k<=pages;k++)batch.push(stkCall(a,q+k).catch(()=>null));
    for(const r of await Promise.all(batch))items=items.concat(((r&&r.data)||[]).map(x=>stkItem(kind,x)))}
  return items}
async function stkLink(a,it){if(!a.token)await stkLogin(a);const j=await stkCall(a,'type='+(it.stk==='series'?'vod':it.stk)+'&action=create_link&cmd='+encodeURIComponent(it.cmd)+(it.epnum?'&series='+it.epnum:''));
  const direct=String((j&&j.cmd)||'').replace(/^(ffmpeg|ffrt\d?|auto)\s+/i,'').trim();
  if(location.protocol==='https:'&&/^https:/i.test(direct)&&!/extension=ts/i.test(direct))return direct;
  return (j&&j.gp_proxy)||direct}
function saveEp(a){const x=accounts.find(y=>y.id===a.id);if(x&&x.ep!==a.ep){x.ep=a.ep;LS.set('accounts',accounts.map(y=>({...y,token:''})))}}
const LC='gp-lists';
async function cacheGet(k){try{const c=await caches.open(LC);const r=await c.match('/lists/'+encodeURIComponent(k));return r?await r.json():null}catch(e){return null}}
async function cachePut(k,v){try{const c=await caches.open(LC);await c.put('/lists/'+encodeURIComponent(k),new Response(JSON.stringify(v),{headers:{'content-type':'application/json'}}))}catch(e){}}
async function fetchKind(a,kind){const D=DATA[a.id];
  if(a.type==='xtream'){
    const map={live:['get_live_categories','get_live_streams'],movie:['get_vod_categories','get_vod_streams'],series:['get_series_categories','get_series']}[kind];
    const [cats,items]=await Promise.all([getJSON(xApi(a,map[0])),getJSON(xApi(a,map[1]))]);
    const C=(cats||[]).map(c=>({id:String(c.category_id),name:c.category_name}));
    const I=(items||[]).map(s=>({kind,id:String(s.stream_id||s.series_id),name:s.name,cat:String(s.category_id),
      logo:s.stream_icon||s.cover||'',ext:s.container_extension||'mp4',rating:s.rating||'',year:s.year||s.releaseDate||''}));
    D[kind]={cats:C,items:I};
  }else if(a.type==='stalker'){ D[kind]=await stkLoad(a,kind); }
  else{ await loadM3U(a); }
  return D[kind];
}
const fresh={};
function store(a,kind,v){if(!v||!v.items||!v.items.length)return;if(a.type==='m3u'){for(const k of ['live','movie','series'])if(DATA[a.id][k])cachePut(a.id+':'+k,DATA[a.id][k])}else cachePut(a.id+':'+kind,v)}
async function loadKind(kind){
  const a=acc();if(!a)return null;DATA[a.id]=DATA[a.id]||{};const D=DATA[a.id];
  if(D[kind])return D[kind];const key=a.id+':'+kind;const first=!fresh[key];fresh[key]=1;
  const c=await cacheGet(key);
  if(c&&c.items&&c.items.length){D[kind]=c;  // show saved list at once, refresh quietly
    if(first)fetchKind(a,kind).then(v=>store(a,kind,v)).catch(()=>{D[kind]=D[kind]||c});
    return c}
  const v=await fetchKind(a,kind);store(a,kind,v);return v}
async function loadM3U(a){
  const D=DATA[a.id];const txt=await getText(a.url);const lines=txt.split(/\r?\n/);
  const out={live:{},movie:{},series:{}};let cur=null,n=0;
  for(const l of lines){
    if(l.startsWith('#EXTINF')){const g=(l.match(/group-title="([^"]*)"/)||[])[1]||t('all');const logo=(l.match(/tvg-logo="([^"]*)"/)||[])[1]||'';
      const name=l.slice(l.lastIndexOf(',')+1).trim();cur={name,logo,group:g};}
    else if(cur&&l.trim()&&!l.startsWith('#')){const u=l.trim();
      const kind=/\/movie\//i.test(u)?'movie':/\/series\//i.test(u)?'series':(/\.(mp4|mkv|avi|mov)(\?|$)/i.test(u)?'movie':'live');
      (out[kind][cur.group]=out[kind][cur.group]||[]).push({kind:kind==='series'?'movie':kind,id:'m'+(n++),name:cur.name,logo:cur.logo,url:u,cat:cur.group});cur=null;}
  }
  for(const k of ['live','movie','series']){const groups=Object.keys(out[k]);
    D[k]={cats:groups.map(g=>({id:g,name:g})),items:groups.flatMap(g=>out[k][g])};}
}
function streamUrl(it,ep){const a=acc();if(it.url)return it.url;
  if(a.type!=='xtream')return '';
  if(it.kind==='live')return `${a.base}/live/${a.user}/${a.pass}/${it.id}.m3u8`;
  if(it.kind==='movie')return `${a.base}/movie/${a.user}/${a.pass}/${it.id}.${it.ext||'mp4'}`;
  if(ep)return `${a.base}/series/${a.user}/${a.pass}/${ep.id}.${ep.container_extension||'mp4'}`;return '';}
const isAdult=name=>/adult|xxx|18\+|\+18|for adults|yetişkin/i.test(name||'');
let unlocked=false;
function needPin(name){const pin=LS.get('pin','');if(!pin||unlocked||!isAdult(name))return false;
  const v=prompt(t('pinask'));if(v===pin){unlocked=true;return false}return true;}

/* ---------- router ---------- */
let route={tab:'home'},stack=[];
function go(r,push=true){
  if(push){stack.push(route);history.pushState({gp:stack.length},'')}
  else if(r.tab!=='home'&&!r.view){stack=[{tab:'home'}];history.pushState({gp:1},'')} // tab: back goes Home
  route=r;render();window.scrollTo(0,0)}
// iPhone swipe-back, Android back and the ← button all land here: one step up (player → channel list → folders → home)
function back(){if(stack.length)history.back();else{route={tab:'home'};render()}}
window.addEventListener('popstate',()=>{const prev=stack.pop();route=prev||{tab:'home'};render();});
const TABS=[['live','📺'],['movie','🎬'],['series','🎞️'],['fav','⭐'],['search','🔍']];
const tabName={live:'live',movie:'movies',series:'series',fav:'favorites',search:'search'};

function shell(title,body,opts={}){
  const showBack=opts.back;const count=opts.count!=null?`<span class="badge">${opts.count}</span>`:'';
  $('#app').innerHTML=`<div class="top">${showBack?`<button class="iconbtn" id="bk" aria-label="${t('back')}">←</button>`:''}<h1>${esc(title)}</h1>${count}
   ${opts.noSettings?'':`<button class="iconbtn" id="st" aria-label="${t('settings')}">⚙️</button>`}</div><main>${body}</main>
   ${accounts.length?`<nav class="tabs">${TABS.map(([k,i])=>`<button data-tab="${k}" class="${route.tab===k?'on':''}"><span class="i">${i}</span>${t(tabName[k])}</button>`).join('')}</nav>`:''}`;
  const bk=$('#bk');if(bk)bk.onclick=back;const st=$('#st');if(st)st.onclick=()=>go({tab:route.tab,view:'settings'});
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{stack=[];go({tab:b.dataset.tab},false)});
}
function spinner(title,opts){shell(title,'<div class="spin"></div><p class="dimtxt" id="slow" style="text-align:center"></p>',opts);clearTimeout(spinner.t);spinner.t=setTimeout(()=>{const e=$('#slow');if(e)e.textContent=t('waking')},3500)}
function errBox(e){return `<div class="err">${esc(t(e&&e.code?e.code:'errnet'))}</div>`}

function render(){
  applyTheme();
  if(route.view!=='play'){if(hls){hls.destroy();hls=null}const ov=$('#v');if(ov){ov.pause();ov.removeAttribute('src');ov.load()}}
  if(!accounts.length&&route.view!=='settings')return viewAdd(true);
  const v=route.view;
  if(v==='settings')return viewSettings();
  if(v==='add')return viewAdd(false);
  if(v==='cat')return viewCat();
  if(v==='play')return viewPlay();
  if(v==='seriesinfo')return viewSeries();
  if(route.tab==='home')return viewHome();
  if(route.tab==='fav')return viewFav();
  if(route.tab==='search')return viewSearch();
  return viewCats(route.tab);
}

/* ---------- views ---------- */
function installBanner(){const standalone=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);if(standalone||!ios||LS.get('hideInstall',false))return '';
  return `<div class="install" id="inst"><b>📲 ${t('install')}</b>${t('installtxt')}</div>`}
function viewHome(){
  const tiles=[['live','📺','#ef4444'],['movie','🎬','#f97316'],['series','🎞️','#8b5cf6'],['fav','⭐','#f59e0b'],['search','🔍','#3b82f6'],['settings','⚙️','#64748b']];
  const a=acc(),st=subText(a);
  shell(a.name||'Globale Player',installBanner()+(st?`<div class="card dimtxt" id="sub">📅 ${st}</div>`:'<div id="sub"></div>')+`<div class="home">${tiles.map(([k,i,c])=>`<div class="tile" data-go="${k}"><div class="ic" style="background:${c}">${i}</div>${t(k==='settings'?'settings':tabName[k])}</div>`).join('')}</div>
   <p class="note">${t('disclaimer')}</p>`);
  document.querySelectorAll('[data-go]').forEach(d=>d.onclick=()=>{const k=d.dataset.go;if(k==='settings')go({tab:'home',view:'settings'});else go({tab:k},false)});
  const ib=$('#inst');if(ib)ib.onclick=()=>{LS.set('hideInstall',true);ib.remove()};
  if(!viewHome.done){viewHome.done=1;refreshSub(a).then(()=>{const el=$('#sub');const x=subText(acc());if(el&&x&&route.tab==='home'&&!route.view){el.className='card dimtxt';el.innerHTML='📅 '+x}})}
}
async function viewCats(kind){
  const title=t(tabName[kind]);spinner(title);
  let d;try{d=await loadKind(kind)}catch(e){return shell(title,errBox(e))}
  if(route.tab!==kind||route.view)return;
  const counts={};d.items.forEach(i=>counts[i.cat]=(counts[i.cat]||0)+1);
  const cats=d.lazy?d.cats.slice():[{id:'*',name:t('all')}].concat(d.cats.filter(c=>counts[c.id]));counts['*']=d.items.length;
  if(d.lazy)cats.forEach(c=>counts[c.id]=d.byCat&&d.byCat[c.id]?d.byCat[c.id].length:'');
  const draw=q=>cats.filter(c=>!q||c.name.toLowerCase().includes(q)).map(c=>`<div class="row" data-cat="${esc(c.id)}"><div class="letter">${esc((c.name||'?').trim()[0]||'?').toUpperCase()}</div><div class="t">${esc(c.name)}${isAdult(c.name)&&LS.get('pin','')?' 🔒':''}</div><div class="n">${counts[c.id]===''?'':(counts[c.id]||0)+' '+t(kind==='live'?'channels':'items')} ›</div></div>`).join('');
  shell(title,`<div class="search">🔍<input id="q" placeholder="${t('searchcat')}"></div><div class="dimtxt">${d.lazy?cats.length:cats.length-1} ${t('categories')}</div><div class="list" id="L">${draw('')}</div>`,{count:d.lazy?cats.length:cats.length-1});
  const bind=()=>document.querySelectorAll('[data-cat]').forEach(r=>r.onclick=()=>{const c=cats.find(x=>x.id===r.dataset.cat);if(needPin(c.name))return;go({tab:kind,view:'cat',cat:c.id,catName:c.name})});
  bind();$('#q').oninput=e=>{$('#L').innerHTML=draw(e.target.value.toLowerCase().trim());bind()};
}
function itemsHTML(items,kind){
  if(!items.length)return `<p class="dimtxt">${t('empty')}</p>`;
  if(kind==='live')return `<div class="list">${items.slice(0,600).map((it,i)=>`<div class="row" data-i="${i}">${it.logo?`<img class="logo" loading="lazy" src="${esc(it.logo)}" onerror="this.style.visibility='hidden'">`:`<div class="letter">${esc((it.name||'?')[0])}</div>`}<div class="t">${esc(it.name)}</div><button class="fav" data-f="${i}">${favs[favKey(it)]?'★':'☆'}</button></div>`).join('')}</div>`;
  return `<div class="grid">${items.slice(0,600).map((it,i)=>`<div class="poster" data-i="${i}"><div class="img" ${it.logo?`style="background-image:url('${esc(it.logo).replace(/'/g,'%27')}')"`:''}>${it.logo?'':'🎬'}</div><div class="t">${esc(it.name)}</div></div>`).join('')}</div>`;
}
function bindItems(items){
  document.querySelectorAll('[data-i]').forEach(el=>el.onclick=e=>{if(e.target.dataset.f!=null)return;const it=items[+el.dataset.i];openItem(it)});
  document.querySelectorAll('[data-f]').forEach(b=>b.onclick=e=>{e.stopPropagation();const it=items[+b.dataset.f];toggleFav(it);b.textContent=favs[favKey(it)]?'★':'☆'});
}
function openItem(it){if(it.kind==='series'&&!it.url)go({tab:route.tab,view:'seriesinfo',item:it});else go({tab:route.tab,view:'play',item:it})}
function toggleFav(it){const k=favKey(it);if(favs[k])delete favs[k];else favs[k]=it;LS.set('favs',favs)}
async function viewCat(){
  const kind=route.tab,r0=route;spinner(route.catName,{back:true});let d;try{d=await loadKind(kind)}catch(e){return shell(route.catName,errBox(e),{back:true})}
  let items;
  if(d.lazy){const a=acc();d.byCat=d.byCat||{};
    if(!d.byCat[route.cat]){let shown=false;
      try{d.byCat[route.cat]=await stkCat(a,kind,route.cat,f=>{if(route===r0&&f.length){shown=true;drawCat(f,kind)}})}catch(e){if(route===r0)shell(route.catName,errBox(e),{back:true});return}}
    if(route!==r0)return;items=d.byCat[route.cat];
  }else items=route.cat==='*'?d.items:d.items.filter(i=>i.cat===route.cat);
  drawCat(items,kind);
}
function drawCat(items,kind){
  shell(route.catName,`<div class="search">🔍<input id="q" placeholder="${t('search')}"></div><div id="L">${itemsHTML(items,kind)}</div>`,{back:true,count:items.length});
  bindItems(items);$('#q').oninput=e=>{const q=e.target.value.toLowerCase();const f=items.filter(i=>i.name.toLowerCase().includes(q));$('#L').innerHTML=itemsHTML(f,kind);bindItems(f)};
}
function viewFav(){
  const items=Object.values(favs);const live=items.filter(i=>i.kind==='live'),vod=items.filter(i=>i.kind!=='live');
  shell(t('favorites'),items.length?`${live.length?itemsHTML(live,'live'):''}<div style="height:14px"></div>${vod.length?itemsHTML(vod,'movie'):''}`:`<p class="dimtxt">${t('nofav')}</p>`);
  // bind both lists
  const lists=document.querySelectorAll('main > .list, main > .grid');
  [live,vod].filter(a=>a.length).forEach((arr,idx)=>{const root=lists[idx];if(!root)return;
    root.querySelectorAll('[data-i]').forEach(el=>el.onclick=e=>{if(e.target.dataset.f!=null)return;openItem(arr[+el.dataset.i])});
    root.querySelectorAll('[data-f]').forEach(b=>b.onclick=e=>{e.stopPropagation();toggleFav(arr[+b.dataset.f]);render()});});
}
async function viewSearch(){
  shell(t('search'),`<div class="search">🔍<input id="q" placeholder="${t('searchall')}" autofocus></div><div id="L"></div>`);
  const q=$('#q');let timer;
  q.oninput=()=>{clearTimeout(timer);timer=setTimeout(async()=>{const s=q.value.toLowerCase().trim();if(s.length<2){$('#L').innerHTML='';return}
    $('#L').innerHTML='<div class="spin"></div>';let all=[];
    for(const k of ['live','movie','series']){try{const d=await loadKind(k);
      if(d.lazy){const a=acc(),ty=STY[k];const r=await stkCall(a,'type='+ty+'&action=get_ordered_list&'+(k==='live'?'genre=*':'category=*')+'&search='+encodeURIComponent(s)+'&p=1');
        const found=((r&&r.data)||[]).map(x=>stkItem(k,x));const loaded=Object.values(d.byCat||{}).flat().filter(i=>i.name&&i.name.toLowerCase().includes(s));
        const seen=new Set();all=all.concat(found.concat(loaded).filter(i=>!seen.has(i.id)&&seen.add(i.id)).slice(0,60))}
      else all=all.concat(d.items.filter(i=>i.name&&i.name.toLowerCase().includes(s)).slice(0,60))}catch(e){}}
    const live=all.filter(i=>i.kind==='live'),vod=all.filter(i=>i.kind!=='live');
    $('#L').innerHTML=(live.length?`<div class="dimtxt">${t('live')}</div><div id="A">${itemsHTML(live,'live')}</div>`:'')+(vod.length?`<div class="dimtxt">${t('movies')} / ${t('series')}</div><div id="B">${itemsHTML(vod,'movie')}</div>`:'')||`<p class="dimtxt">${t('empty')}</p>`;
    [['#A',live],['#B',vod]].forEach(([sel,arr])=>{const root=$(sel);if(!root)return;root.querySelectorAll('[data-i]').forEach(el=>el.onclick=e=>{if(e.target.dataset.f!=null)return;openItem(arr[+el.dataset.i])});
      root.querySelectorAll('[data-f]').forEach(b=>b.onclick=e=>{e.stopPropagation();toggleFav(arr[+b.dataset.f]);b.textContent=favs[favKey(arr[+b.dataset.f])]?'★':'☆'})});
  },300)};
}
let hls=null;
async function viewPlay(){
  const it=route.item,ep=route.ep;let url=streamUrl(it,ep);
  if(it.stk){spinner(it.name,{back:true});try{url=await stkLink(acc(),it)}catch(e){return shell(it.name,errBox(e),{back:true})}}
  shell(ep?ep.title:it.name,`<div class="player"><video id="v" controls playsinline autoplay></video></div><div id="pe"></div>
    <div class="card"><div class="ep"><b style="flex:1">${esc(ep?ep.title:it.name)}</b><button class="fav" id="fv">${favs[favKey(it)]?'★':'☆'}</button></div>
    ${it.year||it.rating?`<div class="dimtxt">${esc(it.year)} ${it.rating?'· ★ '+esc(it.rating):''}</div>`:''}<div id="epg" class="dimtxt"></div></div>`,{back:true});
  $('#fv').onclick=()=>{toggleFav(it);$('#fv').textContent=favs[favKey(it)]?'★':'☆'};
  const v=$('#v');if(hls){hls.destroy();hls=null}
  url=upg(url);
  const fail=()=>{$('#pe').innerHTML=`<div class="err">${t(location.protocol==='https:'&&/^http:/i.test(url)?'errmixed':'errplay')}</div>`};
  if(location.protocol==='https:'&&/^http:/i.test(url)){fail();return}
  v.onerror=fail;
  const isHls=/\.m3u8(\?|$|%3F|&)/i.test(url)||it.kind==='live';
  if(isHls&&!v.canPlayType('application/vnd.apple.mpegurl')&&window.Hls&&Hls.isSupported()){hls=new Hls();hls.loadSource(url);hls.attachMedia(v);hls.on(Hls.Events.ERROR,(e,d)=>{if(d.fatal)fail()})}
  else v.src=url;
  v.play&&v.play().catch(()=>{});
  if(it.kind==='live'&&acc().type==='xtream')getJSON(xApi(acc(),'get_short_epg','&stream_id='+it.id+'&limit=2')).then(j=>{const L=(j.epg_listings||[]).map(e=>{let tt=e.title;try{tt=decodeURIComponent(escape(atob(e.title)))}catch(x){}return tt});
    if(L.length)$('#epg').innerHTML=`<b>${t('now')}:</b> ${esc(L[0])}${L[1]?`<br><b>${t('next')}:</b> ${esc(L[1])}`:''}`}).catch(()=>{});
}
async function viewSeries(){
  const it=route.item;spinner(it.name,{back:true});let info;
  if(it.stk==='series'){ // Stalker: seasons come with their episode numbers
    try{const a=acc();if(!a.token)await stkLogin(a);const r=await stkCall(a,'type=series&action=get_ordered_list&movie_id='+encodeURIComponent(it.sid)+'&season_id=0&episode_id=0&p=1');
      const eps={};((r&&r.data)||[]).forEach((se,i)=>{const sn=String(se.season_number||se.id||i+1).replace(/\D.*$/,'')||String(i+1);
        eps[sn]=(se.series||[]).map(n=>({episode_num:n,title:(se.name||'')+' · '+t('episode')+' '+n,stkItem:{...it,kind:'series',cmd:se.cmd,stk:'series',epnum:n,id:it.id+'_'+sn+'_'+n}}))});
      info={episodes:eps,info:{plot:''}}}catch(e){return shell(it.name,errBox(e),{back:true})}
  }else
  try{info=await getJSON(xApi(acc(),'get_series_info','&series_id='+it.id))}catch(e){return shell(it.name,errBox(e),{back:true})}
  const eps=info.episodes||{};const seasons=Object.keys(eps).sort((a,b)=>a-b);let cur=route.season||seasons[0];
  const plot=(info.info&&info.info.plot)||'';
  const draw=()=>{shell(it.name,`${it.logo?`<div class="poster" style="max-width:160px;margin:0 auto 12px"><div class="img" style="background-image:url('${esc(it.logo)}')"></div></div>`:''}
    ${plot?`<p class="dimtxt">${esc(plot)}</p>`:''}<div class="seg" style="overflow:auto">${seasons.map(s=>`<button data-s="${s}" class="${s==cur?'on':''}">${t('season')} ${esc(s)}</button>`).join('')}</div><div style="height:12px"></div>
    <div class="list">${(eps[cur]||[]).map((e,i)=>`<div class="row" data-e="${i}"><div class="letter">${esc(e.episode_num)}</div><div class="t">${esc(e.title)}</div><div class="n">▶</div></div>`).join('')}</div>`,{back:true});
    document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{cur=b.dataset.s;route.season=cur;draw()});
    document.querySelectorAll('[data-e]').forEach(r=>r.onclick=()=>{const e=eps[cur][+r.dataset.e];if(e.stkItem)go({tab:route.tab,view:'play',item:{...e.stkItem,name:it.name+' '+t('season')+' '+cur+' · '+e.episode_num}});else go({tab:route.tab,view:'play',item:it,ep:e})});};
  draw();
}
function viewAdd(first){
  let type='xtream';
  const body=()=>`${first?`<div class="hero"><img src="icons/icon-512.png" alt=""><h2>Globale Player</h2><div class="dimtxt">${t('welcome')}</div></div>`+installBanner():''}
   <div class="card"><h3>${t('add')}</h3><div class="seg"><button data-ty="xtream" class="${type==='xtream'?'on':''}">${t('xtream')}</button><button data-ty="m3u" class="${type==='m3u'?'on':''}">${t('m3u')}</button><button data-ty="stalker" class="${type==='stalker'?'on':''}">${t('stalker')}</button></div>
   <label class="f">${t('name')}</label><input class="in" id="nm" autocomplete="off">
   ${type==='xtream'?`<label class="f">${t('server')}</label><input class="in" id="sv" placeholder="https://example.com:8080" inputmode="url" autocapitalize="off" autocorrect="off">
   <label class="f">${t('user')}</label><input class="in" id="us" autocapitalize="off" autocorrect="off"><label class="f">${t('pass')}</label><input class="in" id="pw" type="password">`
   :type==='stalker'?`<label class="f">${t('portal')}</label><input class="in" id="po" placeholder="https://portal.example.com/c/" inputmode="url" autocapitalize="off" autocorrect="off">
   <label class="f">${t('mac')}</label><input class="in" id="ma" placeholder="00:1A:79:XX:XX:XX" autocapitalize="characters" autocorrect="off"><p class="note">${t('stalkernote')}</p>`
   :`<label class="f">${t('m3uurl')}</label><input class="in" id="mu" placeholder="https://…/playlist.m3u" inputmode="url" autocapitalize="off" autocorrect="off">`}
   <div id="ae"></div><button class="btn" id="sb">${t('save')}</button></div><p class="note">${t('disclaimer')}</p>`;
  const draw=()=>{shell(first?'Globale Player':t('add'),body(),{back:!first,noSettings:!first?false:false});
    document.querySelectorAll('[data-ty]').forEach(b=>b.onclick=()=>{type=b.dataset.ty;draw()});
    const ib=$('#inst');if(ib)ib.onclick=()=>{LS.set('hideInstall',true);ib.remove()};
    $('#sb').onclick=async()=>{const a={id:'a'+Date.now(),type,name:$('#nm').value.trim()};
      $('#ae').innerHTML='<div class="spin"></div>';
      try{if(type==='xtream'){a.base=normBase($('#sv').value);a.user=$('#us').value.trim();a.pass=$('#pw').value;
          const j=await getJSON(xApi(a,''));if(!j||!j.user_info||j.user_info.auth===0)throw new NetErr('errlogin');a.name=a.name||(j.server_info&&j.server_info.url)||a.user;}
        else if(type==='stalker'){a.portal=$('#po').value.trim();a.mac=$('#ma').value.trim().toUpperCase();if(!/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(a.mac))throw new NetErr('errlogin');
          await stkLogin(a);a.name=a.name||('MAC '+a.mac.slice(-5));}
        else{a.url=$('#mu').value.trim();if(!/^https?:/i.test(a.url))a.url='http://'+a.url;await getText(a.url).then(()=>{});a.name=a.name||'M3U';}
        accounts.push(a);activeId=a.id;LS.set('accounts',accounts);LS.set('active',activeId);stack=[];go({tab:'home'},false);
      }catch(e){$('#ae').innerHTML=errBox(e)}};};
  draw();
}
function viewSettings(){
  const th=LS.get('theme','ocean'),mode=LS.get('mode','system'),st=LS.get('style','modern');
  shell(t('settings'),`<div class="card"><h3>${t('accounts')}</h3><div class="list">${accounts.map(a=>`<div class="row"><div class="letter">${a.type==='xtream'?'X':a.type==='stalker'?'S':'M'}</div><div class="t">${esc(a.name)}${subText(a)?`<div class="dimtxt" style="font-size:12px">${subText(a)}</div>`:''}</div>
     ${a.id===(acc()&&acc().id)?`<span class="n">${t('active')}</span>`:`<button class="btn ghost" style="width:auto;margin:0;padding:8px 12px" data-use="${a.id}">${t('use')}</button>`}
     <button class="btn ghost" style="width:auto;margin:0;padding:8px 12px" data-rm="${a.id}">${t('remove')}</button></div>`).join('')}</div>
     <button class="btn ghost" id="addn">＋ ${t('addnew')}</button></div>
   <div class="card"><h3>${t('mode')}</h3><div class="seg">${['system','light','dark'].map(m=>`<button data-mode="${m}" class="${m===mode?'on':''}">${t(m)}</button>`).join('')}</div>
     <label class="f">${t('style')}</label><div class="seg">${[['classic','classic'],['modern','modern'],['3d','d3']].map(([k,l])=>`<button data-style="${k}" class="${k===st?'on':''}">${t(l)}</button>`).join('')}</div></div>
   <div class="card"><h3>${t('theme')}</h3><div class="swatches">${Object.entries(THEMES).map(([k,[n,c]])=>`<div class="sw ${k===th?'on':''}" data-th="${k}"><div class="dot" style="background:${c}"></div>${n}</div>`).join('')}</div></div>
   <div class="card"><h3>${t('language')}</h3><div class="swatches">${LANGS.map(([k,f,n])=>`<div class="sw ${k===lang?'on':''}" data-lang="${k}"><div style="font-size:26px;line-height:1;margin-bottom:6px">${f}</div>${n}</div>`).join('')}</div></div>
   <div class="card"><h3>🔒 ${t('pin')}</h3><button class="btn ghost" id="pin">${t('setpin')}${LS.get('pin','')?' ✓':''}</button></div>
   <div class="card"><h3>${t('about')}</h3><div class="dimtxt">Globale Player Web · ${t('testver')} 0.4</div><p class="note">${t('disclaimer')}</p></div>`,{back:accounts.length>0,noSettings:true});
  document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{LS.set('mode',b.dataset.mode);render()});
  document.querySelectorAll('[data-style]').forEach(b=>b.onclick=()=>{LS.set('style',b.dataset.style);render()});
  document.querySelectorAll('[data-th]').forEach(b=>b.onclick=()=>{LS.set('theme',b.dataset.th);render()});
  document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{lang=b.dataset.lang;LS.set('lang',lang);render()});
  document.querySelectorAll('[data-use]').forEach(b=>b.onclick=()=>{activeId=b.dataset.use;LS.set('active',activeId);render()});
  document.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{accounts=accounts.filter(a=>a.id!==b.dataset.rm);delete DATA[b.dataset.rm];if(activeId===b.dataset.rm)activeId=accounts[0]&&accounts[0].id;LS.set('accounts',accounts);LS.set('active',activeId);render()});
  $('#addn').onclick=()=>go({tab:route.tab,view:'add'});
  $('#pin').onclick=()=>{const old=LS.get('pin','');if(old&&prompt(t('pinask'))!==old)return;const n=prompt(t('pinnew'))||'';if(n&&!/^\d{4}$/.test(n))return;LS.set('pin',n);unlocked=false;render()};
}

if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
render();
if(accounts.some(a=>a.type==='stalker'))fetch(SP+'/ping').catch(()=>{}); // wake the relay early
})();
