const size = 256;
const arcane = /foco|baston|varita|amplificador/;
const wooden = /pica|lanza|guadana|martillo|hacha|hoz|baston/;

export function equipmentSurface(component, material) {
  if (material === "ember") return "runes";
  if (material === "armor_primary") return component.texture ?? "plate";
  if (material === "armor_secondary") return component.texture ? "leather" : "plate";
  if (material === "grip") return wooden.test(component.id) ? "wood" : "wrap";
  if (material === "armor_accent" || material === "accent") return arcane.test(component.id) ? "runes" : "edge";
  return arcane.test(component.id) && material === "primary" ? "runes" : "steel";
}

function seeded(style) {
  let state = [...style].reduce((seed, letter) => Math.imul(seed ^ letter.charCodeAt(0), 16777619), 2166136261);
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

function shade(value) {
  const byte = Math.max(0, Math.min(255, Math.round(value)));
  return `rgb(${byte},${byte},${byte})`;
}

function paint(context, style, channel) {
  const random = seeded(style);
  const base = channel === "color" ? 224 : channel === "bump" ? 126 : 223;
  const scale = channel === "roughness" ? -0.37 : channel === "bump" ? 1.24 : 1;
  const paintShade = delta => shade(base + scale * delta);
  function rect(x, y, width, height, delta) {
    context.fillStyle = paintShade(delta);
    context.fillRect(x, y, width, height);
  }
  function line(points, width, delta) {
    context.strokeStyle = paintShade(delta);
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(...points[0]);
    for (const point of points.slice(1)) context.lineTo(...point);
    context.stroke();
  }
  rect(0, 0, size, size, 0);

  if (["steel", "edge", "plate", "runes"].includes(style)) {
    for (let i = 0; i < 620; i++) {
      const x = Math.floor(random() * size), y = Math.floor(random() * size);
      rect(x, y, 1 + Math.floor(random() * 2), 6 + random() * 82, -17 + random() * 36);
    }
    if (style === "edge") {
      for (let x = 0; x < size; x++) rect(x, 0, 1, size, 17 - 23 * Math.cos(x * Math.PI / 64));
      for (let x = 0; x < size; x += 3) rect(x, 0, 1, size, 28);
    }
    if (style === "plate") {
      for (let i = 0; i < 85; i++) {
        const x = random() * size, y = random() * size;
        line([[x, y], [x + 1 + random() * 4, y + 1 + random() * 10]], 1, -15 - random() * 35);
      }
    }
    if (style === "runes") {
      for (let band = 32; band < size; band += 64) {
        line([[0, band - 13], [size, band - 13]], 2, -36);
        for (let x = 16; x < size; x += 32) {
          const glyph = [[x - 7, band], [x, band - 8], [x + 7, band], [x, band + 8], [x - 7, band]];
          line(glyph, 5, -40);
          line(glyph, 2, 29);
          line([[x, band - 8], [x, band + 8]], 1, 26);
        }
      }
    }
    return;
  }

  if (style === "wood" || style === "wrap" || style === "leather") {
    for (let i = 0; i < 1800; i++) {
      const x = random() * size, y = random() * size;
      rect(x, y, 1 + random() * 3, 1 + random() * (style === "wood" ? 22 : 4), -30 + random() * 46);
    }
    if (style === "wood") {
      for (let x = 0; x < size; x += 8) {
        const drift = random() * 8;
        line(Array.from({ length: 17 }, (_, i) => [x + Math.sin(i * Math.PI / 8) * drift, i * 16]), 1.5, -24);
      }
    }
    if (style === "wrap") {
      for (let y = -32; y <= size; y += 32) {
        line([[0, y], [size, y + 32]], 7, -36);
        line([[0, y + 3], [size, y + 35]], 2, 18);
      }
    }
    return;
  }

  if (style === "scales") {
    for (let row = -1; row < 8; row++) {
      for (let col = -1; col < 8; col++) {
        const x = col * 32 + (row % 2) * 16, y = row * 32;
        const polygon = [[x + 5, y], [x + 26, y], [x + 31, y + 7], [x + 30, y + 24],
          [x + 23, y + 31], [x + 9, y + 31], [x + 1, y + 21], [x, y + 7]];
        context.beginPath();
        context.moveTo(...polygon[0]);
        for (const point of polygon.slice(1)) context.lineTo(...point);
        context.closePath();
        context.fillStyle = paintShade(-24 + 28 * random());
        context.fill();
        line(polygon, 2, -64);
        line([[x + 6, y + 8], [x + 13, y + 5], [x + 22, y + 6]], 2, 18);
      }
    }
    return;
  }

  if (style === "plaid") {
    for (let y = 0; y < size; y += 4) {
      for (let x = 0; x < size; x += 4) {
        const stripe = n => n % 128 < 48 ? -38 : n % 128 === 64 || n % 128 === 72 ? 23 : 0;
        rect(x, y, 4, 4, stripe(x) + stripe(y));
      }
    }
  }
  context.globalAlpha = 0.23;
  for (let i = 0; i < size; i += 4) {
    rect(i, 0, 1, size, -40);
    rect(0, i + 2, size, 1, 27);
  }
  context.globalAlpha = 1;
  if (style === "lightning" || style === "chevron") {
    for (let x = 0; x < size; x += 64) {
      for (let y = 0; y < size; y += 64) {
        const points = style === "lightning"
          ? [[x + 40, y + 5], [x + 19, y + 32], [x + 37, y + 27], [x + 24, y + 56]]
          : [[x + 3, y + 12], [x + 32, y + 33], [x + 61, y + 12]];
        line(points, style === "chevron" ? 9 : 6, -51);
        line(points, 2, 30);
      }
    }
  }
}

export function createEquipmentCanvases(style, createCanvas) {
  return Object.fromEntries(["color", "bump", "roughness"].map(channel => {
    const canvas = createCanvas();
    canvas.width = canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No se pudo crear la textura de equipamiento.");
    paint(context, style, channel);
    return [channel, canvas];
  }));
}

export function createEquipmentTextureCache(createMaps) {
  let users = 0;
  const cached = new Map();
  return {
    acquire() {
      users++;
      let released = false;
      return {
        get(style) {
          if (released) return undefined;
          if (!cached.has(style)) cached.set(style, createMaps(style));
          return cached.get(style);
        },
        release() {
          if (released) return;
          released = true;
          if (--users !== 0) return;
          for (const maps of cached.values()) {
            for (const texture of Object.values(maps ?? {})) texture.dispose();
          }
          cached.clear();
        },
      };
    },
  };
}
