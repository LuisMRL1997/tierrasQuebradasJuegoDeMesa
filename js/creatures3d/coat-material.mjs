import { Color } from "three";

const patternCode = { solid: 0, striped: 1, spotted: 2, dorsal: 3 };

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
      } else {
        float ridge = 1.39 - smoothstep(-0.91, -0.65, -p.z) * 0.10;
        patternAmount = smoothstep(ridge - 0.13, ridge + 0.045, p.y) * (1.0 - smoothstep(0.65, 1.2, p.z));
        patternAmount *= 1.0 - smoothstep(0.08, 0.30, abs(p.x));
      }
      diffuseColor.rgb = mix(diffuseColor.rgb, creatureSecondary, patternAmount * creatureMarkings);
    `);
  };
  material.customProgramCacheKey = () => "quadruped-coat";
}
