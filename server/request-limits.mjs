// Ventana fija acotada en memoria. Al llenarse el registro, no se admiten
// nuevas claves hasta la siguiente ventana; no se expulsan claves activas.
export function createRateLimiter({now = Date.now, limit, maxKeys = 1024, windowMs = 60_000}) {
  let windowStart = now();
  const counts = new Map();

  return key => {
    const time = now();
    if (time < windowStart || time - windowStart >= windowMs) {
      counts.clear();
      windowStart = time;
    }
    const count = counts.get(key) ?? 0;
    if (!counts.has(key) && counts.size >= maxKeys) return false;
    if (count >= limit) return false;
    counts.set(key,count+1);
    return true;
  };
}

export const MAX_BODY_BYTES = 32_768;

export class HttpError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

// Se limita el tamaño recibido, no solamente el objeto tras parsear el JSON.
export function readJson(req, maxBytes = MAX_BODY_BYTES, timeoutMs = 5000) {
  if (req.headers['content-encoding']!==undefined && req.headers['content-encoding']!=='identity')
    return Promise.reject(new HttpError(415,'UNSUPPORTED_MEDIA_TYPE'));
  if (!/^application\/json(?:\s*;\s*charset\s*=\s*utf-8)?$/i.test(req.headers['content-type'] ?? '')) {
    return Promise.reject(new HttpError(415,'UNSUPPORTED_MEDIA_TYPE'));
  }
  if (Number(req.headers['content-length']) > maxBytes) {
    return Promise.reject(new HttpError(413,'PAYLOAD_TOO_LARGE'));
  }
  return new Promise((resolve,reject) => {
    const chunks = [];
    let size = 0;
    let settled = false;
    const cleanup = () => {
      clearTimeout(timer);
      req.off('data',onData);
      req.off('end',onEnd);
      req.off('error',onError);
      req.off('aborted',onError);
    };
    function finish(error,value) {
      if (settled) return;
      settled = true;
      cleanup();
      if (error) reject(error);
      else resolve(value);
    }
    function onData(chunk) {
      size += chunk.length;
      if (size > maxBytes) {
        finish(new HttpError(413,'PAYLOAD_TOO_LARGE'));
        req.resume();
        return;
      }
      chunks.push(chunk);
    }
    function onEnd() {
      try {
        const source = new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks));
        finish(null,JSON.parse(source));
      } catch {
        finish(new HttpError(400,'INVALID_JSON'));
      }
    }
    function onError() {
      finish(new HttpError(400,'INVALID_REQUEST'));
    }
    const timer=setTimeout(()=>finish(new HttpError(408,'REQUEST_TIMEOUT')),timeoutMs);
    timer.unref();
    req.on('data',onData);
    req.once('end',onEnd);
    req.once('error',onError);
    req.once('aborted',onError);
  });
}
