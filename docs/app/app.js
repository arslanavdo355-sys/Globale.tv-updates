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
for(const [k,v] of Object.entries(window.GP_LANGS2||{}))T[k]=Object.assign(T[k]||{},v);
const LANGS=[['en','🇬🇧','English'],['tr','🇹🇷','Türkçe'],['de','🇩🇪','Deutsch'],['fr','🇫🇷','Français'],['es','🇪🇸','Español'],['it','🇮🇹','Italiano'],['nl','🇳🇱','Nederlands'],['ru','🇷🇺','Русский'],['ar','🇸🇦','العربية']];
let lang=LS.get('lang',(()=>{const n=(navigator.language||'en').slice(0,2).toLowerCase();return T[n]?n:'en'})());
const t=k=>(T[lang]&&T[lang][k])||T.en[k]||k;

/* ---------- theme ---------- */
/* palettes copied from the Android app (Theme.kt): bg, surface, surface2, primary, onPrimary, sub, gradient */
const THEMES={blue:['theme_blue','#050E1A','#0D1B2E','#142844','#2BB8FF','#00182B','#8FA6C0','#63D8FF','#1E8FFF'],
 amber:['theme_amber','#131217','#1D1B22','#26242C','#FFB27A','#1B1110','#B9B3C0','#FFC8A0','#FFB27A'],
 violet:['theme_violet','#0E0A18','#1A1330','#271D47','#A78BFA','#140A2B','#A79FC0','#C4B5FD','#8B5CF6'],
 emerald:['theme_emerald','#05130E','#0B2018','#123226','#34D399','#002115','#8FB8A8','#6EE7B7','#10B981'],
 crimson:['theme_crimson','#14080B','#241015','#371A22','#FB7185','#2A0509','#C09AA2','#FDA4AF','#F43F5E'],
 graphite:['theme_graphite','#0B0B0D','#17171B','#222228','#E5E7EB','#111113','#9CA3AF','#F3F4F6','#9CA3AF']};
const dim=(h,f)=>'#'+[1,3,5].map(i=>Math.round(parseInt(h.substr(i,2),16)*f).toString(16).padStart(2,'0')).join('');
function curTheme(){let th=LS.get('theme','blue');if(th==='ocean')th='blue';return THEMES[th]?th:'blue'}
function applyTheme(){
  const th=curTheme(),mode=LS.get('mode','dark'),st=LS.get('style','3d');const P=THEMES[th];
  const r=document.documentElement;
  const light=mode==='light'||(mode==='system'&&!matchMedia('(prefers-color-scheme: dark)').matches);
  const v=light?{bg:'#F2F4F8',card:'#FFFFFF',s2:'#E6EAF2',acc:dim(P[8],.82),on:'#FFFFFF',fg:'#0E1420',dim:'#5B6678',g1:dim(P[7],.88),g2:dim(P[8],.88),edge:'0,0,0'}
    :{bg:P[1],card:P[2],s2:P[3],acc:P[4],on:P[5],fg:'#FFFFFF',dim:P[6],g1:P[7],g2:P[8],edge:'255,255,255'};
  for(const k in v)r.style.setProperty('--'+k,v[k]);
  r.classList.toggle('light',light);r.classList.toggle('dark',!light);
  document.body&&(document.body.style.zoom={s:'0.85',m:'1',l:'1.2',xl:'1.4'}[LS.get('ui','m')]||'1');r.classList.remove('s-classic','s-modern','s-3d');r.classList.add('s-'+st);
  document.querySelector('meta[name=theme-color]').content=v.bg;r.lang=lang;r.dir=lang==='ar'?'rtl':'ltr';
}
/* Android strings (langs3.js), same words as the app */
const A=(k,n)=>{const s=(window.GP_A&&((GP_A[lang]&&GP_A[lang][k])||GP_A.en[k]))||k;return n==null?s:s.replace('%d',n)};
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
async function getText(url){if(/^local:/.test(url)){const c=await caches.open('gp-lists');const r=await c.match('/m3ufile/'+encodeURIComponent(url.slice(6)));if(!r)throw new NetErr('errnet');return r.text()}const o=url;url=upg(url);let r;try{r=await fetch(url)}catch(e){throw new NetErr(o!==url?'errmixed':'errnet')}if(!r.ok)throw new NetErr('errnet');return r.text()}
const normBase=s=>{s=s.trim().replace(/\/+$/,'');if(!/^https?:\/\//i.test(s))s='http://'+s;return s.replace(/\/(player_api\.php|get\.php).*$/i,'')};

function xApi(a,action,extra){return `${a.base}/player_api.php?username=${encodeURIComponent(a.user)}&password=${encodeURIComponent(a.pass)}${action?'&action='+action:''}${extra||''}`}
/* Stalker (MAC portal): best effort, many portals block browsers */
function stkBase(u){u=normBase(u).replace(/\/c\/?$/,'').replace(/\/(portal\.php|server\/load\.php|stalker_portal.*)$/,'');return u}
const SP=(window.GP_SP||'https://globale-stats.onrender.com')+'/sp';
async function stkCall(a,q){const target=a.ep+'?'+q+'&JsHttpRequest=1-xml&mac='+encodeURIComponent(a.mac);
  const url=SP+'/call?u='+encodeURIComponent(target)+'&mac='+encodeURIComponent(a.mac)+(a.token?'&t='+encodeURIComponent(a.token):'')+(a.model?'&model='+encodeURIComponent(a.model):'');let r;
  try{r=await fetch(url)}catch(e){throw new NetErr('errnet')}
  if(r.status===502)throw new NetErr('errportal');if(!r.ok)throw new NetErr('errnet');let j;try{j=await r.json()}catch(e){throw new NetErr('errportal')}return j&&j.js}
async function stkLogin(a){const b=stkBase(a.portal);let last;fetch(SP+'/ping').catch(()=>{});
  const eps=[b+'/portal.php',b+'/stalker_portal/server/load.php',b+'/server/load.php'];if(a.ep&&eps.includes(a.ep)){eps.splice(eps.indexOf(a.ep),1);eps.unshift(a.ep)}
  for(const ep of eps){
    try{a.ep=ep;a.token='';const h=await stkCall(a,'type=stb&action=handshake&token=&prehash=0');if(h&&h.token){a.token=h.token;
      const p=await stkCall(a,'type=stb&action=get_profile&hd=1&ver=ImageDescription%3A%200.2.18-r23-250%3B&num_banks=2&stb_type='+encodeURIComponent(a.model||'MAG250')+'&sn='+encodeURIComponent(a.sn||'')+'&device_id='+encodeURIComponent(a.devid||'')+'&device_id2='+encodeURIComponent(a.devid||'')+'&image_version=218&video_out=hdmi&auth_second_step=1&hw_version=1.7-BD-00&not_valid_token=0');
      if(p&&p.blocked==='1')throw new NetErr('errlogin');a.pexp=p&&p.expire_billing_date;saveEp(a);return a}}catch(e){last=e}}
  throw (last&&last.code==='errportal'?last:new NetErr('errlogin'))}
const STY={live:'itv',movie:'vod',series:'series'};
const STB=['MAG200','MAG250','MAG254','MAG256','MAG322','MAG324','MAG349','MAG351','MAG352','MAG420','MAG424','MAG425','MAG520','MAG522','MAG524','AuraHD','WR320'];const VER='0.7.1';
function setExp(a,v){const x=accounts.find(y=>y.id===a.id);if(!x)return;x.exp=v;a.exp=v;LS.set('accounts',accounts.map(y=>({...y,token:''})))}
function subText(a){const e=a&&a.exp;if(e==null||e==='')return '';if(e==='unl')return t('subs')+': '+t('unlimited');
  const d=new Date(typeof e==='number'?e:String(e).replace(' ','T'));if(isNaN(d))return t('subs')+': '+esc(String(e));
  const left=Math.ceil((d-Date.now())/864e5);return t('subs')+': '+(lang==='tr'?d.toLocaleDateString()+' '+t('until'):t('until')+' '+d.toLocaleDateString())+(left>=0?' · '+left+' '+t('daysleft'):' · '+t('expired'))}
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
  const l=[];if(location.protocol!=='https:'||/^https:/i.test(direct))l.push(direct.replace(/([?&]extension=)ts\b/i,'$1m3u8'),direct);
  if(j&&j.gp_proxy)l.push(j.gp_proxy);if(j&&j.gp_proxy_ts)l.push(j.gp_proxy_ts);if(!l.length)l.push(direct);
  return {urls:[...new Set(l)],external:direct}}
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
      const name=l.slice(l.lastIndexOf(',')+1).trim();const tid=(l.match(/tvg-id="([^"]*)"/)||[])[1]||'';cur={name,logo,group:g,tid};}
    else if(cur&&l.trim()&&!l.startsWith('#')){const u=l.trim();
      const kind=/\/movie\//i.test(u)?'movie':/\/series\//i.test(u)?'series':(/\.(mp4|mkv|avi|mov)(\?|$)/i.test(u)?'movie':'live');
      (out[kind][cur.group]=out[kind][cur.group]||[]).push({kind:kind==='series'?'movie':kind,id:'m'+(n++),name:cur.name,logo:cur.logo,url:u,cat:cur.group,tid:cur.tid});cur=null;}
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
let route={tab:'accounts'},stack=[];
function go(r,push=true){
  if(push){stack.push(route);history.pushState({gp:stack.length},'')}
  else if(r.tab!=='home'&&r.tab!=='accounts'&&!r.view){stack=[{tab:'accounts'},{tab:'home'}];history.pushState({gp:1},'');history.pushState({gp:2},'')} // tab: back goes Home, then the playlist list
  route=r;render();window.scrollTo(0,0)}
// iPhone swipe-back, Android back and the ← button all land here: one step up (player → channel list → folders → home)
function back(){if(stack.length)history.back();else{route={tab:'accounts'};render()}}
window.addEventListener('popstate',()=>{const prev=stack.pop();route=prev||{tab:'accounts'};render();});
const TABS=[['live','live'],['movie','movie'],['series','series'],['fav','star'],['search','search']];
const tabName={live:'live',movie:'movies',series:'series',fav:'favorites',search:'search'};
const tabA={live:'tab_live',movie:'tab_movies',series:'tab_series',fav:'tab_favorites',search:'tab_search'};
/* opts: back, count (badge text), tabs (bottom navigation), home (logo header of the start screen), actions (extra header html) */
function shell(title,body,opts={}){
  const badge=opts.count!=null&&opts.count!==''?`<span class="badge">${esc(opts.count)}</span>`:'';
  const head=opts.home?`<div class="top home-top"><img class="logo" src="icons/icon-192.png" alt=""><h1>${esc(title)}</h1><button class="iconbtn g" id="addb" aria-label="${A('cd_add')}">${ic('add')}</button><button class="iconbtn g" id="st" aria-label="${A('tab_settings')}">${ic('settings')}</button></div>`
    :`<div class="top">${opts.back!==false?`<button class="iconbtn" id="bk" aria-label="${A('cd_back')}">${ic('back','bk')}</button>`:''}<h1>${esc(title)}</h1>${badge}<span class="sp"></span>${opts.actions||''}</div>`;
  const ty=(acc()&&acc().types)||{};
  const header=opts.iphoneMedia?`<div class="iphone-player-head${opts.pinVideo?' live':''}">${head}${opts.iphoneMedia}</div>`:head;
  $('#app').innerHTML=header+`<main>${body}</main>`+(opts.tabs&&accounts.length?`<nav class="tabs">${TABS.filter(([k])=>!(k in ty)||ty[k]).map(([k,i])=>`<button data-tab="${k}" class="${route.tab===k?'on':''}"><span class="i">${ic(i)}</span>${A(tabA[k])}</button>`).join('')}</nav>`:'');
  const bk=$('#bk');if(bk)bk.onclick=back;const st=$('#st');if(st)st.onclick=()=>go({tab:route.tab,view:'settings'});
  const ab=$('#addb');if(ab)ab.onclick=()=>go({tab:'accounts',view:'add'});
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{if(route.tab===b.dataset.tab&&!route.view)return;stack=[];go({tab:b.dataset.tab},false)});
}
function spinner(title,opts){shell(title,'<div class="skel">'+'<div></div>'.repeat(9)+'</div><p class="dimtxt" id="slow" style="text-align:center"></p>',opts);clearTimeout(spinner.t);spinner.t=setTimeout(()=>{const e=$('#slow');if(e)e.textContent=t('waking')},3500)}
function errBox(e){return `<div class="err">${esc(t(e&&e.code?e.code:'errnet'))}</div>`}

function render(){
  applyTheme();
  {const ov=$('#v');if(ov){if(route.view!=='play'||true){stopPlayer();try{ov.pause();ov.removeAttribute('src');ov.load()}catch(e){}}}}
  if(!accounts.length&&route.view!=='settings')return viewAdd(true);
  const v=route.view;
  if(v==='settings')return viewSettings();
  if(v==='add')return viewAdd(false);
  if(v==='cat')return viewCat();
  if(v==='play')return viewPlay();
  if(v==='seriesinfo')return viewSeries();
  if(v==='recent')return viewRecent();
  if(v==='files')return viewFiles();
  if(v==='abo')return viewAbo();
  if(v==='manage')return viewManage();
  if(v==='account')return viewAccount();
  if(v==='manageacc')return viewManageAcc();
  if(route.tab==='accounts')return viewAccounts();
  if(route.tab==='home')return viewHome();
  if(route.tab==='fav')return viewFav();
  if(route.tab==='search')return viewSearch();
  return viewCats(route.tab);
}

/* ---------- views ---------- */
let instEv=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e;if(route.tab==='accounts'&&!route.view)render()});
window.addEventListener('appinstalled',()=>{instEv=null});
function installBanner(){const standalone=navigator.standalone||matchMedia('(display-mode: standalone)').matches;if(standalone)return '';
  if(instEv)return `<div class="install" id="instapp">${ic('download')}<div><b>${t('installapp')}</b>${t('installapptxt')}</div></div>`;
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&'ontouchend' in document);if(!ios||LS.get('hideInstall',false))return '';
  return `<div class="install" id="inst">${ic('share')}<div><b>${t('install')}</b>${t('installtxt')}</div></div>`}
const kindIcon=k=>k==='live'?'live':k==='series'?'series':'movie';
/* account menu: same tiles, colors and order as the Android AccountMenu */
function viewHome(){
  const a=acc(),ty=(a&&a.types)||{live:1,movie:1,series:1};
  const tiles=[['live','live','tab_live','#EF4444'],['movie','movie','tab_movies','#F97316'],['series','series','tab_series','#8B5CF6'],['abo','abo','m_abo','#EAB308'],['files','files','m_files','#3B82F6'],['fav','star','tab_favorites','#F59E0B'],['recent','history','m_recent','#6366F1']].filter(([k])=>!(k in ty)||ty[k]);
  const C=LS.get('recent',[]).filter(r=>r.acc===a.id).slice(0,12);
  shell(a.name||'Globale Player',installBanner()+(C.length?`<div class="sec">${A('cont_title')}</div><div class="hrow">${C.map((r,i)=>`<div class="hcard" data-c="${i}"><div class="img${r.kind==='live'?' lv':''}" ${r.logo?`style="background-image:url('${esc(r.logo).replace(/'/g,'%27')}')"`:''}>${r.logo?'':ic(kindIcon(r.kind))}${ic('playc','pc')}</div>${progBar(r)}<div class="t">${esc(r.name)}</div></div>`).join('')}</div>`:'')+
   `<div class="home">${tiles.map(([k,i,l,c])=>`<div class="tile" tabindex="0" data-go="${k}"><div class="cbadge" style="--c:${c}">${ic(i)}</div>${A(l)}</div>`).join('')}</div>`);
  document.querySelectorAll('[data-go]').forEach(d=>d.onclick=()=>{const k=d.dataset.go;if(['recent','abo','files'].includes(k))go({tab:'home',view:k});else go({tab:k},false)});
  document.querySelectorAll('[data-c]').forEach(d=>d.onclick=()=>openRecent(C[+d.dataset.c]));
  const ib=$('#inst');if(ib)ib.onclick=()=>{LS.set('hideInstall',true);ib.remove()};
  viewHome.done=viewHome.done||{};if(!viewHome.done[a.id]){viewHome.done[a.id]=1;refreshSub(a)}
}
async function viewCats(kind){
  const title=A(tabA[kind]),an=acc().name;spinner(title,{tabs:true,count:an});
  let d;try{d=await loadKind(kind)}catch(e){return shell(title,errBox(e),{tabs:true,count:an})}
  if(route.tab!==kind||route.view)return;
  const counts={};d.items.forEach(i=>counts[i.cat]=(counts[i.cat]||0)+1);
  const H=hiddenSet(acc(),kind);
  const cats=(d.lazy?d.cats.slice():[{id:'*',name:A(kind==='live'?'all_channels':'all_titles')}].concat(d.cats.filter(c=>counts[c.id]))).filter(c=>!H.has(c.id));counts['*']=d.items.filter(i=>!H.has(i.cat)).length;
  if(d.lazy)cats.forEach(c=>counts[c.id]=d.byCat&&d.byCat[c.id]?d.byCat[c.id].length:'');
  const nTxt=n=>n===''||n==null?'':A(kind==='live'?'n_channels':'n_titles',n);
  const draw=q=>cats.filter(c=>!q||c.name.toLowerCase().includes(q)).map(c=>`<div class="row" tabindex="0" data-cat="${esc(c.id)}">${c.id==='*'?`<div class="itile" style="width:34px;height:34px;border-radius:10px">${ic('allch')}</div>`:`<div class="letter">${esc(((c.name||'?').trim()[0]||'?').toUpperCase())}</div>`}<div class="t">${esc(c.name)}</div>${isAdult(c.name)&&LS.get('pin','')?`<span class="n">${ic('lock')}</span>`:''}<div class="n">${nTxt(counts[c.id])}${ic('chev')}</div></div>`).join('');
  const nc=d.lazy?cats.length:cats.length-1;
  shell(title,`<div class="search">${ic('search')}<input id="q" placeholder="${A('search_category')}"></div><div class="dimtxt">${A('n_categories',nc)}</div><div class="list" id="L">${draw('')}</div>`,{tabs:true,count:an});
  const bind=()=>document.querySelectorAll('[data-cat]').forEach(r=>r.onclick=()=>{const c=cats.find(x=>x.id===r.dataset.cat);if(needPin(c.name))return;go({tab:kind,view:'cat',cat:c.id,catName:c.name})});
  bind();$('#q').oninput=e=>{$('#L').innerHTML=draw(e.target.value.toLowerCase().trim());bind()};
}
const posterImg=it=>`<div class="img" ${it.logo?`style="background-image:url('${esc(it.logo).replace(/'/g,'%27')}')"`:''}>${it.logo?'':ic(kindIcon(it.kind))}</div>`;
function itemsHTML(items,kind){
  if(!items.length)return `<div class="empty">${ic(kindIcon(kind))}${A('no_items')}</div>`;
  if(kind==='live')return `<div class="list">${items.slice(0,800).map((it,i)=>`<div class="row" tabindex="0" data-i="${i}">${it.logo?`<img class="logo" loading="lazy" src="${esc(it.logo)}" onerror="this.outerHTML='<div class=lg>${ic('live').replace(/"/g,"&quot;")}</div>'">`:`<div class="lg">${ic('live')}</div>`}<div class="t"><b>${esc(it.name)}</b></div><button class="fav ${favs[favKey(it)]?'on':''}" data-f="${i}" aria-label="${A('cd_favorite')}">${ic(favs[favKey(it)]?'star':'staro')}</button></div>`).join('')}</div>`;
  return `<div class="grid">${items.slice(0,800).map((it,i)=>`<div class="poster" tabindex="0" data-i="${i}">${posterImg(it)}<div class="t">${esc(it.name)}</div></div>`).join('')}</div>`;
}
function bindItems(items){
  document.querySelectorAll('[data-i]').forEach(el=>el.onclick=e=>{if(e.target.closest('[data-f]'))return;const it=items[+el.dataset.i];openItem(it)});
  document.querySelectorAll('[data-f]').forEach(b=>b.onclick=e=>{e.stopPropagation();const it=items[+b.dataset.f];toggleFav(it);favBtn(b,it)});
}
function openItem(it){if(it.kind==='series'&&!it.url)go({tab:route.tab,view:'seriesinfo',item:it});else go({tab:route.tab,view:'play',item:it,liveCat:route.tab==='live'&&route.view==='cat'?route.cat:undefined})}
function favBtn(b,it){const on=!!favs[favKey(it)];b.classList.toggle('on',on);b.innerHTML=ic(on?'star':'staro')}
function toggleFav(it){const k=favKey(it);if(favs[k])delete favs[k];else favs[k]=it;LS.set('favs',favs)}
async function viewCat(){
  const kind=route.tab,r0=route;spinner(route.catName,{tabs:true});let d;try{d=await loadKind(kind)}catch(e){return shell(route.catName,errBox(e),{tabs:true})}
  let items;
  if(d.lazy){const a=acc();d.byCat=d.byCat||{};
    if(!d.byCat[route.cat]){let shown=false;
      try{d.byCat[route.cat]=await stkCat(a,kind,route.cat,f=>{if(route===r0&&f.length){shown=true;drawCat(f,kind)}})}catch(e){if(route===r0)shell(route.catName,errBox(e),{tabs:true});return}}
    if(route!==r0)return;items=d.byCat[route.cat];
  }else{const H=hiddenSet(acc(),kind);items=route.cat==='*'?d.items.filter(i=>!H.has(i.cat)):d.items.filter(i=>i.cat===route.cat)}
  drawCat(items,kind);
}
function drawCat(items,kind){
  shell(route.catName,`<div class="search">${ic('search')}<input id="q" placeholder="${A(kind==='live'?'search_channels':'search_titles')}"></div><div class="dimtxt">${A('results_count',items.length)}</div><div id="L">${itemsHTML(items,kind)}</div>`,{tabs:true,count:items.length});
  bindItems(items);$('#q').oninput=e=>{const q=e.target.value.toLowerCase();const f=items.filter(i=>i.name.toLowerCase().includes(q));$('#L').innerHTML=itemsHTML(f,kind);$('.dimtxt').textContent=A('results_count',f.length);bindItems(f)};
}
function viewFav(){
  const items=Object.values(favs);const live=items.filter(i=>i.kind==='live'),vod=items.filter(i=>i.kind!=='live');
  shell(A('tab_favorites'),items.length?`${live.length?itemsHTML(live,'live'):''}<div style="height:14px"></div>${vod.length?itemsHTML(vod,'movie'):''}`:`<div class="empty">${ic('star')}${t('nofav')}</div>`,{tabs:true});
  // bind both lists
  const lists=document.querySelectorAll('main > .list, main > .grid');
  [live,vod].filter(a=>a.length).forEach((arr,idx)=>{const root=lists[idx];if(!root)return;
    root.querySelectorAll('[data-i]').forEach(el=>el.onclick=e=>{if(e.target.closest('[data-f]'))return;openItem(arr[+el.dataset.i])});
    root.querySelectorAll('[data-f]').forEach(b=>b.onclick=e=>{e.stopPropagation();toggleFav(arr[+b.dataset.f]);render()});});
}
async function viewSearch(){
  shell(A('tab_search'),`<div class="search">${ic('search')}<input id="q" placeholder="${A('search_all')}" autofocus></div><div id="L"><p class="note">${A('search_hint2')}</p></div>`,{tabs:true});
  const q=$('#q');let timer;
  q.oninput=()=>{clearTimeout(timer);timer=setTimeout(async()=>{const s=q.value.toLowerCase().trim();if(s.length<2){$('#L').innerHTML=`<p class="note">${A('search_hint2')}</p>`;return}
    $('#L').innerHTML='<div class="skel">'+'<div></div>'.repeat(6)+'</div>';let all=[];
    for(const k of ['live','movie','series']){try{const d=await loadKind(k);
      if(d.lazy){const a=acc(),ty=STY[k];const r=await stkCall(a,'type='+ty+'&action=get_ordered_list&'+(k==='live'?'genre=*':'category=*')+'&search='+encodeURIComponent(s)+'&p=1');
        const found=((r&&r.data)||[]).map(x=>stkItem(k,x));const loaded=Object.values(d.byCat||{}).flat().filter(i=>i.name&&i.name.toLowerCase().includes(s));
        const seen=new Set();all=all.concat(found.concat(loaded).filter(i=>!seen.has(i.id)&&seen.add(i.id)).slice(0,60))}
      else all=all.concat(d.items.filter(i=>i.name&&i.name.toLowerCase().includes(s)).slice(0,60))}catch(e){}}
    const live=all.filter(i=>i.kind==='live'),vod=all.filter(i=>i.kind!=='live');
    $('#L').innerHTML=(live.length?`<div class="dimtxt">${t('live')}</div><div id="A">${itemsHTML(live,'live')}</div>`:'')+(vod.length?`<div class="dimtxt">${t('movies')} / ${t('series')}</div><div id="B">${itemsHTML(vod,'movie')}</div>`:'')||`<p class="dimtxt">${t('empty')}</p>`;
    [['#A',live],['#B',vod]].forEach(([sel,arr])=>{const root=$(sel);if(!root)return;root.querySelectorAll('[data-i]').forEach(el=>el.onclick=e=>{if(e.target.closest('[data-f]'))return;openItem(arr[+el.dataset.i])});
      root.querySelectorAll('[data-f]').forEach(b=>b.onclick=e=>{e.stopPropagation();toggleFav(arr[+b.dataset.f]);favBtn(b,arr[+b.dataset.f])})});
  },300)};
}
document.addEventListener('visibilitychange',()=>{const v=$('#v');if(document.hidden&&v&&!v.paused&&!LS.get('bgplay',true)&&!document.pictureInPictureElement)v.pause()});
let hls=null,mts=null,sleepT=null,sleepEnd=0,posT=null,liveWatch=null,stopLiveFrames=null;
const pct=(n,m)=>m?n/m:0;
function loadScript(src){return new Promise((ok,no)=>{const old=document.querySelector('script[data-src="'+src+'"]');if(old){if(old.dataset.ok)return ok();old.addEventListener('load',ok);return}
  const s=document.createElement('script');s.src=src;s.dataset.src=src;s.onload=()=>{s.dataset.ok=1;ok()};s.onerror=no;document.head.appendChild(s)})}
function stopPlayer(){clearInterval(posT);clearInterval(liveWatch);liveWatch=null;if(stopLiveFrames){stopLiveFrames();stopLiveFrames=null}if(hls){hls.destroy();hls=null}if(mts){try{mts.destroy()}catch(e){}mts=null}}
/* watch history + resume positions (like the Android app) */
const posKey=it=>((it&&it.acc)||(acc()&&acc().id)||'')+'|'+favKey(it); // per playlist, so equal ids in two playlists don't mix
function savePos(it,v){if(!LS.get('history',true)||!v||!it||it.kind==='live'||!v.duration||!isFinite(v.duration))return;
  const P=LS.get('pos',{});P[posKey(it)]={t:Math.floor(v.currentTime),d:Math.floor(v.duration),at:Date.now()};
  const keys=Object.keys(P);if(keys.length>200){keys.sort((a,b)=>P[a].at-P[b].at).slice(0,keys.length-200).forEach(k=>delete P[k])}LS.set('pos',P)}
function addRecent(it){if(!LS.get('history',true)||it.local)return;const R=LS.get('recent',[]).filter(x=>!(favKey(x)===favKey(it)&&x.acc===acc().id));R.unshift({...it,acc:acc().id,at:Date.now()});LS.set('recent',R.slice(0,60))}
/* bottom sheet; option: {label, sub, icon, danger, on, fn} (like the Android AccountDialog ActionRow) */
function sheet(title,opts,sub){const d=document.createElement('div');d.className='sheet-bg';
  d.innerHTML=`<div class="sheet"><h3>${esc(title)}</h3>${sub?`<div class="sub">${esc(sub)}</div>`:''}${opts.map((o,i)=>`<button class="sheet-o ${o.on?'on':''} ${o.danger?'danger':''}" data-o="${i}">${o.icon?`<span class="oi">${ic(o.icon)}</span>`:''}<span class="ot">${esc(o.label)}${o.sub?`<span>${esc(o.sub)}</span>`:''}</span>${o.on?`<span class="ck">${ic('check')}</span>`:''}</button>`).join('')}<button class="sheet-o cancel" data-o="x">${A('cancel')}</button></div>`;
  d.onclick=e=>{const b=e.target.closest('[data-o]');if(e.target===d||b){d.remove();if(b&&b.dataset.o!=='x')opts[+b.dataset.o].fn()}};document.body.appendChild(d)}
function toast(msg){const d=document.createElement('div');d.className='toast';d.textContent=msg;document.body.appendChild(d);setTimeout(()=>d.remove(),2200)}
const EXT={vlc:'VLC',infuse:'Infuse',outplayer:'Outplayer',nplayer:'nPlayer',mx:'MX Player',just:'Just Player',kodi:'Kodi'};
function extLink(k,u){const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&'ontouchend' in document),and=/Android/i.test(navigator.userAgent),e=encodeURIComponent(u);
  if(k==='vlc')return vlcLink(u);if(k==='infuse')return 'infuse://x-callback-url/play?url='+e;if(k==='outplayer')return 'outplayer://'+u;if(k==='nplayer')return 'nplayer-'+u;
  if(k==='mx')return 'intent:'+u+'#Intent;package=com.mxtech.videoplayer.ad;type=video/*;end';if(k==='just')return 'intent:'+u+'#Intent;package=com.brouken.player;type=video/*;end';
  if(k==='kodi')return and?'intent:'+u+'#Intent;package=org.xbmc.kodi;type=video/*;end':u;return u}
function isAppleMobile(){return /iPhone|iPad|iPod/i.test(navigator.userAgent)||(/Macintosh/i.test(navigator.userAgent)&&navigator.maxTouchPoints>1)}
function extList(){const ios=isAppleMobile(),and=/Android/i.test(navigator.userAgent);
  return and?['vlc','mx','just','kodi']:ios?['vlc','infuse','outplayer','nplayer']:['vlc']}
function vlcLink(u){const ua=navigator.userAgent;
  if(isAppleMobile())return 'vlc-x-callback://x-callback-url/stream?url='+encodeURIComponent(u);
  if(/Android/i.test(ua))return 'intent:'+u+'#Intent;package=org.videolan.vlc;type=video/*;end';
  return 'vlc://'+u}
// list of addresses to try, best first (Android app: "Trying another connection method…")
// Xtream panels often serve the same movie as HLS or MP4 when the file itself (mkv, avi) cannot be played
const vodAlternatives=u=>/\/(movie|series)\/[^?]*\.(mkv|avi|mp4|mov|ts)(\?|$)/i.test(u)?[...new Set([u,u.replace(/\.(mkv|avi|mp4|mov|ts)(\?|$)/i,'.m3u8$2'),u.replace(/\.(mkv|avi|mp4|mov|ts)(\?|$)/i,'.mp4$2')])]:[u];
function candidates(it,ep){const a=acc();if(it.url){const u=it.url;const l=it.kind==='live'?[u]:vodAlternatives(u);if(it.kind==='live'&&/\.ts(\?|$)/i.test(u))l.unshift(u.replace(/\.ts(\?|$)/i,'.m3u8$1'));return l}
  if(a.type!=='xtream')return [];
  if(it.kind==='live')return [`${a.base}/live/${a.user}/${a.pass}/${it.id}.m3u8`,`${a.base}/live/${a.user}/${a.pass}/${it.id}.ts`,`${a.base}/${a.user}/${a.pass}/${it.id}`];
  if(it.kind==='movie')return vodAlternatives(`${a.base}/movie/${a.user}/${a.pass}/${it.id}.${it.ext||'mp4'}`);
  if(ep)return vodAlternatives(`${a.base}/series/${a.user}/${a.pass}/${ep.id}.${ep.container_extension||'mp4'}`);return []}
const isHlsAddress=url=>/\.m3u8|extension(=|%3D)m3u8|mpegurl/i.test(url);
const isTsAddress=url=>/\.ts(\?|$|%3F|&)|extension(=|%3D)ts/i.test(url);
function mayUseHlsFallback(url,live){
  return isHlsAddress(url)||(live&&!isTsAddress(url)&&!/\.(mp4|m4v|mkv|mov|webm|avi|mpd)(\?|$)/i.test(url));
}
async function attach(v,url,live,onFatal,engineOverride='',isCurrent=()=>v.isConnected){
  const nativeHls=!!v.canPlayType('application/vnd.apple.mpegurl');
  const isHls=isHlsAddress(url);
  const explicitTs=isTsAddress(url);
  const isTs=engineOverride==='ts'||(!isHls&&(explicitTs||(!nativeHls&&live&&!/\.(mp4|mkv|mov|webm|avi)(\?|$)/i.test(url))));
  const useHlsFallback=engineOverride==='hls';
  if((isHls&&!nativeHls)||useHlsFallback){if(!window.Hls)await loadScript('hls.min.js');
    if(!isCurrent())return;
    if(window.Hls&&Hls.isSupported()){let net=0,got=false,recovered=false;
      const engine=hls=new Hls({enableWorker:true,lowLatencyMode:false,capLevelToPlayerSize:/iPhone|iPod/i.test(navigator.userAgent),maxBufferLength:60,backBufferLength:30,liveSyncDurationCount:3,manifestLoadingMaxRetry:4,levelLoadingMaxRetry:4,fragLoadingMaxRetry:6});
      hls.on(Hls.Events.ERROR,(e,d)=>{if(!d.fatal)return;
        if(d.type===Hls.ErrorTypes.MEDIA_ERROR&&!recovered){recovered=true;engine.recoverMediaError();return}
        if(d.type===Hls.ErrorTypes.NETWORK_ERROR&&got&&++net<=3){setTimeout(()=>{if(hls===engine)engine.startLoad()},1500*net);return}onFatal(d.type===Hls.ErrorTypes.NETWORK_ERROR?'HLS-NETWORK':'HLS-MEDIA')});
      hls.on(Hls.Events.FRAG_LOADED,()=>{net=0;got=true});
      hls.on(Hls.Events.MANIFEST_PARSED,()=>{fillTracks()});hls.on(Hls.Events.AUDIO_TRACKS_UPDATED,fillTracks);hls.on(Hls.Events.SUBTITLE_TRACKS_UPDATED,fillTracks);
      hls.loadSource(url);hls.attachMedia(v);return}
    if(useHlsFallback){onFatal('HLS-UNAVAILABLE');return}}
  if(isTs){
    if(isAppleMobile()&&'disableRemotePlayback' in v)v.disableRemotePlayback=true;
    try{await loadScript('mpegts.js')}catch(e){}
    if(!isCurrent())return;
    if(window.mpegts&&mpegts.getFeatureList()[isAppleMobile()&&!live?'msePlayback':'mseLivePlayback']){
      mts=mpegts.createPlayer({type:'mpegts',isLive:live,url},{enableWorker:true,lazyLoad:false,liveBufferLatencyChasing:false,autoCleanupSourceBuffer:true});
      mts.on(mpegts.Events.ERROR,()=>onFatal(isAppleMobile()?'TS-PLAYBACK':undefined));mts.attachMediaElement(v);mts.load();return}}
  if((explicitTs&&nativeHls)||engineOverride==='ts'){onFatal('TS');return} // No compatible MPEG-TS engine is available.
  v.src=url}
function fillTracks(){const bar=$('#tracks');if(!bar)return;bar.dataset.ready=1}
const IPHONE_PLAYER_STYLE=`<style>
  .iphone-player-head.live{position:sticky;top:0;z-index:5;background:var(--bg)}
  .iphone-player-head .player{margin:0 0 12px;border-radius:0}
  .iphone-player-head .player video{max-height:42vh}
  .iphone-channels select{margin-bottom:10px}
  .iphone-switch-frame{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;object-fit:contain;background:#000}
  .iphone-switch-frame[hidden]{display:none}
  .iphone-zap{position:absolute;z-index:2;top:50%;transform:translateY(-50%);width:44px;height:44px;border:0;border-radius:50%;background:#0009;color:#fff;font-size:30px;line-height:1;cursor:pointer}
  .iphone-zap.prev{left:calc(8px + env(safe-area-inset-left))}.iphone-zap.next{right:calc(8px + env(safe-area-inset-right))}
  .iphone-landscape-play{display:none!important}
  .iphone-zap{visibility:hidden}
  .player.show-iphone-zap .iphone-zap{visibility:visible}
  .iphone-zap:disabled,.iphone-zap[hidden]{display:none}
  .iphone-channels .row[aria-current="true"]{outline:2px solid var(--acc);outline-offset:-2px}
  .iphone-channels .list{margin-bottom:8px}
  .iphone-channels [hidden]{display:none}
  #iphone-channels{scroll-margin-top:calc(42vh + 70px + env(safe-area-inset-top))}
  @media (orientation:landscape){
    body:has(.iphone-player-head){overflow:hidden;background:#000}
    .iphone-player-head{position:fixed!important;inset:0;z-index:10;background:#000}
    .iphone-player-head .top{position:absolute;inset:0 auto auto 0;background:transparent;
      padding:calc(env(safe-area-inset-top) + 6px) 8px 0 calc(env(safe-area-inset-left) + 8px)}
    .iphone-player-head .top h1,.iphone-player-head .top .sp{display:none}
    .iphone-player-head .top button{background:#0009;color:#fff;visibility:hidden}
    .iphone-player-head:has(.show-iphone-zap) .top button{visibility:visible}
    .iphone-player-head .player,.iphone-player-head .player video{width:100%;height:100%;max-height:none;aspect-ratio:auto}
    .iphone-player-head .player video,.iphone-switch-frame{box-sizing:border-box;padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right);object-fit:cover!important}
    #app:has(.iphone-player-head)>main{position:fixed;inset:0;z-index:11;margin:0;padding:0;max-width:none;pointer-events:none}
    #app:has(.iphone-player-head)>main>:not(.pbar){display:none}
    #app:has(.iphone-player-head)>main>.pbar{position:absolute;top:calc(env(safe-area-inset-top) + 6px);
      left:calc(env(safe-area-inset-left) + 62px);right:calc(env(safe-area-inset-right) + 8px);
      justify-content:flex-start;flex-wrap:nowrap;gap:6px;max-width:max-content;margin:0 0 0 auto;padding:0;
      visibility:hidden;pointer-events:auto}
    #app:has(.iphone-player-head .show-iphone-zap)>main>.pbar{visibility:visible}
    #app:has(.iphone-player-head)>main>.pbar button{display:flex;align-items:center;justify-content:center;min-width:40px;height:40px;
      padding:0 10px;border-radius:20px;background:#000b;color:#fff;font-size:12px;gap:5px}
    #app:has(.iphone-player-head)>main>.pbar .iphone-landscape-play{display:grid!important}
    #app:has(.iphone-player-head)>main>.pbar .ico{width:20px;height:20px;color:#fff}

  }
</style>`;
const iPhoneFolderLabel={tr:'Kanal klasörü',de:'Senderordner',en:'Channel folder'};
async function bindIPhoneChannels(a,it,view){
  const root=$('#iphone-channels'),folder=$('#iphone-channel-folder');
  const more=$('#iphone-channel-more'),previous=$('#iphone-channel-prev');
  if(!root||!folder||!more||!previous)return;
  const active=()=>root.isConnected&&route.view==='play'&&acc()?.id===a.id;
  let d;
  try{d=await loadKind('live')}catch(e){}
  if(!active())return;
  const hidden=hiddenSet(a,'live'),cats=(d?.cats||[]).filter(x=>!hidden.has(x.id));
  const options=d?.lazy?cats:[{id:'*',name:A('all_channels')},...cats];
  let cat=view.liveCat||it.cat,revision=0,offset=0,items=[];
  if(!options.some(x=>x.id===cat))cat=options[0]?.id||'';
  folder.innerHTML=options.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('');
  folder.value=cat;
  folder.disabled=!options.length;
  const pageSize=80;
  const left=$('#iphone-zap-prev'),right=$('#iphone-zap-next');
  const changeChannel=item=>{
    if(!item||item.id===route.item.id||needPin(cats.find(x=>x.id===item.cat)?.name||''))return;
    route={...route,item,liveCat:cat,liveRecovery:undefined,livePlayback:undefined,liveStall:undefined};
    const index=items.indexOf(item);
    if(index<offset||index>=offset+pageSize)offset=Math.floor(index/pageSize)*pageSize;
    renderPage();
    viewPlay(true);
  };
  const renderPage=()=>{
    const selected=items.findIndex(x=>x.id===route.item.id);
    left.disabled=selected<=0;
    right.disabled=selected+1>=items.length;
    left.onclick=()=>changeChannel(items[selected-1]);
    right.onclick=()=>changeChannel(items[selected+1]);
    const page=items.slice(offset,offset+pageSize);
    root.innerHTML=itemsHTML(page,'live');
    previous.hidden=offset===0;
    more.hidden=offset+pageSize>=items.length;
    root.querySelectorAll('[data-i]').forEach(row=>{
      const item=page[+row.dataset.i];
      if(item.id===route.item.id)row.setAttribute('aria-current','true');
      const select=()=>changeChannel(item);
      row.onclick=e=>{if(!e.target.closest('[data-f]'))select()};
      row.onkeydown=e=>{if(e.target===row&&(e.key==='Enter'||e.key===' ')){e.preventDefault();select()}};
    });
    root.querySelectorAll('[data-f]').forEach(btn=>btn.onclick=e=>{
      e.stopPropagation();
      const item=page[+btn.dataset.f];
      toggleFav(item);
      favBtn(btn,item);
    });
  };
  const showFolder=async next=>{
    const current=++revision;
    cat=next;
    offset=0;
    route.liveCat=next;
    left.disabled=right.disabled=true;
    more.hidden=previous.hidden=true;
    root.textContent=t('loading');
    try{
      if(!d)items=[it];
      else if(d.lazy&&cat){
        d.byCat=d.byCat||{};
        const loaded=d.byCat[next]||await stkCat(a,'live',next);
        if(!active()||current!==revision)return;
        d.byCat[next]=loaded;
        items=loaded;
      }else{
        const locked=new Set(cats.filter(x=>!unlocked&&LS.get('pin','')&&isAdult(x.name)&&x.id!==it.cat).map(x=>x.id));
        items=d.items.filter(x=>(next==='*'||x.cat===next)&&!hidden.has(x.cat)&&!locked.has(x.cat));
      }
    }catch(e){if(active()&&current===revision)root.innerHTML=errBox(e);return}
    if(active()&&current===revision)renderPage();
  };
  folder.onchange=()=>{
    const next=folder.value;
    if(needPin(cats.find(x=>x.id===next)?.name||'')){folder.value=cat;return}
    showFolder(next);
  };
  const turn=direction=>{offset+=direction*pageSize;renderPage();root.scrollIntoView({block:'start'})};
  previous.onclick=()=>turn(-1);
  more.onclick=()=>turn(1);
  if(cat!==it.cat&&needPin(cats.find(x=>x.id===cat)?.name||'')){folder.value='';root.innerHTML=itemsHTML([],'live');return}
  showFolder(cat);
}
async function viewPlay(reuse=false){
  const view=route;
  const it=view.item,ep=view.ep,a=acc();const title=ep?ep.title:it.name;
  // phones and tablets: player on top, channel list below (not on TV browsers)
  const iPhone=/iPhone|iPod/i.test(navigator.userAgent)||(/Android/i.test(navigator.userAgent)&&!/\bTV\b|SmartTV|BRAVIA|AFT[A-Z]/i.test(navigator.userAgent));
  const folderLabel=iPhoneFolderLabel[lang]||iPhoneFolderLabel.en;
  const reconnecting=view.liveRecovery?.count>0;
  let urls=it.local?[it.url]:candidates(it,ep);
  let external=it.url;
  if(it.stk&&!iPhone){spinner(it.name,{back:true});try{const link=await stkLink(a,it);urls=link.urls;external=link.external}catch(e){if(route===view)return shell(it.name,errBox(e),{back:true});return}if(route!==view)return}
  const q=route.queue||null,qi=route.qi||0,next=q&&q[qi+1];
  const vod=it.kind!=='live';
  const iPhoneLive=iPhone&&!vod&&!it.local;
  const reuseVideo=iPhoneLive&&reuse&&!!$('#iphone-channels');
  const arrows=({tr:['Önceki kanal','Sonraki kanal'],de:['Vorheriger Sender','Nächster Sender']})[lang]||['Previous channel','Next channel'];
  const video=`<div class="player"><video id="v" controls playsinline autoplay preload="auto" x-webkit-airplay="allow"></video>${iPhoneLive?'<canvas class="iphone-switch-frame" id="iphone-switch-frame" aria-hidden="true" hidden></canvas>':''}<div class="pmsg" id="pmsg"></div>${iPhoneLive?`<button type="button" class="iphone-zap prev" id="iphone-zap-prev" aria-label="${esc(arrows[0])}" disabled>‹</button><button type="button" class="iphone-zap next" id="iphone-zap-next" aria-label="${esc(arrows[1])}" disabled>›</button>`:''}</div>`;
  if(!reuseVideo)shell(title,`${iPhone?IPHONE_PLAYER_STYLE:video}<div class="pbar">${iPhone?`<button type="button" class="iphone-landscape-play" id="iphone-landscape-play" aria-label="${esc(t('play'))}">${ic('play')}</button>`:''}${vod?`<button data-p="b10">${ic('rew')}10 s</button><button data-p="f10">${ic('fwd')}10 s</button><button data-p="speed">${ic('speed')}<span id="spd">1×</span></button>`:''}
     <button data-p="aspect">${ic('aspect')}${A('pl_aspect')}</button><button data-p="audio">${ic('audio')}${A('pl_audio')}</button><button data-p="subs">${ic('subs')}${A('pl_subs')}</button>
     <button data-p="sleep">${ic('moon')}<span id="slp">${A('pl_sleep')}</span></button><button data-p="pip">${ic('pip')}${A('pip_title')}</button><button data-p="full">${ic('full')}${A('cd_fullscreen')}</button>
     <button data-p="cast">${ic('cast')}${t('cast')}</button>${it.local?'':`<button data-p="ext">${ic('ext')}${A('cd_external')}</button>`}${next?`<button data-p="next">${ic('next')}${t('nextep')}</button>`:''}</div>
    <div id="pe"></div><div id="tracks"></div>
    ${!iPhoneLive?`<div class="card"><div class="ep"><b style="flex:1;font-size:17px">${esc(title)}</b>${it.local?'':`<button class="fav ${favs[favKey(it)]?'on':''}" id="fv">${ic(favs[favKey(it)]?'star':'staro')}</button>`}</div>
    ${it.year||it.rating?`<div class="dimtxt">${esc(it.year)} ${it.rating?'· ★ '+esc(it.rating):''}</div>`:''}<div id="epg" class="dimtxt"></div></div>`:`<section class="iphone-channels"><label class="f" for="iphone-channel-folder">${esc(folderLabel)}</label><select class="in" id="iphone-channel-folder" disabled></select><div id="iphone-channels"></div><button id="iphone-channel-prev" class="btn ghost" hidden>${esc(t('back'))}</button><button id="iphone-channel-more" class="btn ghost" hidden>${esc(t('next'))}</button></section>`}`,{back:true,iphoneMedia:iPhone?video:null,pinVideo:iPhoneLive});
  if(iPhoneLive&&!reuseVideo)bindIPhoneChannels(a,it,view);
  if(reuseVideo){$('.iphone-player-head h1').textContent=title;$('#pe').replaceChildren();$('#tracks').replaceChildren()}
  const fv=$('#fv');if(fv)fv.onclick=()=>{toggleFav(it);favBtn(fv,it)};
  const v=$('#v');
  const switchFrame=iPhoneLive?$('#iphone-switch-frame'):null;
  if(reuseVideo&&!reconnecting&&switchFrame&&v.readyState>=2&&v.videoWidth&&v.videoHeight){
    const scale=Math.min(1,960/Math.max(v.videoWidth,v.videoHeight));
    try{
      switchFrame.width=Math.max(1,Math.round(v.videoWidth*scale));
      switchFrame.height=Math.max(1,Math.round(v.videoHeight*scale));
      switchFrame.getContext('2d').drawImage(v,0,0,switchFrame.width,switchFrame.height);
      switchFrame.style.objectFit=v.style.objectFit||'contain';
      switchFrame.hidden=false;
    }catch(e){switchFrame.hidden=true}
  }
  if(iPhone&&!reuseVideo){
    const player=v.parentElement;
    const toolbar=$('.pbar');
    const playButton=$('#iphone-landscape-play');
    let hideArrows;
    const showArrows=()=>{
      player.classList.add('show-iphone-zap');
      clearTimeout(hideArrows);
      hideArrows=setTimeout(()=>player.classList.remove('show-iphone-zap'),3000);
    };
    player.addEventListener('touchend',showArrows,{capture:true,passive:true});
    player.addEventListener('click',showArrows,true);
    toolbar.addEventListener('click',showArrows,true);
    toolbar.querySelectorAll('button[data-p]').forEach(button=>button.setAttribute('aria-label',button.textContent.trim()));
    const syncPlayButton=()=>{
      playButton.setAttribute('aria-label',v.paused?t('play'):({tr:'Duraklat',de:'Pause'})[lang]||'Pause');
      playButton.innerHTML=v.paused?ic('play'):'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';
    };
    playButton.onclick=()=>{if(v.paused)v.play().catch(()=>{});else v.pause()};
    v.addEventListener('play',syncPlayButton);
    v.addEventListener('pause',syncPlayButton);
    v.addEventListener('ended',syncPlayButton);
    syncPlayButton();
  }
  if(reuseVideo){v.onplaying=v.onerror=v.onwaiting=v.onstalled=v.onended=v.onpause=null}
  stopPlayer();
  if(reuseVideo){v.pause();v.removeAttribute('src');v.load()}
  if(LS.get('pip',true)){v.setAttribute('autopictureinpicture','');v.autoPictureInPicture=true}addRecent(ep?{...it,ep}:it);
  const msg=m=>{const e=$('#pmsg');if(e){e.textContent=m||'';e.style.display=m?'block':'none'}};
  const recovery=view.liveRecovery||{count:0};
  let reconnectTimer;
  const queueLiveRestart=(stall=view.liveStall)=>{
    if(!iPhoneLive||route!==view||!v.isConnected||reconnectTimer!=null)return;
    const count=recovery.count+1;
    const delay=count<=3?0:Math.min(15000,1000*2**Math.min(count-3,4));
    const reconnect=()=>{
      if(route!==view||!v.isConnected)return;
      if(document.hidden||navigator.onLine===false){reconnectTimer=setTimeout(reconnect,15000);return}
      route={...view,liveRecovery:{count},liveStall:stall};
      viewPlay(true);
    };
    msg(t('reconnect'));
    reconnectTimer=setTimeout(reconnect,delay);
  };
  if(it.stk&&iPhone){
    if(reconnecting||!switchFrame||switchFrame.hidden)msg(t(reconnecting?'reconnect':'loading'));
    try{const link=await stkLink(a,it);urls=link.urls;external=link.external}
    catch(e){if(route===view){if(iPhoneLive)queueLiveRestart();else{if(switchFrame)switchFrame.hidden=true;msg('');$('#pe').innerHTML=errBox(e)}}return}
    if(route!==view)return;
  }
  urls=urls.filter(Boolean);
  if(!/^https?:\/\//i.test(external||''))external=urls.find(u=>/^https?:\/\//i.test(u));
  const suppliedHttp=urls.length>0&&urls.every(u=>/^http:\/\//i.test(u));
  urls=urls.map(u=>it.local?u:upg(u));
  const variants=urls.map((_,index)=>index);
  const preferred=iPhoneLive&&reconnecting?view.livePlayback:null;
  if(preferred&&urls.length>1&&variants.includes(preferred.index)){
    const url=urls.splice(preferred.index,1)[0];
    const index=variants.splice(preferred.index,1)[0];
    if(view.liveStall?.count>=4){urls.push(url);variants.push(index)}
    else{urls.unshift(url);variants.unshift(index)}
  }
  const pk=LS.get('player','builtin');
  if(!reconnecting&&pk!=='builtin'&&EXT[pk]&&!it.local&&external)location.href=extLink(pk,external);
  const openExternalMenu=()=>{
    if(!external)return;
    const options=extList().map(k=>({label:EXT[k],fn:()=>{location.href=extLink(k,external)}}));
    options.push({label:t('copy')+' URL',fn:()=>copyText(external)});
    if(isAppleMobile())options.push({label:'VLC · App Store',fn:()=>window.open('https://apps.apple.com/app/vlc-media-player/id650377962','_blank','noopener')});
    sheet(t('extp'),options);
  };
  // no error box under the player: keep the picture area calm and retry in the background
  let quietTimer,quietTries=0;
  const showError=code=>{
    if(switchFrame)switchFrame.hidden=true;
    $('#pe').replaceChildren();
    const offline=({tr:'Kanal şu an yanıt vermiyor, tekrar deneniyor…',de:'Sender antwortet nicht, neuer Versuch…'})[lang]||'No answer from the stream, retrying…';
    msg(quietTries<2?t('reconnect'):offline);
    if(!urls.length)return;
    clearTimeout(quietTimer);
    const again=async()=>{
      if(route!==view||!v.isConnected)return;
      if(document.hidden||navigator.onLine===false){quietTimer=setTimeout(again,10000);return}
      if(it.stk){try{a.token='';const link=await stkLink(a,it);const list=link.urls.filter(Boolean).map(upg);if(list.length)urls=list}catch(e){}}
      if(route!==view||!v.isConnected)return;
      i=0;retries=0;mediaCode='';triedHlsFallback.clear();triedTsFallback.clear();
      start(urls[0]);
    };
    quietTimer=setTimeout(again,Math.min(30000,5000*++quietTries));
  };
  let i=0,retries=0,started=false,attempt=0;
  let mediaCode='',engineOverride='';
  const triedHlsFallback=new Set(),triedTsFallback=new Set();
  const start=async (url,engine='')=>{
    const current=++attempt;
    const isCurrent=()=>route===view&&current===attempt&&v.isConnected;
    engineOverride=engine;
    clearTimeout(startDeadline);
    if(iPhoneLive)startDeadline=setTimeout(()=>{if(isCurrent())fail('LIVE-TIMEOUT')},12000);
    if('disableRemotePlayback' in v)v.disableRemotePlayback=engine!=='';
    if(engine){v.removeAttribute('src');v.load()}
    try{
      await attach(v,url,!vod,code=>{if(isCurrent())fail(code||'ENGINE')},engine,isCurrent);
      if(isCurrent())await v.play().catch(()=>{});
    }catch(e){if(isCurrent())fail()}
  };
  let startDeadline;
  // movies/series: reconnect by itself and continue at the same position
  let vodPos=0,vodTries=0,vodStall,vodBusy=false;
  const recoverVod=()=>{
    if(!vod||it.local||!started||vodBusy||vodTries>=5||route!==view||!v.isConnected)return false;
    vodBusy=true;vodTries++;
    const at=vodPos;
    ++attempt;clearTimeout(startDeadline);clearTimeout(vodStall);stopPlayer();msg(t('reconnect'));
    setTimeout(async()=>{
      if(it.stk){try{a.token='';const link=await stkLink(a,it);const list=link.urls.filter(Boolean).map(upg);if(list.length){urls=list;i=Math.min(i,list.length-1)}}catch(e){}}
      if(route!==view||!v.isConnected)return;
      v.addEventListener('loadedmetadata',()=>{if(route===view&&at>1)try{v.currentTime=at}catch(e){}},{once:true});
      posT=setInterval(()=>savePos(it,v),5000);
      vodBusy=false;
      start(urls[i],engineOverride);
    },1500*vodTries);
    return true;
  };
  if(vod)v.ontimeupdate=()=>{if(!vodBusy&&!v.seeking&&v.currentTime>1){if(v.currentTime>vodPos+30)vodTries=0;if(v.currentTime>vodPos||vodPos-v.currentTime>5)vodPos=v.currentTime}};
  else v.ontimeupdate=null;
  const fail=(code='')=>{if(route!==view||!v.isConnected)return;
    clearTimeout(startDeadline);
    if(recoverVod())return;
    if(iPhoneLive&&started&&['MEDIA-2','HLS-NETWORK','TS-PLAYBACK'].includes(code)&&!document.hidden){reopenLive();return}
    if(code&&(!mediaCode||mediaCode==='TS'||code==='HLS-NETWORK'))mediaCode=code;
    const failed=++attempt;
    stopPlayer();
    const url=urls[i];
    if(engineOverride==='hls'&&isAppleMobile()&&window.ManagedMediaSource&&!vod&&
       !isHlsAddress(url)&&!triedTsFallback.has(url)){
      triedTsFallback.add(url);
      start(url,'ts');
      return;
    }
    if(i+1<urls.length){i++;msg(t('trying'));start(urls[i]);return}
    if(!vod&&urls.length&&retries<2){retries++;i=0;msg(t('reconnect'));setTimeout(()=>{if(route===view&&failed===attempt&&v.isConnected)start(urls[0])},2500);return}
    if(iPhoneLive&&(started||reconnecting)){queueLiveRestart();return}
    showError(mediaCode)};
  if(!urls.length){fail();return}
  if(location.protocol==='https:'&&urls.every(u=>/^http:/i.test(u))){showError('HTTP');return}
  v.onerror=()=>{
    if(hls||mts||engineOverride)return;
    const url=urls[i],code=v.error?.code;
    if(code===4&&/^https:\/\//i.test(url)&&v.canPlayType('application/vnd.apple.mpegurl')&&
       mayUseHlsFallback(url,!vod)&&!triedHlsFallback.has(url)){
      triedHlsFallback.add(url);
      mediaCode='MEDIA-4';
      msg(t('trying'));
      start(url,'hls');
      return;
    }
    fail(code?'MEDIA-'+code:'');
  };
  let lastTime=v.currentTime,lastAdvance=performance.now(),healthySince=null;
  let lastFrame=null,seekingSince=null;
  const reopenLive=()=>{
    if(!iPhoneLive||route!==view||!v.isConnected||document.hidden)return;
    const now=Date.now();
    const variant=view.livePlayback?.index;
    const previous=view.liveStall;
    const repeated=previous&&previous.variant===variant&&now-previous.at<10*60*1000;
    queueLiveRestart({variant,at:now,count:repeated?previous.count+1:1});
  };
  const watchLive=()=>{
    if(!iPhoneLive||liveWatch!==null)return;
    lastTime=v.currentTime;
    lastAdvance=performance.now();
    healthySince=null;
    lastFrame=null;
    seekingSince=null;
    if(typeof v.requestVideoFrameCallback==='function'&&typeof v.cancelVideoFrameCallback==='function'){
      let frameCallback;
      const recordFrame=()=>{
        if(route!==view||!v.isConnected)return;
        lastFrame=performance.now();
        frameCallback=v.requestVideoFrameCallback(recordFrame);
      };
      frameCallback=v.requestVideoFrameCallback(recordFrame);
      stopLiveFrames=()=>v.cancelVideoFrameCallback(frameCallback);
    }
    liveWatch=setInterval(()=>{
      if(route!==view||!v.isConnected){clearInterval(liveWatch);liveWatch=null;return}
      const now=performance.now();
      if(document.hidden||v.paused){lastAdvance=now;if(lastFrame!==null)lastFrame=now;healthySince=null;seekingSince=null;return}
      if(v.seeking){
        if(seekingSince===null)seekingSince=now;
        if(now-seekingSince>=8000)reopenLive();
        return;
      }
      if(seekingSince!==null){lastAdvance=now;if(lastFrame!==null)lastFrame=now;seekingSince=null}
      const pip=document.pictureInPictureElement===v||v.webkitPresentationMode==='picture-in-picture';
      const frameStalled=!pip&&lastFrame!==null&&now-lastFrame>=10000;
      if(frameStalled){reopenLive();return}
      if(Math.abs(v.currentTime-lastTime)>0.05){
        lastTime=v.currentTime;lastAdvance=now;
        if(healthySince===null)healthySince=now;
        if(now-healthySince>=10000)recovery.count=0;
        return;
      }
      const stalledFor=now-lastAdvance;
      if(stalledFor>=2000)healthySince=null;
      if(stalledFor>=(v.readyState<3?10000:12000))reopenLive();
      else if(stalledFor>=1000&&v.readyState<3)msg(t('reconnect'));
    },1000);
  };
  let stallCheck,qualityCap,lastGapJump=-Infinity;
  // Stalker portals expect the box to check in while it plays (MAG "watchdog"); without it many cut the stream after ~2 minutes
  let stbTimer;
  const stbAlive=()=>{
    if(route!==view||!v.isConnected){clearInterval(stbTimer);return}
    if(a.token)stkCall(a,'type=watchdog&action=get_events&cur_play_type='+(vod?2:1)+'&event_active_id=0&init=0').catch(()=>{});
  };
  v.onplaying=()=>{if(it.stk&&!stbTimer){stbTimer=setInterval(stbAlive,60000);stbAlive()}clearTimeout(quietTimer);quietTries=0;clearTimeout(reconnectTimer);reconnectTimer=undefined;clearTimeout(startDeadline);clearTimeout(stallCheck);stallCheck=undefined;started=true;retries=0;mediaCode='';
    if(switchFrame&&!switchFrame.hidden){
      const clearSwitchFrame=()=>{if(route===view)switchFrame.hidden=true};
      if(typeof v.requestVideoFrameCallback==='function')v.requestVideoFrameCallback(clearSwitchFrame);
      setTimeout(clearSwitchFrame,1000);
    }
    if(iPhoneLive)view.livePlayback={index:variants[i],engine:engineOverride};
    $('#pe').replaceChildren();msg('');watchLive()};
  v.onwaiting=()=>{
    if(!started)return;
    if(vod){clearTimeout(vodStall);vodStall=setTimeout(()=>{if(route===view&&!v.paused&&!v.seeking&&v.readyState<3)recoverVod()},15000);return}
    if(!iPhone){msg('');return}
    if(stallCheck!=null)return;
    stallCheck=setTimeout(()=>{
      stallCheck=undefined;
      if(route!==view||!v.isConnected||v.paused)return;
      if(v.readyState>=3){v.play().catch(()=>{});return}
      if(iPhoneLive&&!v.seeking){
        const now=performance.now();
        if(now-lastGapJump>5000){
          for(let index=0;index<v.buffered.length;index++){
            const start=v.buffered.start(index),end=v.buffered.end(index);
            const gap=start-v.currentTime;
            if(gap>0&&gap<=0.75&&end-start>=0.25){
              v.currentTime=start+0.05;
              lastGapJump=now;
              return;
            }
          }
        }
        const engine=hls;
        if(engine&&engine.autoLevelEnabled&&engine.currentLevel>0&&
           (!qualityCap||qualityCap.engine!==engine)){
          const previous=engine.autoLevelCapping;
          engine.autoLevelCapping=previous<0?engine.currentLevel-1:Math.min(previous,engine.currentLevel-1);
          const cap=qualityCap={engine,previous};
          setTimeout(()=>{
            if(hls===engine&&qualityCap===cap)engine.autoLevelCapping=cap.previous;
            if(qualityCap===cap)qualityCap=undefined;
          },45000);
        }
      }
      if(v.seekable.length&&v.currentTime<v.seekable.start(0))v.currentTime=v.seekable.start(0);
      if(!v.seeking)msg(t('reconnect'));
    },1000);
  };
  v.onstalled=()=>{if(!iPhoneLive&&!vod&&!hls&&!mts&&started){setTimeout(()=>{if(route.item===it&&v.readyState<3){v.load();v.play().catch(()=>{})}},4000)}};
  // back from the background: carry on playing without a tap
  let playingBeforeHide=false;
  document.addEventListener('visibilitychange',function back(){
    if(route!==view||!v.isConnected){document.removeEventListener('visibilitychange',back);return}
    if(document.hidden){playingBeforeHide=!v.paused;return}
    if(playingBeforeHide&&v.paused)v.play().catch(()=>{});
  });
  // resume where you stopped
  const P=LS.get('pos',{})[posKey(it)];if(vod&&P&&P.t>30&&P.t<P.d-60)v.addEventListener('loadedmetadata',()=>{try{v.currentTime=P.t}catch(e){}},{once:true});
  posT=setInterval(()=>savePos(it,v),5000);v.onpause=()=>savePos(it,v);
  v.onended=()=>{if(iPhoneLive){reopenLive();return}savePos(it,v);if(next&&LS.get('autonext',true))playQueue(q,qi+1,true)};
  if(iPhoneLive&&reconnecting)msg(t('reconnect'));
  start(urls[0],preferred&&preferred.index===variants[0]?preferred.engine:'');
  window.addEventListener('online',function on(){if(route!==view){window.removeEventListener('online',on);return}if(!vod&&v.isConnected){if(iPhoneLive){if(!v.paused&&v.readyState<3)reopenLive()}else{stopPlayer();start(urls[i])}}});
  // player toolbar
  const speeds=[0.5,0.75,1,1.25,1.5,2];
  const act={b10:()=>{v.currentTime=Math.max(0,v.currentTime-10)},f10:()=>{v.currentTime=Math.min(v.duration||1e9,v.currentTime+10)},
    speed:()=>sheet(t('speed'),speeds.map(s=>({label:s+'×',on:v.playbackRate===s,fn:()=>{v.playbackRate=s;$('#spd').textContent=s+'×'}}))),
    aspect:()=>sheet(t('aspect'),[['contain','fit'],['cover','fill'],['fill','16:9']].map(([k,l])=>({label:t(l)||l,on:(v.style.objectFit||'contain')===k,fn:()=>{v.style.objectFit=k;LS.set('fit',k)}}))),
    audio:()=>{let o=[];if(hls&&hls.audioTracks&&hls.audioTracks.length)o=hls.audioTracks.map((tr,k)=>({label:tr.name||tr.lang||('#'+(k+1)),on:hls.audioTrack===k,fn:()=>{hls.audioTrack=k}}));
      else if(v.audioTracks&&v.audioTracks.length)o=Array.from(v.audioTracks).map((tr,k)=>({label:tr.label||tr.language||('#'+(k+1)),on:tr.enabled,fn:()=>{Array.from(v.audioTracks).forEach((x,j)=>x.enabled=j===k)}}));
      if(!o.length)o=[{label:'—',on:true,fn:()=>{}}];sheet(t('audio'),o)},
    subs:()=>{let o=[{label:t('off'),on:true,fn:()=>{if(hls)hls.subtitleTrack=-1;Array.from(v.textTracks||[]).forEach(x=>x.mode='disabled')}}];
      if(hls&&hls.subtitleTracks&&hls.subtitleTracks.length){o[0].on=hls.subtitleTrack<0;o=o.concat(hls.subtitleTracks.map((tr,k)=>({label:tr.name||tr.lang||('#'+(k+1)),on:hls.subtitleTrack===k,fn:()=>{hls.subtitleTrack=k;hls.subtitleDisplay=true}})))}
      else{const tt=Array.from(v.textTracks||[]).filter(x=>x.kind==='subtitles'||x.kind==='captions');if(tt.some(x=>x.mode==='showing'))o[0].on=false;
        o=o.concat(tt.map((tr,k)=>({label:tr.label||tr.language||('#'+(k+1)),on:tr.mode==='showing',fn:()=>{tt.forEach((x,j)=>x.mode=j===k?'showing':'disabled')}})))}
      sheet(t('subtitles'),o)},
    sleep:()=>sheet(t('sleep'),[0,15,30,45,60,90,120].map(m=>({label:m?m+' min':t('off'),on:m?false:!sleepT,fn:()=>{clearInterval(sleepT);sleepT=null;$('#slp').textContent=A('pl_sleep');
      if(m){sleepEnd=Date.now()+m*6e4;const tick=()=>{const left=Math.ceil((sleepEnd-Date.now())/6e4);const s=$('#slp');if(left<=0){clearInterval(sleepT);sleepT=null;const vv=$('#v');if(vv)vv.pause();if(s)s.textContent=A('pl_sleep');return}if(s)s.textContent=A('pl_sleep_left',left)};tick();sleepT=setInterval(tick,15000)}}}))),
    pip:()=>{try{if(document.pictureInPictureElement)document.exitPictureInPicture();else if(v.requestPictureInPicture)v.requestPictureInPicture();else if(v.webkitSetPresentationMode)v.webkitSetPresentationMode(v.webkitPresentationMode==='picture-in-picture'?'inline':'picture-in-picture')}catch(e){}},
    full:()=>{const p=v.parentElement;if(p.requestFullscreen&&!/iPhone|iPod/.test(navigator.userAgent))p.requestFullscreen().catch(()=>v.webkitEnterFullscreen&&v.webkitEnterFullscreen());else if(v.webkitEnterFullscreen)v.webkitEnterFullscreen();else if(v.requestFullscreen)v.requestFullscreen()},
    ext:openExternalMenu,
    cast:()=>castTo(v,urls[i]||urls[0],title,it),
    next:()=>playQueue(q,qi+1,true)};
  document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>act[b.dataset.p]&&act[b.dataset.p]());
  v.style.objectFit=LS.get('fit','contain');
  // keyboard (computer / TV browser): space play-pause, ←/→ 10 s, F fullscreen, M mute, Backspace back
  document.onkeydown=e=>{if(route.item!==it||/input|select|textarea/i.test(e.target.tagName))return;const k=e.key;
    if(k===' '||k==='k'){e.preventDefault();v.paused?v.play():v.pause()}else if(k==='ArrowLeft'&&vod)act.b10();else if(k==='ArrowRight'&&vod)act.f10();
    else if(k==='f'||k==='F')act.full();else if(k==='m'||k==='M')v.muted=!v.muted;else if(k==='Backspace'||k==='BrowserBack'){e.preventDefault();back()}};
  // programme guide (now / next)
  if(it.kind==='live'&&!iPhoneLive)liveEpg(a,it).catch(()=>[]).then(L=>{
    if(route!==view)return;
    const e=$('#epg');
    if(e&&L&&L.length)e.innerHTML=`<b>${t('now')}:</b> ${esc(L[0])}${L[1]?`<br><b>${t('next')}:</b> ${esc(L[1])}`:''}`;
  });
}
/* Cast like YouTube: AirPlay on Apple devices, Google Cast (Chromecast, Android TV, Google TV) in Chrome */
let castReady=null;
function loadCast(){if(castReady)return castReady;castReady=new Promise((ok,no)=>{window.__onGCastApiAvailable=avail=>{if(!avail)return no();
    cast.framework.CastContext.getInstance().setOptions({receiverApplicationId:chrome.cast.media.DEFAULT_MEDIA_RECEIVER_APP_ID,autoJoinPolicy:chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED});ok()};
  loadScript('https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1').catch(no);setTimeout(no,8000)});return castReady}
async function castTo(v,url,title,it){
  if(v.webkitShowPlaybackTargetPicker){try{v.webkitShowPlaybackTargetPicker();return}catch(e){}}
  if(/^blob:/.test(url)){if(v.remote&&v.remote.prompt){v.remote.prompt().catch(()=>toast(t('castnone')))}else toast(t('castnone'));return}
  if(window.chrome||/Chrome|CriOS|Edg/.test(navigator.userAgent)){try{await loadCast();const ctx=cast.framework.CastContext.getInstance();
      await ctx.requestSession();const ses=ctx.getCurrentSession();
      const type=/m3u8|mpegurl/i.test(url)?'application/x-mpegURL':/\.ts(\?|$)|extension=ts/i.test(url)?'video/mp2t':/\.mkv/i.test(url)?'video/x-matroska':'video/mp4';
      const mi=new chrome.cast.media.MediaInfo(url,type);mi.streamType=it.kind==='live'?chrome.cast.media.StreamType.LIVE:chrome.cast.media.StreamType.BUFFERED;
      mi.metadata=new chrome.cast.media.GenericMediaMetadata();mi.metadata.title=title;if(it.logo)mi.metadata.images=[new chrome.cast.Image(it.logo)];
      const req=new chrome.cast.media.LoadRequest(mi);if(it.kind!=='live'&&v.currentTime>5)req.currentTime=v.currentTime;
      await ses.loadMedia(req);v.pause();toast(ses.getCastDevice().friendlyName);return}catch(e){if(e==='cancel'||(e&&e.code==='cancel'))return}}
  if(v.remote&&v.remote.prompt){v.remote.prompt().catch(()=>toast(t('castnone')));return}
  toast(t('castnone'))}
function playQueue(q,k,replace){const n=q[k];if(!n)return;const r={tab:route.tab,view:'play',item:n.item,ep:n.ep,queue:q,qi:k};if(replace){route=r;render()}else go(r)}
/* EPG: provider guide (Xtream / Stalker) or the account's own XMLTV address */
const XML={};
async function liveEpg(a,it){
  if(a.epg){const key=a.id;if(!XML[key])XML[key]=loadXmltv(a.epg);const m=await XML[key];const id=it.tid||it.name;const L=(m[id]||m[(it.name||'').toLowerCase()]||[]).filter(p=>p.e>Date.now()).slice(0,2).map(p=>p.title);if(L.length)return L}
  if(a.type==='xtream'){const j=await getJSON(xApi(a,'get_short_epg','&stream_id='+it.id+'&limit=2'));return (j.epg_listings||[]).map(e=>{let tt=e.title;try{tt=decodeURIComponent(escape(atob(e.title)))}catch(x){}return tt})}
  if(a.type==='stalker'){const j=await stkCall(a,'type=itv&action=get_short_epg&ch_id='+encodeURIComponent(it.id)+'&size=2');return (Array.isArray(j)?j:(j&&j.data)||[]).map(e=>e.name)}
  return []}
async function loadXmltv(url){const txt=await getText(url);const m={},ch={};const tm=s=>{const x=String(s).match(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)\s*([+-]\d{4})?/);if(!x)return 0;
    const z=x[7]?((x[7][0]==='-'?-1:1)*(+x[7].slice(1,3)*60+ +x[7].slice(3)))*6e4:0;return Date.UTC(+x[1],x[2]-1,+x[3],+x[4],+x[5],+x[6])-z};
  for(const c of txt.matchAll(/<channel id="([^"]+)"[\s\S]*?<display-name[^>]*>([^<]+)</g))ch[c[1]]=c[2].trim().toLowerCase();
  const now=Date.now(),lim=now+864e5;
  for(const p of txt.matchAll(/<programme[^>]*start="([^"]+)"[^>]*stop="([^"]+)"[^>]*channel="([^"]+)"[^>]*>[\s\S]*?<title[^>]*>([^<]*)<\/title>/g)){const s=tm(p[1]),e=tm(p[2]);if(e<now||s>lim)continue;
    const o={s,e,title:p[4].replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'")};(m[p[3]]=m[p[3]]||[]).push(o);if(ch[p[3]])(m[ch[p[3]]]=m[ch[p[3]]]||[]).push(o)}
  for(const k in m)m[k].sort((x,y)=>x.s-y.s);return m}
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
  const draw=()=>{shell(it.name,`${it.logo?`<div class="poster" style="max-width:200px;margin:0 auto 12px"><div class="img" style="border-radius:18px;background-image:url('${esc(it.logo)}')"></div></div>`:''}
    ${plot?`<p class="dimtxt">${esc(plot)}</p>`:''}<div class="seg" style="overflow:auto">${seasons.map(s=>`<button data-s="${s}" class="${s==cur?'on':''}" style="flex:0 0 auto;padding:4px 16px">${A('season_n',esc(s))}</button>`).join('')}</div><div style="height:12px"></div>
    <div class="ttl">${A('episodes')}</div><div class="list">${(eps[cur]||[]).map((e,i)=>`<div class="row" tabindex="0" data-e="${i}"><div class="letter">${esc(e.episode_num)}</div><div class="t">${esc(e.title)}${progBar(e.stkItem?{...e.stkItem}:{...it,id:it.id+'_e'+e.id})}</div><div class="n">${ic('playc')}</div></div>`).join('')}</div>`,{back:true});
    document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{cur=b.dataset.s;route.season=cur;draw()});
    document.querySelectorAll('[data-e]').forEach(r=>r.onclick=()=>{const list=(eps[cur]||[]).map(e=>e.stkItem?{item:{...e.stkItem,name:it.name+' · '+t('season')+' '+cur+' · '+e.episode_num}}:{item:{...it,id:it.id+'_e'+e.id,name:it.name+' · '+(e.title||'')},ep:e});playQueue(list,+r.dataset.e,false)});};
  draw();
}
function progBar(it){const P=LS.get('pos',{})[posKey(it)];if(!P||!P.d)return '';const f=Math.min(1,P.t/P.d);if(f<0.02)return '';return `<div class="prog"><i style="width:${Math.round(f*100)}%"></i></div>`}
function contItems(){const P=LS.get('pos',{});const a=acc();return LS.get('recent',[]).filter(r=>r.acc===a.id&&r.kind!=='live').filter(r=>{const p=P[posKey(r)];return p&&p.d&&p.t/p.d>0.02&&p.t/p.d<0.95}).slice(0,15)}
function openRecent(r){if(r.ep||r.epnum||r.kind==='movie')go({tab:'home',view:'play',item:r,ep:r.ep});else openItem(r)}
function viewRecent(){const a=acc();const R=LS.get('recent',[]).filter(r=>r.acc===a.id);
  shell(A('m_recent'),R.length?`<div class="list">${R.map((r,i)=>`<div class="row" tabindex="0" data-r="${i}">${r.logo?`<img class="logo" loading="lazy" src="${esc(r.logo)}" onerror="this.style.visibility='hidden'">`:`<div class="lg">${ic(kindIcon(r.kind))}</div>`}<div class="t"><b>${esc(r.name)}</b><span class="s">${new Date(r.at).toLocaleString()}</span>${progBar(r)}</div><div class="n">${ic('playc')}</div></div>`).join('')}</div><button class="btn ghost" id="clr">${A('clear')}</button>`:`<div class="empty">${ic('history')}${A('recent_empty')}</div>`);
  document.querySelectorAll('[data-r]').forEach(el=>el.onclick=()=>openRecent(R[+el.dataset.r]));
  const c=$('#clr');if(c)c.onclick=()=>{if(!confirm(A('sure_title')))return;LS.set('recent',LS.get('recent',[]).filter(r=>r.acc!==a.id));render()}}
function viewFiles(){shell(A('m_files'),`<div class="empty">${ic('files')}${A('files_hint')}</div><label class="btn">${ic('folder')}${A('pick_video')}<input type="file" id="fl" accept="video/*,.mkv,.ts,.m3u8" hidden></label>`);
  $('#fl').onchange=e=>{const f=e.target.files[0];if(!f)return;go({tab:'home',view:'play',item:{kind:'movie',id:'local',name:f.name,url:URL.createObjectURL(f),local:true}})}}
async function viewAbo(){const a=acc();spinner(A('m_abo'));const rows=[];const fmt=d=>{const x=new Date(d);return isNaN(x)?String(d):x.toLocaleDateString()};
  try{if(a.type==='xtream'){const j=await getJSON(xApi(a,''));const u=j.user_info||{},sv=j.server_info||{};
      rows.push(['person',A('abo_holder'),u.username],['verified',A('abo_status'),u.status]);
      if(+u.exp_date){const d=+u.exp_date*1000;rows.push(['epg',A('abo_expires'),fmt(d)],['clock',A('abo_days'),Math.ceil((d-Date.now())/864e5)>=0?Math.ceil((d-Date.now())/864e5):A('abo_expired')]);setExp(a,d)}else rows.push(['epg',A('abo_expires'),t('unlimited')]);
      if(+u.created_at)rows.push(['history',A('abo_start'),fmt(+u.created_at*1000)]);
      rows.push(['link',A('abo_connections'),(u.active_cons||0)+' / '+(u.max_connections||'∞')],['info',A('abo_trial'),u.is_trial=='1'?A('yes'):A('no')],['dns',A('abo_server'),(sv.server_protocol||'http')+'://'+(sv.url||'')+(sv.port?':'+sv.port:'')]);}
    else if(a.type==='stalker'){if(!a.token)await stkLogin(a);const m=await stkCall(a,'type=account_info&action=get_main_info').catch(()=>null)||{};
      rows.push(['memory',A('mac_address'),a.mac]);if(m.fname||m.login)rows.push(['person',A('abo_holder'),m.fname||m.login]);
      const e=m.end_date||a.pexp||m.phone;if(e){rows.push(['epg',A('abo_expires'),fmt(String(e).replace(' ','T'))]);const d=new Date(String(e).replace(' ','T'));if(!isNaN(d))rows.push(['clock',A('abo_days'),Math.ceil((d-Date.now())/864e5)>=0?Math.ceil((d-Date.now())/864e5):A('abo_expired')])}
      if(m.tariff_plan||m.tariff)rows.push(['abo','Tariff',m.tariff_plan||m.tariff]);rows.push(['dns',A('abo_server'),stkBase(a.portal)]);refreshSub(a)}
    }catch(e){if(route.view!=='abo')return;return shell(A('m_abo'),errBox(e))}
  if(route.view!=='abo')return;
  const eng=window.Hls&&Hls.isSupported()&&!document.createElement('video').canPlayType('application/vnd.apple.mpegurl')?'hls.js '+(Hls.version||'')+' + mpegts.js':'Native HLS';
  const a2=acc();shell(A('m_abo'),`<div class="card" style="display:flex;align-items:center;gap:14px"><div class="itile" style="width:52px;height:52px">${ic(typeIc(a2))}</div><div><div style="font-weight:800;font-size:18px">${esc(a2.name)}</div><div class="dimtxt" style="margin:0">${typeNm(a2)}</div></div></div>
   <div class="card">${rows.length?rows.map(([i,l,v])=>`<div class="abo"><div class="ai">${ic(i)}</div><div class="l"><span>${esc(l)}</span><b>${esc(v==null?'—':v)}</b></div></div>`).join(''):`<p class="note" style="margin:0">${A('abo_na')}</p>`}</div>
   <div class="card"><h3>${A('abo_player')}</h3><div class="abo"><div class="ai">${ic('series')}</div><div class="l"><span>${A('abo_engine')}</span><b>${esc(eng)}</b></div></div><div class="abo"><div class="ai">${ic('info')}</div><div class="l"><span>Globale Player Web</span><b>${VER}</b></div></div></div>`)}
function hiddenSet(a,kind){return new Set(((a.hidden||{})[kind])||[])}
function saveAcc(a){const k=accounts.findIndex(x=>x.id===a.id);if(k>=0)accounts[k]=a;LS.set('accounts',accounts.map(y=>({...y,token:''})))}
async function viewManage(){const a=acc();const kind=route.mk||'live';spinner(A('manage_title'));let d;try{d=await loadKind(kind)}catch(e){return shell(A('manage_title'),errBox(e))}
  if(route.view!=='manage')return;const H=hiddenSet(a,kind);
  shell(A('manage_title'),`<div class="seg">${['live','movie','series'].map(k=>`<button data-mk="${k}" class="${k===kind?'on':''}">${A(tabA[k])}</button>`).join('')}</div><p class="note">${A('manage_hint')}</p>
   <div style="display:flex;gap:8px"><button class="btn ghost" id="aon">${A('all_on')}</button><button class="btn ghost" id="aoff">${A('all_off')}</button></div>
   <div class="list">${d.cats.map(c=>`<label class="row"><div class="letter">${esc(((c.name||'?').trim()[0]||'?').toUpperCase())}</div><div class="t">${esc(c.name)}</div><input type="checkbox" class="sw-in" data-hc="${esc(c.id)}" ${H.has(c.id)?'':'checked'}></label>`).join('')}</div>`);
  const save=()=>{a.hidden=a.hidden||{};a.hidden[kind]=[...H];saveAcc(a)};
  document.querySelectorAll('[data-mk]').forEach(b=>b.onclick=()=>{route.mk=b.dataset.mk;render()});
  document.querySelectorAll('[data-hc]').forEach(c=>c.onchange=()=>{if(c.checked)H.delete(c.dataset.hc);else H.add(c.dataset.hc);save()});
  $('#aon').onclick=()=>{H.clear();save();render()};$('#aoff').onclick=()=>{d.cats.forEach(c=>H.add(c.id));save();render()}}
function devMac(){let m=LS.get('devmac','');if(!m){const h=()=>Math.floor(Math.random()*256).toString(16).padStart(2,'0').toUpperCase();m='00:1A:79:'+h()+':'+h()+':'+h();LS.set('devmac',m)}return m}
function copyText(s){(navigator.clipboard?navigator.clipboard.writeText(s):Promise.reject()).then(()=>toast(t('copied'))).catch(()=>prompt(t('copy'),s))}
function viewAccount(){const a=accounts.find(x=>x.id===route.aid);if(!a)return back();const types=a.types||{live:1,movie:1,series:1};
  shell(A('edit_account'),`<div class="card"><label class="f">${A('account_name')}</label><input class="in" id="an" value="${esc(a.name)}">
     ${a.type==='xtream'?`<label class="f">${A('server_url')}</label><input class="in" id="sv" value="${esc(a.base)}" autocapitalize="off"><label class="f">${A('username')}</label><input class="in" id="us" value="${esc(a.user)}" autocapitalize="off"><label class="f">${A('password')}</label><input class="in" id="pw" type="password" value="${esc(a.pass)}">`
     :a.type==='stalker'?`<label class="f">${A('stalker_url')}</label><input class="in" id="po" value="${esc(a.portal)}" autocapitalize="off"><label class="f">${A('mac_address')}</label><input class="in" id="ma" value="${esc(a.mac)}" autocapitalize="characters">
       <details><summary class="f">${A('advanced')}</summary><label class="f">${A('stb_model')}</label><select class="in" id="mo">${STB.map(m=>`<option ${m===(a.model||'MAG250')?'selected':''}>${m}</option>`).join('')}</select>
       <label class="f">${A('serial_number')}</label><input class="in" id="sn" value="${esc(a.sn||'')}" autocapitalize="characters"><label class="f">${A('device_id')}</label><input class="in" id="di" value="${esc(a.devid||'')}" autocapitalize="off"></details>`
     :`<label class="f">${A('m3u_url')}</label><input class="in" id="mu" value="${esc(a.url)}" autocapitalize="off">`}
     <label class="f">${A('epg_url')}</label><input class="in" id="eu" value="${esc(a.epg||'')}" placeholder="https://…/epg.xml" autocapitalize="off"><p class="note">${A('epg_hint')}</p>
     <button class="btn" id="sv2">${A('save')}</button></div>
   <div class="shead">${A('menu_content_types')}</div><div class="sgroup glass">${[['live','#EF4444'],['movie','#F97316'],['series','#8B5CF6']].map(([k,c])=>sRow(kindIcon(k),c,A(tabA[k]),'',`<input type="checkbox" class="sw-in" data-ty2="${k}" ${types[k]?'checked':''}>`)).join('')}</div><div class="sfoot">${A('types_hint')}</div><div style="height:12px"></div>
   <div class="sgroup glass">${sRow('refresh','#3B82F6',A('menu_update'),A('menu_update_sub'),ic('chev','chev'),'id="rf"')}${sRow('folder','#F59E0B',A('manage_title'),'',ic('chev','chev'),'id="mg"')}${sRow('abo','#EAB308',A('m_abo'),'',ic('chev','chev'),'id="ab"')}</div>`,{back:true});
  document.querySelectorAll('[data-ty2]').forEach(c=>{c.closest('.srow').onclick=e=>{if(e.target!==c){c.checked=!c.checked;c.onchange()}}});document.querySelectorAll('[data-ty2]').forEach(c=>c.onchange=()=>{types[c.dataset.ty2]=c.checked?1:0;a.types=types;saveAcc(a)});
  $('#sv2').onclick=()=>{a.name=$('#an').value.trim()||a.name;const g=id=>$(id)&&$(id).value.trim();
    if(a.type==='xtream'){a.base=normBase(g('#sv'));a.user=g('#us');a.pass=$('#pw').value}
    else if(a.type==='stalker'){a.portal=g('#po');a.mac=g('#ma').toUpperCase();a.model=$('#mo').value;a.sn=g('#sn');a.devid=g('#di');a.token='';a.ep=''}
    else a.url=g('#mu');a.epg=g('#eu');delete XML[a.id];saveAcc(a);refreshAcc(a);toast(A('updated'))};
  $('#rf').onclick=()=>{refreshAcc(a);toast(A('updated'))};
  $('#mg').onclick=()=>{activeId=a.id;LS.set('active',a.id);go({tab:'home',view:'manage'})};$('#ab').onclick=()=>{activeId=a.id;LS.set('active',a.id);go({tab:'home',view:'abo'})}}
async function refreshAcc(a){delete DATA[a.id];delete XML[a.id];for(const k of ['live','movie','series']){delete fresh[a.id+':'+k];try{const c=await caches.open(LC);await c.delete('/lists/'+encodeURIComponent(a.id+':'+k))}catch(e){}}refreshSub(a)}

const TYI={xtream:['cloud','type_xtream'],stalker:['memory','type_mac'],m3u:['playlist','type_m3u']};
const typeIc=a=>(TYI[a.type]||TYI.m3u)[0],typeNm=a=>A((TYI[a.type]||TYI.m3u)[1]);
/* start screen = Android HomeScreen: logo, name, + and settings, "Accounts", rows with ⋮, "Manage accounts" */
function viewAccounts(){
  shell('Globale Player',`${installBanner()}<div class="ttl">${A('accounts')}</div>
   <div class="list">${accounts.map(a=>`<div class="row acc-row" tabindex="0" data-op="${a.id}"><div class="itile">${ic(typeIc(a))}</div>
     <div class="t"><b>${esc(a.name)}</b><span class="s">${typeNm(a)}${subText(a)?' · '+esc(subText(a).replace(t('subs')+': ','')):''}</span></div><button class="iconbtn dots" data-menu="${a.id}" aria-label="${A('cd_more')}">${ic('more')}</button></div>`).join('')}</div>
   <button class="btn" id="mga">${ic('settings')}${A('manage_accounts')}</button>`,{home:true});
  const ib=$('#inst');if(ib)ib.onclick=()=>{LS.set('hideInstall',true);ib.remove()};
  const ia=$('#instapp');if(ia)ia.onclick=async()=>{if(!instEv)return;instEv.prompt();try{await instEv.userChoice}catch(e){}instEv=null;render()};
  $('#mga').onclick=()=>go({tab:'accounts',view:'manageacc'});
  const open=id=>{activeId=id;LS.set('active',id);go({tab:'home'})};
  document.querySelectorAll('[data-op]').forEach(r=>{r.onclick=e=>{if(e.target.closest('[data-menu]'))return;open(r.dataset.op)};
    r.onkeydown=e=>{if(e.key==='Enter')open(r.dataset.op)};
    // swipe right = delete (asks first), swipe left = edit, like the Android app
    let x0=null;r.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
    r.addEventListener('touchmove',e=>{if(x0==null)return;const dx=e.touches[0].clientX-x0;r.style.transform=`translateX(${Math.max(-90,Math.min(90,dx))}px)`;r.style.background=dx>40?'#E5484D':dx<-40?'var(--acc)':''},{passive:true});
    r.addEventListener('touchend',e=>{const dx=(e.changedTouches[0].clientX-(x0==null?0:x0));x0=null;r.style.transform='';r.style.background='';const a=accounts.find(x=>x.id===r.dataset.op);
      if(dx>80)delAcc(a);else if(dx<-80)go({tab:'accounts',view:'account',aid:a.id})})});
  document.querySelectorAll('[data-menu]').forEach(b=>b.onclick=e=>{e.stopPropagation();accMenu(accounts.find(x=>x.id===b.dataset.menu),open)})}
function viewManageAcc(){
  shell(A('manage_accounts'),`<div class="list">${accounts.map(a=>`<div class="row acc-row"><div class="itile">${ic(typeIc(a))}</div><div class="t"><b>${esc(a.name)}</b><span class="s">${typeNm(a)}</span></div>
    <button class="iconbtn dots" data-ed="${a.id}" aria-label="${A('menu_edit')}">${ic('edit')}</button><button class="iconbtn dots" data-rm="${a.id}" style="color:var(--danger)" aria-label="${A('delete')}">${ic('del')}</button></div>`).join('')}</div>
    <button class="btn" id="addn">${ic('add')}${A('add_account')}</button><p class="note">${A('accounts_sub')}</p>`);
  document.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>go({tab:'accounts',view:'account',aid:b.dataset.ed}));
  document.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>delAcc(accounts.find(x=>x.id===b.dataset.rm)));
  $('#addn').onclick=()=>go({tab:'accounts',view:'add'})}
function delAcc(a){if(!a||!confirm(A('sure_title')+'\n'+A('delete_confirm').replace('%s',a.name)))return;accounts=accounts.filter(x=>x.id!==a.id);delete DATA[a.id];refreshAcc(a);if(activeId===a.id)activeId=accounts[0]&&accounts[0].id;
  LS.set('accounts',accounts.map(y=>({...y,token:''})));LS.set('active',activeId);render()}
/* ⋮ menu = Android AccountDialog */
function accMenu(a,open){const ty=a.types||{live:1,movie:1,series:1};
  sheet(a.name,[{icon:'playc',label:A('menu_open'),fn:()=>open(a.id)},
    {icon:'refresh',label:A('menu_update'),sub:A('menu_update_sub'),fn:()=>{refreshAcc(a);toast(A('updated'))}},
    {icon:'epg',label:A('menu_epg'),sub:a.epg||A('epg_hint'),fn:()=>{const u=prompt(A('epg_url')+'\n'+A('epg_hint'),a.epg||'');if(u==null)return;a.epg=u.trim();delete XML[a.id];saveAcc(a);toast(A('updated'))}},
    {icon:'edit',label:A('menu_edit'),fn:()=>go({tab:'accounts',view:'account',aid:a.id})},
    {icon:'text',label:A('menu_rename'),fn:()=>{const n=prompt(A('menu_rename'),a.name);if(n&&n.trim()){a.name=n.trim();saveAcc(a);render()}}},
    {icon:'folder',label:A('manage_title'),fn:()=>{activeId=a.id;LS.set('active',a.id);go({tab:'accounts',view:'manage'})}},
    {icon:'tune',label:A('menu_content_types'),sub:A('types_hint'),fn:()=>sheet(A('menu_content_types'),['live','movie','series'].map(k=>({icon:kindIcon(k),label:A(tabA[k]),on:!!ty[k],fn:()=>{ty[k]=ty[k]?0:1;a.types=ty;saveAcc(a);accMenu(a,open)}})),A('types_hint'))},
    {icon:'del',label:A('delete'),danger:true,fn:()=>delAcc(a)}],typeNm(a))}
/* add account = Android AddAccount screen */
function viewAdd(first){
  let type='stalker',m3uFile=null;
  const F=(id,label,ph,extra)=>`<label class="f">${esc(label)}</label><input class="in" id="${id}" placeholder="${esc(ph||'')}" autocapitalize="off" autocorrect="off" ${extra||''}>`;
  const body=()=>`${first?`<div class="hero"><img src="icons/icon-512.png" alt=""><h2>Globale Player</h2><div class="dimtxt">${t('welcome')}</div></div>`+installBanner():''}
   <div class="dimtxt" style="font-weight:600;margin-top:6px">${A('connection_type')}</div>
   <div class="seg">${['stalker','m3u','xtream'].map(k=>`<button data-ty="${k}" class="${type===k?'on':''}" style="min-height:52px;border-radius:16px">${A('type_'+k)}</button>`).join('')}</div>
   ${F('nm',A('account_name'),A('account_name_hint'),'autocomplete="off"')}
   ${type==='xtream'?F('sv',A('server_url'),'http://','inputmode="url"')+F('us',A('username'))+F('pw',A('password'),'','type="password"')
   :type==='stalker'?F('po',A('stalker_url'),'http://','inputmode="url"')+F('ma',A('mac_address'),'XX:XX:XX:XX:XX:XX','autocapitalize="characters"')+`<p class="note">${A('device_info')}: <b>${devMac()}</b> · <a href="#" id="usemac">${A('menu_open')==='Open'?'Use':'↵'}</a></p>
   <details><summary class="f" style="font-weight:600">${A('advanced')}</summary><label class="f">${A('stb_model')}</label><select class="in" id="mo">${STB.map(m=>`<option ${m==='MAG250'?'selected':''}>${m}</option>`).join('')}</select>
   ${F('sn',A('serial_number'),'','autocapitalize="characters"')}${F('di',A('device_id'))}</details><p class="note">${t('stalkernote')}</p>`
   :F('mu',A('m3u_url'),'https://','inputmode="url"')+`<label class="btn ghost" style="margin-top:14px">${m3uFile?esc(m3uFile.name):A('pick_m3u_file')}<input type="file" id="mf" accept=".m3u,.m3u8,audio/x-mpegurl,text/plain,*/*" hidden></label>`}
   <div id="ae"></div><button class="btn" id="sb">${A('save_account')}</button><p class="note">${t('disclaimer')}</p>`;
  const draw=()=>{shell(first?'Globale Player':A('add_account'),body(),{back:!first});
    document.querySelectorAll('[data-ty]').forEach(b=>b.onclick=()=>{type=b.dataset.ty;draw()});
    const ib=$('#inst');if(ib)ib.onclick=()=>{LS.set('hideInstall',true);ib.remove()};
    const um=$('#usemac');if(um)um.onclick=e=>{e.preventDefault();$('#ma').value=devMac()};
    const mf=$('#mf');if(mf)mf.onchange=e=>{m3uFile=e.target.files[0]||null;const nm=$('#nm').value;draw();$('#nm').value=nm||(m3uFile?m3uFile.name.replace(/\.[^.]+$/,''):'')};
    $('#sb').onclick=async()=>{const a={id:'a'+Date.now(),type,name:$('#nm').value.trim()};
      $('#ae').innerHTML='<div class="spin"></div>';
      try{if(type==='xtream'){a.base=normBase($('#sv').value);a.user=$('#us').value.trim();a.pass=$('#pw').value;
          const j=await getJSON(xApi(a,''));if(!j||!j.user_info||j.user_info.auth===0)throw new NetErr('errlogin');a.name=a.name||(j.server_info&&j.server_info.url)||a.user;}
        else if(type==='stalker'){a.portal=$('#po').value.trim();a.mac=$('#ma').value.trim().toUpperCase();a.model=$('#mo').value;a.sn=$('#sn').value.trim();a.devid=$('#di').value.trim();if(!/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(a.mac))throw new NetErr('errlogin');
          await stkLogin(a);a.name=a.name||(a.portal.replace(/^https?:\/\//,'').split('/')[0]);}
        else if(m3uFile&&!$('#mu').value.trim()){const c=await caches.open('gp-lists');await c.put('/m3ufile/'+encodeURIComponent(a.id),new Response(await m3uFile.text()));a.url='local:'+a.id;a.name=a.name||m3uFile.name.replace(/\.[^.]+$/,'');}
        else{a.url=$('#mu').value.trim();if(!/^https?:/i.test(a.url))a.url='http://'+a.url;await getText(a.url).then(()=>{});a.name=a.name||a.url.replace(/^https?:\/\//,'').split('/')[0]||'M3U';}
        accounts.push(a);activeId=a.id;LS.set('accounts',accounts);LS.set('active',activeId);stack=[{tab:'accounts'}];history.pushState({gp:1},'');route={tab:'home'};render();
      }catch(e){$('#ae').innerHTML=errBox(e)}};};
  draw();
}
/* Settings = Android SettingsScreen: grouped glass cards with round colored icons */
function sRow(icon,color,title,sub,right,attr){return `<div class="srow" tabindex="0" ${attr||''}><div class="sic" style="--c:${color}">${ic(icon)}</div><div class="st"><b>${esc(title)}</b>${sub?`<span>${esc(sub)}</span>`:''}</div>${right||''}</div>`}
const ck=on=>on?ic('check'):'';
function sGroup(head,rows,foot){return `${head?`<div class="shead">${esc(head)}</div>`:''}<div class="sgroup glass">${rows}</div>${foot?`<div class="sfoot">${esc(foot)}</div>`:''}`}
function viewSettings(){
  const th=curTheme(),mode=LS.get('mode','dark'),st=LS.get('style','3d'),pl=LS.get('player','builtin'),pin=LS.get('pin','');
  const sw=(id,on)=>`<input type="checkbox" class="sw-in" id="${id}" ${on?'checked':''}>`;
  shell(A('tab_settings'),
   sGroup(A('set_appearance'),[['system','contrast','#3B82F6','mode_system'],['light','sun','#F59E0B','mode_light'],['dark','moon','#6366F1','mode_dark']].map(([k,i,c,l])=>sRow(i,c,A(l),'',ck(mode===k),`data-mode="${k}"`)).join(''),A('appearance_sub'))+
   sGroup(A('set_style'),[['classic','list','#64748B','style_classic'],['modern','dash','#14B8A6','style_modern'],['3d','cube','#EC4899','style_3d']].map(([k,i,c,l])=>sRow(i,c,A(l),A(l+'_sub'),ck(st===k),`data-style="${k}"`)).join(''),A('style_sub'))+
   `<div class="shead">${esc(A('set_colors'))}</div>
   <div class="card"><h3>${ic('palette')}${A('theme')}</h3><div class="themes">${Object.entries(THEMES).map(([k,P])=>`<div class="th ${k===th?'on':''}" data-th="${k}" style="background:${P[2]};border-color:${k===th?P[4]:''}"><div class="dot" style="background:linear-gradient(135deg,${P[7]},${P[8]});color:${P[5]}">${k===th?ic('check'):''}</div>${A(P[0])}</div>`).join('')}</div></div>
   <div class="card"><h3>${ic('text')}${A('ui_size')}</h3><div class="seg">${[['s','size_small'],['m','size_medium'],['l','size_large'],['xl','size_xl']].map(([k,l])=>`<button data-ui="${k}" class="${k===LS.get('ui','m')?'on':''}">${A(l)}</button>`).join('')}</div></div>
   <div class="card"><h3>${ic('lang')}${A('language')}</h3><div class="langs">${LANGS.map(([k,f,n])=>`<div class="${k===lang?'on':''}" data-lang="${k}"><div class="fl">${f}</div>${n}</div>`).join('')}</div></div>`+
   sGroup(A('set_player'),sRow('series','#3B82F6',A('player_builtin'),'',ck(pl==='builtin'),'data-pl="builtin"')+extList().map((k,n)=>sRow('ext',['#F97316','#EF4444','#10B981','#8B5CF6'][n%4],k==='vlc'?A('player_vlc'):EXT[k],k==='vlc'?A('player_vlc_sub'):t('pvlcsub'),ck(pl===k),`data-pl="${k}"`)).join(''),A('player_sub'))+
   sGroup(A('set_playback'),sRow('playc','#22C55E',A('bg_play'),A('bg_play_sub'),sw('bgp',LS.get('bgplay',true)))+sRow('next','#10B981',A('autoplay_next'),'',sw('an2',LS.get('autonext',true)))+sRow('pip','#0EA5E9',A('pip_title'),'',sw('pp',LS.get('pip',true))),A('playback_sub'))+
   sGroup(A('set_history'),sRow('history','#A855F7',A('history_track'),'',sw('hi',LS.get('history',true))),A('history_sub'))+
   `<div class="shead">${esc(A('device_info'))}</div><div class="card"><div class="copyrow"><div style="flex:1"><div class="dimtxt" style="margin:0">${A('mac_address')}</div><div class="v">${devMac()}</div></div><button id="cpm" aria-label="${A('copy')}">${ic('copy')}</button></div><p class="note" style="margin:8px 0 0">${A('mac_note')}</p></div>
   <div class="shead">${esc(A('set_privacy'))}</div><div class="card"><h3>${ic('lock')}${A('pin_title')}</h3><p class="note" style="margin:0">${A('pin_note')}</p><button class="btn ghost" id="pin">${A(pin?'pin_change':'pin_create')}</button>${pin?`<button class="btn text" id="pinrm">${A('pin_remove')}</button>`:''}</div>
   <div class="shead">${esc(A('set_storage'))}</div><div class="card"><button class="btn ghost" id="cc" style="margin-top:0">${A('clear_cache')}</button><p class="note">${A('storage_sub')}</p></div>
   <div class="card" style="text-align:center"><img src="icons/icon-192.png" alt="" style="width:56px;height:56px;border-radius:16px"><div style="font-weight:800;font-size:17px;margin-top:6px">Globale Player Web</div><div class="dimtxt">${A('version').replace('%s',VER)}</div><a class="btn ghost" style="margin-top:10px;display:inline-flex" target="_blank" rel="noopener" href="https://arslanavdo355-sys.github.io/Globale.tv-updates/app/guide/${lang==='en'?'':lang+'/'}">📖 ${({en:'How-to guide',tr:'Kullanım rehberi',de:'Anleitung',fr:"Guide d'utilisation",es:'Guía de uso',it:'Guida',nl:'Handleiding',ru:'Инструкция',ar:'دليل الاستخدام'})[lang]||'Guide'}</a><p class="note">${t('disclaimer')}</p></div>`,{back:accounts.length>0});
  const on=(sel,fn)=>document.querySelectorAll(sel).forEach(b=>{b.onclick=()=>fn(b);b.onkeydown=e=>{if(e.key==='Enter')fn(b)}});
  on('[data-mode]',b=>{LS.set('mode',b.dataset.mode);render()});
  on('[data-style]',b=>{LS.set('style',b.dataset.style);render()});
  on('[data-th]',b=>{LS.set('theme',b.dataset.th);render()});
  on('[data-lang]',b=>{lang=b.dataset.lang;LS.set('lang',lang);render()});
  on('[data-ui]',b=>{LS.set('ui',b.dataset.ui);render()});
  on('[data-pl]',b=>{LS.set('player',b.dataset.pl);render()});
  // a tap anywhere on a switch row flips the switch
  document.querySelectorAll('.srow .sw-in').forEach(c=>{c.closest('.srow').onclick=e=>{if(e.target!==c){c.checked=!c.checked;c.onchange()}}});
  $('#bgp').onchange=()=>LS.set('bgplay',$('#bgp').checked);
  $('#an2').onchange=()=>LS.set('autonext',$('#an2').checked);
  $('#pp').onchange=()=>LS.set('pip',$('#pp').checked);
  $('#hi').onchange=()=>{const c=$('#hi').checked;LS.set('history',c);if(!c){LS.set('recent',[]);LS.set('pos',{})}};
  $('#cpm').onclick=()=>copyText(devMac());
  const pr=$('#pinrm');if(pr)pr.onclick=()=>{if(prompt(A('pin_enter'))!==LS.get('pin',''))return toast(A('pin_wrong'));LS.set('pin','');render()};
  $('#cc').onclick=async()=>{for(const a of accounts)await refreshAcc(a);toast(A('cache_cleared'))};
  $('#pin').onclick=()=>{const old=LS.get('pin','');if(old&&prompt(A('pin_enter'))!==old)return toast(A('pin_wrong'));const n=prompt(A('pin_create_note'))||'';if(!n)return;if(!/^\d{4,}$/.test(n)||prompt(A('pin_repeat'))!==n)return toast(A('pin_mismatch'));LS.set('pin',n);unlocked=false;render()};
}

if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{});
render();
/* anonymous counter for the control center: one random id per browser, no personal data */
if(/github\.io$/.test(location.hostname))try{let id=LS.get('sid','');if(!id){id='web-'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);LS.set('sid',id)}
  const pwa=navigator.standalone||matchMedia('(display-mode: standalone)').matches;const body=JSON.stringify({id,ev:'open',v:'web-'+VER+(pwa?'-pwa':'')});
  const u='https://globale-stats.onrender.com/api/ping';if(!(navigator.sendBeacon&&navigator.sendBeacon(u,body)))fetch(u,{method:'POST',body,mode:'no-cors',keepalive:true}).catch(()=>{})}catch(e){}
if(accounts.some(a=>a.type==='stalker'))fetch(SP+'/ping').catch(()=>{}); // wake the relay early
})();
