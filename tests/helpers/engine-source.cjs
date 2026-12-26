const fs = require('node:fs');
const path = require('node:path');

function readEngineSource(root) {
  return fs.readFileSync(path.join(root, 'js', 'game.mjs'), 'utf8')
    .replace(/^import \* as \w+ from '\.\/systems\/[^']+';\r?\n/gm, '')
    .replace(/^import \{[^}]+\} from '\.\/systems\/[^']+';\r?\n/gm, '')
    .replace(/^import \{[^}]+\} from '\.\/(?:data|ui)\/[^']+';\r?\n/gm, '')
    .replace(/^export function createGame\(platform\) \{\r?\n/m, '')
    .replace(/\n\/\/ END LEGACY ENGINE[\s\S]*$/, '');
}

module.exports = { readEngineSource };
