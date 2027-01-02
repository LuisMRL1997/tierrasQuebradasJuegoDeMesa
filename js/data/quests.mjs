// Misiones declarativas. Las compartidas avanzan con el estado de exploración del grupo.
const bags = Array.from({ length: 10 }, (_, index) => `basura-${index + 1}`);

export const QUESTS = Object.freeze({
  'nino-desaparecido': {
    title: 'Choco ha desaparecido', kind: 'main', giver: { map: 'alveric-office', npc: 'alveric' },
    summary: 'Llegar a la escuela e investigar el secuestro.',
    goal: 'Buscad por los barrios de Cazal el camino hacia la escuela.',
    // Acceso hacia el que apunta el mapa mientras no haya un objetivo contable.
    destination: { map: 'cazal-streets', transition: 'salida-region' }
  },
  'serpientes-alcantarillas': {
    title: 'Serpientes en las alcantarillas', kind: 'side', giver: { map: 'cazal-streets', npc: 'vecino-serpientes' },
    summary: 'Exterminar las serpientes de las alcantarillas.',
    objective: { kind: 'encounters', ids: ['serpientes'], unit: 'nidos despejados' },
    reward: { kind: 'gear', weapon: 'Colmillo de serpiente pequeño' }
  },
  'limpieza-ciudad': {
    title: 'Limpieza de la ciudad', kind: 'side', giver: { map: 'cazal-streets', npc: 'barrendera' },
    summary: 'Recoger las bolsas de basura de las calles.',
    objective: { kind: 'items', ids: bags, unit: 'bolsas recogidas' },
    reward: { kind: 'book', book: 'endurance' }
  },
  'pertenencia-perdida': {
    title: 'Una pertenencia perdida', kind: 'side', giver: { map: 'cazal-streets', npc: 'curiosa' },
    summary: 'Seguir el rastro de la cartera de una maestra hasta el puente cortado.',
    objective: { kind: 'flags', ids: ['aviso-puente', 'cartera-maestra'], unit: 'pistas comprobadas' },
    reward: { kind: 'book', book: 'intellect' }
  },
  'comerciante-amenazado': {
    title: 'El comerciante amenazado', kind: 'side', giver: { map: 'cazal-streets', npc: 'mercader-alimentos' },
    summary: 'Averiguar quién extorsiona a la panadera y despejar la ruta del reparto por el sur.',
    objective: { kind: 'encounters', ids: ['malandros-sur'], unit: 'rutas despejadas' },
    reward: { kind: 'coins', coins: 8 }
  },
  'contrabando-cazal': {
    title: 'El contrabando de Cazal', kind: 'side', giver: { map: 'cazal-streets', npc: 'centinela-retirado' },
    summary: 'Comparar las marcas de carga del mercado, el papel del almacén y su destino en el canal.',
    objective: { kind: 'flags', ids: ['marca-mercado', 'guia-almacen', 'sello-canal'], unit: 'registros cotejados' },
    reward: { kind: 'relic', relic: 'contrabandSeal' }
  },
  'herramientas-taller': {
    title: 'Herramientas del taller', kind: 'side', giver: { map: 'cazal-streets', npc: 'transeunte' },
    summary: 'Preguntar a la obrera por el préstamo y comprobar dónde se dejó el estuche de calibración.',
    objective: { kind: 'flags', ids: ['prestamo-herramientas', 'estuche-calibracion'], unit: 'pasos comprobados' },
    reward: { kind: 'book', book: 'strength' }
  },
  'precio-del-silencio': {
    title: 'El precio del silencio', kind: 'side', giver: { map: 'cazal-streets', npc: 'centinela-retirado' },
    summary: 'Localizar el edificio del callejón, examinar las cuentas de la banda, derrotar al mafioso y volver con el guardia retirado.',
    objective: { kind: 'flags', ids: ['cuentas-extorsion'], encounters: ['mafioso'], unit: 'objetivos cumplidos' },
    reward: { kind: 'coins', coins: 14 }
  }
});
