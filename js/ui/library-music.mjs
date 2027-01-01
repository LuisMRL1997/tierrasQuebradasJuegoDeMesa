import { MUSIC_MAP } from '../audio/catalog/music.mjs';

const labels = { arcanista: 'Arcanista', conjurador: 'Zahorí', barbaro: 'Bárbaro', aruspice: 'Teúrgo',
  evocador: 'Hechicero', encantador: 'Encantador', mistico: 'Místico' };

export const libraryMusic = `<details class="library-music" data-library-music>
  <summary>Banda sonora de las clases</summary>
  <div class="library-music__controls">
    <label>Clase <select data-music-class>${Object.entries(labels)
      .map(([cls, label]) => `<option value="${cls}">${label}</option>`).join('')}</select></label>
    <label>Versión <select data-music-version>
      <option value="exploration">Exploración</option><option value="combat">Combate</option>
      <option value="motif">Motivo breve</option>
    </select></label>
    <label>Volumen de escucha <input type="range" min="0" max="100" value="75" data-preview-volume></label>
    <button type="button" data-preview-play>Reproducir</button>
    <button type="button" data-preview-stop>Detener</button>
  </div>
  <p role="status" data-preview-status></p>
</details>`;

export function bindLibraryMusic(root, audio) {
  if (!audio) return;
  const panel = root.querySelector('[data-library-music]');
  if (!panel) return;
  const { music, engine } = audio;
  const control = name => panel.querySelector(`[data-${name}]`);
  const cls = control('music-class');
  const version = control('music-version');
  const volume = control('preview-volume');
  const status = control('preview-status');
  let request = 0;
  const stop = () => {
    request++;
    music.set('preview', null);
    status.textContent = '';
  };
  const observer = new root.ownerDocument.defaultView.MutationObserver(() => {
    if (root.contains(panel)) return;
    observer.disconnect();
    stop();
  });
  observer.observe(root, { childList: true, subtree: true });
  control('preview-stop').onclick = stop;
  panel.ontoggle = () => { if (panel.isConnected && !panel.open) stop(); };
  cls.onchange = version.onchange = stop;
  volume.oninput = () => music.setPreviewVolume(Number(volume.value) / 100);
  control('preview-play').onclick = async () => {
    const current = ++request;
    if (!engine.unlocked) await engine.unlock();
    if (!panel.isConnected || !panel.open || current !== request) return;
    if (!engine.unlocked || !engine.audible('music')) {
      status.textContent = 'Activa la música en las opciones de audio para escucharla.';
      return;
    }
    const track = version.value === 'motif' ? MUSIC_MAP.motifs[cls.value] : MUSIC_MAP.families[cls.value]?.[version.value];
    if (!track) return;
    music.setPreviewVolume(Number(volume.value) / 100);
    music.set('preview', track);
    const voice = music.voice;
    const started = await voice?.started;
    if (!panel.isConnected || current !== request || (music.voice !== voice && started)) return;
    status.textContent = started ? '' : 'No se pudo reproducir esta pista.';
  };
}
