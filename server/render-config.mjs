// Perfil exclusivamente para el Web Service GRATUITO de Render. La frontera
// es el enrutador del proveedor, no un X-Forwarded-For suministrado por clientes.
export function renderDeploymentFromEnv(env) {
  if (env.TQ_RENDER_FREE_EDGE!=='1'||env.RENDER!=='true'||env.RENDER_SERVICE_TYPE!=='web'||
      env.IS_PULL_REQUEST!=='false'||Number(env.RENDER_CPU_COUNT)!==0.1||
      !env.RENDER_INSTANCE_ID||!env.RENDER_SERVICE_ID)
    throw new TypeError('Render requiere un Web Service Free explícito, sin previews');
  const hostname=env.RENDER_EXTERNAL_HOSTNAME;
  if (typeof hostname!=='string'||!/^[a-z0-9][a-z0-9-]*\.onrender\.com$/.test(hostname)||
      env.RENDER_EXTERNAL_URL!=='https://'+hostname)
    throw new TypeError('Origen HTTPS de Render inválido');
  if (typeof env.RENDER_GIT_COMMIT!=='string'||!/^[0-9a-f]{40}$/.test(env.RENDER_GIT_COMMIT)||
      (env.TQ_ROOM_RULES_VERSION && env.TQ_ROOM_RULES_VERSION!==env.RENDER_GIT_COMMIT))
    throw new TypeError('El build de Render fija la versión de reglas');
  if (env.TQ_ROOM_PERSISTENCE!=='supabase'||typeof env.TQ_ROOM_STORE_ID!=='string'||
      !/^render-[A-Za-z0-9_-]{1,73}$/.test(env.TQ_ROOM_STORE_ID))
    throw new TypeError('Render requiere persistencia y un store render- dedicado');
  if (env.TQ_SERVER_PORT!==undefined && env.TQ_SERVER_PORT!==env.PORT)
    throw new TypeError('Render requiere el puerto asignado por PORT');
  if (!env.PORT || env.TQ_SERVER_HOST!=='0.0.0.0' ||
      typeof env.SUPABASE_URL!=='string'||!env.SUPABASE_URL.startsWith('https://'))
    throw new TypeError('Render requiere escucha aislada y Supabase HTTPS');
  return {renderEdge:true,rulesVersion:env.RENDER_GIT_COMMIT};
}
