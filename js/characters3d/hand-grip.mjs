const handSocket = /^socket_hand_([lr])$/;
const verticalHandles = new Set([
  "arco_compuesto", "carabina_resortes", "pistola", "pistola_auxiliar", "incienso", "medallon_sanador",
]);

export function heldGrip(component) {
  const side = handSocket.exec(component.socket)?.[1];
  if (!side) return null;
  return { side, pose: verticalHandles.has(component.id) ? "vertical" : "axial" };
}

export function handMount(side) {
  return [side === "l" ? -0.021 : 0.021, -0.071, 0.009];
}

export function equipmentOffset(id) {
  if (id === "pistola") return [0, 0, 0.016];
  if (id === "pistola_auxiliar") return [0, 0, 0.013];
  return [0, 0, 0];
}

export function handVisibility(name, covered, poses) {
  const digit = /^(.*_hand_([lr]))_(open|axial|vertical)$/.exec(name);
  if (!digit) return !covered.has(name);
  return !covered.has(digit[1]) && (poses.get(digit[2]) ?? "open") === digit[3];
}
