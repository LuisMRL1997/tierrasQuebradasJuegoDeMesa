// Shared character controls for creation and camp.
export function createCharacterEvents(api) {
  const {picker, actions} = api;

  function find(id, creation) {
    return creation
      ? api.getDraft()[+id]
      : api.getState().party.find(p => p.id === id);
  }

  function refresh(creation) {
    if (creation) {
      api.setup();
    } else {
      api.save();
      api.camp();
    }
  }

  function bindWisdom(creation) {
    const doc = api.getDocument();

    doc.querySelectorAll('[data-wisdom]').forEach(button => {
      button.onclick = () => {
        const [id, k, d] = button.dataset.wisdom.split(',');
        const p = find(id, creation);

        if (!actions.changeSkill(p, k, d, creation)) return;

        refresh(creation);

        if (creation) {
          doc.querySelector(`[data-wisdom="${id},${k},${d}"]`)
            ?.focus({preventScroll: true});
        }
      };
    });
  }

  function bindTalents(creation) {
    const doc = api.getDocument();

    doc.querySelectorAll('[data-talent]').forEach(button => {
      button.onclick = () => {
        const [id, k] = button.dataset.talent.split(',');
        const p = find(id, creation);

        if (!actions.changeTalent(p, k, creation)) return;

        refresh(creation);

        if (creation) {
          doc.querySelector(`[data-talent="${id},${k}"]`)
            ?.focus({preventScroll: true});
        }
      };
    });
  }

  function bindEquipmentExtra(creation) {
    const doc = api.getDocument();
    const rerender = () => refresh(creation);

    doc.querySelectorAll('[data-offhand]').forEach(element => {
      element.onchange = () => {
        const p = find(element.dataset.offhand, creation);
        actions.changeOffhand(p, element.value);
        rerender();
      };
    });

    function bind(attr, fn) {
      doc.querySelectorAll('[data-gear-' + attr + ']')
        .forEach(element => {
          element.onclick = () => fn(
            element.getAttribute('data-gear-' + attr).split(',')
          );
        });
    }

    bind('open', ([key, slot]) => {
      const p = find(key.slice(1), creation);
      const old = picker[key];

      picker[key] = old?.slot === slot ? {} : {
        slot,
        cost: api.gearSlotInfo(p, slot, api.gearValue(p, slot)).cost,
        hands: api.weaponHands(p)
      };

      rerender();
    });

    bind('hands', ([key, n]) => {
      picker[key].hands = +n;
      picker[key].cost = +n - 1;
      rerender();
    });

    bind('cost', ([key, n]) => {
      picker[key].cost = +n;
      rerender();
    });

    bind('pick', ([key, slot, value]) => {
      const p = find(key.slice(1), creation);

      if (!actions.changeEquipment(p, slot, value, creation)) return;

      picker[key] = {};
      rerender();
    });
  }

  return {bindWisdom, bindTalents, bindEquipmentExtra};
}
