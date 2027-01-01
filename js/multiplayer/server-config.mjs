export const PUBLISHED_SERVER = 'https://tierrasquebradasjuegodemesa-production.up.railway.app';
export const LOCAL_SERVER = 'http://127.0.0.1:8080';

export const defaultServerUrl = hostname =>
  ['localhost', '127.0.0.1', '[::1]'].includes(hostname) ? LOCAL_SERVER : PUBLISHED_SERVER;
