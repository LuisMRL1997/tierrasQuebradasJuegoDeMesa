// Railway permite red privada: este perfil exige un entorno aislado con un
// único servicio HTTP público y sin proxy TCP. Nunca usa IPs reenviadas.
export function railwayDeploymentFromEnv(env) {
  if (env.TQ_RAILWAY_ISOLATED_EDGE!=='1'||!env.RAILWAY_PROJECT_ID||
      !env.RAILWAY_ENVIRONMENT_ID||!env.RAILWAY_SERVICE_ID||!env.RAILWAY_DEPLOYMENT_ID||
      env.RAILWAY_ENVIRONMENT_NAME!=='production'||env.RAILWAY_GIT_BRANCH!=='develop')
    throw new TypeError('Railway requiere un entorno production aislado desde develop');
  if (env.RENDER==='true'||env.TQ_RENDER_FREE_EDGE==='1'||
      env.RAILWAY_TCP_PROXY_DOMAIN||env.RAILWAY_TCP_PROXY_PORT||env.RAILWAY_TCP_APPLICATION_PORT)
    throw new TypeError('Railway requiere solamente ingreso HTTP HTTPS del proveedor');
  const hostname=env.RAILWAY_PUBLIC_DOMAIN;
  if (typeof hostname!=='string'||!/^[a-z0-9][a-z0-9-]*\.up\.railway\.app$/.test(hostname))
    throw new TypeError('Dominio HTTPS de Railway inválido');
  const rulesVersion=env.RAILWAY_GIT_COMMIT_SHA;
  if (typeof rulesVersion!=='string'||!/^[0-9a-f]{40}$/.test(rulesVersion)||
      (env.TQ_ROOM_RULES_VERSION&&env.TQ_ROOM_RULES_VERSION!==rulesVersion))
    throw new TypeError('El build de Railway fija la versión de reglas');
  // Namespace protegido por la migración ya aplicada; no reutilizar el store de Render.
  if (env.TQ_ROOM_PERSISTENCE!=='supabase'||typeof env.TQ_ROOM_STORE_ID!=='string'||
      !/^render-railway-[A-Za-z0-9_-]{1,65}$/.test(env.TQ_ROOM_STORE_ID))
    throw new TypeError('Railway requiere persistencia y un store render-railway- dedicado');
  if (!env.PORT||(env.TQ_SERVER_PORT!==undefined&&env.TQ_SERVER_PORT!==env.PORT)||
      env.TQ_SERVER_HOST!=='0.0.0.0'||typeof env.SUPABASE_URL!=='string'||
      !env.SUPABASE_URL.startsWith('https://'))
    throw new TypeError('Railway requiere PORT, escucha aislada y Supabase HTTPS');
  return {railwayEdge:true,railwayDomain:hostname,rulesVersion};
}
