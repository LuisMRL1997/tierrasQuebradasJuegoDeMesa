import { components } from "./catalog.mjs";
import { armorSlots, weapons } from "./equipment-catalog.mjs";

const assetRoot = "assets/characters3d/";
const refinedAssets = new Set([
  ...Object.values(components.body),
  // Solo estos estilos tienen un GLB histórico alternativo.
  components.hair.short, components.hair.long, components.hair.ponytail,
  components.beard.full, components.beard.goatee,
  ...["machete_industrial", "hacha_demolicion", "pistola"].map(id => weapons[id]),
  ...Object.values(armorSlots).flatMap(group => Object.values(group).filter(({ id }) => id.endsWith("_intermedio"))),
].map(({ asset }) => asset));

export function checkModelVariant(variant) {
  if (variant !== "refined" && variant !== "original") {
    throw new TypeError(`Variante de modelo no válida: ${variant}.`);
  }
  return variant;
}

export function modelAsset(asset, variant) {
  return variant === "original" && refinedAssets.has(asset)
    ? `${assetRoot}original/${asset.slice(assetRoot.length)}`
    : asset;
}
