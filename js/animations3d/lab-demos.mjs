const from = (x, z = 0) => [x, 0, z];
const parallel = (...steps) => ({ parallel: steps });
const hero = (animationId, settings = {}) => ({ actor: "hero", animationId, ...settings });
const rival = (animationId, settings = {}) => ({ actor: "rival", animationId, ...settings });
const travel = (fromX, toX, fromZ = 0, toZ = 0) => ({ fromPos: from(fromX, fromZ), toPos: from(toX, toZ) });

export const labDemos = {
  melee: {
    label: "Duelo cuerpo a cuerpo",
    preset: "operador_asalto", armor: "intermedio", weapon: "machete_industrial", offhand: "escudo_antidisturbios",
    creature: "lobo_gris",
    steps: () => [
      hero("walk", travel(-1.95, -0.72)), hero("combat_enter"),
      parallel(hero("melee_1h_slash_h"), rival("quadruped_hit", { delay: 0.86 * 0.52 })),
      parallel(rival("quadruped_attack_bite"), hero("defense_shield_block", { delay: 0.2 })),
      hero("combat_idle"),
    ],
  },
  ranged: {
    label: "Andanada a distancia",
    preset: "exploradora_alba", armor: "ligero", weapon: "arco_compuesto", offhand: "none",
    creature: "lobo_gris",
    steps: weapon => [
      parallel(
        hero(weapon === "pistola" ? "ranged_pistol_shoot" : "ranged_bow_shoot"),
        rival("quadruped_dodge", { delay: weapon === "pistola" ? 0.37 : 0.71, ...travel(1.2, 1.2, 0, -0.65) }),
      ),
      hero("combat_idle"),
    ],
  },
  arcane: {
    label: "Levitación arcana y conjuro",
    preset: "guardia_norte", armor: "none", weapon: "foco_canalizacion", offhand: "none",
    creature: "lobo_hielo",
    steps: () => [
      hero("flight_liftoff"), hero("flight_hover_arcane"),
      parallel(hero("flight_cast"), rival("quadruped_hit", { delay: 1.12 * 0.55 })),
      hero("flight_land"),
    ],
  },
  tech: {
    label: "Propulsión del Encantador y telequinesis",
    preset: "operador_asalto", armor: "intermedio", weapon: "amplificador_campo", offhand: "none",
    echo: true,
    steps: () => [
      parallel(hero("flight_jetpack_hover"), rival("flight_telekinesis_suspended")),
      parallel(
        hero("flight_jetpack_dash", travel(-1.95, -0.65)),
        rival("flight_telekinesis_suspended", { speed: 1.2 }),
      ),
      parallel(hero("flight_jetpack_hover"), rival("flight_land")),
    ],
  },
  dragon: {
    label: "Choque contra dragón",
    preset: "operador_asalto", armor: "intermedio", weapon: "machete_industrial", offhand: "escudo_antidisturbios",
    creature: "dragon_tempest",
    steps: () => [
      parallel(hero("combat_enter"), rival("dragon_takeoff")),
      rival("dragon_fly", travel(1.75, 1.12)), rival("dragon_land"),
      parallel(rival("dragon_attack_breath"), hero("react_hit", { delay: 1.56 * 0.55 })),
      rival("dragon_walk", travel(1.12, -0.7)),
      parallel(rival("dragon_attack_bite"), hero("react_stun", { delay: 0.45 })),
    ],
  },
};
