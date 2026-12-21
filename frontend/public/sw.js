/*
 * TripGather 서비스 워커.
 *
 * 하는 일은 둘뿐이다.
 *  1. 화면 이동(navigation)은 네트워크를 먼저 쓰고, 끊기면 캐시해 둔 앱 껍데기를 보여준다.
 *  2. 빌드 산출물(/assets/*, 아이콘)은 캐시를 먼저 쓴다. 파일명에 해시가 붙어 있어
 *     내용이 바뀌면 이름이 바뀌므로 캐시가 낡을 일이 없다.
 *
 * API 응답은 캐시하지 않는다. 모임 정원이나 채팅처럼 바로 바뀌는 값을 캐시하면
 * 지난 화면을 현재처럼 보여주게 된다. 백엔드는 출처가 달라 아래 조건에서 자연히 빠진다.
 *
 * skipWaiting 을 부르지 않는다. 새 워커는 기다렸다가 앱을 완전히 다시 열 때 넘겨받는다.
 * 쓰는 도중에 교체하면 이미 열린 화면이 사라진 청크를 불러오다 깨질 수 있다.
 */
const VERSION = 'v1';
const SHELL_CACHE = `tripgather-shell-${VERSION}`;
const ASSET_CACHE = `tripgather-assets-${VERSION}`;
const SHELL_URL = '/index.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.add(SHELL_URL))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('tripgather-') && key !== SHELL_CACHE && key !== ASSET_CACHE)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // 다른 출처(백엔드 API, 지도 타일, 폰트 CDN)는 건드리지 않는다.
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(SHELL_CACHE).then((cache) => cache.put(SHELL_URL, copy));
          return response;
        })
        .catch(() => caches.match(SHELL_URL).then((cached) => cached || Response.error()))
    );
    return;
  }

  const isBuildAsset = url.pathname.startsWith('/assets/')
    || /\.(?:png|svg|ico|woff2?)$/.test(url.pathname);
  if (!isBuildAsset) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(ASSET_CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
