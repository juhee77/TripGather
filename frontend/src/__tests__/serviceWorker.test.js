import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

/**
 * public/sw.js 는 번들을 타지 않아 import 할 수 없다.
 * 가짜 ServiceWorkerGlobalScope 안에서 실행해 fetch 핸들러의 판단을 직접 확인한다.
 *
 * 특히 "API 응답을 캐시하지 않는다"는 약속이 중요하다. 모임 정원이나 채팅처럼
 * 바로 바뀌는 값이 캐시되면 지난 화면이 현재처럼 보인다.
 */
function loadServiceWorker() {
  const source = readFileSync(path.resolve(process.cwd(), 'public/sw.js'), 'utf8');

  const listeners = {};
  const cacheStore = new Map();
  const putCalls = [];

  const fakeCache = {
    add: async () => {},
    put: async (req, res) => {
      putCalls.push(typeof req === 'string' ? req : req.url);
      cacheStore.set(typeof req === 'string' ? req : req.url, res);
    },
    match: async (req) => cacheStore.get(typeof req === 'string' ? req : req.url),
  };

  const self = {
    location: { origin: 'https://tripgather.example.com' },
    addEventListener: (type, handler) => { listeners[type] = handler; },
    clients: { claim: async () => {} },
  };

  const context = {
    self,
    caches: {
      open: async () => fakeCache,
      keys: async () => [],
      delete: async () => true,
      match: async (req) => cacheStore.get(typeof req === 'string' ? req : req.url),
    },
    fetch: async () => ({ ok: true, type: 'basic', clone: () => ({}) }),
    Response: { error: () => ({ error: true }) },
    URL,
    Promise,
    console,
  };
  context.self = self;
  vm.createContext(context);
  vm.runInContext(source, context);

  return { listeners, putCalls, cacheStore, context };
}

/** fetch 이벤트를 흉내 낸다. respondWith 가 불렸는지로 "가로챘는지"를 판단한다. */
function fireFetch(listeners, request) {
  let responded = false;
  listeners.fetch({ request, respondWith: () => { responded = true; } });
  return responded;
}

describe('서비스 워커', () => {
  let sw;

  beforeEach(() => {
    sw = loadServiceWorker();
  });

  it('install·activate·fetch 핸들러를 등록한다', () => {
    expect(Object.keys(sw.listeners).sort()).toEqual(['activate', 'fetch', 'install']);
  });

  it('백엔드 API 요청은 가로채지 않는다', () => {
    const responded = fireFetch(sw.listeners, {
      method: 'GET',
      mode: 'cors',
      url: 'https://api.tripgather.example.com/api/gatherings',
    });
    expect(responded).toBe(false);
  });

  it('같은 출처여도 API 가 아닌 빌드 산출물만 캐시한다', () => {
    expect(fireFetch(sw.listeners, {
      method: 'GET', mode: 'cors',
      url: 'https://tripgather.example.com/assets/index-abc123.js',
    })).toBe(true);

    // 해시 없는 임의 경로는 건드리지 않는다.
    expect(fireFetch(sw.listeners, {
      method: 'GET', mode: 'cors',
      url: 'https://tripgather.example.com/api/users/me',
    })).toBe(false);
  });

  it('화면 이동 요청은 가로채 오프라인 대비 껍데기를 쓴다', () => {
    expect(fireFetch(sw.listeners, {
      method: 'GET', mode: 'navigate',
      url: 'https://tripgather.example.com/gather',
    })).toBe(true);
  });

  it('GET 이 아닌 요청은 절대 가로채지 않는다', () => {
    expect(fireFetch(sw.listeners, {
      method: 'POST', mode: 'cors',
      url: 'https://tripgather.example.com/api/gatherings',
    })).toBe(false);
  });

  it('지도 타일·폰트 같은 외부 출처는 건드리지 않는다', () => {
    expect(fireFetch(sw.listeners, {
      method: 'GET', mode: 'no-cors',
      url: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
    })).toBe(false);
  });
});
