import test from 'node:test';
import assert from 'node:assert/strict';
import {createLegacyNavigation} from '../../js/ui/legacy-navigation.mjs';

function fixture() {
  const calls = [];
  const first = {name: 'First', cls: 'barbaro', level: 1};
  const second = {name: 'Second', cls: 'barbaro', level: 2};

  let draft = [first, second];
  let state = {party: [first, second]};
  let width = 1000;
  let grid;
  let nav;

  function makeCard(text, learned) {
    return {
      textContent: text,
      hidden: false,
      classList: {
        contains: name => name === 'learned' && learned
      },
      before: (controls, list) => {
        calls.push(['insert', controls, list]);
      }
    };
  }

  function makePage() {
    const cards = Array.from({length: 9}, (_, i) =>
      makeCard(
        i === 0 ? 'T\u00e9cnica especial' : 'Skill ' + i,
        i % 2 === 0
      )
    );

    return {
      hidden: false,
      cards,
      controls: null,
      querySelectorAll: () => cards,
      querySelector: selector =>
        selector === '.tools48' ? null : undefined
    };
  }

  function makePanel() {
    const nameInput = {
      addEventListener: (event, fn) => {
        nameInput[event] = fn;
      }
    };

    return {
      hidden: false,
      children: Array.from({length: 4}, makePage),
      nameInput,
      querySelector: () => nameInput
    };
  }

  function makeGrid(count) {
    grid = {
      children: Array.from({length: count}, makePanel),
      before: element => {
        nav = element;
      }
    };

    return grid;
  }

  const document = {
    querySelector: selector => {
      calls.push(['grid', selector]);
      return grid;
    },

    createElement: () => {
      const element = {
        team: [],
        tabs: [],
        fields: [{}, {}, {}, {}, {}],
        name: {},

        set innerHTML(value) {
          this.html = value;
          this.team = Array.from(
            {length: grid.children.length}, () => ({})
          );
          this.tabs = Array.from({length: 4}, () => ({}));
        },

        get innerHTML() {
          return this.html;
        },

        querySelectorAll(selector) {
          if (selector === '.team48 button') return this.team;
          if (selector === 'nav button') return this.tabs;
          return this.fields;
        },

        querySelector(selector) {
          if (selector === '[aria-pressed=true] strong') {
            return this.name;
          }

          return {
            focus: options => calls.push(['focus', options])
          };
        },

        append(...cards) {
          this.cards = cards;
        }
      };

      return element;
    }
  };

  const navigation = createLegacyNavigation({
    C: {
      barbaro: {name: 'Barbarian', color: 'red'},
      arcanista: {name: 'Arcanist', color: 'blue'}
    },
    playerProgression: {
      getAvailableAttributePoints: () => 5,
      getAvailableTalentPoints: () => 2
    },
    remaining: () => 3,
    wisdomFree: () => 4,
    initialTalent: () => true,
    portrait: () => '',
    esc: value => value,
    hasLearned: () => true,
    getDocument: () => document,
    getWindow: () => ({innerWidth: width}),
    getDraft: () => draft,
    getState: () => state
  });

  makeGrid(2);

  function render(create = true) {
    navigation.renderCharacterNavigation(create);
    return nav;
  }

  function openList(page = 1) {
    render().tabs[page].onclick();

    const inserts = calls.filter(call => call[0] === 'insert');
    const controls = inserts.at(-1)[1];
    const [input, filter, prev, label, next] = controls.fields;

    return {
      input, filter, prev, label, next,
      cards: grid.children[0].children[page].cards
    };
  }

  return {
    calls, first, second, render, makeGrid, openList,
    get grid() {return grid;},
    get nav() {return nav;},
    setDraft: value => {draft = value;},
    setState: value => {state = value;},
    setWidth: value => {width = value;},
    clearGrid: () => {grid = null;}
  };
}

test('tolera una pantalla sin cuadricula', () => {
  const f = fixture();
  f.clearGrid();

  assert.doesNotThrow(() => f.render());
  assert.equal(f.nav, undefined);
});

test('tolera una cuadricula vacia', () => {
  const f = fixture();
  f.makeGrid(0);

  assert.doesNotThrow(() => f.render());
  assert.equal(f.nav, undefined);
});

test('selecciona inicialmente el primer personaje', () => {
  const f = fixture();
  f.render();

  assert.equal(f.grid.children[0].hidden, false);
  assert.equal(f.grid.children[1].hidden, true);

  assert.deepEqual(
    f.grid.children[0].children.map(page => page.hidden),
    [false, true, true, true]
  );
});

test('permite cambiar de personaje', () => {
  const f = fixture();

  f.render().team[1].onclick();

  assert.equal(f.grid.children[0].hidden, true);
  assert.equal(f.grid.children[1].hidden, false);
});

test('permite cambiar de ficha y restaura el foco', () => {
  const f = fixture();

  f.render().tabs[3].onclick();

  assert.deepEqual(
    f.grid.children[0].children.map(page => page.hidden),
    [true, true, true, false]
  );

  assert.deepEqual(
    f.calls.at(-1),
    ['focus', {preventScroll: true}]
  );
});

test('cada personaje conserva su propia ficha', () => {
  const f = fixture();

  f.render().tabs[3].onclick();
  f.nav.team[1].onclick();

  assert.equal(f.grid.children[1].children[0].hidden, false);

  f.nav.team[0].onclick();

  assert.equal(f.grid.children[0].children[3].hidden, false);
});

test('conserva la ficha al volver a renderizar', () => {
  const f = fixture();

  f.render().tabs[3].onclick();
  f.makeGrid(2);
  f.render();

  assert.equal(f.grid.children[0].children[3].hidden, false);
});

test('cambiar de clase reinicia la ficha del personaje', () => {
  const f = fixture();

  f.render().tabs[3].onclick();

  f.first.cls = 'arcanista';
  f.makeGrid(2);
  f.render();

  assert.equal(f.grid.children[0].children[0].hidden, false);
});

test('selecciona automaticamente un nuevo integrante', () => {
  const f = fixture();

  f.render();

  f.setDraft([
    f.first,
    f.second,
    {name: 'Third', cls: 'barbaro', level: 1}
  ]);

  f.makeGrid(3);
  f.render();

  assert.equal(f.grid.children[2].hidden, false);
});

test('el creador y el refugio conservan selecciones independientes', () => {
  const f = fixture();

  f.render(true).team[1].onclick();

  f.makeGrid(2);
  f.render(false);

  assert.equal(f.grid.children[0].hidden, false);

  f.makeGrid(2);
  f.render(true);

  assert.equal(f.grid.children[1].hidden, false);
});

test('el refugio consulta sus puntos de progresion', () => {
  const f = fixture();
  const nav = f.render(false);

  assert.match(nav.innerHTML, /<b> 5<\/b>/);
  assert.match(nav.innerHTML, /<b> 2<\/b>/);
  assert.match(nav.innerHTML, /Nivel 1/);

  assert.deepEqual(
    f.calls[0],
    ['grid', '#campbody .campgrid']
  );
});

test('actualizar el nombre modifica la navegacion', () => {
  const f = fixture();
  f.render();

  const input = f.grid.children[0].nameInput;

  input.input({target: {value: 'New name'}});

  assert.equal(f.nav.name.textContent, 'New name');

  input.input({target: {value: ''}});

  assert.equal(f.nav.name.textContent, 'Aprendiz');
});

test('la paginacion de escritorio muestra seis cartas', () => {
  const f = fixture();
  const list = f.openList();

  assert.equal(list.cards.filter(c => !c.hidden).length, 6);
  assert.equal(list.prev.disabled, true);
  assert.equal(list.next.disabled, false);

  list.next.onclick();

  assert.equal(list.cards.filter(c => !c.hidden).length, 3);
  assert.equal(list.prev.disabled, false);
  assert.equal(list.next.disabled, true);

  list.prev.onclick();

  assert.equal(list.cards.filter(c => !c.hidden).length, 6);
});

test('la paginacion movil muestra cuatro cartas', () => {
  const f = fixture();
  f.setWidth(600);

  const list = f.openList();

  assert.equal(list.cards.filter(c => !c.hidden).length, 4);
});

test('la busqueda ignora tildes y mayusculas', () => {
  const f = fixture();
  const list = f.openList();

  list.input.value = 'TECNICA';
  list.input.oninput();

  assert.equal(list.cards.filter(c => !c.hidden).length, 1);
  assert.equal(list.cards[0].hidden, false);
});

test('permite filtrar habilidades aprendidas', () => {
  const f = fixture();
  const list = f.openList();

  list.filter.selectedIndex = 1;
  list.filter.onchange();

  const visible = list.cards.filter(c => !c.hidden);

  assert.equal(visible.length, 5);
  assert.ok(visible.every(c => c.classList.contains('learned')));
});

test('permite filtrar habilidades sin aprender', () => {
  const f = fixture();
  const list = f.openList();

  list.filter.selectedIndex = 2;
  list.filter.onchange();

  const visible = list.cards.filter(c => !c.hidden);

  assert.equal(visible.length, 4);
  assert.ok(visible.every(c => !c.classList.contains('learned')));
});

test('una busqueda sin coincidencias desactiva la paginacion', () => {
  const f = fixture();
  const list = f.openList();

  list.input.value = 'nonexistent';
  list.input.oninput();

  assert.equal(list.cards.filter(c => !c.hidden).length, 0);
  assert.equal(list.label.textContent, 'Sin resultados');
  assert.equal(list.prev.disabled, true);
  assert.equal(list.next.disabled, true);
});

test('conserva la busqueda al volver a renderizar', () => {
  const f = fixture();
  const list = f.openList();

  list.input.value = 'TECNICA';
  list.input.oninput();

  f.makeGrid(2);
  f.render();

  const inserts = f.calls.filter(call => call[0] === 'insert');
  const controls = inserts.at(-1)[1];

  assert.equal(controls.fields[0].value, 'TECNICA');

  const cards = f.grid.children[0].children[1].cards;

  assert.equal(cards.filter(c => !c.hidden).length, 1);
});
