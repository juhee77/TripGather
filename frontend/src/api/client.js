/**
 * 백엔드 주소를 정한다.
 *
 * VITE_API_BASE_URL 이 있으면 그 값을 쓴다. 다만 그 값이 localhost 를 가리키는데
 * 화면 자체는 다른 호스트에서 열렸다면(같은 와이파이의 휴대폰에서 http://192.168.x.x:5173
 * 으로 접속한 경우) 그 설정은 성립하지 않는다. 휴대폰의 localhost 는 휴대폰 자신이다.
 * 이때는 화면을 띄운 호스트의 8080 포트로 바꿔 잡고 콘솔에 알린다.
 */
function resolveApiBase() {
  const configured = import.meta.env.VITE_API_BASE_URL;
  const pageHost = typeof window !== 'undefined' ? window.location.hostname : '';
  const isLoopback = (host) => host === 'localhost' || host === '127.0.0.1' || host === '[::1]';

  if (configured) {
    const pointsAtLoopback = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|$|\/)/.test(configured);
    if (!pointsAtLoopback || !pageHost || isLoopback(pageHost)) {
      return configured;
    }
    const port = new URL(configured).port || '8080';
    const fallback = `${window.location.protocol}//${pageHost}:${port}`;
    console.info(`[API] VITE_API_BASE_URL 이 localhost 를 가리켜 이 기기에서는 쓸 수 없다. ${fallback} 로 대신 붙는다.`);
    return fallback;
  }

  if (pageHost) {
    return `${window.location.protocol}//${pageHost}:8080`;
  }
  return 'http://localhost:8080';
}

const API_BASE = resolveApiBase();

export function apiUrl(path) {
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return path.startsWith('/') ? `${API_BASE}${path}` : `${API_BASE}/${path}`;
}

export async function authFetch(url, options = {}) {
  const token = localStorage.getItem('token');
  const headers = {
    ...options.headers,
  };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(apiUrl(url), {
    ...options,
    headers,
  });

  if (res.status === 401) {
    localStorage.removeItem('token');
    // 토큰 만료 시 로그인 페이지로 강제 이동 및 알림
    if (window.location.pathname !== '/login') {
      alert('로그인이 만료되었습니다. 다시 로그인해 주세요.');
      window.location.href = '/login';
    }
  }

  return res;
}

export { API_BASE };

const client = {
  get: async (url, config = {}) => {
    let targetUrl = url;
    if (config.params) {
      const searchParams = new URLSearchParams();
      Object.entries(config.params).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          searchParams.append(key, val);
        }
      });
      const query = searchParams.toString();
      if (query) targetUrl += (targetUrl.includes('?') ? '&' : '?') + query;
    }
    const res = await authFetch(targetUrl, { method: 'GET', ...config });
    const data = res.status !== 204 ? await res.json() : null;
    return { data, status: res.status };
  },
  post: async (url, body, config = {}) => {
    const res = await authFetch(url, { method: 'POST', body: JSON.stringify(body), ...config });
    const data = res.status !== 204 ? await res.json() : null;
    return { data, status: res.status };
  },
  put: async (url, body, config = {}) => {
    const res = await authFetch(url, { method: 'PUT', body: JSON.stringify(body), ...config });
    const data = res.status !== 204 ? await res.json() : null;
    return { data, status: res.status };
  },
  patch: async (url, body, config = {}) => {
    const res = await authFetch(url, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined, ...config });
    const data = res.status !== 204 ? await res.json() : null;
    return { data, status: res.status };
  },
  delete: async (url, config = {}) => {
    const res = await authFetch(url, { method: 'DELETE', ...config });
    const data = res.status !== 204 ? await res.json().catch(() => null) : null;
    return { data, status: res.status };
  }
};

export default client;

