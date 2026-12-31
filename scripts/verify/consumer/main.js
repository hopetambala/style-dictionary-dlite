import 'style-dictionary-dlite-tokens/web/puente/default/variables.css';
import 'style-dictionary-dlite-tokens/web/puente/default/reset.css';
import 'style-dictionary-dlite-tokens/web/puente/default/components.css';
import catalog from 'style-dictionary-dlite-tokens/web/manifest.json';
import { tokens } from 'style-dictionary-dlite-tokens/rn/puente/default';

document.querySelector('output').textContent = JSON.stringify({
  themes: catalog.brands.length,
  text: tokens.light.tkDliteSemanticColorTextPrimary,
});
