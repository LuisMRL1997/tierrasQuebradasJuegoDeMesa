// La purga selectiva conserva las claves y las etiquetas que consume la UI.
// El orden de las opciones determina qué elimina una purga automática.
const NEGATIVE_MAPS = [
  ['immolation', 'Inmolación'],
  ['phoenixBurn', 'Quemadura del león'],
  ['incineration', 'Incinerar'],
  ['ignition', 'Ignición'],
  ['arrivalBurn', 'Ascua'],
  ['wildPoison', 'Veneno'],
  ['wildBladePoison', 'Ponzoña'],
  ['wildDartPoison', 'Toxina de dardo'],
  ['wildNeuro', 'Neurotoxina'],
  ['calm', 'Calma'],
  ['normHeal', 'Sanación reducida'],
  ['normWeak', 'Mordedura neutralizadora'],
  ['normNull', 'Anulación mágica'],
  ['normInterf', 'Interferencia'],
  ['normMark', 'Inhibición']
]
const POSITIVE_VALUES = [
  ['shield', 'Barrera mágica'],
  ['magicBarrier', 'Barrera mágica especial'],
  ['empower', 'Potenciación'],
  ['boost', 'Potenciación ofensiva'],
  ['earthGuard', 'Armadura terrestre'],
  ['earthFort', 'Fortificación mágica']
]
const NEGATIVE_EVOCATION = [
  ['evCrystal', 'Cristales incrustados'],
  ['evMist', 'Entumecimiento espiritual'],
  ['evRes', 'Resonancia'],
  ['evPrison', 'Aprisionar'],
  ['evBind', 'Ataduras'],
  ['evLance', 'Inmovilización de cristal'],
  ['evMortify', 'Mortificar'],
  ['evTear', 'Desgarro espiritual'],
  ['evChill', 'Toque gélido'],
  ['evPossess', 'Posesión']
]
const POSITIVE_EVOCATION = [
  ['evShield', 'Escudo de Éter'],
  ['evArmor', 'Refuerzo cristalino'],
  ['evPreserve', 'Preservación'],
  ['evAnchor', 'Anclaje espiritual'],
  ['evPath', 'Senda espectral']
]
const ARCANE_EFFECTS = [
  ['acSlow', 'Ralentizar'],
  ['acSheep', 'Polimorfia'],
  ['acGravity', 'Gravedad']
]

function hasEffect(value) {
  if (typeof value === 'number') return value > 0
  if (typeof value === 'boolean') return value
  if (Array.isArray(value)) return value.length
  if (value && typeof value === 'object') return Object.keys(value).length
  return !!value
}

export function createCombatDispel({
  normEnemy, normRank, getStats, distCount, distOwner, distRank, distClamp, log
}) {
  function distRemove(target) {
    const count = distCount(target)
    if (!count) return
    const id = target.distSources?.[count - 1]
    const owner = distOwner(id)
    const rank = distRank(owner, 'distPersist')
    if (target.id.startsWith('e') && rank) {
      const purges = target.distPurge ??= {}
      if ((purges[id] || 0) < rank) {
        purges[id] = (purges[id] || 0) + 1
        log(target.name + ' resiste la purga de Disformidad.')
        return false
      }
    }
    target.distortionMarks = count - 1
    target.distSources?.pop()
    distClamp(target)
    return true
  }

  function normEffectOptions(target, ally) {
    const options = []
    function add(key, label, reset) {
      if (hasEffect(target[key])) {
        options.push({ k: key, label, clear: () => { target[key] = reset } })
      }
    }
    function map(key, label) {
      for (const id of Object.keys(target[key] || {})) {
        options.push({
          k: key + ':' + id,
          label: label + (Object.keys(target[key]).length > 1 ? ' (' + id + ')' : ''),
          clear: () => delete target[key][id]
        })
      }
    }
    if (ally) {
      for (const [key, label] of NEGATIVE_MAPS) map(key, label)
      add('wildParasite', 'Parásito', null)
      add('frostChill', 'Enfriamiento', 0)
      add('corrupt', 'Maldición', 0)
      if (target.normRootMagic && target.root) {
        options.push({
          k: 'root', label: 'Inmovilización mágica',
          clear: () => {
            target.root = 0
            target.normRootMagic = false
          }
        })
      }
      add('sealed', 'Supresión mágica', 0)
      add('fury', 'Furia', false)
    } else {
      for (const [key, label] of POSITIVE_VALUES) add(key, label, 0)
      add('renew', 'Renovar', [])
      add('rejuv', 'Rejuvenecimiento', [])
      add('seed', 'Semilla vital', null)
      map('thorns', 'Espinas mágicas')
    }

    // Disformidad sustituía su opción base y la añadía después de las demás.
    if (ally && distCount(target)) {
      options.push({
        k: 'distortionMarks', label: 'Disformidad · elimina la última marca',
        clear: () => distRemove(target)
      })
    }
    if (ally && Object.keys(target.distProgress || {}).length) {
      for (const id of Object.keys(target.distProgress)) {
        options.push({
          k: 'distProgress:' + id, label: 'Corrupción progresiva',
          clear: () => delete target.distProgress[id]
        })
      }
    }
    for (const [key, label] of ally ? NEGATIVE_EVOCATION : POSITIVE_EVOCATION) {
      if (target[key] && (typeof target[key] !== 'object' || Object.keys(target[key]).length)) {
        options.push({ k: key, label, clear: () => { delete target[key] } })
      }
    }
    for (const [key, label] of ARCANE_EFFECTS) {
      if (target[key]) {
        options.push({ k: key, label, clear: () => delete target[key] })
      }
    }
    return options
  }

  function normPurge(owner, target, keys) {
    const options = normEffectOptions(target, !normEnemy(target))
    const chosen = keys
      ? options.filter(option => keys.includes(option.k))
      : options.slice(0, 1 + normRank(owner, 'normPurify'))
    let removed = 0
    for (const option of chosen) {
      if (option.clear() === false) continue
      removed++
      log(target.name + ' · Purgar elimina ' + option.label + '.')
    }
    if (removed && !normEnemy(target) && normRank(owner, 'normRestore')) {
      const before = target.fv || 0
      target.fv = Math.min(getStats(target).fv, before + normRank(owner, 'normRestore'))
      log(target.name + ' recupera ' + (target.fv - before) + ' FV.')
    }
    return removed
  }

  function conjPurge(target) {
    // Conservar la captura previa a la purga y su orden de mutaciones:
    // la versión heredada restaura las marcas y elimina solamente la última.
    const count = distCount(target)
    const sources = target.distSources?.slice()
    if (target.id.startsWith('p')) {
      target.distortionMarks = 0
      target.root = 0
      target.stun = 0
      target.slow = 0
      target.airDaze = 0
      target.airWeak = 0
      target.corrupt = 0
      target.cjCurse = false
      target.immolation = {}
      target.phoenixBurn = {}
      target.incineration = {}
      target.ignition = {}
      target.arrivalBurn = {}
      target.claws = {}
      target.greatClaws = {}
      target.calm = {}
      target.fury = false
    } else {
      target.shield = 0
      target.boost = 0
      target.empower = 0
      target.physBoost = 0
      target.earthFort = 0
      target.earthGuard = 0
      target.sealed = 1
    }
    log(target.name + ' · Purga: efectos mágicos disipados.')
    if (target.id.startsWith('p')) {
      target.wildPoison = {}
      if (target.wildBladePoison) target.wildBladePoison = {}
      if (target.wildDartPoison) target.wildDartPoison = {}
      target.wildNeuro = {}
      delete target.wildParasite
      delete target.frostChill
      target.distortionMarks = count
      target.distSources = sources
      distRemove(target)
      delete target.distProgress
    }
  }

  return { distRemove, normEffectOptions, normPurge, conjPurge }
}
