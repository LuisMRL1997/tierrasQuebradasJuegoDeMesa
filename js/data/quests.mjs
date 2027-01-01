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
  }
});
