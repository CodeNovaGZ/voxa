// Genera tokens.css (variables CSS para la web) a partir de tokens.json.
import { readFileSync, writeFileSync } from 'node:fs';

const tokens = JSON.parse(readFileSync(new URL('./tokens.json', import.meta.url), 'utf8'));
const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([a-z])([0-9])/g, '$1-$2').toLowerCase();
const vars = (obj, indent) =>
  Object.entries(obj).map(([k, v]) => `${indent}--${kebab(k)}: ${v};`).join('\n');

const dark = (indent) => `${indent}color-scheme: dark;\n${vars(tokens.color.dark, indent)}`;

// Tema: por defecto sigue al sistema. <html data-theme="light|dark"> lo fija a mano
// (botón de tema del panel); el atributo gana sobre la preferencia del sistema.
const css = `/* Generado por packages/tokens/build-css.mjs desde tokens.json: no editar a mano. */
:root {
  color-scheme: light;
${vars(tokens.color.light, '  ')}
${Object.entries(tokens.radius).map(([k, v]) => `  --radius-${k}: ${v}px;`).join('\n')}
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
${dark('    ')}
  }
}

:root[data-theme="dark"] {
${dark('  ')}
}
`;
writeFileSync(new URL('./tokens.css', import.meta.url), css);
console.log('tokens.css generado');
