// Controles de volumen: los comparten el menú de juego y el botón de las pantallas sin menú.
import { CHANNELS } from '../audio/settings.mjs';

export const AUDIO_TEXT = {
  es: {
    title: 'Audio', mute: 'Silenciar todo', close: 'Cerrar', general: 'Volumen general', music: 'Música',
    ambience: 'Ambiente', sfx: 'Efectos sonoros', ui: 'Interfaz',
    musicMode: 'Selección musical', contextual: 'Según el contexto', classMusic: 'Según la clase',
    unsaved: 'No se pudo guardar. Los cambios se perderán al recargar.'
  },
  en: {
    title: 'Audio', mute: 'Mute all', close: 'Close', general: 'Master volume', music: 'Music',
    ambience: 'Ambience', sfx: 'Sound effects', ui: 'Interface',
    musicMode: 'Music selection', contextual: 'Contextual', classMusic: 'Class themes',
    unsaved: 'Could not save. Changes will be lost on reload.'
  }
};

export function audioControls(settings, lang = 'es') {
  const copy = AUDIO_TEXT[lang] ?? AUDIO_TEXT.es;
  const sliders = CHANNELS.map(channel => {
    const value = Math.round(settings[channel] * 100);
    return `<label class="audio-row"><span>${copy[channel]}</span>
      <input type="range" min="0" max="100" step="5" value="${value}" data-audio-channel="${channel}">
      <output>${value}%</output></label>`;
  }).join('');
  return `<h3>${copy.title}</h3><div class="audio-controls">${sliders}
    <label class="audio-row"><span>${copy.musicMode}</span><select data-music-mode>
      <option value="contextual">${copy.contextual}</option>
      <option value="class" ${settings.musicMode === 'class' ? 'selected' : ''}>${copy.classMusic}</option>
    </select></label>
    <label class="audio-mute"><input type="checkbox" data-audio-mute ${settings.muted ? 'checked' : ''}> ${copy.mute}</label>
    <p class="audio-warning" role="status" data-unsaved="${copy.unsaved}"></p></div>`;
}

export function bindAudioControls(container, engine) {
  const warning = container.querySelector('.audio-warning');
  const configure = patch => {
    const saved = engine.configure(patch);
    if (warning) warning.textContent = saved ? '' : warning.dataset.unsaved;
  };
  container.querySelectorAll('[data-audio-channel]').forEach(input => {
    input.oninput = () => {
      configure({ [input.dataset.audioChannel]: Number(input.value) / 100 });
      input.nextElementSibling.textContent = `${input.value}%`;
    };
  });
  const mute = container.querySelector('[data-audio-mute]');
  if (mute) mute.onchange = () => configure({ muted: mute.checked });
  const mode = container.querySelector('[data-music-mode]');
  if (mode) mode.onchange = () => configure({ musicMode: mode.value });
}

// Mientras está abierto, el recorrido se detiene: no puede cruzar una puerta sin que se vea.
export const audioDialogOpen = doc => Boolean(doc.querySelector('.audio-dialog')?.open);

export function mountAudioButton(doc, audio) {
  const button = doc.createElement('button');
  button.type = 'button';
  button.className = 'audio-fab';
  button.textContent = '🔊';
  button.setAttribute('aria-label', 'Opciones de audio');
  const dialog = doc.createElement('dialog');
  dialog.className = 'audio-dialog';
  dialog.setAttribute('aria-label', 'Opciones de audio');
  button.onclick = () => {
    dialog.innerHTML = `${audioControls(audio.engine.settings)}<button type="button" data-audio-close>Cerrar</button>`;
    bindAudioControls(dialog, audio.engine);
    dialog.querySelector('[data-audio-close]').onclick = () => dialog.close();
    dialog.showModal();
  };
  // El recorrido escucha el teclado de la ventana: dentro del diálogo no debe mover al héroe.
  dialog.addEventListener('keydown', event => event.stopPropagation());
  doc.body.append(button, dialog);
}
