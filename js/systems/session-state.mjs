import {createRandomSource} from './random-source.mjs';

function initialSessionState() {
  return {
    state: null,
    mode: 'setup',
    selected: 'move',
    draft: [
      { name: 'Kevin', cls: 'barbaro', portrait: 1, weapon: 2 },
      { name: 'Camilo', cls: 'conjurador', portrait: 1, weapon: 4 },
      { name: 'Luis', cls: 'arcanista', portrait: 1, weapon: 1 }
    ],
    lastMode: 'setup',
    desktop: null,
    slot: null,
    expedition: '',
    creating: false,
    campTab: 'party',
    gearPickerState: {},
    relicMessage: '',
    repairAllowed: undefined,
    repairAction: undefined,
    restAction: undefined,
    collectStones: undefined,
    gatheredAmmo: undefined,
    wildChoice: null,
    wildSupplyChoice: null,
    wildEnemyPhase: false,
    wildPeriodic: false,
    wildPoisonKiller: null,
    normChoice: null,
    normTarget: null,
    normContext: null,
    evPeriodic: false,
    evSuppressStructureCharge: false,
    evImpact: null,
    evAttackShieldOwner: null,
    evWallAxis: 'h',
    acAmmo: 'throwKnife',
    acDirection: [1, 0],
    acAlly: null,
    acOmni: null,
    acRawVision: 0,
    ecoCtx: null,
    echoAttacker: null,
    echoMagic: false,
    echoRealTarget: null,
    echoMatch: null,
    auraLoading: null,
    bouncePick: null,
    bounceTarget: null,
    action24: null,
    bonePick31: null,
    source40: null,
    aim44: null,
    starTarget58: null,
    turretActive58: false
  };
}

const contextFields = {
  combat: [
    'state', 'selected', 'repairAllowed', 'repairAction', 'restAction', 'collectStones',
    'gatheredAmmo', 'wildChoice', 'wildSupplyChoice', 'wildEnemyPhase', 'wildPeriodic',
    'wildPoisonKiller', 'normChoice', 'normTarget', 'normContext', 'evPeriodic',
    'evAttackShieldOwner', 'evImpact', 'evWallAxis', 'acAmmo', 'acDirection', 'acAlly', 'acOmni',
    'acRawVision', 'ecoCtx', 'echoAttacker', 'echoMagic', 'echoRealTarget', 'echoMatch',
    'auraLoading', 'bouncePick', 'bounceTarget', 'action24', 'bonePick31', 'source40',
    'aim44', 'starTarget58', 'turretActive58'
  ],
  damage: [
    'state', 'starTarget58', 'echoRealTarget', 'evImpact', 'evPeriodic', 'wildPeriodic', 'normContext', 'evSuppressStructureCharge',
    'echoAttacker', 'echoMagic', 'turretActive58', 'source40', 'action24'
  ],
  enemyAI: ['state'],
  persistence: ['state', 'slot', 'expedition', 'creating'],
  presentation: [
    'state', 'desktop', 'mode', 'selected', 'draft', 'creating', 'slot',
    'expedition', 'campTab', 'lastMode'
  ],
  player: {
    state: 'state', draft: 'draft', loading: 'auraLoading', echo: 'ecoCtx', rawVision: 'acRawVision'
  },
  periodic: ['state', 'wildPoisonKiller', 'wildPeriodic', 'evSuppressStructureCharge']
};

const writableContextFields = {
  combat: [],
  damage: [],
  enemyAI: [],
  persistence: ['state'],
  presentation: [
    'desktop', 'state', 'mode', 'selected', 'draft', 'creating', 'slot', 'expedition', 'campTab'
  ],
  player: [],
  periodic: ['wildPoisonKiller', 'wildPeriodic', 'evSuppressStructureCharge']
};

export function createSessionState(initial = {}, randomOptions = {}) {
  const session = { ...initialSessionState(), ...initial };
  Object.defineProperty(session, 'random', {
    value: createRandomSource({random: randomOptions.random, seed: randomOptions.randomSeed})
  });
  return session;
}

function projectFields(session, fields, writableFields) {
  const context = {};
  const bindings = Array.isArray(fields)
    ? Object.fromEntries(fields.map(field => [field, field]))
    : fields;
  for (const [field, sessionField] of Object.entries(bindings)) {
    if (!Object.hasOwn(session, sessionField)) {
      throw new TypeError('Campo de sesión desconocido: ' + sessionField);
    }
    const descriptor = {
      enumerable: true,
      configurable: false,
      get: () => session[sessionField]
    };
    if (writableFields.includes(field)) {
      descriptor.set = value => { session[sessionField] = value; };
    }
    Object.defineProperty(context, field, descriptor);
  }
  return context;
}

export function createSessionContexts(session) {
  const contexts = {};
  for (const [responsibility, fields] of Object.entries(contextFields)) {
    contexts[responsibility] = projectFields(session, fields, writableContextFields[responsibility]);
  }
  return Object.freeze(contexts);
}
