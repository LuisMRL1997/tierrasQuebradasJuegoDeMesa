// SSE sobre fetch: permite Authorization sin poner credenciales en la URL.
export async function readRoomEvents(body, onEvent, onActivity = () => {}) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '', type = '', data = [];
  let size = 0;
  function line(value) {
    if (!value) {
      if (data.length) onEvent({type:type || 'message',data:JSON.parse(data.join('\n'))});
      type = ''; data = []; size = 0;
      return;
    }
    if (value.startsWith(':')) return;
    const colon = value.indexOf(':');
    const field = colon < 0 ? value : value.slice(0,colon);
    const content = colon < 0 ? '' : value.slice(colon+1).replace(/^ /,'');
    if (field==='event') type = content;
    if (field==='data') {
      size += content.length;
      if (size>4*1024*1024) throw new Error('Evento demasiado grande');
      data.push(content);
    }
  }
  try {
    while (true) {
      const {done,value} = await reader.read();
      if (done) return; // Un evento sin línea vacía de cierre no se aplica.
      onActivity();
      buffer += decoder.decode(value,{stream:true});
      // Conservar un CR final hasta saber si forma parte de CRLF.
      let match;
      while ((match=/\r\n|\n|\r(?!$)/.exec(buffer))) {
        line(buffer.slice(0,match.index));
        buffer=buffer.slice(match.index+match[0].length);
      }
      if (buffer.length>4*1024*1024) throw new Error('Línea demasiado grande');
    }
  } finally {
    try { await reader.cancel(); } catch { /* el transporte ya se cerró */ }
    reader.releaseLock();
  }
}
