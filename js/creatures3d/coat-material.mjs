import { Color } from "three";

const patternCode = { solid: 0, striped: 1, spotted: 2, dorsal: 3, scaled: 4, feathered: 5 };
const effectStrength = { ice_crystals: 0.28, fire_flames: 0.46, earth_stones: 0.06, storm_arcs: 0.62, water_mist: 0.23, air_wisps: 0.32 };

export function tintCreatureMaterial(material, config) {
  switch (material.name) {
    case "coat":
    case "markings":
    case "inner_ear":
      tintCoat(material, config);
      break;
    case "iris":
      material.color.set(config.eyeColor);
      break;
    case "ice":
    case "ice_edge": {
      const edge = material.name === "ice_edge";
      material.color.set(config.elementalColor).multiplyScalar(edge ? 1 : 0.53);
      material.emissive.set(config.elementalColor).multiplyScalar(edge ? 0.24 : 0.14);
      break;
    }
    case "effect":
    case "effect_edge": {
      const edge = material.name === "effect_edge";
      material.color.set(config.elementalColor).multiplyScalar(edge ? 1 : 0.61);
      material.emissive.set(config.elementalColor).multiplyScalar(effectStrength[config.elemental] * (edge ? 1 : 0.59));
      if (config.elemental === "water_mist" || config.elemental === "air_wisps") {
        material.transparent = true;
        material.depthWrite = false;
        material.opacity = config.elemental === "water_mist" ? 0.45 : 0.62;
      }
      break;
    }
  }
  return material;
}

function tintCoat(material, config) {
  const secondary = new Color(config.secondaryColor);
  material.color.set(config.coatColor);
  if (material.name === "inner_ear") {
    material.color.lerp(secondary, 0.34).multiplyScalar(0.56);
    return;
  }
  const markings = material.name === "markings";
  const pattern = patternCode[config.pattern];
  if (markings) {
    if (pattern === 1) material.color.lerp(new Color("#ECD0A7"), 0.45);
    else if (pattern === 3) material.color.lerp(new Color("#E6E8E3"), 0.34);
    else material.color.lerp(secondary, 0.72);
  }
  if (pattern === 0) return;

  material.onBeforeCompile = shader => {
    shader.uniforms.creaturePattern = { value: pattern };
    shader.uniforms.creatureMarkings = { value: markings ? 0.32 : 1 };
    shader.uniforms.creatureSecondary = { value: secondary };
    shader.vertexShader = "varying vec3 creatureRestPosition;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\ncreatureRestPosition = position;",
    );
    shader.fragmentShader = `
      varying vec3 creatureRestPosition;
      uniform int creaturePattern;
      uniform float creatureMarkings;
      uniform vec3 creatureSecondary;
    ` + shader.fragmentShader.replace("#include <color_fragment>", `
      #include <color_fragment>
      vec3 p = creatureRestPosition;
      float patternAmount;
      if (creaturePattern == 1) {
        float band = p.z * 32.0 + p.y * 9.2 + sin(p.y * 18.0 + p.z * 4.0) * 1.50 + cos(p.x * 13.0) * 1.05;
        float width = 0.70 + cos(p.z * 13.0) * 0.20;
        patternAmount = smoothstep(width - 0.10, width + 0.095, sin(band));
      } else if (creaturePattern == 2) {
        vec2 cell = vec2(p.z * 6.1, p.y * 8.0);
        cell.x += mod(floor(cell.y), 2.0) * 0.50;
        patternAmount = 1.0 - smoothstep(0.13, 0.20, length(fract(cell) - 0.5));
        patternAmount *= smoothstep(0.96, 1.20, p.y) * (1.0 - smoothstep(0.65, 0.82, p.z));
      } else if (creaturePattern == 3) {
        float ridge = 1.39 - smoothstep(-0.91, -0.65, -p.z) * 0.10;
        patternAmount = smoothstep(ridge - 0.13, ridge + 0.045, p.y) * (1.0 - smoothstep(0.65, 1.2, p.z));
        patternAmount *= 1.0 - smoothstep(0.08, 0.30, abs(p.x));
      } else if (creaturePattern == 4) {
        vec2 scales = vec2((p.z + p.x * 0.77) * 15.0, (p.y - abs(p.x) * 0.31) * 17.0);
        scales.x += mod(floor(scales.y), 2.0) * 0.5;
        vec2 cell = fract(scales) - vec2(0.5, 0.18);
        patternAmount = 0.44 * smoothstep(0.34, 0.46, length(cell)) * (1.0 - smoothstep(0.48, 0.54, abs(cell.y)));
      } else {
        float vane = p.z * 26.0 + max(abs(p.x), abs(p.y - 1.0)) * 18.0;
        patternAmount = 0.45 * smoothstep(0.32, 0.86, cos(vane + sin(p.x * 32.0) * 0.30));
      }
      diffuseColor.rgb = mix(diffuseColor.rgb, creatureSecondary, patternAmount * creatureMarkings);
    `);
  };
  material.customProgramCacheKey = () => "quadruped-coat";
}
