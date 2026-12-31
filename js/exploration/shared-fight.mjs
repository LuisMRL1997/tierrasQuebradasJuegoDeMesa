// Abre el combate compartido y devuelve al mapa cuando termina, aunque su pantalla falle.
export function createSharedFight({ open, active, leave, back, report }) {
  let busy = false;
  let failed = false;
  const end = () => {
    busy = false;
    failed = false;
    back();
  };

  return {
    async open() {
      busy = true;
      leave();
      try {
        await open();
      } catch (error) {
        // Con el combate aún en curso se avisa y se espera a que lo termine otro jugador.
        if (active()) {
          failed = true;
          report(error);
          return;
        }
      }
      end();
    },
    // Verdadero mientras el combate ocupa la pantalla y no debe redibujarse el mapa.
    holds() {
      if (failed && !active()) {
        end();
        return true;
      }
      return busy;
    }
  };
}
