// Solo emite instantáneas confirmadas por el servicio, consultadas con la
// identidad de cada suscriptor. No retransmite acks, tokens ni invitaciones.
export function createRoomEvents({rooms,now,maxStreams,maxStreamsPerGuest,heartbeatMs = 15_000,maxBlockedMs=30_000}) {
  const streams = new Set();
  let closed=false;

  function remove(stream, end = false) {
    streams.delete(stream);
    if (end && !stream.response.destroyed) stream.response.end();
  }

  function write(stream, value) {
    const response = stream.response;
    if (response.destroyed || response.writableEnded) {
      remove(stream);
      return false;
    }
    try {
      if (stream.blocked) {
        // Una instantánea grande puede superar el buffer por sí sola. Se
        // admite ese envío, pero no se acumula un segundo mientras drena.
        remove(stream);
        response.destroy();
        return false;
      }
      stream.blocked = !response.write(value);
      if (stream.blocked) stream.blockedAt=now();
      return true;
    } catch {
      remove(stream);
      response.destroy();
      return false;
    }
  }

  function event(stream, type, data) {
    return write(stream,'event: '+type+'\ndata: '+JSON.stringify({type,...data})+'\n\n');
  }

  function valid(stream) {
    if (now() < stream.identity.expiresAt) return true;
    event(stream,'room.unavailable',{error:'UNAUTHORIZED'});
    remove(stream,true);
    return false;
  }

  function refresh(stream) {
    if (!valid(stream)) return;
    const result = rooms.snapshot(stream.identity.subject,stream.roomId);
    if (!result.accepted) {
      event(stream,'room.unavailable',{error:result.error});
      remove(stream,true);
      return;
    }
    if (result.seq <= stream.seq) return;
    stream.seq = result.seq;
    if (event(stream,'room.snapshot',result) && result.snapshot.status === 'closed') {
      remove(stream,true);
    }
  }

  const timer = setInterval(()=>{
    for (const stream of streams) {
      if (stream.blocked && now()-stream.blockedAt>=maxBlockedMs) {
        remove(stream);
        stream.response.destroy();
      } else if (valid(stream) && !stream.blocked) write(stream,': heartbeat\n\n');
    }
  },heartbeatMs);
  timer.unref();

  function subscribe(identity,roomId,response) {
    const count = [...streams].filter(stream=>stream.identity.subject===identity.subject).length;
    if (closed || streams.size >= maxStreams || count >= maxStreamsPerGuest) return false;
    const stream = {identity,roomId,response,seq:0,blocked:false};
    response.writeHead(200,{
      'Content-Type':'text/event-stream; charset=utf-8',
      'Cache-Control':'no-cache, no-store, no-transform',
      'X-Accel-Buffering':'no',
      Connection:'keep-alive'
    });
    response.flushHeaders();
    streams.add(stream);
    response.on('drain',()=>{stream.blocked=false;});
    response.once('close',()=>remove(stream));
    response.once('error',()=>remove(stream));
    refresh(stream);
    return true;
  }

  function publish(roomId) {
    for (const stream of streams) {
      if (stream.roomId===roomId) refresh(stream);
    }
  }

  // Posición en vivo: no se guarda y se omite a quien todavía esté vaciando su búfer.
  function presence(roomId,data) {
    for (const stream of streams) {
      if (stream.roomId===roomId && !stream.blocked && valid(stream)) event(stream,'room.presence',{presence:data});
    }
  }

  function close() {
    closed=true;
    clearInterval(timer);
    for (const stream of streams) remove(stream,true);
  }

  return Object.freeze({subscribe,publish,presence,close,count:()=>streams.size});
}
