var C='me-v20261222b';
self.addEventListener('install',function(e){self.skipWaiting()});
self.addEventListener('activate',function(e){
  e.waitUntil(
    caches.keys().then(function(n){
      return Promise.all(n.map(function(c){
        if(c!==C) return caches.delete(c);
      }));
    }).then(function(){return self.clients.claim()})
  );
});
self.addEventListener('fetch',function(e){
  if(e.request.url.indexOf('supabase.co')>-1 || e.request.method!=='GET') return;
  e.respondWith(
    fetch(e.request).then(function(r){
      var c=r.clone();
      caches.open(C).then(function(cache){cache.put(e.request,c)});
      return r;
    }).catch(function(){return caches.match(e.request)})
  );
});
