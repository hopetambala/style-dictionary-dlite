import { registry } from '@dlite/cli';

type Command = keyof typeof registry;
type Guide = { result: string; intro: string; example: string; body: string };

// Each key must exactly match a registry command, including subcommands.
export const commandGuides = {
  'list themes': {
    result: 'Bundled themes',
    intro: 'List the paths, modes and platform imports in your installed version. Omit <code>--brand</code> to list all brands.',
    example: 'npx dlite-tokens list themes --brand survivor',
    body: '<p>Use an exact path from the JSON result, such as <code>survivor/jungle</code>, with the token and contrast commands.</p>',
  },
  'find tokens': {
    result: 'Web and native values',
    intro: 'Search a bundled theme by name, CSS custom property or native key. The JSON includes the value and import for each platform.',
    example: 'npx dlite-tokens find tokens --theme puente/default --mode dark --query action-primary --limit 5 --offset 0',
    body: '<p>Use <code>--query="*"</code> for all tokens, or <code>--query=--tk-dlite-semantic-spacing-400</code> for a variable. Pages default to 20 results and allow up to 50.</p>',
  },
  contrast: {
    result: 'Contrast ratios',
    intro: 'Measure a semantic pair in a bundled theme. Omit the color filters to evaluate every dLite pair.',
    example: 'npx dlite-tokens contrast --theme puente/default --mode light --foreground text-on-primary --background action-primary',
    body: '<p>The JSON report includes thresholds, ratios and <code>passed</code>. Use <a href="#lint">lint</a> to make a project stylesheet fail CI.</p>',
  },
  'scaffold brand': {
    result: 'New token file',
    intro: `Create a JSON file in the directory given by <code>--out</code>. The optional <code>--template global</code> selects the only bundled brand template. List templates without passing a name or output flags.`,
    example: `npx dlite-tokens scaffold brand --list-templates
npx dlite-tokens scaffold brand acme --out brand --template global`,
    body: `
        <p>The new brand inherits the global defaults. Its empty overrides give you two working modes. See <a href="./design-system.html#custom-brand">Customize a brand</a> for an example color override.</p>
        <pre data-file="brand/acme.tokens.json"><code>{
  "acme": {
    "$extends": "{global}",
    "themes": {
      "default": {
        "modes": { "light": {}, "dark": {} }
      }
    }
  }
}</code></pre>
        <p>Avoid names used by bundled brands and the reserved tiers <code>global</code>, <code>primitive</code> and <code>semantic</code>. Both scaffold commands refuse to overwrite existing work.</p>`,
  },
  'scaffold component': {
    result: 'HTML and CSS',
    intro: `Create a component directory with a plain HTML fragment and a stylesheet. Use the same lowercase naming rules as a brand. The optional <code>--template html</code> is the default.`,
    example: `npx dlite-tokens scaffold component --list-templates
npx dlite-tokens scaffold component order-card --out src/components --template html`,
    body: `
        <p>Load the <a href="./design-system.html#web">theme variables</a> and <code>src/components/order-card/order-card.css</code>. Place the contents of <code>order-card.html</code> from the same folder in your page. The generated class already uses semantic padding, radius, foreground and surface tokens.</p>`,
  },
  'build': {
    result: 'Web and native files',
    intro: `Pass a token JSON file to <code>--brand</code> and the output root to <code>--out</code>. dLite resolves inheritance and writes each theme in each top-level brand. It creates directories and overwrites generated files, leaving unrelated files in place.`,
    example: `npx dlite-tokens build --brand brand/acme.tokens.json --out brand/generated`,
    body: `
        <h3>What gets written</h3>
        <ul>
          <li><code>web/acme/default/</code> contains <code>variables.css</code>, <code>variables.dark.css</code>, the reset, utilities, primitives, semantics and components.</li>
          <li><code>rn/acme/default/</code> contains <code>index.js</code>, <code>light.js</code>, <code>dark.js</code> and their TypeScript declarations.</li>
          <li><code>web/custom-media.css</code> and <code>web/breakpoints.json</code> contain shared breakpoints.</li>
        </ul>
        <p>Supply your own fonts. Custom builds leave the package manifest unchanged. Load these files from your local output or <a href="./design-system.html#api">call the compiler from JavaScript</a>.</p>
        <pre data-file="src/main.js"><code>import '../brand/generated/web/acme/default/variables.css';
import '../brand/generated/web/acme/default/components.css';</code></pre>`,
  },
  'check': {
    result: 'Missing or changed files',
    intro: `Compare the expected output for <code>--brand</code> with the files in <code>--out</code>. The compiler builds in a temporary directory and compares each expected file byte for byte. It ignores extra files and leaves your output untouched.`,
    example: `npx dlite-tokens check --brand brand/acme.tokens.json --out brand/generated`,
    body: `
        <p><code>Missing</code> means an expected path is absent. <code>Changed</code> means its contents differ. Check the paths, rebuild locally and review the diff before committing.</p>`,
  },
  'lint': {
    result: 'Contrast errors',
    intro: `Point <code>--css</code> at one generated variables stylesheet. dLite reads semantic hex colors, reports missing values and tests foreground and background pairs. Run it once per mode and theme.`,
    example: `npx dlite-tokens lint --css brand/generated/web/acme/default/variables.css
npx dlite-tokens lint --css brand/generated/web/acme/default/variables.dark.css`,
    body: `
        <p>For a failing pair, compare the reported ratio with the required ratio. Edit the source token, rebuild and rerun both modes. The <a href="./contrast.html">contrast report</a> shows the same checks for bundled brands.</p>`,
  },
} satisfies Record<Command, Guide>;

export function assertGuideCoverage(commands: object, guides: Record<string, Guide> = commandGuides) {
  const missing = Object.keys(commands).filter(name => !Object.hasOwn(guides, name));
  const retired = Object.keys(guides).filter(name => !Object.hasOwn(commands, name));
  if (missing.length || retired.length) {
    throw new Error(`CLI documentation mismatch. Missing guides: ${missing.join(', ') || 'none'}. Retired guides: ${retired.join(', ') || 'none'}.`);
  }
  for (const [name, guide] of Object.entries(guides)) {
    const usage = 'npx dlite-tokens ' + name;
    const hasExample = guide.example.split('\n').some(line => line === usage || line.startsWith(usage + ' '));
    if (!guide.result.trim() || !guide.intro.trim() || !hasExample) {
      throw new Error('Incomplete guide: ' + name + '. Include the result, an explanation and an example invocation.');
    }
  }
}

export function renderCommands(html: string) {
  assertGuideCoverage(registry);
  const guides = Object.keys(commandGuides) as Command[];
  const rows: string[] = [];
  const sections: string[] = [];
  for (const name of guides) {
    const { intro, example, body, result } = commandGuides[name];
    const id = name.replaceAll(' ', '-');
    const inputs = Object.entries(registry[name].fields)
      .filter(([, field]) => typeof field === 'string' && field !== 'optional')
      .map(([key, field]) => field === 'argument' ? key : '--' + key);
    rows.push(`<tr><td><a href="#${id}">${name}</a></td><td>${inputs.join(', ') || 'None'}</td><td>${result}</td></tr>`);
    sections.push(`<section id="${id}" data-command="${name}"><h2>${name}</h2>
        <p>${intro}</p>
        <pre><code>${example}</code></pre>${body}
      </section>`);
  }
  return html.replace('<!-- command rows -->', () => rows.join('\n'))
    .replace('<!-- command guides -->', () => sections.join('\n'));
}
