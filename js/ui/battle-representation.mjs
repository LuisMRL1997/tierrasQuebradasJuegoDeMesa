import { playbackSpeed, readPlaybackSpeed, writePlaybackSpeed } from '../combat/playback-timing.mjs';

export class BattleRepresentation {
  constructor(root, load = () => import('../combat3d/board-scene.mjs'),
    reload = () => root.ownerDocument.defaultView.location.reload()) {
    this.root = root;
    try {
      this.storage = root.ownerDocument?.defaultView?.localStorage;
    } catch {
      this.storage = null;
    }
    this.speed = readPlaybackSpeed(this.storage);
    this.load = load;
    this.reload = reload;
    // El navegador recuerda un módulo que no se descargó: solo recargar vuelve a pedirlo.
    this.stale = false;
    this.reset();
  }

  reset() {
    this.close();
    this.view = null;
    this.error = '';
  }

  close() {
    this.request = null;
    this.pendingScene?.dispose();
    this.pendingScene = null;
    this.scene?.dispose();
    this.scene = null;
    this.viewport?.remove();
    this.viewport = null;
    this.observer?.disconnect();
    this.observer = null;
  }

  show(view) {
    this.view = view;
    // El tablero de botones solo recibe órdenes y foco; nunca se muestra.
    view.board.classList.add('board--3d-proxy');
    if (!view.visible) {
      if (this.viewport) this.viewport.hidden = true;
      view.center.querySelector('.combat3d-controls')?.remove();
      return;
    }
    if (this.viewport) {
      if (this.viewport.parentElement !== view.center) view.center.append(this.viewport);
      this.viewport.hidden = false;
    }
    if (!view.defer) this.sync();
    else this.scene?.bindInput(view.board);
    if (!this.request && !this.error) this.start();
    else this.controls();
  }

  controls() {
    const { center, visible } = this.view;
    if (!visible || !center.isConnected) return;
    let controls = center.querySelector('.combat3d-controls');
    if (!controls) {
      controls = center.ownerDocument.createElement('div');
      controls.className = 'combat3d-controls';
      controls.innerHTML = `<select aria-label="Calidad de efectos visuales" hidden>
        <option value="off">Sin efectos</option><option value="low">Efectos bajos</option>
        <option value="medium">Efectos medios</option><option value="high">Efectos altos</option>
      </select><select aria-label="Velocidad de animaciones" data-animation-speed>
        <option value="1">Animación 1×</option><option value="1.5">Animación 1.5×</option>
        <option value="2">Animación 2×</option>
      </select><button type="button" class="combat3d-retry" hidden>Reintentar</button><span class="combat3d-status" role="status"></span>`;
      center.append(controls);
    }
    controls.hidden = false;
    const effects = controls.querySelector('select');
    if (effects) this.bindEffects(effects);
    const speed = controls.querySelector('[data-animation-speed]');
    if (speed) {
      speed.value = String(this.speed);
      speed.onchange = () => {
        this.speed = playbackSpeed(speed.value);
        writePlaybackSpeed(this.storage, this.speed);
        const scene = this.scene ?? this.pendingScene;
        if (scene) scene.speed = this.speed;
      };
    }
    const retry = controls.querySelector('.combat3d-retry');
    if (retry) {
      retry.hidden = !this.error;
      retry.onclick = () => this.stale ? this.reload() : this.start();
    }
    center.dataset.representation = this.scene ? '3d' : this.error ? 'error' : 'loading';
    controls.querySelector('[role="status"]').textContent = this.error || (this.scene ? '' : 'Cargando 3D…');
  }

  async start() {
    this.close();
    this.error = '';
    const request = {};
    this.request = request;
    const onError = () => {
      if (this.request !== request) return;
      this.close();
      this.error = this.stale
        ? 'No se pudo mostrar el combate en 3D: no se descargó. Comprueba la conexión; «Reintentar» recarga la página.'
        : 'No se pudo mostrar el combate en 3D. Comprueba la conexión y que el navegador admita WebGL 2; la partida no ha cambiado.';
      this.controls();
    };
    try {
      this.controls();
      const doc = this.view.center.ownerDocument;
      this.viewport = doc.createElement('div');
      this.viewport.className = 'combat3d-viewport';
      this.viewport.hidden = !this.view.visible;
      this.view.center.append(this.viewport);
      this.observer = new MutationObserver(() => {
        if (!this.view.center.isConnected) this.close();
      });
      this.observer.observe(this.root, { subtree: true, childList: true });
      const { createCombatScene } = await this.load().catch(error => {
        this.stale = true;
        throw error;
      });
      if (this.request !== request) return;
      const scene = createCombatScene(this.viewport, onError);
      scene.speed = this.speed;
      this.pendingScene = scene;
      await scene.sync({ ...this.view, visible: true });
      if (this.request !== request) {
        scene.dispose();
        return;
      }
      this.pendingScene = null;
      this.scene = scene;
      this.controls();
      this.sync();
    } catch {
      onError();
    }
  }

  sync({ resume = false } = {}) {
    if (resume && this.view) this.view.defer = false;
    if (this.scene && this.view?.visible && !this.view.defer && this.view.center.isConnected) {
      this.scene.sync(this.view);
    }
  }

  bindEffects(effects) {
    effects.hidden = !this.scene;
    effects.value = this.scene?.quality ?? 'medium';
    effects.onchange = () => {
      if (this.scene) this.scene.quality = effects.value;
    };
  }

  play(event, options) {
    this.scene?.play(event, options);
  }

  cast(action, options) {
    this.scene?.cast(action, options);
  }

  skip() {
    this.scene?.skip();
  }
}
