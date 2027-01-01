// Vocabulario de los metadatos de progresión (formato en docs/progression-metadata.md).
export const BUILD_CATEGORIES = Object.freeze({
  initialOffense: 'Ofensiva inicial',
  initialSupport: 'Apoyo inicial',
  offense: 'Ofensiva',
  defense: 'Defensiva',
  support: 'Apoyo',
  mobility: 'Movilidad',
  control: 'Control',
  ultimate: 'Definitiva'
});

// De la clasificación más favorable a la menos: es también el orden del repertorio.
export const BUILD_STATUSES = Object.freeze({
  recommended: 'Recomendado',
  neutral: '',
  lowCompat: 'Poco compatible',
  notRecommended: 'No recomendado',
  obsolete: 'Obsoleto',
  discarded: 'Descartado'
});
