import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

URL = "http://127.0.0.1:8000/character-viewer.html"


def verify_assembly(page):
    page.evaluate("""async () => {
      const { createCharacterAssembler } = await import('/js/characters3d/assembler.mjs');
      const view = await createCharacterAssembler();
      const { skeleton, animations } = view;
      const first = await view.apply({ id: 'sin_prendas', body: 'humanoid_male' });
      const alternateGrips = 4;
      if (first.meshes + alternateGrips !== first.totalMeshes || first.bones !== 20) {
        throw Error('La ficha sin prendas no muestra todo el cuerpo.');
      }
      const second = await view.apply({
        id: 'con_prendas', body: 'humanoid_female', build: 'slim', shirt: 'long_sleeve',
        shirtColor: '#54AA78',
      });
      const meshes = [];
      view.model.traverse(node => { if (node.isSkinnedMesh) meshes.push(node); });
      if (second.meshes + alternateGrips >= second.totalMeshes || skeleton !== view.skeleton ||
          animations !== view.animations || meshes.some(mesh => mesh.skeleton !== skeleton) ||
          view.model.scale.x !== 0.91 ||
          !meshes.some(mesh => mesh.material.name === 'cloth' && mesh.material.color.getHexString() === '54aa78')) {
        throw Error('El cambio de vestuario no conserva el rig o no aplica la escala, el tinte o la cobertura.');
      }
      const bearded = { id: 'barba', body: 'humanoid_male', beard: 'full', hair: 'short', hairColor: '#123ABC' };
      const colors = part => {
        const result = [];
        view.model.getObjectByName(part).traverse(node => {
          if (node.material?.name === 'hair') result.push(node.material.color.getHexString());
        });
        return result;
      };
      await view.apply(bearded);
      if (!colors('full').includes('123abc')) throw Error('Una ficha antigua no hereda el color de barba.');
      await view.apply({ ...bearded, beardColor: '#456DEF' });
      if (!colors('full').includes('456def') || !colors('short').includes('123abc')) {
        throw Error('El color de barba no es independiente del cabello.');
      }
      view.dispose();
    }""")


def verify_modern_assembly(page):
    page.evaluate("""async () => {
      const { createCharacterAssembler } = await import('/js/characters3d/assembler.mjs');
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const loader = new GLTFLoader();
      const paths = [];
      let fail = true;
      const view = await createCharacterAssembler({ loader: {
        async loadAsync(url) {
          const path = new URL(url).pathname;
          paths.push(path);
          if (fail && path.endsWith('/equipment/weapons/pistola.glb')) throw Error('Sin GLB');
          return loader.loadAsync(url);
        },
      } });
      try {
        const { config } = await view.apply({ id: 'modelo_moderno', body: 'humanoid_male', shirt: 'tunic' });
        const body = view.model.getObjectByName('humanoid_male');
        const rejected = await view.equip('weapon', 'pistola').then(() => false, error => /pistola/.test(error.message));
        if (!rejected || view.model.getObjectByName('humanoid_male') !== body) {
          throw Error('Una carga fallida no debe sustituir ninguna pieza.');
        }
        fail = false;
        const equipped = await view.equip('weapon', 'pistola');
        if (equipped.config.body !== config.body || view.model.getObjectByName('humanoid_male') !== body ||
            paths.some(path => path.includes('/original/'))) throw Error('No se conservaron los modelos modernos.');
      } finally {
        view.dispose();
      }
    }""")


def verify_paused_expression(page):
    page.evaluate("""async () => {
      const { createCharacterAssembler } = await import('/js/characters3d/assembler.mjs');
      const { createViewerScene } = await import('/js/characters3d/viewer-scene.mjs');
      const character = await createCharacterAssembler();
      const viewport = document.createElement('div');
      viewport.append(document.createElement('canvas'));
      const config = { id: 'expresion', body: 'humanoid_male', eyeColor: '#113355' };
      const nextFrame = () => new Promise(requestAnimationFrame);
      const expressionTime = character.setExpressionTime;
      let time;
      character.setExpressionTime = value => { time = value; expressionTime(value); };
      await character.apply(config);
      const scene = createViewerScene(viewport, character);
      const iris = () => character.model.getObjectByName('body_eyes').children.find(mesh => mesh.material.name === 'iris');
      try {
        scene.setPlaying(true);
        for (let i = 0; i < 4; i++) await nextFrame();
        scene.setPlaying(false);
        const paused = time;
        const before = iris();
        const weights = [...before.morphTargetInfluences];
        await character.apply({ ...config, eyeColor: '#668844' });
        if (iris() === before || iris().material.color.getHexString() !== '668844' ||
            !weights.every((value, index) => value === iris().morphTargetInfluences[index])) {
          throw Error('Editar el iris no conservó la expresión pausada.');
        }
        for (let i = 0; i < 6; i++) await nextFrame();
        if (time !== paused) throw Error('La expresión avanzó durante la pausa.');
        scene.setPlaying(true);
        for (let i = 0; i < 4 && time === paused; i++) await nextFrame();
        if (!(time > paused && time - paused <= .050001)) throw Error('La expresión saltó al reanudar.');
      } finally {
        scene.dispose();
        character.dispose();
      }
    }""")


def verify_equipment_assembly(page):
    page.evaluate("""async () => {
      const { AnimationMixer } = await import('three');
      const { createCharacterAssembler } = await import('/js/characters3d/assembler.mjs');
      const { materialFinishes } = await import('/js/characters3d/equipment-catalog.mjs');
      const view = await createCharacterAssembler();
      const { skeleton, animations } = view;
      await view.apply({ id: 'centinela', body: 'humanoid_male' });
      const body = view.model.getObjectByName('humanoid_male');
      const foot = body.getObjectByName('body_foot_l');
      const hand = view.getSocket('socket_hand_r');
      const arm = view.getSocket('socket_arm_l');
      const hip = view.getSocket('socket_hip_l');
      if (view.sockets.get('socket_hand_r') !== hand || hip.parent.name !== 'pelvis' || hand.isBone) {
        throw Error('Los anclajes de equipo no son objetos del rig compartido.');
      }

      const weaponOptions = { weaponPrimaryColor: '#234567', weaponFinish: 'matte' };
      await view.equip('weapon', 'machete_industrial', weaponOptions);
      const weapon = hand.children.find(node => node.name === 'machete_industrial');
      await view.equip('offhand', 'escudo_antidisturbios');
      const shield = arm.children.find(node => node.name === 'escudo_antidisturbios');
      const materials = new Map();
      weapon.traverse(mesh => {
        if (mesh.isMesh) materials.set(mesh.material.name, mesh.material);
      });
      const primary = materials.get('primary');
      if (!shield.visible || primary.color.getHexString() !== '234567' ||
          primary.roughness !== materialFinishes.matte.roughness ||
          primary.metalness !== materialFinishes.matte.metalness ||
          materials.get('metal_dark').roughness === primary.roughness) {
        throw Error('La utilería no se ancla o no respeta color, acabado y materiales fijos.');
      }
      if (!primary.map || !primary.bumpMap || !primary.roughnessMap) {
        throw Error('El arma no tiene mapas de color, relieve y rugosidad.');
      }
      view.model.updateMatrixWorld(true);
      const before = weapon.matrixWorld.clone();
      const mixer = new AnimationMixer(view.model);
      mixer.clipAction(animations.find(clip => clip.name === 'attack_melee')).play();
      mixer.setTime(0.52);
      view.model.updateMatrixWorld(true);
      if (before.equals(weapon.matrixWorld)) throw Error('El arma no acompaña la animación del hueso.');

      const suppressed = await view.equip('weapon', 'arco_compuesto');
      const bow = view.getSocket('socket_hand_l').children.find(node => node.name === 'arco_compuesto');
      if (!bow || weapon.parent || shield.visible || !suppressed.offhandSuppressed ||
          suppressed.config.offhand !== 'escudo_antidisturbios') {
        throw Error('El arco no oculta la pieza auxiliar sin perderla en la ficha.');
      }
      const restored = await view.unequip('weapon');
      if (bow.parent || !shield.visible || restored.offhandSuppressed) {
        throw Error('Desequipar el arco no restaura automáticamente el escudo.');
      }
      await view.equip('offhand', 'reserva_canalizacion');
      if (shield.parent || !hip.children.some(node => node.name === 'reserva_canalizacion')) {
        throw Error('La pieza auxiliar no se mueve al anclaje de cadera.');
      }

      const equipped = await view.equip('armorBoots', 'boots_pesado', { armorFinish: 'weathered' });
      const boots = view.model.getObjectByName('boots_pesado');
      let armorMeshes = 0;
      boots.traverse(mesh => {
        if (!mesh.isSkinnedMesh) return;
        armorMeshes++;
        if (mesh.skeleton !== skeleton || mesh.material.roughness !== materialFinishes.weathered.roughness) {
          throw Error('La armadura no usa la piel compartida o no aplica su acabado.');
        }
      });
      const hidden = view.setEquipmentVisible('armorBoots', false);
      if (!armorMeshes || !foot.visible || boots.visible || hidden.config !== equipped.config) {
        throw Error('Ocultar las botas no conserva la ficha y recupera los pies.');
      }
      view.setEquipmentVisible('armorBoots', true);
      if (foot.visible || !boots.visible || view.model.getObjectByName('boots_pesado') !== boots) {
        throw Error('Mostrar las botas no recupera la cobertura e instancia anteriores.');
      }
      const unequipped = await view.unequip('armorBoots');
      if (boots.parent || !foot.visible || unequipped.config.armorBoots !== 'none' ||
          skeleton !== view.skeleton || animations !== view.animations ||
          body !== view.model.getObjectByName('humanoid_male')) {
        throw Error('La operación incremental altera el cuerpo, el rig o la animación.');
      }
    }""")


def verify_hand_grips(page):
    page.evaluate("""async () => {
      const { AnimationMixer, Vector3 } = await import('three');
      const { createCharacterAssembler } = await import('/js/characters3d/assembler.mjs');
      const view = await createCharacterAssembler();
      const check = (side, active, prefix = 'body') => {
        for (const pose of ['open', 'axial', 'vertical']) {
          const node = view.model.getObjectByName(prefix + '_hand_' + side + '_' + pose);
          if (!node || node.visible !== (pose === active)) throw Error('Agarre incorrecto: ' + node?.name);
        }
      };
      try {
        for (const body of ['humanoid_male', 'humanoid_female']) {
          await view.apply({ id: 'agarre', body });
          check('r', 'open');
          check('l', 'open');
          await view.equip('weapon', 'machete_industrial');
          await view.equip('offhand', 'incienso');
          check('r', 'axial');
          check('l', 'vertical');
          const weapon = view.model.getObjectByName('machete_industrial');
          const offhand = view.model.getObjectByName('incienso');
          const mixer = new AnimationMixer(view.model);
          for (const name of ['idle', 'walk', 'attack_melee']) {
            mixer.stopAllAction();
            mixer.clipAction(view.animations.find(clip => clip.name === name)).play();
            mixer.setTime(0.31);
            view.model.updateMatrixWorld(true);
            for (const [side, item] of [['r', weapon], ['l', offhand]]) {
              const hand = view.skeleton.getBoneByName('hand_' + side);
              const local = hand.worldToLocal(item.getWorldPosition(new Vector3()));
              if (local.distanceTo(view.getSocket('socket_hand_' + side).position) > 1e-6) {
                throw Error('La empuñadura se separa de la mano durante ' + name);
              }
            }
          }
          mixer.stopAllAction();
        }
        view.setEquipmentVisible('offhand', false);
        check('l', 'open');
        view.setEquipmentVisible('offhand', true);
        check('l', 'vertical');
        await view.equip('offhand', 'escudo_guardian');
        check('l', 'open');
        await view.equip('offhand', 'incienso');
        await view.equip('weapon', 'katana');
        check('r', 'axial');
        check('l', 'open');
        await view.equip('weapon', 'arco_compuesto');
        check('r', 'open');
        check('l', 'vertical');
        await view.apply({ id: 'guantes', body: 'humanoid_female', gloves: 'gloves_full', weapon: 'pistola' });
        check('r', null);
        check('r', 'vertical', 'glove');
        await view.equip('armorGloves', 'gloves_cocodrilo');
        check('r', 'vertical', 'armor');
        await view.unequip('weapon');
        check('r', 'open', 'armor');
      } finally {
        view.dispose();
      }
    }""")
    print("Agarres: mano vacía, arma, auxiliar, arco y guantes siguen el equipo y las animaciones.")


def verify_chest_dyes(page):
    page.evaluate("""async () => {
      const { createCharacterAssembler } = await import('/js/characters3d/assembler.mjs');
      const { armorSlots } = await import('/js/characters3d/equipment-catalog.mjs');
      const view = await createCharacterAssembler();
      await view.apply({ id: 'camisas', body: 'humanoid_female', shirt: 'long_sleeve', boots: 'shoes' });
      for (const [id, piece] of Object.entries(armorSlots.armorChest).filter(([_, piece]) => !piece.tier)) {
        await view.equip('armorChest', id, { shirtColor: '#b96238' });
        let primary;
        view.model.getObjectByName(id).traverse(mesh => {
          if (mesh.isMesh && mesh.material.name === 'armor_primary') primary = mesh.material;
        });
        if (!primary?.map || !primary.bumpMap || !primary.roughnessMap || primary.color.getHexString() !== 'b96238') {
          throw Error('Faltan textura o tinte en ' + id);
        }
        if (view.model.getObjectByName('long_sleeve').visible || view.model.getObjectByName('head_ligero')) {
          throw Error('La armadura de pecho deja visible la camisa inferior o añade un casco.');
        }
      }
      await view.unequip('armorChest');
      if (!view.model.getObjectByName('long_sleeve').visible) throw Error('No se restauró la camisa.');
      view.dispose();
    }""")
    print("Equipamiento PBR: siete diseños de pecho tintados y camisa inferior restaurada.")


def verify_equipment_controls(page, screenshots):
    ready = page.locator("#status")
    editor = page.locator("#config-json")
    armor = page.locator("#armor-set")
    note = page.locator("#offhand-note")

    page.locator("#weapon").select_option("pistola")
    expect(ready).to_have_text("Personaje listo.")
    page.locator("#offhand").select_option("cuchillo_auxiliar")
    expect(ready).to_have_text("Personaje listo.")
    expect(note).to_be_hidden()
    page.locator("#weapon").select_option("arco_compuesto")
    expect(ready).to_have_text("Personaje listo.")
    expect(note).to_be_visible()
    assert json.loads(editor.input_value())["offhand"] == "cuchillo_auxiliar"
    page.locator("#weapon").select_option("pistola")
    expect(ready).to_have_text("Personaje listo.")
    expect(note).to_be_hidden()

    pieces = {
        "Head": "head", "Shoulders": "shoulders", "Chest": "chest", "Back": "back", "Bracers": "bracers",
        "Gloves": "gloves", "Belt": "belt", "Legs": "legs", "Boots": "boots", "Accessory": "accessory",
    }
    for tier, color, finish in [("ligero", "#576650", "matte"), ("intermedio", "#455E70", "satin"),
                                ("pesado", "#696E78", "weathered")]:
        armor.select_option(tier)
        expect(ready).to_have_text("Personaje listo.")
        data = json.loads(editor.input_value())
        assert all(data[f"armor{slot}"] == f"{prefix}_{tier}" for slot, prefix in pieces.items())
        assert data["armorPrimaryColor"] == color and data["armorFinish"] == finish
    page.locator(".armor-details summary").click()
    page.locator("#armorHead").select_option("none")
    expect(ready).to_have_text("Personaje listo.")
    expect(armor).to_have_value("")
    assert json.loads(editor.input_value())["armorChest"] == "chest_pesado"
    page.locator("#armorHead").select_option("head_pesado")
    expect(ready).to_have_text("Personaje listo.")
    expect(armor).to_have_value("pesado")
    page.locator("#armorFinish").select_option("satin")
    expect(ready).to_have_text("Personaje listo.")
    page.locator("#armorPrimaryColor").fill("#123456")
    expect(ready).to_have_text("Personaje listo.")
    before = json.loads(editor.input_value())
    armor.select_option("none")
    expect(ready).to_have_text("Personaje listo.")
    after = json.loads(editor.input_value())
    assert all(after[f"armor{slot}"] == "none" for slot in pieces)
    for field in ("armorPrimaryColor", "armorSecondaryColor", "armorAccentColor", "armorFinish"):
        assert after[field] == before[field]
    page.locator("#armorChest").select_option("chest_pesado")
    expect(ready).to_have_text("Personaje listo.")
    assert json.loads(editor.input_value())["armorPrimaryColor"] == "#123456"
    page.locator(".armor-details summary").click()

    page.locator("#camera").select_option("isometric")
    page.locator("#animation").select_option("idle")
    page.locator("#skeleton").set_checked(False)
    cases = [
        ("explorador_ligero", "Explorador ligero", "ligero", "pistola", "cuchillo_auxiliar"),
        ("operador_asalto", "Operador de asalto", "intermedio", "machete_industrial", "escudo_antidisturbios"),
        ("coloso_placas", "Coloso de placas", "pesado", "hacha_demolicion", "none"),
    ]
    for index, (preset, name, tier, weapon, offhand) in enumerate(cases, start=4):
        page.locator("#preset").select_option(preset)
        expect(page.locator("#character-name")).to_have_text(name)
        expect(armor).to_have_value(tier)
        expect(page.locator("#weapon")).to_have_value(weapon)
        expect(page.locator("#offhand")).to_have_value(offhand)
        if screenshots:
            page.evaluate("() => window.scrollTo(0, 0)")
            page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
            page.screenshot(path=screenshots / f"0{index}_{preset}.png")

    with page.expect_download() as download_event:
        page.locator("#export-json").click()
    download = download_event.value
    assert download.suggested_filename == "coloso_placas.json"
    data = json.loads(download.path().read_text(encoding="utf-8"))
    assert data["weapon"] == "hacha_demolicion" and data["armorBoots"] == "boots_pesado"

    import_file = page.locator("#import-json")
    import_file.set_input_files({"name": "rota.json", "mimeType": "application/json", "buffer": b"{"})
    expect(ready).to_contain_text("El texto no es JSON válido.")
    expect(page.locator("#character-name")).to_have_text("Coloso de placas")
    data.update({"id": "vigia", "name": "Vigía", "weapon": "porra_acero", "offhand": "reserva_canalizacion"})
    with page.expect_file_chooser() as chooser_event:
        page.locator("#import-json-button").click()
    chooser_event.value.set_files({
        "name": "vigia.json", "mimeType": "application/json", "buffer": json.dumps(data).encode(),
    })
    expect(page.locator("#character-name")).to_have_text("Vigía")
    expect(page.locator("#offhand")).to_have_value("reserva_canalizacion")
    expect(armor).to_have_value("pesado")




def verify_viewer(page, screenshots):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    page.on("requestfailed", lambda request: errors.append(f"{request.url}: {request.failure}"))

    page.goto(URL, wait_until="load")
    expect(page.locator("#status")).to_have_text("Personaje listo.", timeout=30000)
    expect(page.locator("#stats")).to_contain_text("20 huesos")
    canvas = page.locator("#viewport canvas")
    expect(canvas).to_be_visible()
    assert canvas.evaluate("(canvas) => canvas.width > 0 && canvas.height > 0 && !!canvas.getContext('webgl2')")

    cases = [
        ("herrero_cazal", "Herrero de Cazal", "isometric", "idle", False, "01_herrero_isometric.png"),
        ("exploradora_alba", "Alba, exploradora", "closeup", "walk", False, "02_exploradora_closeup.png"),
        ("guardia_norte", "Guardia del Norte", "isometric", "attack_melee", True, "03_guardia_skeleton.png"),
    ]
    for preset, name, camera, animation, skeleton, filename in cases:
        page.locator("#preset").select_option(preset)
        expect(page.locator("#character-name")).to_have_text(name)
        page.locator("#camera").select_option(camera)
        page.locator("#animation").select_option(animation)
        page.locator("#skeleton").set_checked(skeleton)
        page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
        if animation != "idle":
            initial_pose = canvas.screenshot()
            assert initial_pose != canvas.screenshot(), "La pose animada no cambia entre fotogramas."
        if screenshots:
            page.screenshot(path=screenshots / filename)

    page.locator("#play").click()
    expect(page.locator("#play")).to_have_text("Reproducir")
    page.locator("#play").click()
    expect(page.locator("#play")).to_have_text("Pausar")
    page.locator("#json-panel summary").click()
    editor = page.locator("#config-json")
    editor.fill("{")
    page.locator("#apply").click()
    expect(page.locator("#status")).to_contain_text("El texto no es JSON válido.")
    editor.fill("{}")
    page.locator("#apply").click()
    expect(page.locator("#status")).to_contain_text("El id debe contener")
    expect(page.locator("#character-name")).to_have_text("Guardia del Norte")
    editor.fill(json.dumps({"id": "viajera", "body": "humanoid_female", "name": "La viajera"}))
    page.locator("#apply").click()
    expect(page.locator("#character-name")).to_have_text("La viajera")
    page.locator("#copy").click()
    expect(page.locator("#status")).to_have_text("Ficha JSON copiada.")
    verify_assembly(page)
    verify_equipment_assembly(page)
    verify_hand_grips(page)
    verify_chest_dyes(page)
    verify_modern_assembly(page)
    verify_paused_expression(page)
    expect(page.locator("#model-variant")).to_have_count(0)
    verify_equipment_controls(page, screenshots)
    assert not errors, "\n".join(errors)
    print("Visor 3D: tres presets, animación, esqueleto compartido, tinte, cobertura y JSON OK; 0 errores de consola o página.")
    print("Fase 3: tres conjuntos, anclajes animados, equipo incremental, compatibilidad, importación y exportación OK.")
    print("Modelos modernos: se conserva la ficha si falla una carga y se puede reintentar.")
    print("Expresión facial: editar el iris en pausa conserva la pose y reanuda sin saltos.")


if __name__ == "__main__":
    output = os.environ.get("TQ_CHARACTER_SCREENSHOTS")
    screenshots = Path(output) if output else None
    if screenshots:
        screenshots.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=["--enable-unsafe-swiftshader"])
        context = browser.new_context(
            viewport={"width": 1440, "height": 1000},
            permissions=["clipboard-read", "clipboard-write"],
        )
        verify_viewer(context.new_page(), screenshots)
        browser.close()
