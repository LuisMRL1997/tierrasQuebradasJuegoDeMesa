import { mergeAppearanceWithGear, sanitizeAppearance } from '../characters3d/appearance-contract.mjs';

export class CreatorPreview {
  constructor(load = () => import('../characters3d/creator-preview-scene.mjs')) {
    this.load = load;
  }

  show(root, hero, onError) {
    const slot = root.querySelector('[data-creator-preview]');
    if (!slot) return this.close();
    if (this.session && this.session.root !== root) this.close();
    if (!this.session) {
      const frame = root.ownerDocument.createElement('section');
      frame.className = 'creator-preview';
      frame.setAttribute('aria-label', 'Vista previa del personaje');
      frame.innerHTML = `<div class="creator-preview__head">
        <strong>Vista previa 3D</strong>
        <select aria-label="Cámara de la vista previa">
          <option value="isometric">Perspectiva</option>
          <option value="front">Frontal</option>
          <option value="back">Trasera</option>
          <option value="closeup">Cercana</option>
        </select>
      </div>
      <div class="creator-preview__viewport"><canvas aria-label="Modelo interactivo del personaje"></canvas></div>
      <p class="creator-preview__hint">Arrastra para girar · rueda o pellizca para acercar</p>
      <p class="creator-preview__status" role="status">Preparando la vista previa 3D…</p>`;
      const session = { root, frame, camera: frame.querySelector('select'), status: frame.querySelector('[role="status"]') };
      session.camera.disabled = true;
      session.camera.onchange = () => session.scene?.setCamera(session.camera.value);
      this.session = session;
      slot.append(frame);
      const Observer = root.ownerDocument.defaultView.MutationObserver;
      session.observer = new Observer(() => {
        if (this.session === session && !this.connected(session)) this.close();
      });
      session.observer.observe(root.ownerDocument.documentElement, { childList: true, subtree: true });
      this.open(session);
    } else if (!slot.contains(this.session.frame)) {
      slot.append(this.session.frame);
    }
    this.session.onError = onError;
    this.update(hero);
  }

  connected(session) {
    return this.session === session && session.frame.isConnected && session.root.contains(session.frame);
  }

  async open(session) {
    try {
      const { createCreatorPreviewScene } = await this.load();
      if (!this.connected(session)) return;
      session.scene = createCreatorPreviewScene(session.frame.querySelector('.creator-preview__viewport'),
        () => this.fail(session));
      await this.paint(session);
    } catch {
      this.fail(session);
    }
  }

  update(hero) {
    const session = this.session;
    if (!session) return;
    const appearance = sanitizeAppearance(hero.appearance3d, hero.cls);
    const config = mergeAppearanceWithGear(appearance, hero, hero.name);
    const signature = JSON.stringify([appearance.modelVariant, config]);
    if (session.request?.hero === hero && session.request.signature === signature) return;
    session.request = { hero, appearance, config, signature };
    if (session.scene) this.paint(session);
  }

  async paint(session) {
    const request = session.request;
    if (!this.connected(session) || !request) return;
    try {
      const ready = await session.scene.apply(request.config, request.appearance.modelVariant);
      if (!ready || !this.connected(session) || request !== session.request) return;
      request.hero.appearance3d ??= request.appearance;
      session.camera.disabled = false;
      session.status.hidden = true;
    } catch {
      if (request === session.request) this.fail(session);
    }
  }

  fail(session) {
    if (!this.connected(session)) return;
    this.close();
    session.onError?.();
  }

  close() {
    const session = this.session;
    if (!session) return;
    this.session = null;
    session.observer.disconnect();
    session.scene?.dispose();
    session.frame.remove();
  }
}
