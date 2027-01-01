// Fábrica Three.js de las primitivas. Geometrías compartidas; materiales propios por figura.
import * as THREE from 'three';
import { createVisualRandom } from './random.mjs';
import { createVfxTextures, vfxCanvas } from './texture-art.mjs';

const UP = new THREE.Vector3(0, 1, 0);
const flat = geometry => geometry.rotateX(-Math.PI / 2);

export function createPrimitiveFactory({ scene, locate, random = createVisualRandom(8) }) {
  const shared = {
    orb: new THREE.IcosahedronGeometry(0.5, 0),
    cube: new THREE.BoxGeometry(0.7, 0.7, 0.7),
    cone: new THREE.ConeGeometry(0.35, 1, 5),
    stone: new THREE.DodecahedronGeometry(0.55),
    blade: new THREE.BoxGeometry(0.25, 0.08, 1),
    disc: new THREE.CylinderGeometry(0.6, 0.6, 0.1, 10),
    arrow: new THREE.ConeGeometry(0.11, 1, 4).rotateX(Math.PI / 2),
    torus: new THREE.TorusGeometry(0.5, 0.13, 6, 10),
    rod: new THREE.CylinderGeometry(0.5, 0.5, 1, 6, 1, true),
    ring: flat(new THREE.RingGeometry(0.82, 1, 32)),
    sigil: flat(new THREE.RingGeometry(0.55, 1, 6, 1)),
    tile: flat(new THREE.PlaneGeometry(1, 1)),
    shell: new THREE.IcosahedronGeometry(1, 1),
    card: new THREE.PlaneGeometry(2, 2),
    seal: flat(new THREE.PlaneGeometry(2, 2))
  };
  const textures = createVfxTextures(kind => {
    const texture = new THREE.CanvasTexture(vfxCanvas(document, kind));
    texture.anisotropy = 4;
    return texture;
  });

  function create(instance) {
    const group = new THREE.Group();
    const materials = [];
    const { params, colors, primitive, reduced, texture } = instance;
    const size = params.size ?? 0.4;
    const count = params.count ?? 1;
    const paint = (color, opacity = 0.9, options = {}) => {
      const material = new THREE.MeshBasicMaterial({
        color, transparent: true, opacity: reduced ? opacity * 0.6 : opacity,
        depthWrite: false, side: THREE.DoubleSide, ...options
      });
      material.userData.opacity = material.opacity;
      materials.push(material);
      return material;
    };
    const tone = colors[params.color ?? 'primary'];
    const main = paint(tone);
    const accent = paint(colors.glow, 0.95, { toneMapped: false });
    const dark = paint(colors.secondary, 0.8);
    const luminous = (kind, color, opacity) => paint(color, opacity,
      { map: textures.get(kind), blending: THREE.AdditiveBlending, toneMapped: false });
    const spritePaint = new Map();
    const sprite = (kind, color, scale, opacity = 0.9) => {
      const key = `${kind}:${color}:${opacity}`;
      if (!spritePaint.has(key)) {
        const material = new THREE.SpriteMaterial({
          color, map: textures.get(kind), blending: THREE.AdditiveBlending, toneMapped: false,
          transparent: true, depthWrite: false, opacity: reduced ? opacity * 0.6 : opacity
        });
        material.userData.opacity = material.opacity;
        materials.push(material);
        spritePaint.set(key, material);
      }
      const mesh = new THREE.Sprite(spritePaint.get(key));
      mesh.scale.setScalar(scale);
      group.add(mesh);
      return mesh;
    };
    const add = (geometry, material = main, scale = 1) => {
      const mesh = new THREE.Mesh(shared[geometry], material);
      mesh.scale.setScalar(scale);
      group.add(mesh);
      return mesh;
    };
    const bit = (shape, index, scale) => {
      if (shape === 'star') return sprite('star', colors.glow, scale * 1.8);
      if (['orb', 'spark'].includes(shape) || (shape === 'cone' && primitive === 'rise')) {
        return sprite(texture ?? 'spark', [tone, colors.glow, colors.secondary][index % 3], scale * 1.9);
      }
      return add(shape, [main, accent, dark][index % 3], scale);
    };
    const many = (geometry, total, scale) => Array.from({ length: total }, (_, index) => bit(geometry, index, scale));
    const seeds = Array.from({ length: count }, () => [random() * Math.PI * 2, random(), random()]);
    const from = new THREE.Vector3();
    const to = new THREE.Vector3();
    const direction = new THREE.Vector3();
    const point = new THREE.Vector3();
    const piece = size * (params.shape === 'cone' ? 0.42 : 0.26);
    let animate;

    const between = (mesh, start, end, width) => {
      direction.subVectors(end, start);
      mesh.position.addVectors(start, end).multiplyScalar(0.5);
      const length = direction.length();
      mesh.quaternion.setFromUnitVectors(UP, direction.normalize());
      mesh.scale.set(width, Math.max(0.001, length), width);
    };

    if (primitive === 'burst' || primitive === 'converge') {
      const bits = many(params.shape ?? 'orb', count, piece);
      animate = progress => {
        const spread = primitive === 'burst' ? progress : 1 - progress;
        bits.forEach((bit, index) => {
          const [angle, lift, reach] = seeds[index];
          const radius = size * (0.35 + reach * 0.65) * spread;
          bit.position.set(to.x + Math.cos(angle) * radius,
            to.y + (lift - 0.3) * size * spread - (params.gravity ?? 0) * progress * progress * 0.5,
            to.z + Math.sin(angle) * radius);
          bit.rotation.set(angle + progress * 4, progress * 5, 0);
        });
      };
    } else if (primitive === 'rise' || primitive === 'fall') {
      const bits = many(params.shape ?? 'orb', count, piece);
      const height = params.height ?? 0.9;
      animate = progress => bits.forEach((bit, index) => {
        const [angle, offset, reach] = seeds[index];
        const phase = (progress + offset * 0.5) % 1;
        const travel = primitive === 'rise' ? phase : 1 - phase;
        bit.position.set(to.x + Math.cos(angle) * size * reach, to.y - 0.35 + travel * height,
          to.z + Math.sin(angle) * size * reach);
      });
    } else if (primitive === 'orbit') {
      const stars = params.shape === 'star';
      const bits = many(params.shape ?? 'orb', count, stars ? size * 0.37 : piece);
      const wakeInk = stars && !reduced ? luminous('trail', colors.glow, 0.82) : null;
      const wakes = wakeInk ? bits.map(() => add('seal', wakeInk)) : [];
      const orbit = (angle, share, target) => {
        const radius = size * (params.height > 0.8 ? 0.35 + share * 0.75 : 1);
        target.set(to.x + Math.cos(angle) * radius, to.y + (share - 0.4) * (params.height ?? 0.15),
          to.z + Math.sin(angle) * radius);
      };
      animate = (progress, age) => bits.forEach((bit, index) => {
        const share = index / count;
        const angle = share * Math.PI * 2 + (instance.persistent ? age * 0.54 : progress) * Math.PI * 2 * (params.turns ?? 1);
        orbit(angle, share, bit.position);
        if (stars) {
          bit.scale.setScalar(size * (0.58 + 0.15 * Math.sin(age * 13 + index * 2.4)));
          if (wakes[index]) {
            orbit(angle - 0.32, share, wakes[index].position);
            wakes[index].rotation.y = -angle + Math.PI / 2 + 0.32;
            wakes[index].scale.set(size * 0.52, 1, size * 0.62);
          }
        } else if (!bit.isSprite) bit.rotation.set(Math.PI / 2, angle, 0);
      });
    } else if (primitive === 'ring') {
      const ink = luminous('runes', tone, 0.75);
      const rings = Array.from({ length: params.pulses ?? 1 }, () => add('seal', ink));
      animate = progress => rings.forEach((ring, index) => {
        const phase = (progress + index / rings.length) % 1;
        ring.scale.setScalar(size * (0.25 + phase * 0.75));
        ring.position.set(to.x, 0.05 + (params.height ?? 0) + (params.rise ?? 0) * phase, to.z);
      });
    } else if (primitive === 'sigil') {
      const outer = add('seal', luminous('runes', colors.glow, 0.83), size);
      const inner = add('sigil', accent, size * 0.75);
      animate = (progress, age) => {
        outer.position.set(to.x, 0.045, to.z);
        inner.position.set(to.x, 0.05, to.z);
        inner.rotation.y = age * 1.2;
      };
    } else if (primitive === 'shell') {
      const shell = add('shell', paint(tone, params.wire ? 0.7 : 0.28, { wireframe: Boolean(params.wire) }), size);
      animate = (progress, age) => {
        shell.position.copy(to);
        shell.scale.setScalar(size * (0.9 + Math.sin(age * 5) * 0.06));
        shell.rotation.y = age * 0.8;
      };
    } else if (primitive === 'slash') {
      const ink = luminous('slash', colors.glow, 0.93);
      const arcs = Array.from({ length: count }, () => add('card', ink, size));
      animate = progress => arcs.forEach((arc, index) => {
        arc.position.set(to.x, to.y + (index - (count - 1) / 2) * 0.12, to.z + 0.15);
        arc.rotation.set(0.15, 0.4, 2 - progress * 3.6 - index * 0.15);
      });
    } else if (primitive === 'thrust') {
      const spike = add('cone', accent);
      animate = progress => {
        direction.subVectors(to, from).normalize();
        point.copy(to).addScaledVector(direction, size * (progress - 0.8));
        spike.position.copy(point);
        spike.quaternion.setFromUnitVectors(UP, direction);
        spike.scale.set(size * 0.35, size, size * 0.35);
      };
    } else if (primitive === 'beam') {
      const core = add('rod', paint(colors.glow, 0.97, { toneMapped: false }));
      const halo = add('rod', paint(tone, 0.55, { blending: THREE.AdditiveBlending, toneMapped: false }));
      animate = progress => {
        point.lerpVectors(from, to, Math.min(1, progress * 3));
        between(core, from, point, size);
        between(halo, from, point, size * 2.4);
      };
    } else if (primitive === 'chain' || primitive === 'tether') {
      const links = many(primitive === 'chain' ? 'rod' : 'orb', primitive === 'chain' ? 6 : count, size);
      const node = (share, progress, target) => {
        target.lerpVectors(from, to, share);
        const wave = Math.sin(share * Math.PI) * 0.22;
        target.x += Math.sin(share * 17 + progress * 23) * wave;
        target.y += Math.cos(share * 11 + progress * 19) * wave;
        return target;
      };
      const start = new THREE.Vector3();
      animate = progress => links.forEach((link, index) => {
        if (primitive === 'chain') {
          between(link, node(index / links.length, progress, start),
            node((index + 1) / links.length, progress, point), size * 0.45);
        } else {
          const share = (index / links.length + progress) % 1;
          node(params.reverse ? 1 - share : share, 0, link.position);
          link.scale.setScalar(size * 1.6);
        }
      });
    } else if (primitive === 'projectile') {
      const shots = many(params.shape ?? 'orb', count, size);
      const tails = Array.from({ length: reduced ? 0 : (params.trail ?? 0) }, () =>
        sprite(texture ?? 'spark', tone, size, 0.57));
      const path = (progress, lane, target) => {
        const bounces = params.bounces ?? 0;
        target.lerpVectors(from, to, progress);
        target.y += Math.sin(progress * Math.PI) * (params.arc ?? 0);
        if (bounces) target.y = Math.max(0.12, target.y - Math.abs(Math.sin(progress * Math.PI * bounces)) * 0.4);
        if (params.fromSky) target.y += (1 - progress) * 2.2;
        direction.subVectors(to, from).cross(UP).normalize();
        return target.addScaledVector(direction, lane * 0.22 * Math.sin(progress * Math.PI));
      };
      animate = progress => {
        shots.forEach((shot, index) => {
          path(progress, index - (count - 1) / 2, shot.position);
          if (!shot.isSprite) {
            shot.lookAt(to);
            if (params.spin) shot.rotateY(progress * params.spin);
          }
        });
        tails.forEach((tail, index) => {
          path(Math.max(0, progress - (index + 1) * 0.05), 0, tail.position);
          tail.scale.setScalar(size * 1.8 * (1 - index / tails.length));
        });
      };
    } else if (primitive === 'portal') {
      const rim = add('seal', luminous('runes', colors.glow, 0.97), size);
      const core = add('seal', luminous('shadow', tone, 0.7), size * 0.8);
      animate = progress => {
        const open = Math.sin(Math.min(1, progress) * Math.PI);
        for (const mesh of [rim, core]) {
          mesh.position.set(to.x, params.flat ? 0.05 : to.y, to.z);
          mesh.rotation.x = params.flat ? 0 : Math.PI / 2;
          mesh.scale.setScalar(size * open * (mesh === core ? 0.8 : 1));
        }
        rim.rotation.set(params.flat ? 0 : Math.PI / 2, 0, 0);
        rim.rotateOnAxis(UP, progress * 2.1);
      };
    } else if (primitive === 'column') {
      const beam = sprite('flash', colors.glow, 1);
      const filament = sprite('flash', '#ffffff', 1, 0.92);
      const base = add('seal', luminous('runes', tone, 0.88), size);
      animate = progress => {
        const width = size * Math.sin(progress * Math.PI);
        beam.scale.set(width * 3, 2.8, 1);
        beam.position.set(to.x, 1.08, to.z);
        filament.position.copy(beam.position);
        filament.scale.set(width * 0.72, 2.5, 1);
        base.position.set(to.x, 0.05, to.z);
      };
    } else if (primitive === 'cross') {
      const signs = Array.from({ length: count }, () => {
        const sign = new THREE.Group();
        const upright = new THREE.Mesh(shared.cube, accent);
        upright.scale.set(0.5, 1.5, 0.3);
        const bar = new THREE.Mesh(shared.cube, main);
        bar.scale.set(1.5, 0.5, 0.3);
        sign.add(upright, bar);
        group.add(sign);
        return sign;
      });
      animate = progress => signs.forEach((sign, index) => {
        const [angle, offset] = seeds[index];
        sign.position.set(to.x + Math.cos(angle) * 0.3, to.y - 0.1 + (progress + offset * 0.3) * 0.7,
          to.z + Math.sin(angle) * 0.3);
        sign.scale.setScalar(size * 0.6);
      });
    } else if (primitive === 'vines' || primitive === 'shards') {
      const spikes = many('cone', count, 1);
      animate = progress => {
        const growth = Math.min(1, progress * 3 + (instance.persistent ? 1 : 0));
        spikes.forEach((spike, index) => {
          const [angle, height, lean] = seeds[index];
          const around = params.caged ? index / count * Math.PI * 2 : angle;
          const radius = size * (params.caged ? 0.42 : 0.3 + lean * 0.5);
          const tall = growth * (params.caged ? size * 0.9 : size * (0.35 + height * 0.5));
          spike.position.set(to.x + Math.cos(around) * radius, tall / 2, to.z + Math.sin(around) * radius);
          const width = size * (primitive === 'vines' ? 0.14 : 0.24);
          spike.scale.set(width, Math.max(0.001, tall), width);
          spike.rotation.set(Math.sin(around) * -0.3 * lean, 0, Math.cos(around) * 0.3 * lean);
        });
      };
    } else if (primitive === 'tiles') {
      const fill = add('tile', paint(tone, 0.22), size);
      animate = (progress, age) => {
        fill.position.set(to.x, 0.025, to.z);
        fill.material.opacity = fill.material.userData.opacity * (0.85 + Math.sin(age * 2) * 0.15);
      };
    } else if (primitive === 'void') {
      const core = add('shell', paint('#05030a', 0.95), size * 0.3);
      const disc = add('ring', accent, size);
      const bits = many('orb', count, piece * 0.7);
      animate = progress => {
        core.position.copy(to);
        core.scale.setScalar(size * 0.35 * Math.sin(progress * Math.PI) + 0.01);
        disc.position.copy(to);
        disc.scale.setScalar(size * (1 - progress * 0.6));
        disc.rotation.set(0.35, 0, 0.2);
        bits.forEach((bit, index) => {
          const [angle, offset] = seeds[index];
          const radius = size * (1 - ((progress + offset) % 1));
          bit.position.set(to.x + Math.cos(angle + progress * 8) * radius, to.y,
            to.z + Math.sin(angle + progress * 8) * radius);
        });
      };
    } else {
      const ghosts = Array.from({ length: count }, (_, index) =>
        add('cone', paint(index % 2 ? colors.glow : tone, 0.3), size));
      animate = progress => ghosts.forEach((ghost, index) => {
        const angle = index / count * Math.PI * 2;
        ghost.position.set(to.x + Math.cos(angle) * progress * size, to.y,
          to.z + Math.sin(angle) * progress * size);
        ghost.scale.set(size * 0.8, size * 1.8, size * 0.8);
      });
    }

    scene.add(group);
    return {
      update(progress, age) {
        const value = Math.max(0, progress);
        group.visible = progress >= 0 && locate(instance.from, from) !== false && locate(instance.to, to) !== false;
        if (!group.visible) return;
        animate(value, age);
        const fade = instance.persistent || value < 0.7 ? 1 : (1 - value) / 0.3;
        if (primitive !== 'tiles') {
          for (const material of materials) material.opacity = material.userData.opacity * fade;
        }
      },
      dispose() {
        group.removeFromParent();
        for (const material of materials) material.dispose();
      }
    };
  }

  return {
    create,
    dispose() {
      for (const geometry of Object.values(shared)) geometry.dispose();
      textures.dispose();
    }
  };
}
