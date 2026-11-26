// CloudFront Function (viewer request) do site Porcê — fase 2 (AWS).
// 1. porce.com.br → www.porce.com.br (301)
// 2. Redirecionamentos do site antigo (gerados de redirects.csv por scripts/redirects.mjs)
// 3. URLs sem barra → com barra, e /pasta/ → /pasta/index.html (o S3 privado não resolve índice)
// Runtime: cloudfront-js-2.0
var HOST = 'www.porce.com.br';
// <redirects>
var MAPA = {
  "/pagina-exemplo": "/",
  "/ola-mundo": "/blog/",
  "/feed": "/blog/",
  "/comments/feed": "/blog/",
  "/category/sem-categoria": "/blog/",
  "/home": "/"
};
var QUERY = {"page_id":{"2":"/"},"p":{"1":"/blog/"}};
// </redirects>

function redirecionar(destino) {
  return { statusCode: 301, statusDescription: 'Moved Permanently', headers: { location: { value: destino }, 'cache-control': { value: 'max-age=3600' } } };
}

function handler(event) {
  var req = event.request;
  var host = req.headers.host ? req.headers.host.value : '';
  var uri = req.uri;

  if (host && host !== HOST && host.indexOf('porce.com.br') !== -1) {
    return redirecionar('https://' + HOST + uri);
  }
  // Endereços curtos do WordPress (?page_id=2, ?p=1) na home
  if (uri === '/' && req.querystring) {
    for (var k in QUERY) {
      var q = req.querystring[k];
      if (q && QUERY[k][q.value]) return redirecionar(QUERY[k][q.value]);
    }
  }
  var semBarra = uri.length > 1 && uri.charAt(uri.length - 1) === '/' ? uri.slice(0, -1) : uri;
  if (MAPA[semBarra]) return redirecionar(MAPA[semBarra]);

  if (uri.indexOf('/api/') === 0) return req;
  var ultimo = uri.split('/').pop();
  if (uri.charAt(uri.length - 1) === '/') req.uri = uri + 'index.html';
  else if (ultimo.indexOf('.') === -1) return redirecionar(uri + '/');
  return req;
}
