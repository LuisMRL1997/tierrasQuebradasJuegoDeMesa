const MAX_VISIBLE = 2;
const MAX_PENDING = 6;
const DURATION = 3800;
const priority = { danger: 0, warning: 1, success: 2 };

// Una pila discreta, sin foco ni interacción, que se recoloca tras cada render.
export class CombatNoticeView {
  constructor(document, timers = globalThis) {
    this.document = document;
    this.timers = timers;
    this.pending = [];
    this.active = new Map();
    this.host = null;
  }

  mount(center) {
    if (!center) return;
    if (!this.host) {
      this.host = this.document.createElement('div');
      this.host.className = 'combat-notices';
      this.host.setAttribute('role', 'status');
      this.host.setAttribute('aria-live', 'polite');
      this.host.setAttribute('aria-atomic', 'false');
    }
    if (this.host.parentNode !== center) center.append(this.host);
    this.flush();
  }

  add(notices) {
    this.pending = [...this.pending, ...notices]
      .sort((a, b) => priority[a.kind] - priority[b.kind])
      .slice(0, MAX_PENDING + MAX_VISIBLE - this.active.size);
    this.flush();
    this.pending.splice(MAX_PENDING);
  }

  flush() {
    if (!this.host) return;
    while (this.pending.length && this.active.size < MAX_VISIBLE) {
      const { kind, text } = this.pending.shift();
      const card = this.document.createElement('div');
      card.className = `combat-notice combat-notice--${kind}`;
      card.textContent = text;
      this.host.append(card);
      const timer = this.timers.setTimeout(() => {
        card.remove();
        this.active.delete(card);
        this.flush();
      }, DURATION);
      this.active.set(card, timer);
    }
  }

  clear() {
    for (const timer of this.active.values()) this.timers.clearTimeout(timer);
    this.active.clear();
    this.pending = [];
    this.host?.remove();
    this.host = null;
  }
}
