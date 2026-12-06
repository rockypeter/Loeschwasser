const V='ffw-v9', TILES='ffw-tiles-v1', MAX_TILES=4000;
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(['./','index.html','manifest.webmanifest','fb-sync.js','icon-192.png','icon-512.png','tailwind.css','leaflet/leaflet.js','leaflet/leaflet.css','fontawesome/css/all.min.css','fontawesome/webfonts/fa-solid-900.woff2','fontawesome/webfonts/fa-regular-400.woff2','qrcode.js','pdf/jspdf.umd.min.js','pdf/jspdf.plugin.autotable.min.js','wehren.json'].map(u=>c.add(u).catch(()=>{})))).catch(()=>{}).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==V&&n!==TILES).map(n=>caches.delete(n)))).then(()=>self.clients.claim()));});
async function trim(c,max){const k=await c.keys();if(k.length>max)await Promise.all(k.slice(0,k.length-max).map(x=>c.delete(x)));}
async function swr(req,name,max){
  const c=await caches.open(name), hit=await c.match(req);
  const net=fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque')){c.put(req,r.clone()).then(()=>max&&trim(c,max));}return r;}).catch(()=>hit);
  return hit||net;
}
// App-Dateien und Punkteliste: immer erst das Netz (max. 4 s), sonst gespeicherte Kopie -> neue Version sofort aktiv
async function networkFirst(req){
  const c=await caches.open(V);
  try{
    const r=await Promise.race([fetch(req,{cache:'no-cache'}),new Promise((_,rej)=>setTimeout(()=>rej(new Error('Timeout')),4000))]);
    if(r&&r.ok)c.put(req,r.clone());
    return r;
  }catch(e){return (await c.match(req))||(await c.match('index.html'))||Response.error();}
}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||/overpass|api\.openstreetmap\.org|web3forms|firebasedatabase|firebaseio|googleapis\.com/.test(u.host))return;
  if(u.origin===location.origin&&(e.request.mode==='navigate'||/(\.html|points\.json|manifest\.webmanifest|fb-sync\.js|firebase-config\.js|tailwind\.css|wehren\.json|\/)$/.test(u.pathname)))return e.respondWith(networkFirst(e.request));
  const tile=/tile\.openstreetmap\.org|geobasis-bb\.de/.test(u.host);
  e.respondWith(swr(e.request,tile?TILES:V,tile?MAX_TILES:0));
});
