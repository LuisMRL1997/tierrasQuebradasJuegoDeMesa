// Menú global de ajustes y sesión: guardar, color, fuente, idioma y salir.
// No accede directamente a localStorage ni importa el motor.
import { audioControls, bindAudioControls } from './audio-settings.mjs';

export const PREFS_KEY = 'tq:prefs';

export const THEMES = [
  { id: 'obsidian', labelEs: 'Obsidiana y Oro', labelEn: 'Obsidian & Gold', swatch: '#d9aa5b' },
  { id: 'emerald', labelEs: 'Esmeralda de Cazal', labelEn: 'Cazal Emerald', swatch: '#72d1a0' },
  { id: 'sapphire', labelEs: 'Zafiro Nocturno', labelEn: 'Night Sapphire', swatch: '#7cb5ea' },
  { id: 'crimson', labelEs: 'Carmesí Imperial', labelEn: 'Imperial Crimson', swatch: '#e38a74' }
];

export const FONTS = [
  { id: 'classic', labelEs: 'Clásica (Serif + Lectura)', labelEn: 'Classic (Serif + Body)' },
  { id: 'modern', labelEs: 'Moderna (Sans-serif)', labelEn: 'Modern (Sans-serif)' },
  { id: 'readable', labelEs: 'Lectura fácil (Amplia)', labelEn: 'Easy Read (Wide)' }
];

export const MENU_TEXT = {
  es: {
    menuBtn: 'Menú',
    rulesBtn: 'Reglas',
    homeBtn: 'Inicio',
    syncPill: 'Sincronizado: Local [Navegador]',
    title: 'Menú de juego',
    subtitle: 'Ajustes de sesión y apariencia guardados en este navegador.',
    sectionSession: 'Sesión y partida',
    saveBtn: 'Guardar partida',
    exitBtn: 'Salir al inicio',
    closeBtn: 'Cerrar',
    sectionTheme: 'Color del tema',
    sectionFont: 'Fuente de texto',
    sectionScale: 'Tamaño de letra',
    scaleNormal: 'Normal',
    scaleLarge: 'Grande',
    sectionLang: 'Idioma de la interfaz',
    langNote: 'Traduce menús, cabecera y controles; las crónicas y habilidades de campaña permanecen en español.',
    savedOk: 'Partida guardada en este navegador.',
    savedNone: 'No hay una campaña activa para guardar todavía.',
    savedError: 'No se pudo guardar la partida en este navegador.',
    alreadyHome: 'Ya estás en el menú principal. Tus campañas quedan guardadas en este navegador.'
  },
  en: {
    menuBtn: 'Menu',
    rulesBtn: 'Rules',
    homeBtn: 'Home',
    syncPill: 'Synced: Local [Browser]',
    title: 'Game Menu',
    subtitle: 'Session and appearance preferences saved in this browser.',
    sectionSession: 'Session & Save',
    saveBtn: 'Save game',
    exitBtn: 'Exit to Home',
    closeBtn: 'Close',
    sectionTheme: 'Color theme',
    sectionFont: 'Text font',
    sectionScale: 'Text size',
    scaleNormal: 'Normal',
    scaleLarge: 'Large',
    sectionLang: 'Interface language',
    langNote: 'Translates menus, header, and controls; campaign stories and abilities remain in Spanish.',
    savedOk: 'Game saved in this browser.',
    savedNone: 'There is no active campaign to save yet.',
    savedError: 'Could not save the game in this browser.',
    alreadyHome: 'You are already at the main menu. Your campaigns stay saved in this browser.'
  }
};

export function normalizePrefs(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const validThemes = new Set(THEMES.map(item => item.id));
  const validFonts = new Set(FONTS.map(item => item.id));
  return {
    theme: validThemes.has(input.theme) ? input.theme : 'obsidian',
    font: validFonts.has(input.font) ? input.font : 'classic',
    scale: input.scale === 'large' ? 'large' : 'normal',
    lang: input.lang === 'en' ? 'en' : 'es'
  };
}

export function applyPrefs(doc, prefs) {
  const clean = normalizePrefs(prefs);
  const root = doc.documentElement;
  root.dataset.theme = clean.theme;
  root.dataset.font = clean.font;
  root.dataset.scale = clean.scale;
  root.lang = clean.lang;

  const copy = MENU_TEXT[clean.lang];
  const setText = (selector, text) => {
    const el = doc.querySelector(selector);
    if (el) {
      el.textContent = text;
    }
  };
  setText('#rulesBtn', copy.rulesBtn);
  setText('#homeBtn', copy.homeBtn);
  setText('#menuBtn', copy.menuBtn);
  const syncLabel = doc.querySelector('.sync-pill__text');
  if (syncLabel) {
    syncLabel.textContent = copy.syncPill;
  }
  return clean;
}

export class SettingsMenu {
  constructor({ storage, doc = document, audio = () => doc.defaultView?.tqAudio } = {}) {
    this.audio = audio;
    this.storage = storage;
    this.doc = doc;
    this.prefs = this.load();
    this.status = '';
    this.handlers = {
      hasGame: () => false,
      isHome: () => true,
      onSave: () => false,
      onExit: () => {}
    };
  }

  readStorage() {
    try {
      return typeof this.storage === 'function' ? this.storage() : this.storage;
    } catch {
      return null;
    }
  }

  load() {
    const store = this.readStorage();
    if (!store) {
      return normalizePrefs(null);
    }
    try {
      const raw = store.getItem(PREFS_KEY);
      return normalizePrefs(raw ? JSON.parse(raw) : null);
    } catch {
      return normalizePrefs(null);
    }
  }

  persist() {
    const store = this.readStorage();
    if (!store) {
      return false;
    }
    try {
      store.setItem(PREFS_KEY, JSON.stringify(this.prefs));
      return true;
    } catch {
      return false;
    }
  }

  update(patch) {
    this.prefs = applyPrefs(this.doc, { ...this.prefs, ...patch });
    this.persist();
    this.render();
  }

  bind(handlers = {}) {
    this.handlers = { ...this.handlers, ...handlers };
    this.prefs = applyPrefs(this.doc, this.prefs);
    const btn = this.doc.querySelector('#menuBtn');
    if (btn) {
      btn.onclick = () => this.open();
    }
  }

  open() {
    this.status = '';
    this.render();
    const dialog = this.doc.querySelector('#menuDialog');
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }

  close() {
    const dialog = this.doc.querySelector('#menuDialog');
    if (dialog?.open) {
      dialog.close();
    }
  }

  render() {
    const dialog = this.doc.querySelector('#menuDialog');
    if (!dialog) {
      return;
    }
    const copy = MENU_TEXT[this.prefs.lang];
    const isEn = this.prefs.lang === 'en';
    const themeButtons = THEMES.map(item => {
      const active = this.prefs.theme === item.id;
      const label = isEn ? item.labelEn : item.labelEs;
      return `<button type="button" class="menu-chip ${active ? 'is-active' : ''}" data-menu-theme="${item.id}" aria-pressed="${active}">
        <span class="menu-swatch" style="--swatch:${item.swatch}" aria-hidden="true"></span>
        <span>${label}</span>
      </button>`;
    }).join('');

    const fontButtons = FONTS.map(item => {
      const active = this.prefs.font === item.id;
      const label = isEn ? item.labelEn : item.labelEs;
      return `<button type="button" class="menu-chip ${active ? 'is-active' : ''}" data-menu-font="${item.id}" aria-pressed="${active}">${label}</button>`;
    }).join('');

    const audio = this.audio();
    dialog.innerHTML = `<div class="menu-modal">
      <header class="menu-modal__head">
        <div>
          <h2>${copy.title}</h2>
          <p>${copy.subtitle}</p>
        </div>
        <button type="button" id="menuClose" class="menu-close" aria-label="${copy.closeBtn}">✕</button>
      </header>

      <div class="menu-modal__body">
        <section class="menu-section">
          <h3>${copy.sectionSession}</h3>
          <div class="menu-actions">
            <button type="button" id="menuSave" class="primary">${copy.saveBtn}</button>
            <button type="button" id="menuExit">${copy.exitBtn}</button>
          </div>
          ${this.status ? `<p class="menu-status" role="status">${this.status}</p>` : ''}
        </section>

        <section class="menu-section">
          <h3>${copy.sectionTheme}</h3>
          <div class="menu-grid">${themeButtons}</div>
        </section>

        <section class="menu-section">
          <h3>${copy.sectionFont}</h3>
          <div class="menu-grid menu-grid--fonts">${fontButtons}</div>
        </section>

        <section class="menu-section menu-section--row">
          <div>
            <h3>${copy.sectionScale}</h3>
            <div class="menu-inline">
              <button type="button" class="menu-chip ${this.prefs.scale === 'normal' ? 'is-active' : ''}" data-menu-scale="normal" aria-pressed="${this.prefs.scale === 'normal'}">${copy.scaleNormal}</button>
              <button type="button" class="menu-chip ${this.prefs.scale === 'large' ? 'is-active' : ''}" data-menu-scale="large" aria-pressed="${this.prefs.scale === 'large'}">${copy.scaleLarge}</button>
            </div>
          </div>
          <div>
            <h3>${copy.sectionLang}</h3>
            <div class="menu-inline">
              <button type="button" class="menu-chip ${this.prefs.lang === 'es' ? 'is-active' : ''}" data-menu-lang="es" aria-pressed="${this.prefs.lang === 'es'}">Español</button>
              <button type="button" class="menu-chip ${this.prefs.lang === 'en' ? 'is-active' : ''}" data-menu-lang="en" aria-pressed="${this.prefs.lang === 'en'}">English</button>
            </div>
          </div>
        </section>
        ${audio ? `<section class="menu-section" data-menu-audio>${audioControls(audio.engine.settings, this.prefs.lang)}</section>` : ''}
        <p class="menu-note">${copy.langNote}</p>
      </div>
    </div>`;

    if (audio) bindAudioControls(dialog, audio.engine);
    dialog.querySelector('#menuClose').onclick = () => this.close();
    dialog.querySelector('#menuSave').onclick = () => {
      if (!this.handlers.hasGame()) {
        this.status = copy.savedNone;
      } else {
        this.status = this.handlers.onSave() ? copy.savedOk : copy.savedError;
      }
      this.render();
    };
    dialog.querySelector('#menuExit').onclick = () => {
      if (this.handlers.isHome()) {
        this.status = copy.alreadyHome;
        this.render();
        return;
      }
      this.close();
      this.handlers.onExit();
    };

    dialog.querySelectorAll('[data-menu-theme]').forEach(btn => {
      btn.onclick = () => this.update({ theme: btn.dataset.menuTheme });
    });
    dialog.querySelectorAll('[data-menu-font]').forEach(btn => {
      btn.onclick = () => this.update({ font: btn.dataset.menuFont });
    });
    dialog.querySelectorAll('[data-menu-scale]').forEach(btn => {
      btn.onclick = () => this.update({ scale: btn.dataset.menuScale });
    });
    dialog.querySelectorAll('[data-menu-lang]').forEach(btn => {
      btn.onclick = () => this.update({ lang: btn.dataset.menuLang });
    });
  }
}
