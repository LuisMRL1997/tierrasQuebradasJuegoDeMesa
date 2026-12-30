import {createSupabaseRoomRepository} from './supabase-room-repository.mjs';

export function roomPersistenceFromEnv(env=process.env) {
  const mode=env.TQ_ROOM_PERSISTENCE ?? 'memory';
  if (mode==='memory') return undefined;
  if (mode!=='supabase') throw new TypeError('TQ_ROOM_PERSISTENCE debe ser memory o supabase');
  const rulesVersion=env.TQ_ROOM_RULES_VERSION;
  if (typeof rulesVersion!=='string' || !rulesVersion.trim() || rulesVersion.length>128)
    throw new TypeError('TQ_ROOM_RULES_VERSION requiere un ID de build inmutable');
  const repository=createSupabaseRoomRepository({
      url:env.SUPABASE_URL,
      secretKey:env.SUPABASE_SECRET_KEY || undefined,
      serviceRoleKey:env.SUPABASE_SERVICE_ROLE_KEY || undefined,
      storeId:env.TQ_ROOM_STORE_ID || 'default'
  });
  return {rulesVersion,repository,guestRepository:repository};
}
