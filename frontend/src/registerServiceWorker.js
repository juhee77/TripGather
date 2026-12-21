/**
 * 서비스 워커 등록.
 *
 * 두 가지 조건에서만 등록한다.
 *  - 프로덕션 빌드: 개발 중에는 캐시가 끼어들면 고친 코드가 바로 안 보인다.
 *  - 보안 컨텍스트(https 또는 localhost): 브라우저가 그 밖에서는 등록을 거부한다.
 *    같은 와이파이의 http://192.168.x.x 로 열면 여기에 해당해, 홈 화면 추가와
 *    전체화면 실행은 되지만 오프라인 캐시는 동작하지 않는다.
 */
export function registerServiceWorker() {
  if (!import.meta.env.PROD) return;
  if (!('serviceWorker' in navigator)) return;
  if (!window.isSecureContext) {
    console.info('[PWA] 보안 컨텍스트가 아니라 오프라인 캐시를 켜지 않는다. (https 또는 localhost 필요)');
    return;
  }

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.warn('[PWA] 서비스 워커 등록 실패', error);
    });
  });
}
