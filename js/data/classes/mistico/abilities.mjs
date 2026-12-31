export const abilities = {
  "echo": [
    "Eco aprendido",
    "enemy",
    4,
    1,
    "Reproduce un ataque aprendido, con potencia reducida."
  ],
  "link": [
    "Vínculo",
    "ally",
    3,
    1,
    "Dura hasta tu próximo turno. Se rompe al golpear, lanzar arrojadizas, descansar o quedar sin FV. Moverte y usar consumibles lo conservan. Cada técnica usa el menor rango entre el del aliado y tu reserva libre (1/3/6/10/15 puntos para I–V, sin definitivas). Los puntos se reutilizan."
  ],
  "echoGuard": [
    "Eco protector",
    "self",
    0,
    1,
    "Reproduce brevemente una técnica de protección aprendida."
  ],
  "mirror": [
    "Eco de un aliado",
    "ally",
    4,
    1,
    "Imita su primera técnica y potencia tu siguiente ataque."
  ],
  "echoWave": [
    "Eco resonante",
    "enemy",
    4,
    2,
    "Reproduce un ataque aprendido con mayor potencia."
  ],
  "imitate": [
    "Imitar",
    "enemy",
    3,
    1,
    "4 de daño + Astucia. Copia ataques y protección hasta tu siguiente turno sin exigir puntos libres. Una vez por combate salvo Impostor."
  ],
  "echoBlow": [
    "Ataque imitado",
    "enemy",
    1,
    0,
    "Alcance del enemigo y daño básico del místico."
  ],
  "echoCast": [
    "Magia imitada",
    "enemy",
    1,
    1,
    "Alcance del enemigo. Daño básico más Astucia."
  ]
};

// Metadatos de progresión de esta clase (docs/progression-metadata.md).
export const skillMetadata = {
  link: {levels:[1],categories:['support']},
  imitate: {levels:[1],categories:['offense']}
};
