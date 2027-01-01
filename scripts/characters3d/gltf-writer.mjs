const componentTypes = new Map([[Float32Array, 5126], [Uint16Array, 5123], [Uint32Array, 5125]]);
const dimensions = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

function checkedIndex(index, entries) {
  if (!Number.isInteger(index) || index < 0 || index >= entries.length) {
    throw new RangeError("Índice fuera del documento glTF.");
  }
  return index;
}

export class GltfWriter {
  #chunks = [];
  #size = 0;
  #document = {
    asset: { version: "2.0", generator: "Tierras Quebradas · Humanoides" },
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    bufferViews: [],
    accessors: [],
    meshes: [],
    materials: [],
    skins: [],
    animations: [],
  };

  constructor(generator = "Tierras Quebradas · Humanoides") {
    this.#document.asset.generator = generator;
  }

  #accessor(data, type, { target, bounds = false } = {}) {
    const width = dimensions[type];
    const componentType = componentTypes.get(data.constructor);
    if (!width || !componentType || !data.length || data.length % width || !data.every(Number.isFinite)) {
      throw new TypeError("Datos de accesor glTF no válidos.");
    }
    const bytes = Buffer.alloc(data.byteLength + ((-data.byteLength) & 3));
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    for (let i = 0; i < data.length; i++) {
      const offset = i * data.BYTES_PER_ELEMENT;
      if (componentType === 5126) view.setFloat32(offset, data[i], true);
      else if (componentType === 5123) view.setUint16(offset, data[i], true);
      else view.setUint32(offset, data[i], true);
    }
    const { accessors, bufferViews } = this.#document;
    const bufferView = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset: this.#size, byteLength: data.byteLength, ...(target && { target }) });
    this.#chunks.push(bytes);
    this.#size += bytes.length;

    const accessor = { bufferView, componentType, count: data.length / width, type };
    if (bounds) {
      accessor.min = Array(width).fill(Infinity);
      accessor.max = Array(width).fill(-Infinity);
      for (let i = 0; i < data.length; i++) {
        const axis = i % width;
        accessor.min[axis] = Math.min(accessor.min[axis], data[i]);
        accessor.max[axis] = Math.max(accessor.max[axis], data[i]);
      }
    }
    return accessors.push(accessor) - 1;
  }

  addMaterial(name, { color = [1, 1, 1, 1], metallic = 0, roughness = 0.85, emissive } = {}) {
    return this.#document.materials.push({
      name,
      pbrMetallicRoughness: { baseColorFactor: color, metallicFactor: metallic, roughnessFactor: roughness },
      ...(emissive && { emissiveFactor: emissive }),
    }) - 1;
  }

  addNode(name, { parent, translation, mesh, skin } = {}) {
    const { nodes, scenes, meshes, skins } = this.#document;
    if (mesh !== undefined) checkedIndex(mesh, meshes);
    if (skin !== undefined) checkedIndex(skin, skins);
    const siblings = parent === undefined ? scenes[0].nodes : (nodes[checkedIndex(parent, nodes)].children ??= []);
    const index = nodes.push({
      name,
      ...(translation && { translation }),
      ...(mesh !== undefined && { mesh }),
      ...(skin !== undefined && { skin }),
    }) - 1;
    siblings.push(index);
    return index;
  }

  addSkin(name, joints, inverseBindMatrices) {
    const { nodes, skins } = this.#document;
    if (!joints.length || inverseBindMatrices.length !== joints.length * 16) {
      throw new TypeError("La piel requiere una matriz inversa por articulación.");
    }
    for (const joint of joints) checkedIndex(joint, nodes);
    return skins.push({
      name,
      joints,
      skeleton: joints[0],
      inverseBindMatrices: this.#accessor(new Float32Array(inverseBindMatrices), "MAT4"),
    }) - 1;
  }

  addMesh(name, parts, { skinned = true } = {}) {
    if (!parts.length) throw new TypeError("La malla no tiene superficies.");
    const { materials, meshes } = this.#document;
    const attribute = (data, type, bounds = false) => this.#accessor(data, type, { target: 34962, bounds });
    const primitives = parts.map(({ positions, normals, colors, joints, weights, uv, indices, material }) => {
      const count = positions.length / 3;
      if ((colors && colors.length !== positions.length) || !Number.isInteger(count) || count === 0 || normals.length !== positions.length ||
          (uv && (uv.length !== count * 2 || uv.some(value => !Number.isFinite(value)))) ||
          (skinned && (joints.length !== count * 4 || weights.length !== count * 4)) || !indices.length ||
          indices.length % 3 || indices.some(index => !Number.isInteger(index) || index < 0 || index >= count)) {
        throw new TypeError(`Malla no válida: ${name}.`);
      }
      const IndexArray = count > 65535 ? Uint32Array : Uint16Array;
      return {
        attributes: {
          POSITION: attribute(new Float32Array(positions), "VEC3", true),
          ...(colors && { COLOR_0: attribute(new Float32Array(colors), "VEC3") }),
          ...(uv && { TEXCOORD_0: attribute(new Float32Array(uv), "VEC2") }),
          NORMAL: attribute(new Float32Array(normals), "VEC3"),
          ...(skinned && {
            JOINTS_0: attribute(new Uint16Array(joints), "VEC4"),
            WEIGHTS_0: attribute(new Float32Array(weights), "VEC4"),
          }),
        },
        indices: this.#accessor(new IndexArray(indices), "SCALAR", { target: 34963 }),
        material: checkedIndex(material, materials),
      };
    });
    return meshes.push({ name, primitives }) - 1;
  }

  addAnimation(name, tracks) {
    if (!tracks.length) throw new TypeError("La animación no tiene pistas.");
    const { animations, nodes } = this.#document;
    const samplers = [];
    const channels = tracks.map(({ node, path, times, values }) => {
      const type = { rotation: "VEC4", translation: "VEC3" }[path];
      checkedIndex(node, nodes);
      const time = new Float32Array(times);
      if (!type || !time.length || values.length !== time.length * dimensions[type] ||
          time.some((value, index) => value < 0 || (index > 0 && value <= time[index - 1]))) {
        throw new TypeError(`Pista no válida: ${name}.`);
      }
      const sampler = samplers.push({
        input: this.#accessor(time, "SCALAR", { bounds: true }),
        output: this.#accessor(new Float32Array(values), type),
        interpolation: "LINEAR",
      }) - 1;
      return { sampler, target: { node, path } };
    });
    return animations.push({ name, samplers, channels }) - 1;
  }

  toBuffer() {
    const { bufferViews, accessors, ...document } = this.#document;
    for (const key of ["nodes", "meshes", "materials", "skins", "animations"]) {
      if (!document[key].length) delete document[key];
    }
    if (!document.nodes) document.scenes = [{}];
    if (this.#size) Object.assign(document, { bufferViews, accessors, buffers: [{ byteLength: this.#size }] });
    const source = Buffer.from(JSON.stringify(document));
    const json = Buffer.alloc(source.length + ((-source.length) & 3), 0x20);
    source.copy(json);
    const header = Buffer.alloc(20);
    header.writeUInt32LE(0x46546c67, 0);
    header.writeUInt32LE(2, 4);
    header.writeUInt32LE(header.length + json.length + (this.#size ? 8 + this.#size : 0), 8);
    header.writeUInt32LE(json.length, 12);
    header.writeUInt32LE(0x4e4f534a, 16);
    if (!this.#size) return Buffer.concat([header, json]);
    const binaryHeader = Buffer.alloc(8);
    binaryHeader.writeUInt32LE(this.#size, 0);
    binaryHeader.writeUInt32LE(0x004e4942, 4);
    return Buffer.concat([header, json, binaryHeader, ...this.#chunks]);
  }
}
