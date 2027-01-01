// Asistente interactivo de creación de expedición en 6 pasos.
// Mantiene solo estado de interfaz; las reglas viven en el motor.
import { creatorHints } from '../tutorial/lessons.mjs';
import { showTutorial } from '../tutorial/view.mjs';
import { bindAppearanceOptions, renderAppearanceOptions } from './creator-appearance.mjs';
import { bindCreatorShortcuts } from './creator-keys.mjs';
import { CreatorPreview } from './creator-preview.mjs';
import {
  STEP_LABELS,
  buildBaselineHero,
  computeStatDeltas,
  filterSkillItems,
  filterTalentItems,
  generateHeroName,
  movePartyMember,
  parseAttributesHtml,
  parseGearHtml,
  parseSkillsHtml,
  parseTalentsHtml,
  removePartyMember,
  stepOrderForClass
} from './creator-cards.mjs';
import {
  renderAttributesStep,
  renderGearStep,
  renderIdentityStep,
  renderReviewStep,
  renderRoster,
  renderSidebar,
  renderSkillsStep,
  renderStepper,
  renderTalentsStep
} from './creator-steps.mjs';

export class Creator {
  step = 0;
  hero = 0;
  skillPage = 0;
  talentPage = 0;
  skillFilter = 'all';
  talentFilter = 'all';
  sidebarOpen = false;
  scrollMemory = { step: 0, hero: 0, bodyTop: 0, sideTop: 0 };
  openGroups = new Set(['body']);
  shortcutRoot = null;
  appearanceErrors = new WeakMap();
  preview = new CreatorPreview();

  reset() {
    this.preview.close();
    this.openGroups = new Set(['body']);
    this.appearanceErrors = new WeakMap();
    this.step = 0;
    this.hero = 0;
    this.skillPage = 0;
    this.talentPage = 0;
    this.skillFilter = 'all';
    this.talentFilter = 'all';
    this.sidebarOpen = false;
    this.scrollMemory = { step: 0, hero: 0, bodyTop: 0, sideTop: 0 };
  }

  cardsPerPage(root) {
    const width = root.clientWidth || window.innerWidth || 1024;
    if (width >= 960) {
      return 3;
    }
    if (width >= 640) {
      return 2;
    }
    return 1;
  }

  show(api) {
    const { root, party, classes, escape: e, title } = api;
    const prevBody = root.querySelector('.creator-step-body');
    const prevSide = root.querySelector('.sidebar-scroll');
    if (prevBody && this.scrollMemory.step === this.step) {
      this.scrollMemory.bodyTop = prevBody.scrollTop;
    } else {
      this.scrollMemory.bodyTop = 0;
    }
    if (prevSide && this.scrollMemory.hero === this.hero) {
      this.scrollMemory.sideTop = prevSide.scrollTop;
    } else {
      this.scrollMemory.sideTop = 0;
    }

    const heroIndex = this.hero = Math.min(this.hero, party.length - 1);
    const hero = party[heroIndex];
    const appearanceError = this.appearanceErrors.get(hero);
    const showPreview = !appearanceError && [0, 4, 5].includes(this.step);
    const clsDef = classes[hero.cls];
    const order = stepOrderForClass(hero.cls);
    const position = Math.max(0, order.indexOf(this.step));

    const missingByHero = party.map(member => api.missing(member));
    const missingSteps = new Set(missingByHero[heroIndex].map(([s]) => s));
    const problems = party.flatMap((member, j) =>
      missingByHero[j].map(([step, label]) => ({ j, step, label }))
    );

    const baseStats = api.stats(buildBaselineHero(hero));
    const currentStats = api.stats(hero);
    const deltas = computeStatDeltas(baseStats, currentStats);

    const attrData = parseAttributesHtml(api.attributes(hero, heroIndex));
    const skillData = parseSkillsHtml(api.skills(hero, heroIndex, true));
    const talentData = parseTalentsHtml(api.talents(hero, heroIndex, true));
    const gearData = parseGearHtml(api.gear(hero, heroIndex, true));

    const skillCount = skillData.cards.filter(c => c.learned).length;
    const chosenTalent = talentData.cards.find(c => c.learned)?.name || '';
    const pageSize = this.cardsPerPage(root);

    const nav = (step, nextHero = heroIndex) => {
      this.step = step;
      this.hero = nextHero;
      this.skillPage = 0;
      this.talentPage = 0;
      this.sidebarOpen = false;
      api.refresh();
    };

    let stepBodyHtml = '';
    let stepTitle = '';
    let stepHint = '';

    if (this.step === 0) {
      stepTitle = `Paso ${position + 1}: Identidad del personaje`;
      stepHint = 'Define el nombre, clase y apariencia de tu expedicionario.';
      const appearanceOptions = renderAppearanceOptions({ hero, openGroups: this.openGroups, escape: e });
      stepBodyHtml = renderIdentityStep({ hero, classes, appearanceOptions, escape: e });
    } else if (this.step === 1) {
      stepTitle = `Paso ${position + 1}: Atributos del personaje`;
      stepHint = `Distribuye tus 5 puntos disponibles para definir las capacidades de ${hero.name || 'Aprendiz'}.`;
      stepBodyHtml = renderAttributesStep({ hero, heroIndex, attrData, escape: e });
    } else if (this.step === 2) {
      stepTitle = `Paso ${position + 1}: Habilidades y Técnicas`;
      stepHint = `Elige las técnicas de combate para ${hero.name || 'Aprendiz'}.`;
      const filtered = filterSkillItems(skillData.cards, this.skillFilter);
      stepBodyHtml = renderSkillsStep({
        hero,
        clsDef,
        skillData,
        filtered,
        filterKey: this.skillFilter,
        page: this.skillPage,
        pageSize,
        points: api.points(hero),
        escape: e
      });
    } else if (this.step === 3) {
      stepTitle = `Paso ${position + 1}: Talentos del personaje`;
      stepHint = `Selecciona un talento que potencie a ${hero.name || 'Aprendiz'} y a su grupo.`;
      const filtered = filterTalentItems(talentData.cards, this.talentFilter);
      stepBodyHtml = renderTalentsStep({
        clsDef,
        talentData,
        filtered,
        filterKey: this.talentFilter,
        page: this.talentPage,
        pageSize,
        repertoireHtml: skillData.repertoireHtml,
        escape: e
      });
    } else if (this.step === 4) {
      stepTitle = `Paso ${position + 1}: Equipamiento jugable`;
      stepHint = `Selecciona el equipo para ${hero.name || 'Aprendiz'}. El coste de Fuerza se comparte entre las tres ranuras.`;
      stepBodyHtml = renderGearStep({ gearData, stats: currentStats, escape: e });
    } else {
      stepTitle = problems.length
        ? `Revisión de ${hero.name || 'Aprendiz'} · Faltan decisiones`
        : `¡Tu expedición está lista! · Revisión de ${hero.name || 'Aprendiz'}`;
      stepHint = api.reviewHint || 'Revisa cada bloque antes de entrar al refugio. Puedes añadir hasta 4 integrantes.';
      stepBodyHtml = renderReviewStep({
        title,
        party,
        heroIndex,
        classes,
        attrData,
        skillData,
        talentData,
        gearData,
        problems,
        warnings: api.warnings?.(hero) ?? [],
        escape: e
      });
    }

    const prevStep = position > 0 ? order[position - 1] : null;
    const nextStep = position < 5 ? order[position + 1] : null;
    const readyCount = missingByHero.filter(m => m.length === 0).length;

    const footerActions = this.step === 5
      ? `<div class="creator-footer__group">
          <button type="button" id="addHero" class="btn-secondary" ${party.length >= 4 ? 'disabled' : ''}>+ Añadir Otro Héroe</button>
          ${party.length > 1 ? '<button type="button" id="removeHero" class="btn-secondary">Quitar héroe</button>' : ''}
          <button type="button" id="start" class="btn-primary" ${problems.length ? 'disabled' : ''}>Entrar al refugio →</button>
        </div>`
      : `<button type="button" id="nextStep" class="btn-primary" aria-label="Siguiente paso →">Siguiente Paso: ${e(STEP_LABELS[nextStep])} →</button>`;

    const footerCenter = this.step === 5
      ? `Integrantes listos: ${readyCount} de ${party.length}`
      : `Paso ${position + 1} de 6 · ${e(STEP_LABELS[this.step])}`;

    const prevLabel = prevStep !== null
      ? `← Paso Anterior: ${STEP_LABELS[prevStep]}`
      : '← Volver al Archivo';

    if (appearanceError) {
      stepBodyHtml = `<p class="creator-appearance__error" role="status">${e(appearanceError)}
        <button type="button" class="btn-secondary" data-retry-preview>Reintentar</button></p>${stepBodyHtml}`;
    }
    const pending = missingByHero[heroIndex].filter(([step]) => step === this.step).length;
    const mandatory = this.step < 5 && (this.step !== 4 || pending > 0);
    const requirement = mandatory
      ? `<span class="creator-requirement ${pending ? 'is-pending' : ''}">Obligatorio · ${pending ? 'pendiente' : 'completo'}</span>`
      : this.step === 4 ? '<span class="creator-requirement">Opcional</span>' : '';
    const optional = this.step === 2 && api.points(hero) > 0
      ? ' Los puntos que sobren son opcionales: puedes reservarlos.' : '';

    root.innerHTML = `<div class="creator-shell">
      ${renderStepper({ order, currentStep: this.step, missingSteps, escape: e })}
      <div class="creator-step-head">
        <h1>${e(stepTitle)}${requirement}</h1>
        <p>${e(stepHint + optional)} <span class="creator-shortcuts">Teclas: 1–6 paso · A/S anterior/siguiente · ← → página</span></p>
      </div>
      <div class="creator-layout">
        ${renderSidebar({
          party,
          heroIndex,
          classes,
          deltas,
          attrData,
          skillCount,
          chosenTalent,
          gearData,
          sidebarOpen: this.sidebarOpen,
          escape: e
        })}
        <section class="creator-workspace${showPreview ? ' creator-workspace--preview' : ''}" aria-label="${e(STEP_LABELS[this.step])}">
          ${showPreview ? '<div class="creator-preview-slot" data-creator-preview></div>' : ''}
          <div class="creator-step-body">
            ${renderRoster({ party, heroIndex, classes, missingByHero, escape: e })}
            ${stepBodyHtml}
          </div>
          <div class="creator-footer" role="region" aria-label="Navegación de pasos">
            <button type="button" id="prevStep" class="btn-secondary">${e(prevLabel)}</button>
            <span class="creator-footer__meta">${footerCenter}</span>
            ${footerActions}
          </div>
        </section>
      </div>
    </div>`;

    api.navigation(
      title || 'Expedición de Cazal',
      null,
      null
    );

    if (this.shortcutRoot !== root) {
      this.shortcutRoot = root;
      bindCreatorShortcuts(root);
    }
    this.bindEvents({ api, root, party, hero, heroIndex, nav, prevStep, nextStep });
    api.bind();
    if (showPreview) {
      this.preview.show(root, hero, () => {
        this.appearanceErrors.set(hero, 'No se pudo mostrar el personaje en 3D. Comprueba la conexión y WebGL 2; puedes seguir creando.');
        api.refresh();
      });
    } else {
      this.preview.close();
    }

    const newBody = root.querySelector('.creator-step-body');
    const newSide = root.querySelector('.sidebar-scroll');
    if (newBody && this.scrollMemory.bodyTop) {
      newBody.scrollTop = this.scrollMemory.bodyTop;
    }
    if (newSide && this.scrollMemory.sideTop) {
      newSide.scrollTop = this.scrollMemory.sideTop;
    }
    this.scrollMemory.step = this.step;
    this.scrollMemory.hero = heroIndex;
    const footer = root.querySelector('.creator-footer');
    if (footer) showTutorial(root, creatorHints(this.step, hero.cls), { host: footer.parentNode, before: footer });
  }

  bindEvents({ api, root, party, hero, heroIndex, nav, prevStep, nextStep }) {
    const on = (sel, event, fn) => {
      const el = root.querySelector(sel);
      if (el) {
        el[event] = fn;
      }
    };

    on('#toggleSidebar', 'onclick', ({ currentTarget }) => {
      this.sidebarOpen = !this.sidebarOpen;
      currentTarget.setAttribute('aria-expanded', this.sidebarOpen);
      currentTarget.closest('.creator-sidebar').classList.toggle('is-open', this.sidebarOpen);
    });

    root.querySelectorAll('[data-jump-step]').forEach(btn => {
      btn.onclick = () => nav(Number(btn.dataset.jumpStep));
    });

    root.querySelectorAll('[data-hero]').forEach(btn => {
      btn.onclick = () => nav(this.step, Number(btn.dataset.hero));
    });

    root.querySelectorAll('[data-move-hero]').forEach(btn => {
      btn.onclick = ev => {
        ev.stopPropagation();
        const [idx, delta] = btn.dataset.moveHero.split(',').map(Number);
        const res = movePartyMember(party, idx, delta, heroIndex);
        if (res.changed) {
          nav(this.step, res.activeIndex);
        }
      };
    });

    root.querySelectorAll('[data-remove-hero]').forEach(btn => {
      btn.onclick = ev => {
        ev.stopPropagation();
        const idx = Number(btn.dataset.removeHero);
        const targetName = party[idx]?.name || 'Aprendiz';
        if (party.length > 1 && confirm(`¿Eliminar a ${targetName} de la expedición?`)) {
          const res = removePartyMember(party, idx, heroIndex);
          if (res.changed) {
            nav(this.step, res.activeIndex);
          }
        }
      };
    });

    root.querySelectorAll('[data-add-hero]').forEach(btn => {
      btn.onclick = () => {
        if (party.length < 4) {
          api.add();
          nav(0, party.length - 1);
        }
      };
    });

    on('#heroName', 'oninput', ev => {
      hero.name = ev.target.value;
      const caption = root.querySelector('#heroCaption');
      if (caption) {
        caption.textContent = hero.name || 'Aprendiz';
        caption.title = caption.textContent;
      }
      const mobileName = root.querySelector('#toggleSidebar strong');
      if (mobileName) mobileName.textContent = hero.name || 'Aprendiz';
      const rosterName = root.querySelector(`[data-hero="${heroIndex}"] strong`);
      if (rosterName) {
        rosterName.textContent = `${heroIndex + 1}. ${hero.name || 'Aprendiz'}`;
      }
    });

    on('[data-retry-preview]', 'onclick', () => {
      this.appearanceErrors.delete(hero);
      api.refresh();
    });
    root.querySelectorAll('[data-appearance-group]').forEach(group => {
      group.ontoggle = () => {
        const name = group.dataset.appearanceGroup;
        if (group.open) this.openGroups.add(name);
        else this.openGroups.delete(name);
      };
    });
    bindAppearanceOptions(root, hero, () => this.preview.update(hero));

    on('#genName', 'onclick', () => {
      hero.name = generateHeroName(hero.cls);
      api.refresh();
    });

    on('#campaignName', 'oninput', ev => api.rename(ev.target.value));

    root.querySelectorAll('[data-pick-class]').forEach(btn => {
      btn.onclick = () => {
        const nextClass = btn.dataset.pickClass;
        if (nextClass === hero.cls) {
          return;
        }
        const hasProgress = Object.keys(hero.learned || {}).length > 0 || (hero.talents || []).length > 0;
        if (!hasProgress || confirm('Cambiar de clase reemplaza apariencia por defecto, habilidades, talento y arma inicial. ¿Continuar?')) {
          api.changeClass(hero, nextClass);
          this.skillFilter = 'all';
          this.talentFilter = 'all';
          api.refresh();
        }
      };
    });

    root.querySelectorAll('[data-alloc]').forEach(btn => {
      btn.onclick = () => {
        const [, attrIdx, delta] = btn.dataset.alloc.split(',').map(Number);
        api.allocate(hero, attrIdx, delta);
        api.refresh();
      };
    });

    root.querySelectorAll('[data-reset]').forEach(btn => {
      btn.onclick = () => {
        api.resetAttrs(hero);
        api.refresh();
      };
    });

    root.querySelectorAll('[data-skill-filter]').forEach(btn => {
      btn.onclick = () => {
        this.skillFilter = btn.dataset.skillFilter;
        this.skillPage = 0;
        api.refresh();
      };
    });

    root.querySelectorAll('[data-talent-filter]').forEach(btn => {
      btn.onclick = () => {
        this.talentFilter = btn.dataset.talentFilter;
        this.talentPage = 0;
        api.refresh();
      };
    });

    on('#older', 'onclick', () => {
      if (this.step === 2) {
        this.skillPage = Math.max(0, this.skillPage - 1);
      } else {
        this.talentPage = Math.max(0, this.talentPage - 1);
      }
      api.refresh();
    });

    on('#newer', 'onclick', () => {
      if (this.step === 2) {
        this.skillPage++;
      } else {
        this.talentPage++;
      }
      api.refresh();
    });

    root.querySelectorAll('[data-fix]').forEach(btn => {
      btn.onclick = () => {
        const [j, step] = btn.dataset.fix.split(',').map(Number);
        nav(step, j);
      };
    });

    on('#prevStep', 'onclick', () => {
      if (prevStep !== null) {
        nav(prevStep);
      } else if (api.exit) {
        api.exit();
      }
    });

    on('#nextStep', 'onclick', () => {
      if (nextStep !== null) {
        nav(nextStep);
      }
    });

    on('#addHero', 'onclick', () => {
      if (party.length < 4) {
        api.add();
        nav(0, party.length - 1);
      }
    });

    on('#removeHero', 'onclick', () => {
      if (party.length > 1 && confirm('¿Quitar a este héroe del borrador?')) {
        const res = removePartyMember(party, heroIndex, heroIndex);
        if (res.changed) {
          nav(5, res.activeIndex);
        }
      }
    });

    root.querySelectorAll('[data-card-info-title]').forEach(btn => {
      btn.onclick = ev => {
        ev.stopPropagation();
        const dialog = document.querySelector('#infoDialog');
        if (!dialog) {
          return;
        }
        dialog.innerHTML = `<div class="info-modal">
          <div class="info-modal__head">
            <div>
              <div class="info-modal__tag"></div>
              <h2 class="info-modal__title"></h2>
            </div>
            <button type="button" class="info-modal__close" aria-label="Cerrar">✕</button>
          </div>
          <p class="info-modal__body"></p>
        </div>`;
        dialog.querySelector('.info-modal__tag').textContent = btn.dataset.cardInfoTag || '';
        dialog.querySelector('.info-modal__title').textContent = btn.dataset.cardInfoTitle || '';
        dialog.querySelector('.info-modal__body').textContent = btn.dataset.cardInfoBody || 'Sin descripción adicional.';
        dialog.querySelector('.info-modal__close').onclick = () => dialog.close();
        dialog.onclick = e => {
          if (e.target === dialog) {
            dialog.close();
          }
        };
        if (!dialog.open) {
          dialog.showModal();
        }
      };
    });

    on('#start', 'onclick', api.start);
  }
}
