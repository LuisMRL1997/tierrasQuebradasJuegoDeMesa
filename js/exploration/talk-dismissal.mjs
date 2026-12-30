// Cerrar una conversación cooperativa también la cierra en el servidor; si no, al volver a hablar
// llega la misma página y el cuadro no se vuelve a abrir.
export function createTalkDismissal(dialogue, remote) {
  let shared = false;
  const hide = () => {
    shared = false;
    dialogue.hide();
  };
  return {
    // La conversación que mantiene el servidor, a diferencia de un aviso local.
    show(title, text, options, onChoose) {
      shared = true;
      dialogue.show(title, text, options, onChoose);
    },
    notice(title, text) {
      shared = false;
      dialogue.show(title, text);
    },
    // El servidor la da por terminada: un aviso local sigue a la vista.
    end() {
      if (shared) hide();
    },
    // La cierra el jugador.
    dismiss() {
      const open = shared && dialogue.open;
      hide();
      if (open) remote?.choose(-1);
    },
    hide
  };
}
