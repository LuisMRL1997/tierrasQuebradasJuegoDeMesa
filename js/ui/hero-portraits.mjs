// Retratos 3D: las vistas escriben <img data-hero3d> y aquí se rellenan al aparecer.
import { mergeAppearanceWithGear, sanitizeAppearance } from '../characters3d/appearance-contract.mjs';

const images = new Map();

export function heroPortrait(hero, escape, alt = '') {
  const { cls, weapon, offhand, gear, appearance3d } = hero;
  const data = JSON.stringify({ cls, weapon, offhand, gear: { armor: gear?.armor ?? 1 }, appearance3d });
  return `<img class="hero-portrait" data-hero3d="${escape(data)}" alt="${escape(alt)}">`;
}

export function portraitRequest(hero) {
  const appearance = sanitizeAppearance(hero.appearance3d, hero.cls);
  return { config: mergeAppearanceWithGear(appearance, hero, 'Retrato'), variant: appearance.modelVariant };
}

export function watchHeroPortraits(document, load = () => import('../characters3d/portrait-renderer.mjs')) {
  let renderer;
  let queue = Promise.resolve();

  function photograph({ config, variant }) {
    const key = JSON.stringify([config, variant]);
    if (!images.has(key)) {
      const image = queue.then(async () => {
        renderer ??= load().then(module => module.createPortraitRenderer(document));
        return (await renderer)(config, variant);
      });
      images.set(key, image);
      queue = image.catch(() => {
        images.delete(key);
      });
    }
    return images.get(key);
  }

  function fill() {
    for (const image of document.querySelectorAll('img[data-hero3d]:not([data-hero3d-state])')) {
      image.dataset.hero3dState = 'loading';
      photograph(portraitRequest(JSON.parse(image.dataset.hero3d))).then(url => {
        image.src = url;
        image.dataset.hero3dState = 'ready';
      }, () => {
        image.dataset.hero3dState = 'error';
      });
    }
  }

  const Observer = document.defaultView.MutationObserver;
  new Observer(fill).observe(document.documentElement, { childList: true, subtree: true });
  fill();
}
