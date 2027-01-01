// Gestión del grupo y comercio sobre la campaña, abiertos desde el escenario.
import { BOOKS } from '../data/books.mjs';
import { ITEMS } from '../data/items.mjs';
import { REL } from '../data/relics.mjs';
import { THROW_ITEMS } from '../data/throwables.mjs';
import { createManagePanel } from '../ui/manage-panel.mjs';
import { mountCampaign } from './campaign-session.mjs';
import { watchHeroPortraits } from '../ui/hero-portraits.mjs';
import { installAudio } from '../audio/index.mjs';

// request: { slot, heroes?, mode: 'characters' | 'shop', character? }
function start(request) {
  const data = structuredClone(request);
  const { context, ports, panels, state } = mountCampaign(data);
  if (state.phase === 'battle') throw new Error('Termina primero el combate pendiente.');
  if (context.save() === false) throw new Error('No se pudo guardar la campaña.');
  return new Promise(resolve => {
    const panel = createManagePanel({
      document, views: panels, domain: ports.domain, mode: data.mode, initial: data.character, stock: data.stock ?? null,
      catalogs: { BOOKS, ITEMS, REL, THROW_ITEMS },
      getState: () => ports.sessionState.state,
      save: () => context.save(),
      close: resolve
    });
    panels.use(panel.render);
    panel.render();
  });
}

window.tqExploreManage = { start };
installAudio(window, { button: true });
watchHeroPortraits(document);
