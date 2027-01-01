# dLite MCP implementation plan

**Implementation status.** The source checkout implements all eight tools over local stdio and the three catalog tools over Streamable HTTP. The original plan below records the design and release criteria. See the [setup guide and verification matrix](mcp.md) for current commands. The npm release and the public Vercel catalog at `https://dlite-mcp.vercel.app/mcp` use separate deployment steps.

The first demo should work in every target client. Ask “Which tokens should I use for a Puente primary button on web and React Native, and does its label pass contrast in both modes?” The answer should come from the installed or hosted release, with its version, exact token names, values and measured ratios.

## What to take from Google

The [Google MCP repository](https://github.com/google/mcp/tree/76a6728fd4ffca8831c446d50ccc6262e2505fbb) is a directory of servers, client examples and hosting guidance. Its three examples consume existing services. dLite needs to provide the tools. Use the [official TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) for the protocol implementation. Local users need no Google account, model key, ADK or database.

| Reference | Decision for dLite |
| --- | --- |
| [Angular CLI MCP](https://github.com/angular/angular-cli/blob/main/packages/angular/cli/src/commands/mcp/cli.ts), linked from Google’s directory | Add an MCP startup mode to the existing executable. Select allowed tools and the project root at launch. |
| [Launch My Bakery](https://github.com/google/mcp/blob/76a6728fd4ffca8831c446d50ccc6262e2505fbb/examples/launchmybakery/adk_agent/mcp_bakery_app/tools.py) | Let a client combine small tools. Discovery, token lookup and contrast should each work independently. |
| [Pet Passport](https://github.com/google/mcp/blob/76a6728fd4ffca8831c446d50ccc6262e2505fbb/examples/petpassport/petpassport/agent.py) | Pass exact identifiers between calls. Return paths such as `survivor/jungle` and reject unknown combinations instead of guessing defaults. |
| [Allstrides migration lab](https://github.com/google/mcp/blob/76a6728fd4ffca8831c446d50ccc6262e2505fbb/examples/allstrides/full_stack_app_migration_lab.md) and [Cloud Run hosting](https://docs.cloud.google.com/run/docs/host-mcp-servers) | Document client registration and a discovery check. Use a separate Cloud Run service for Streamable HTTP. Keep GitHub Pages static. |

## Tool contract

Use standard [MCP tools](https://modelcontextprotocol.io/specification/latest/server/tools) for every essential action. A client only needs to discover and call tools. Prompts, resources, rich UI, client-provided roots and vendor-specific skills are optional enhancements.

| Proposed tool | Input | Result | Available in |
| --- | --- | --- | --- |
| `dlite_list_themes` | Optional brand | Published theme paths, labels, modes and import paths | Both |
| `dlite_find_tokens` | Theme path, mode, query, optional limit and offset | Exact matches first, then related CSS names, native keys, platform values and imports | Both |
| `dlite_contrast` | Theme path, mode, optional foreground and background token names | Evaluated pairs, ratios, thresholds and failures | Both |
| `dlite_lint` | `css` | Missing colors and failing pairs for one project stylesheet | Local |
| `dlite_check` | `brand`, `out` | Missing or changed generated files, without changing project files | Local |
| `dlite_scaffold_brand` | `name`, `out`, optional `template` | Created token file | Local with writes enabled |
| `dlite_scaffold_component` | `name`, `out`, optional `template` | Created HTML and CSS directory | Local with writes enabled |
| `dlite_build` | `brand`, `out` | Brands built and output directory for web and React Native | Local with writes enabled |

**Example to verify against 0.5.4.** For `puente/default`, look up `action-primary` and `text-on-primary`. Use `var(--tk-dlite-semantic-color-action-primary)` on web and `tokens[mode].tkDliteSemanticColorActionPrimary` in React Native. The expected values below come from the generated files and dLite’s ratio formatter.

| Mode | Button fill | Label | Label contrast |
| --- | --- | --- | --- |
| Light | `#1b5fdb` | `#ffffff` | 5.66:1 · AA |
| Dark | `#70a1fc` | `#161616` | 7.05:1 · AAA |

Return versioned, bounded JSON objects in `structuredContent` and the same serialized JSON in text for clients that only read text. Use strict input and output schemas. Return completed checks with `passed` and findings even when a check fails. Use `isError` for execution failures such as unreadable files. Let the SDK handle protocol errors. Include relative paths and useful corrections, omit stacks and private paths.

## Implementation sequence

### 1. Ship the same read tools over both transports

- Add a server factory and separate transport entry points under `cli/src/mcp/`. In [cli.ts](../cli/src/cli.ts), dispatch `dlite-tokens mcp` before normal command parsing and printing. Keep the long-running server outside the five-command [registry](../cli/src/registry.ts) so it can never register itself as a tool. Reserve stdout for MCP traffic and log to stderr.
- Use `@modelcontextprotocol/server` v2 and `zod` v4 as lazy-loaded [optional peers](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#peerdependenciesmeta) plus development dependencies. Use `@modelcontextprotocol/client` in tests. Keep one npm package, one executable and no mandatory MCP install for token consumers. Keep `@modelcontextprotocol/node` in the HTTP service build. Add an actionable install message when peers are missing. Update the exact peer assertion in [package-contents.test.ts](../__tests__/package-contents.test.ts).
- Build the catalog from the package’s `dist/web/manifest.json` and actual mode files. Restrict lookups to catalog entries. Index each theme separately, using the existing [web](../build/transforms/brand-tier-kebab.ts) and [native](../build/transforms/brand-tier-camel.ts) naming rules and each platform’s emitted values. Read only trusted packaged native exports. Never import project JavaScript. Reuse [contrast.ts](../build/a11y/contrast.ts) for the approved pair list and thresholds.
- Test identical catalog results over stdio and loopback HTTP. In 0.5.4, seven themes across two modes yield 5,816 web/native key pairs, with 415–417 per combination. Check every mapping, including Puente’s `spacing-400` at `1rem` versus native `16`. Test an absent token and a failing contrast pair as well as passing cases. Preserve the [existing brand-specific CI gates](../__tests__/contrast.test.ts).

### 2. Connect local projects to all five CLI handlers

- Start in catalog-only mode without a root. A host-supplied `--root` adds lint and check. Only `--root` together with `--allow-write` adds build and scaffolds. The HTTP entry point always registers just the three catalog tools. Enforce the same policy at invocation.
- Map an explicit allowlist to `registry[name].run()`. Derive required fields, descriptions and template enums from registry metadata. Keep quiet mode. Reuse [defaultsFor](../cli/src/config.ts) for the root’s `dlite.config.json`, including check inheriting build settings. Allow configured paths to be omitted from inputs, apply explicit overrides, then validate the merged values. Never spawn a shell.
- Restrict paths, including configuration defaults, to the chosen project. Check canonical paths, symlinks and nested destinations. Limit inputs by file type and size. Preserve exclusive scaffold creation. Serialize writes to the same output. Stage builds privately and copy only compiler-owned files into validated destinations. The [native generator](../build/generate.ts) removes a temporary subtree, so keep that operation inside staging. Never run [the repository build](../build/index.ts) from MCP because it deletes `dist/`.
- Test a fresh project through scaffold → build → check → lint both modes. Change a generated file and verify check reports drift without repairing it. Test blocked writes, traversal, symlinks, repeated scaffold calls and unrelated file preservation.

### 3. Make the catalog reachable from hosted clients

- Package a stateless `/mcp` endpoint with a pinned dLite release. Start with public npm data only, no project paths, uploads, credentials or remote writes. Include the package version in each response so clients can spot differences from their local install.
- Deploy a staging container to Cloud Run when hosting is authorized. Apply [Streamable HTTP origin validation](https://modelcontextprotocol.io/specification/latest/basic/transports/streamable-http), HTTPS, request and result limits, timeouts and rate limits. Verify the endpoint from outside the deployment network. Keep the prior revision available for rollback.
- If private catalogs become necessary, add [MCP authorization](https://modelcontextprotocol.io/specification/latest/basic/authorization) and tenant isolation before accepting private data. Remote builds would need a separate file transfer and artifact design.

### 4. Prove client compatibility and release

These are **proposed setup examples** for a future release. In a project with that version of dLite installed, add the MCP peers once and run the registration command for the chosen client. These macOS and Linux examples enable project checks with writes disabled.

```sh
npm install -D @modelcontextprotocol/server@2 zod@4
codex mcp add dlite -- node "$PWD/node_modules/style-dictionary-dlite-tokens/lib/cli.js" mcp --root "$PWD"
claude mcp add --transport stdio dlite -- node "$PWD/node_modules/style-dictionary-dlite-tokens/lib/cli.js" mcp --root "$PWD"
```

| Client | Connection to verify |
| --- | --- |
| [Codex](https://developers.openai.com/codex/mcp/) and [Claude Code](https://code.claude.com/docs/en/mcp) | Test the two commands above, then repeat the catalog demo with the HTTPS URL. Test write opt-in in a disposable local project. |
| [Claude Desktop](https://modelcontextprotocol.io/docs/develop/connect-local-servers) | Configure `mcpServers.dlite` with command `node` and the same arguments as absolute paths. Also try the remote connector. |
| [Claude.ai](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) | Add the public HTTPS endpoint on port 443 as a custom connector. Verify the three catalog tools from Claude’s infrastructure. |
| [VS Code](https://code.visualstudio.com/docs/agent-customization/mcp-servers) and other MCP clients | Publish the command, argument array and URL independently of client configuration syntax. Test at least one additional editor and a generic SDK client. |

**Release criteria**

1. In CI, exercise both [SDK protocol generations](https://ts.sdk.modelcontextprotocol.io/v2/protocol-versions.html) over both transports. Test discovery, tool listing, calls, errors, text fallback, clean shutdown and tool visibility for each permission level. A write tool must also fail when called directly in read-only mode.
2. Run the existing build, type, Vitest and browser checks. Extend [npm verification](../scripts/verify/npm.ts) with fresh installs both with and without MCP peers. Launch the packed executable outside the checkout. Compare catalog results for the same release across local and hosted instances.
3. Record client versions, transport, date and pass/fail for the demo and an unknown theme. Publish only verified combinations. A client must support MCP tool calls and at least one offered transport. Legacy SSE-only clients are outside the first release.
4. Add setup and troubleshooting to the [CLI guide](../preview/cli.html) as a separate section. Keep the [generated command examples](../preview/commands.ts) finite. Update the [homepage](../preview/index.html), [mobile navigation test](../__tests__/home.browser.ts) and [README roadmap](../README.md#roadmap) as each capability ships.
