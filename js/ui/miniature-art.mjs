// Generador puro de miniaturas/estatuas 2.5D en SVG con peana redonda tallada.
// Cubre todas las siluetas del catálogo de criaturas, héroes, jefes, invocaciones y formas.

function statueBody(shape, p, s, g) {
  switch (shape) {
    case 'warrior_axe':
      return `<path d="M24 54 L28 32 L36 30 L40 54 Z" fill="${s}"/>
        <path d="M25 34 Q32 28 39 34 L38 46 L26 46 Z" fill="${p}"/>
        <circle cx="32" cy="22" r="6" fill="#e5c39c"/>
        <path d="M26 20 Q32 14 38 20" stroke="#5a3820" stroke-width="3" fill="none"/>
        <line x1="42" y1="14" x2="46" y2="50" stroke="#9e8260" stroke-width="2.5"/>
        <path d="M40 15 Q52 14 50 26 Q44 25 41 21 Z" fill="#cfd6de" stroke="${g}" stroke-width="1"/>
        <ellipse cx="21" cy="40" rx="5" ry="7" fill="${p}" stroke="${g}" stroke-width="1.2"/>`;
    case 'caster_staff':
      return `<path d="M22 55 L27 29 L37 29 L42 55 Z" fill="${s}"/>
        <path d="M25 30 L39 30 L36 53 L28 53 Z" fill="${p}"/>
        <circle cx="32" cy="21" r="5.5" fill="#e8cfa8"/>
        <path d="M25 22 Q32 10 39 22 Z" fill="${p}"/>
        <line x1="44" y1="14" x2="44" y2="54" stroke="#9e7a48" stroke-width="2.4"/>
        <circle cx="44" cy="13" r="4.5" fill="${g}"/>`;
    case 'elemental_mage':
      return `<circle cx="32" cy="34" r="18" fill="none" stroke="${g}" stroke-width="1.6" stroke-dasharray="6 4" opacity="0.8"/>
        <path d="M23 55 L27 30 L37 30 L41 55 Z" fill="${s}"/>
        <path d="M26 30 L38 30 L35 50 L29 50 Z" fill="${p}"/>
        <circle cx="32" cy="21" r="5.5" fill="#ebd2b0"/>
        <circle cx="18" cy="32" r="4" fill="#ff9848"/><circle cx="46" cy="32" r="4" fill="#6cc4ff"/>`;
    case 'necromancer':
      return `<path d="M21 55 L26 27 L38 27 L43 55 Z" fill="${s}"/>
        <path d="M25 25 Q32 13 39 25 L36 31 L28 31 Z" fill="${s}" stroke="${p}" stroke-width="1.2"/>
        <circle cx="30" cy="23" r="1.4" fill="${g}"/><circle cx="34" cy="23" r="1.4" fill="${g}"/>
        <line x1="19" y1="16" x2="21" y2="54" stroke="#6c5e8a" stroke-width="2.2"/>
        <polygon points="19,9 23,16 19,21 15,16" fill="${g}"/>`;
    case 'arcane_hat':
      return `<path d="M22 55 L27 30 L37 30 L42 55 Z" fill="${s}"/>
        <path d="M27 30 L37 30 L35 52 L29 52 Z" fill="${p}"/>
        <circle cx="32" cy="23" r="5" fill="#e8d2b8"/>
        <polygon points="20,21 44,21 32,7" fill="${p}" stroke="${g}" stroke-width="1"/>
        <circle cx="45" cy="33" r="4.5" fill="${g}" opacity="0.9"/>`;
    case 'tinkerer':
      return `<path d="M23 55 L26 32 L38 32 L41 55 Z" fill="${s}"/>
        <rect x="26" y="31" width="12" height="14" rx="2" fill="${p}" stroke="${g}" stroke-width="1"/>
        <circle cx="32" cy="22" r="5.5" fill="#e4c8a6"/>
        <rect x="27" y="19" width="10" height="3.5" rx="1.5" fill="${g}"/>
        <rect x="40" y="25" width="9" height="6" rx="1.5" fill="#9eaab5" stroke="${g}" stroke-width="1"/>
        <line x1="49" y1="28" x2="54" y2="28" stroke="${g}" stroke-width="2.2"/>`;
    case 'mirror_sage':
      return `<path d="M18 53 L22 31 L30 31 L33 53 Z" fill="${s}" opacity="0.55"/>
        <path d="M26 55 L30 29 L40 29 L44 55 Z" fill="${s}"/>
        <path d="M29 30 L41 30 L38 52 L32 52 Z" fill="${p}"/>
        <circle cx="35" cy="21" r="5.2" fill="#ebd2c0"/>
        <circle cx="20" cy="25" r="3.5" fill="${g}" opacity="0.85"/>
        <circle cx="47" cy="28" r="3.5" fill="${g}"/>`;
    case 'shield_knight':
      return `<path d="M24 55 L26 30 L38 30 L40 55 Z" fill="${s}"/>
        <rect x="26" y="30" width="12" height="16" rx="2" fill="${p}"/>
        <path d="M26 20 Q32 13 38 20 L37 28 L27 28 Z" fill="${p}" stroke="${g}" stroke-width="1"/>
        <path d="M16 32 L25 32 L25 46 Q20.5 52 16 46 Z" fill="${p}" stroke="${g}" stroke-width="1.3"/>
        <line x1="43" y1="18" x2="43" y2="48" stroke="#d8dee6" stroke-width="2.4"/>`;
    case 'berserker':
      return `<path d="M22 55 L25 29 L39 29 L42 55 Z" fill="${s}"/>
        <path d="M24 29 L40 29 L37 46 L27 46 Z" fill="${p}"/>
        <circle cx="32" cy="20" r="6" fill="#d8b498"/>
        <line x1="16" y1="16" x2="48" y2="44" stroke="#9e8260" stroke-width="2.5"/>
        <path d="M12 13 Q22 10 23 22 Q16 24 12 13 Z" fill="#cfd6de" stroke="${g}" stroke-width="1"/>`;
    case 'dual_blades':
      return `<path d="M24 55 L27 30 L37 30 L40 55 Z" fill="${s}"/>
        <path d="M27 30 L37 30 L35 46 L29 46 Z" fill="${p}"/>
        <circle cx="32" cy="21" r="5.5" fill="#dec0a4"/>
        <line x1="14" y1="24" x2="27" y2="40" stroke="#dce4ec" stroke-width="2.3"/>
        <line x1="50" y1="24" x2="37" y2="40" stroke="#dce4ec" stroke-width="2.3"/>`;
    case 'skirmisher':
      return `<path d="M24 55 L28 31 L36 31 L40 55 Z" fill="${s}"/>
        <path d="M27 31 L37 31 L35 45 L29 45 Z" fill="${p}"/>
        <circle cx="32" cy="22" r="5.2" fill="#dec0a4"/>
        <line x1="14" y1="20" x2="50" y2="38" stroke="#c8b088" stroke-width="2"/>
        <polygon points="10,18 18,17 15,24" fill="${g}"/>`;
    case 'dark_caster':
      return `<path d="M21 55 L26 28 L38 28 L43 55 Z" fill="${s}"/>
        <path d="M26 24 Q32 13 38 24 L37 30 L27 30 Z" fill="${p}"/>
        <circle cx="32" cy="23" r="4" fill="#18121e"/>
        <circle cx="30.5" cy="23" r="1.2" fill="${g}"/><circle cx="33.5" cy="23" r="1.2" fill="${g}"/>
        <circle cx="46" cy="26" r="5" fill="${g}" opacity="0.88"/>`;
    case 'support_cleric':
      return `<path d="M22 55 L26 29 L38 29 L42 55 Z" fill="${p}"/>
        <path d="M28 30 L36 30 L35 53 L29 53 Z" fill="${s}"/>
        <circle cx="32" cy="21" r="5.2" fill="#edd6be"/>
        <path d="M44 16 V28 M38 22 H50" stroke="${g}" stroke-width="2.6" stroke-linecap="round"/>`;
    case 'stalker':
      return `<path d="M18 54 Q22 32 32 28 Q42 32 46 54 L38 54 L32 40 L26 54 Z" fill="${s}" stroke="${p}" stroke-width="1.4"/>
        <circle cx="32" cy="22" r="6" fill="${s}"/>
        <circle cx="29.5" cy="22" r="1.5" fill="${g}"/><circle cx="34.5" cy="22" r="1.5" fill="${g}"/>
        <path d="M16 36 L24 32 M48 36 L40 32" stroke="${p}" stroke-width="2.6" stroke-linecap="round"/>`;
    case 'aberration':
      return `<ellipse cx="32" cy="37" rx="14" ry="13" fill="${p}" stroke="${s}" stroke-width="1.6"/>
        <circle cx="32" cy="22" r="7" fill="${p}"/>
        <circle cx="29" cy="21" r="1.6" fill="${g}"/><circle cx="35" cy="22" r="1.8" fill="${g}"/>
        <path d="M16 34 Q12 42 18 50 M48 34 Q52 42 46 50" stroke="${s}" stroke-width="3.2" fill="none"/>`;
    case 'heavy_warden':
      return `<rect x="20" y="25" width="24" height="28" rx="5" fill="${p}" stroke="${g}" stroke-width="1.4"/>
        <rect x="25" y="14" width="14" height="12" rx="4" fill="${s}" stroke="${g}" stroke-width="1.2"/>
        <line x1="28" y1="20" x2="36" y2="20" stroke="${g}" stroke-width="2.2"/>
        <circle cx="48" cy="34" r="6" fill="${s}" stroke="${g}" stroke-width="1.5"/>`;
    case 'forge_overseer':
      return `<rect x="20" y="26" width="24" height="28" rx="4" fill="${s}" stroke="${p}" stroke-width="1.8"/>
        <circle cx="32" cy="19" r="6.5" fill="${p}"/>
        <line x1="44" y1="16" x2="44" y2="52" stroke="#8a6c54" stroke-width="2.8"/>
        <rect x="37" y="13" width="14" height="8" rx="2" fill="${g}" stroke="#542214" stroke-width="1.2"/>`;
    case 'abyssal_titan':
      return `<path d="M14 48 Q20 26 32 22 Q44 26 50 48" fill="${s}" stroke="${g}" stroke-width="1.2"/>
        <ellipse cx="32" cy="23" rx="10" ry="9" fill="${p}"/>
        <circle cx="28" cy="22" r="2" fill="${g}"/><circle cx="36" cy="22" r="2" fill="${g}"/>
        <path d="M22 32 Q18 46 14 54 M28 33 Q26 48 24 55 M36 33 Q38 48 40 55 M42 32 Q46 46 50 54" stroke="${p}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    case 'quadruped_lion':
      return `<ellipse cx="32" cy="39" rx="14" ry="9" fill="${p}"/>
        <circle cx="21" cy="30" r="8" fill="${g}" opacity="0.85"/>
        <circle cx="21" cy="30" r="5.5" fill="${p}"/>
        <path d="M22 46 V54 M28 46 V54 M38 46 V54 M43 45 V54" stroke="${s}" stroke-width="3" stroke-linecap="round"/>
        <path d="M46 37 Q54 30 50 24" stroke="${g}" stroke-width="2.4" fill="none"/>`;
    case 'hydra':
      return `<ellipse cx="32" cy="44" rx="13" ry="8" fill="${s}"/>
        <path d="M24 42 Q18 28 20 18 M32 41 Q32 25 32 14 M40 42 Q46 28 44 18" stroke="${p}" stroke-width="4" fill="none" stroke-linecap="round"/>
        <circle cx="20" cy="17" r="3.5" fill="${g}"/><circle cx="32" cy="13" r="4" fill="${g}"/><circle cx="44" cy="17" r="3.5" fill="${g}"/>`;
    case 'serpent':
      return `<path d="M22 52 Q44 46 26 35 Q16 26 34 16" stroke="${p}" stroke-width="6" fill="none" stroke-linecap="round"/>
        <circle cx="36" cy="16" r="5" fill="${g}"/>`;
    case 'bird':
      return `<path d="M12 24 Q24 18 32 32 Q40 18 52 24 Q44 38 32 42 Q20 38 12 24 Z" fill="${p}" stroke="${g}" stroke-width="1.2"/>
        <circle cx="32" cy="26" r="5" fill="${s}"/>
        <polygon points="32,26 38,28 32,31" fill="${g}"/>`;
    case 'bear':
      return `<ellipse cx="32" cy="39" rx="15" ry="11" fill="${p}" stroke="${s}" stroke-width="1.5"/>
        <circle cx="22" cy="28" r="7" fill="${p}"/><circle cx="18" cy="22" r="2.5" fill="${s}"/><circle cx="26" cy="22" r="2.5" fill="${s}"/>
        <path d="M22 48 V54 M30 48 V54 M38 48 V54 M44 47 V54" stroke="${s}" stroke-width="3.6" stroke-linecap="round"/>`;
    case 'fox':
      return `<ellipse cx="34" cy="40" rx="12" ry="7.5" fill="${p}"/>
        <polygon points="18,32 28,28 24,38" fill="${p}"/>
        <polygon points="21,24 24,30 19,30" fill="${p}"/><polygon points="26,23 29,29 24,29" fill="${p}"/>
        <path d="M45 38 Q55 30 50 44 Q46 47 42 44 Z" fill="${g}"/>
        <path d="M26 46 V54 M32 46 V54 M39 46 V54 M43 46 V54" stroke="${s}" stroke-width="2.4" stroke-linecap="round"/>`;
    case 'spider':
      return `<ellipse cx="32" cy="38" rx="10" ry="8" fill="${p}" stroke="${g}" stroke-width="1"/>
        <circle cx="32" cy="29" r="5" fill="${s}"/>
        <path d="M23 34 L12 28 L10 42 M23 38 L11 40 L12 52 M41 34 L52 28 L54 42 M41 38 L53 40 L52 52" stroke="${s}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    case 'beetle':
      return `<ellipse cx="32" cy="38" rx="13" ry="10" fill="${p}" stroke="${g}" stroke-width="1.4"/>
        <line x1="32" y1="28" x2="32" y2="48" stroke="${s}" stroke-width="1.8"/>
        <path d="M26 28 Q24 18 29 22 M38 28 Q40 18 35 22" stroke="${g}" stroke-width="2.2" fill="none"/>`;
    case 'dragon':
      return `<path d="M12 22 L28 32 L18 42 Z M52 22 L36 32 L46 42 Z" fill="${s}" stroke="${g}" stroke-width="1.2"/>
        <path d="M24 52 Q30 34 32 22 Q36 34 40 52 Z" fill="${p}"/>
        <circle cx="32" cy="19" r="5.5" fill="${p}" stroke="${g}" stroke-width="1"/>
        <polygon points="28,15 30,9 32,15 34,9 36,15" fill="${g}"/>`;
    case 'skeleton':
      return `<circle cx="32" cy="20" r="6" fill="${p}"/>
        <circle cx="30" cy="20" r="1.4" fill="#1a1c1e"/><circle cx="34" cy="20" r="1.4" fill="#1a1c1e"/>
        <path d="M32 26 V44 M24 31 H40 M26 36 H38 M32 44 L26 54 M32 44 L38 54" stroke="${p}" stroke-width="2.6" stroke-linecap="round"/>
        <line x1="44" y1="18" x2="44" y2="48" stroke="${g}" stroke-width="2.2"/>`;
    case 'demon':
    case 'demon_fire':
      return `<path d="M14 26 L26 34 L20 44 Z M50 26 L38 34 L44 44 Z" fill="${s}" stroke="${g}" stroke-width="1"/>
        <path d="M25 54 L27 30 L37 30 L39 54 Z" fill="${p}"/>
        <circle cx="32" cy="21" r="5.5" fill="${p}"/>
        <path d="M27 17 L23 11 M37 17 L41 11" stroke="${g}" stroke-width="2.2" stroke-linecap="round"/>`;
    case 'turret':
      return `<path d="M22 54 L28 38 H36 L42 54 Z" fill="${s}"/>
        <rect x="20" y="24" width="22" height="14" rx="3" fill="${p}" stroke="${g}" stroke-width="1.4"/>
        <rect x="40" y="27" width="14" height="7" rx="1.5" fill="${s}" stroke="${g}" stroke-width="1.2"/>`;
    case 'crystal_wall':
      return `<polygon points="18,54 22,22 28,54" fill="${p}" stroke="${g}" stroke-width="1.2"/>
        <polygon points="26,54 32,12 38,54" fill="${g}" stroke="#ffffff" stroke-width="1.2"/>
        <polygon points="36,54 42,20 48,54" fill="${p}" stroke="${g}" stroke-width="1.2"/>`;
    case 'ghost':
      return `<path d="M22 54 Q20 26 32 16 Q44 26 42 54 L36 49 L32 54 L28 49 Z" fill="${p}" fill-opacity="0.82" stroke="${g}" stroke-width="1.5"/>
        <circle cx="29" cy="26" r="1.8" fill="#fff"/><circle cx="35" cy="26" r="1.8" fill="#fff"/>`;
    case 'plant':
      return `<path d="M32 54 V26" stroke="${s}" stroke-width="3.2"/>
        <ellipse cx="23" cy="40" rx="7" ry="4" fill="${p}"/><ellipse cx="41" cy="40" rx="7" ry="4" fill="${p}"/>
        <circle cx="32" cy="22" r="9" fill="${g}" stroke="${p}" stroke-width="1.4"/>
        <circle cx="32" cy="22" r="4" fill="#d98a2b"/>`;
    case 'robot':
      return `<rect x="22" y="28" width="20" height="18" rx="4" fill="${p}" stroke="${g}" stroke-width="1.4"/>
        <rect x="25" y="16" width="14" height="11" rx="3" fill="${s}" stroke="${g}" stroke-width="1.2"/>
        <circle cx="29" cy="21" r="2" fill="${g}"/><circle cx="35" cy="21" r="2" fill="${g}"/>
        <path d="M26 46 V54 M38 46 V54" stroke="${s}" stroke-width="3.4" stroke-linecap="round"/>`;
    case 'parasite':
      return `<circle cx="32" cy="30" r="10" fill="${p}" stroke="${g}" stroke-width="1.4"/>
        <circle cx="32" cy="29" r="4" fill="${g}"/>
        <path d="M24 38 L18 52 M30 40 L28 54 M34 40 L36 54 M40 38 L46 52" stroke="${s}" stroke-width="2.4" stroke-linecap="round"/>`;
    case 'wolf':
      return `<path d="M22 54 L26 28 L38 28 L42 54 Z" fill="${s}"/>
        <circle cx="32" cy="21" r="6.5" fill="${p}"/>
        <polygon points="26,16 28,10 31,16" fill="${p}"/><polygon points="33,16 36,10 38,16" fill="${p}"/>
        <circle cx="30" cy="21" r="1.4" fill="${g}"/><circle cx="34" cy="21" r="1.4" fill="${g}"/>`;
    case 'sheep':
      return `<ellipse cx="33" cy="38" rx="14" ry="10" fill="${p}" stroke="${s}" stroke-width="1.4"/>
        <circle cx="20" cy="34" r="5.5" fill="${s}"/>
        <path d="M25 46 V54 M31 46 V54 M37 46 V54 M42 46 V54" stroke="${s}" stroke-width="2.6" stroke-linecap="round"/>`;
    case 'exosuit':
      return `<rect x="18" y="23" width="28" height="26" rx="6" fill="${p}" stroke="${g}" stroke-width="1.8"/>
        <circle cx="32" cy="18" r="6" fill="${s}" stroke="${g}" stroke-width="1.4"/>
        <rect x="28" y="16" width="8" height="3" rx="1" fill="${g}"/>
        <path d="M24 49 V55 M40 49 V55" stroke="${s}" stroke-width="5" stroke-linecap="round"/>`;
    default:
      return `<path d="M23 55 L26 30 L38 30 L41 55 Z" fill="${p}"/>
        <circle cx="32" cy="21" r="5.5" fill="${g}"/>`;
  }
}

export function renderMiniatureSvg(miniature, { side = 'ally', active = false } = {}) {
  const rim = side === 'enemy' ? '#d95454' : side === 'familiar' ? '#58c49a' : active ? '#ffe299' : '#cfa258';
  const baseTop = side === 'enemy' ? '#4a2428' : side === 'familiar' ? '#1f4038' : '#3d3428';
  const baseSide = side === 'enemy' ? '#261014' : side === 'familiar' ? '#122622' : '#1f1a14';
  return `<svg class="statue-svg" viewBox="0 0 64 68" aria-hidden="true" focusable="false">
    <ellipse cx="32" cy="61" rx="24" ry="6.5" fill="rgba(0,0,0,0.58)"/>
    <path class="statue-base-side" d="M10 55 L10 59 A22 6 0 0 0 54 59 L54 55 Z" fill="${baseSide}" stroke="${rim}" stroke-width="1.1"/>
    <ellipse class="statue-base-top" cx="32" cy="55" rx="22" ry="6" fill="${baseTop}" stroke="${rim}" stroke-width="1.4"/>
    <ellipse class="statue-base-rim" cx="32" cy="54.5" rx="17" ry="4" fill="none" stroke="${rim}" stroke-opacity="0.45" stroke-width="1"/>
    ${statueBody(miniature.shape, miniature.primary, miniature.secondary, miniature.glow)}
  </svg>`;
}
