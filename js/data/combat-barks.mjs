// Voces humanas de Cazal. Las opiniones son de quien habla, no verdades del mundo.
// {clase}, {desdichado} y {estupido} concuerdan con el objetivo; {hambre} con el hablante.
export const COMBAT_BARKS = Object.freeze({
  // Malandro: resentimiento, hambre y desconfianza hacia las siete escuelas.
  thug: {
    arcanista: ['Se te acabó la suerte, {clase}.', 'Tanto poder y ni siquiera puedes arreglar este barrio.'],
    aruspice: ['La Radiancia me abandonó hace mucho tiempo, {clase}. Ahora te va a abandonar a ti también.', '¿Por qué debería creer en la virtud si la Radiancia me volvió la espalda?'],
    evocador: ['No pienso dejar que me esclavices después de la muerte.', 'Hay que acabar con quienes practican el Éter antes de que levanten nuestros cuerpos.'],
    conjurador: ['No te preocupes, {clase}. Si tu mascota sobrevive, podrá visitar tu tumba.', '¿Tu Barión puede llenar el estómago de mis hijos?'],
    barbaro: ['Eres {desdichado} como yo, {clase}. Pero no voy a tener piedad.', 'Tú tienes fuerza. Yo estoy {hambre}. Ya veremos qué pesa más.'],
    encantador: ['Tus aparatos caros me vendrán muy bien para alimentar a mi familia, {clase}.', 'Con lo que cuesta uno de tus cacharros podría comer una semana.'],
    mistico: ['¿Qué piensas copiar de mí, {clase} {estupido}?', 'Puedes imitar mis golpes, pero no sabes lo que es vivir como yo.']
  },
  // Navajero: temerario, provocador y obsesionado con probar su destreza.
  knifer: {
    arcanista: ['A ver si te esfumas antes de que llegue mi hoja, {clase}.', 'No hay truco arcano que te haga más veloz que yo.'],
    aruspice: ['Cierra esa herida si puedes, {clase}.', 'Apuesto a que tu Radiancia no ha visto un filo como este.'],
    evocador: ['¡Que ese cristal aguante mi navaja, {clase}!', 'No me asustan tus espectros. Me asusta aburrirme.'],
    conjurador: ['¿Fuego o hielo? Elige rápido, {clase}.', 'A ver si tu Barión se adelanta a mi mano.'],
    barbaro: ['La fuerza no sirve de nada si no alcanzas a tocarme, {clase}.', '¡Vamos! Quiero ver de qué es capaz esa Aura.'],
    encantador: ['Prueba a apuntarme con ese trasto, {clase}.', '¿Tus mecanismos son tan rápidos como dices?'],
    mistico: ['Copia esto, {clase}, si tienes reflejos.', 'Ni mil imitaciones te enseñarán a manejar mi navaja.']
  },
  // Ladrón: pragmático, oportunista, interesado ante todo en el dinero.
  burglar: {
    arcanista: ['Tanta magia y seguro que llevas una bolsa bien llena, {clase}.', 'Teletranspórtate si quieres, pero deja aquí las monedas.'],
    aruspice: ['Guarda tus bendiciones. Prefiero el oro, {clase}.', 'La Radiancia no paga el alquiler.'],
    evocador: ['No quiero tus espíritus; quiero lo que llevas encima, {clase}.', 'Las reliquias del Éter se venden bien.'],
    conjurador: ['¿Cuánto vale lo que puedes conjurar, {clase}?', 'Deja tus cosas y llévate a tus criaturas.'],
    barbaro: ['No me interesa tu fuerza, {clase}. Me interesa tu bolsa.', 'El orgullo es gratis. Lo demás tiene precio.'],
    encantador: ['Ese aparato debe valer una fortuna, {clase}.', 'No lo rompas; conozco a alguien que pagaría por él.'],
    mistico: ['¿Puedes copiar oro? Entonces sí me interesas, {clase}.', 'No te quedes con mis trucos; deja tus pertenencias.']
  },
  // Matón con palanca: intimida, desafía protecciones y desprecia la ostentación.
  bruiser: {
    arcanista: ['Dobla el espacio todo lo que quieras, {clase}.', 'No puedes apartar todo lo que te rodea.'],
    aruspice: ['A ver cuánto resiste tu luz, {clase}.', 'No me sermonees. He oído suficientes promesas.'],
    evocador: ['¡Ese muro de Éter no me detendrá, {clase}!', 'Hasta el cristal más brillante acaba agrietándose.'],
    conjurador: ['Tu tierra no es más dura que esta palanca, {clase}.', 'Que venga tu familiar. Tengo fuerza para los dos.'],
    barbaro: ['Tú y yo sabemos lo que cuesta ganarse la fuerza, {clase}.', 'Veamos quién aguanta más. No hacen falta discursos.'],
    encantador: ['Voy a ver de qué está hecho ese equipo, {clase}.', 'Los mecanismos también pueden fallar.'],
    mistico: ['Puedes copiar mi fuerza, {clase}, pero no mi terquedad.', 'Imita eso si tanto te gusta imitar.']
  },
  // Mafioso: frío, autoritario y convencido de controlar su territorio.
  mobster: {
    arcanista: ['Puedes alterar el espacio, {clase}, pero este distrito me pertenece.', 'El tiempo cuesta dinero. Y me estás haciendo perder ambos.'],
    aruspice: ['Tus virtudes no tienen jurisdicción aquí, {clase}.', 'Los fieles también tienen deudas.'],
    evocador: ['Ni los muertos están exentos de pagar sus deudas, {clase}.', 'No permito que nadie se lleve a mis hombres, ni siquiera el Éter.'],
    conjurador: ['Los elementos no negocian, {clase}. Yo sí, cuando me conviene.', 'Tus familiares no están invitados a mi negocio.'],
    barbaro: ['La fuerza sin influencia no compra nada, {clase}.', 'El músculo es útil. Saber quién da las órdenes es mejor.'],
    encantador: ['Debiste venderme esos inventos cuando tenías ocasión, {clase}.', 'Todo ese ingenio y no has sabido elegir a tus socios.'],
    mistico: ['Puedes copiar mi técnica, {clase}. No mi autoridad.', 'Aquí hasta los imitadores pagan por usar lo ajeno.']
  }
});
