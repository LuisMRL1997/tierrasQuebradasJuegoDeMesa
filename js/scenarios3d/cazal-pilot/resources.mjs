export function artResources() {
  const owned = new Set();
  return {
    own(resource) {
      owned.add(resource);
      return resource;
    },
    dispose() {
      for (const resource of owned) resource.dispose();
      owned.clear();
    }
  };
}

export function isCazalStreet(map) {
  return map?.id === 'cazal-streets';
}
