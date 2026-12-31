import { POINTS } from './attributes.mjs';

// Tablas históricas de progresión del equipamiento (0.9.2–0.9.5).
// Los escalones, marcas y costes deben conservarse en este orden para que los
// índices numéricos de las partidas guardadas sigan apuntando a las mismas piezas.

export const MAX_GEAR_54 = 10;

export const MARKS_54 = [
  "",
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
  "XIII",
  "XIV",
  "XV",
  "XVI",
  "XVII",
  "XVIII",
  "XIX",
  "XX",
  "XXI"
];

// Equilibrio de daño y descripciones de las familias base (v0.9.3).
export const WEAPON_BALANCE_093 = {
  0: [2, "Sin efectos adicionales."],
  1: [2, "A distancia: movimiento +1. +1 daño exclusivo de habilidades."],
  2: [4, "Sin efectos adicionales."],
  3: [1, "Armas arrojadizas: +1 daño y +1 alcance (no acumulable con Arco de hielo). +1 daño exclusivo de habilidades."],
  4: [1, "A distancia: movimiento +1. +1 daño exclusivo de habilidades."],
  5: [1, "+2 daño en críticos básicos."],
  6: [1, "Ataque básico ignora 1 de protección."],
  7: [3, "Alcance cuerpo a cuerpo de 2 casillas."],
  8: [3, "Alcance: movimiento +3."],
  9: [2, "+2 Agilidad; primer ataque básico del turno +1 daño."],
  10: [3, "+2 Suerte; alcance movimiento +2."],
  11: [2, "+3 Maestría; alcance movimiento +1."]
};

// Ajuste de arma para habilidades según la familia (v0.9.3).
export const BASE_SPELL_ADJUSTMENTS_093 = { 1: 1, 3: 1, 4: 1 };

// Escala final de costes de Fuerza (v0.9.5). El índice es el coste histórico.
export const COSTS_55 = [
  0, 1, 3, 5, 7, 10, 12, 15, 17, 20, 22,
  25, 27, 30, 32, 35, 37, 40, 42, 45, 47, 50
];

// El equipo inicial no ofrece grados superiores al presupuesto de atributos inicial.
export const isStartingEquipmentCost = cost => Number.isInteger(cost) && cost >= 0 && cost <= POINTS;
