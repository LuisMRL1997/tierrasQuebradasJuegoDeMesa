import { appendOffhandEffects } from './equipment-effects.mjs';
import { buildOffhandCatalog } from './equipment-generators.mjs';

// Definiciones base del equipo secundario. Los grados Mk se generan de forma
// determinista en equipment-generators.mjs.
export const BASE_OFFHAND = {
  none: { name: "Libre", desc: "Sin equipo auxiliar." },
  shield: {
    name: "Escudo antidisturbios",
    desc: "Bloquea 1 daño del primer golpe que atraviese la armadura cada ronda."
  },
  knife: {
    name: "Cuchillo auxiliar",
    desc: "+1 daño de ataques y habilidades."
  },
  focus: {
    name: "Foco portátil",
    desc: "+2 Astucia.",
    attrs: { 3: 2 }
  },
  manual: {
    name: "Manual de sellos",
    desc: "+2 Maestría.",
    attrs: { 8: 2 }
  },
  cell: {
    name: "Reserva de canalización",
    desc: "+2 Espíritu.",
    attrs: { 5: 2 }
  }
};

const catalog = buildOffhandCatalog(BASE_OFFHAND);

appendOffhandEffects(catalog);
export const visibleOffhand = key => key === "none" || !!catalog.OFFHAND[key]?.effect;
export const OFFHAND = catalog.OFFHAND;
export const LEGACY_OFFHAND_REQUIREMENTS_55 = catalog.LEGACY_OFFHAND_REQUIREMENTS_55;
