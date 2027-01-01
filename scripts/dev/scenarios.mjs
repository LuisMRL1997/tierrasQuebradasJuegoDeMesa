import { buildScenario, scenarioDescriptions } from './scenario-state.mjs';

const args = process.argv.slice(2);
try {
  if (!args.length || args[0] === '--list' || args[0] === '--help') {
    console.log('Uso: node scripts/dev/scenarios.mjs <escenario> [--seed <semilla>]');
    for (const [id, description] of Object.entries(scenarioDescriptions)) console.log(id + ': ' + description);
    console.log('Para abrir cualquiera de ellos: python scripts/dev/open-scenario.py <escenario>');
  } else {
    if (args.length !== 1 && (args.length !== 3 || args[1] !== '--seed' || !args[2])) throw new Error('Argumentos no válidos.');
    const game = buildScenario(args[0], args[2]);
    console.log(JSON.stringify(game));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
