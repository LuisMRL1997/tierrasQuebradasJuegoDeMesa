// DOM mínimo para probar el minimapa y la ventana de mapa y diario sin navegador.
function createNode(tag) {
  const attributes = new Map();
  const listeners = new Map();
  return {
    tag, children: [], textContent: '', hidden: false, open: false, dataset: {},
    classList: { toggle() {} },
    setAttribute: (key, value) => attributes.set(key, String(value)),
    getAttribute: key => attributes.get(key) ?? null,
    hasAttribute: key => attributes.has(key),
    addEventListener: (type, listener) => listeners.set(type, listener),
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; },
    querySelector: () => null,
    contains: () => false,
    focus() {},
    click: () => listeners.get('click')(),
    remove() {},
    showModal() { this.open = true; },
    close() {
      this.open = false;
      listeners.get('close')?.();
    }
  };
}

export const descendants = node => [node, ...node.children.flatMap(descendants)];

export function createNavigationDocument() {
  const capturing = new Set();
  return {
    body: createNode('body'),
    activeElement: null,
    createElement: createNode,
    createElementNS: (namespace, tag) => createNode(tag),
    getElementById: () => createNode('p'),
    defaultView: {
      capturing,
      addEventListener(type, listener, capture) { if (capture) capturing.add(listener); },
      removeEventListener(type, listener) { capturing.delete(listener); },
      setInterval: () => 1,
      clearInterval() {}
    }
  };
}
