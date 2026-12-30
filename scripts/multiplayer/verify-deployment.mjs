import {randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

function exactOrigin(raw,provider=false) {
  const url=new URL(raw);
  if (url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||
      url.search||url.hash||raw!==url.origin||
      (provider&&(!/^[a-z0-9][a-z0-9-]*\.(?:onrender\.com|up\.railway\.app)$/.test(url.hostname)||url.port)))
    throw new Error('Origen HTTPS inválido');
  return url.origin;
}
function ensure(condition,step) {
  if (!condition) throw new Error('Verificación fallida: '+step);
}

async function expectJson(response,status,step) {
  ensure(response.status===status,step+' (HTTP)');
  try {
    return await response.json();
  } catch {
    throw new Error('Verificación fallida: '+step+' (JSON)');
  }
}

async function firstSnapshot(response,expected) {
  ensure(response.ok&&response.headers.get('content-type')?.startsWith('text/event-stream'),'cabecera SSE');
  const reader=response.body?.getReader();
  ensure(reader,'cuerpo SSE');
  const decoder=new TextDecoder();
  let buffer='';
  try {
    while (true) {
      const {done,value}=await reader.read();
      ensure(!done,'stream SSE cerrado antes del snapshot');
      buffer+=decoder.decode(value,{stream:true});
      ensure(buffer.length<=262144,'límite de snapshot de prueba');
      let split;
      while ((split=buffer.indexOf('\n\n'))>=0) {
        const event=buffer.slice(0,split);
        buffer=buffer.slice(split+2);
        if (!event.startsWith('event: room.snapshot\n')) continue;
        const line=event.split('\n').find(value=>value.startsWith('data: '));
        ensure(line,'evento SSE');
        const result=JSON.parse(line.slice(6));
        ensure(result.snapshot?.id===expected.id&&result.snapshot?.seq===expected.seq,'snapshot SSE');
        return;
      }
    }
  } finally {
    await reader.cancel().catch(()=>{});
    reader.releaseLock();
  }
}

// Sin credenciales salvo la prueba SSE expresamente solicitada. No registrar
// nombres, claves, tokens, invitaciones, ID de sala o respuestas de Supabase.
export async function verifyDeployment({serverOrigin,frontendOrigin,accessKey,sse=false,
  request=globalThis.fetch,report=()=>{}}) {
  const base=exactOrigin(serverOrigin,true);
  const origin=exactOrigin(frontendOrigin);
  if(sse) ensure(typeof accessKey==='string'&&/^[A-Za-z0-9_-]{32,128}$/.test(accessKey),'clave SSE no configurada');
  const headers={Origin:origin};
  const get=(path,options={})=>request(base+path,{redirect:'manual',cache:'no-store',
    signal:AbortSignal.timeout(15000),...options,headers:{...headers,...options.headers}});
  const cold=await get('/health/ready',{signal:AbortSignal.timeout(120000)});
  const ready=await expectJson(cold,200,'readiness (si estaba dormido, reintentar)');
  ensure(ready.ok===true&&ready.protocol===1,'contrato readiness');
  ensure(cold.headers.get('access-control-allow-origin')===origin,'CORS autorizado');
  const live=await get('/health/live');
  const status=await expectJson(live,200,'liveness');
  ensure(status.ok===true&&status.protocol===1,'contrato liveness');
  ensure(live.headers.has('strict-transport-security'),'HSTS');
  report('health y CORS autorizados: OK');

  // Nunca enviar claves en HTTP, ni seguir redirecciones con credenciales.
  const plain=base.replace('https:','http:')+'/health/live';
  const redirect=await request(plain,{
    redirect:'manual',signal:AbortSignal.timeout(15000)});
  ensure([301,302,307,308].includes(redirect.status)&&
    new URL(redirect.headers.get('location')??'',plain).href===base+'/health/live','redirección HTTPS');
  await redirect.body?.cancel();
  const blocked=await get('/health/live',{headers:{Origin:'https://tq-forbidden.invalid'}});
  ensure((await expectJson(blocked,403,'CORS ajeno')).error==='ORIGIN_FORBIDDEN','origen ajeno rechazado');
  const unauthorized=await get('/api/v1/rooms/deployment-smoke');
  ensure((await expectJson(unauthorized,401,'lectura sin identidad')).error==='UNAUTHORIZED','lectura no autorizada');
  const preflight=await get('/api/v1/commands',{method:'OPTIONS',headers:{
    'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,content-type'}});
  ensure(preflight.status===204&&preflight.headers.get('access-control-allow-origin')===origin,'preflight');
  const denied=await get('/api/v1/guests',{method:'POST',headers:{'Content-Type':'application/json'},
    body:'{}'});
  ensure((await expectJson(denied,403,'alta sin clave')).error==='ACCESS_DENIED','clave privada requerida');
  report('HTTPS, preflight y acceso privado: OK');
  if (!sse) return;

  // Alta y sala ficticias; cerrar la sala al terminar aunque falle el stream.
  const post=(path,body,token)=>get(path,{method:'POST',headers:{'Content-Type':'application/json',
    ...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
  const issued=await expectJson(await post('/api/v1/guests',{accessKey}),201,'alta de prueba');
  const token=issued.token;
  ensure(typeof token==='string'&&/^[\w-]{43}$/.test(token),'credencial de prueba');
  const command=(type,payload={},scope={})=>({protocol:1,commandId:randomUUID(),type,payload,...scope});
  const made=await expectJson(await post('/api/v1/commands',command('room.create',{name:'Prueba despliegue'}),token),
    200,'sala de prueba');
  ensure(made.accepted===true&&typeof made.snapshot?.id==='string'&&Number.isSafeInteger(made.seq),'sala aceptada');
  try {
    const response=await get('/api/v1/rooms/'+encodeURIComponent(made.snapshot.id)+'/events',{
      headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(20000)});
    await firstSnapshot(response,made.snapshot);
    report('snapshot SSE de una sala real de prueba: OK');
  } finally {
    const closed=await expectJson(await post('/api/v1/commands',command('room.close',{},{
      roomId:made.snapshot.id,expectedSeq:made.seq}),token),200,'cierre de sala de prueba');
    ensure(closed.accepted===true,'cierre confirmado de sala de prueba');
    report('sala de prueba cerrada: OK');
  }
}

if (process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  const [serverOrigin,frontendOrigin,option,...extra]=process.argv.slice(2);
  if (!serverOrigin||!frontendOrigin||(option!==undefined&&option!=='--sse')||extra.length) {
    console.error('Uso: node scripts/multiplayer/verify-deployment.mjs <origen Render o Railway> <origen frontend> [--sse]');
    process.exitCode=1;
  } else {
    try {
      await verifyDeployment({serverOrigin,frontendOrigin,sse:option==='--sse',
        accessKey:process.env.TQ_SERVER_ACCESS_KEY,report:message=>console.log(message)});
    } catch (error) {
      // Un fetch puede incluir detalles de URL/red. Solo mensajes propios fijos.
      const message=typeof error?.message==='string'&&error.message.startsWith('Verificación fallida:')
        ?error.message:'No se pudo completar la verificación HTTPS/SSE; revisar URL, logs y disponibilidad.';
      console.error(message);
      process.exitCode=1;
    }
  }
}
