export class BattleRepresentation {
  constructor(root, load = () => import('../combat3d/board-scene.mjs')) {
    this.root = root;
    this.load = load;
    this.reset();
  }

  reset() {
    this.close();
    this.variant = undefined;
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
    this.view?.board.classList.remove('board--3d-proxy');
  }

  show(view) {
    this.view = view;
    if (!view.visible) {
      if (this.viewport) this.viewport.hidden = true;
      view.board.classList.remove('board--3d-proxy');
      view.center.querySelector('.combat3d-controls')?.remove();
      return;
    }
    if (this.viewport) {
      if (this.viewport.parentElement !== view.center) view.center.append(this.viewport);
      this.viewport.hidden = false;
    }
    if (!view.defer) this.sync();
    this.controls();
  }

  controls() {
    const { center, board, visible } = this.view;
    if (!visible || !center.isConnected) return;
    let controls = center.querySelector('.combat3d-controls');
    if (!controls) {
      controls = center.ownerDocument.createElement('div');
      controls.className = 'combat3d-controls';
      controls.innerHTML = `<select aria-label="Representación experimental del combate">
        <option value="classic">Clásico</option><option value="3d">3D</option>
      </select><select aria-label="Variante de modelos" hidden>
        <option value="">Por héroe</option><option value="refined">Refinado</option><option value="original">Original</option>
      </select><select aria-label="Calidad de efectos visuales" hidden>
        <option value="off">Sin efectos</option><option value="low">Efectos bajos</option>
        <option value="medium">Efectos medios</option><option value="high">Efectos altos</option>
      </select><span class="combat3d-status" role="status"></span>`;
      center.append(controls);
    }
    controls.hidden = false;
    const [mode, variant, effects] = controls.querySelectorAll('select');
    if (effects) this.bindEffects(effects);
    mode.value = this.request ? '3d' : 'classic';
    variant.value = this.variant ?? '';
    variant.hidden = !this.scene;
    board.classList.toggle('board--3d-proxy', Boolean(this.scene));
    center.dataset.representation = this.scene ? '3d' : 'classic';
    controls.querySelector('[role="status"]').textContent = this.error || (this.request && !this.scene ? 'Cargando 3D…' : '');
    mode.onchange = () => this.select(mode.value);
    variant.onchange = () => {
      this.variant = variant.value || undefined;
      this.sync();
    };
  }

  async select(mode) {
    this.close();
    this.error = '';
    if (mode !== '3d') {
      this.controls();
      return;
    }
    const request = {};
    this.request = request;
    this.controls();
    const onError = () => {
      if (this.request !== request) return;
      this.close();
      this.error = 'No se pudo mostrar el combate en 3D. Se conserva el tablero clásico.';
      this.controls();
    };
    try {
      const doc = this.view.center.ownerDocument;
      this.viewport = doc.createElement('div');
      this.viewport.className = 'combat3d-viewport';
      this.viewport.hidden = !this.view.visible;
      this.view.center.append(this.viewport);
      this.observer = new MutationObserver(() => {
        if (!this.view.center.isConnected) this.close();
      });
      this.observer.observe(this.root, { subtree: true, childList: true });
      const { createCombatScene } = await this.load();
      if (this.request !== request) return;
      const scene = createCombatScene(this.viewport, onError);
      this.pendingScene = scene;
      await scene.sync({ ...this.view, visible: true }, this.variant);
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
      this.scene.sync(this.view, this.variant);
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

  cast(action) {
    this.scene?.cast(action);
  }

  skip() {
    this.scene?.skip();
  }
}
