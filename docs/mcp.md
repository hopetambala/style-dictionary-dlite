# Connect dLite to an MCP client

Ask your assistant “Use dLite to look up Puente’s primary button and label in both modes. Give me the web and React Native names and check their contrast.” The assistant can get values directly from the installed catalog, even in a project without a custom brand.

## Connect without installing anything

In [Claude.ai connectors](https://claude.ai/settings/connectors), add a custom connector named dLite. For any remote client that supports Streamable HTTP, use the same URL.

```text
https://dlite-mcp.vercel.app/mcp
```

No credentials are required. Enable dLite and ask for the available themes. Remote access includes only the three catalog tools. Keep file paths and private project data in the local integration.

## Explore tokens in chat

With the 0.6.0 server, try “Use dlite_contrast for text-on-primary on action-primary in puente/default, light mode. Show the interactive explorer.” In an [MCP Apps](https://modelcontextprotocol.io/extensions/apps/overview) host the contrast result opens a view with the selected theme, mode and color pair. An unfiltered report opens on the primary button. If a client has cached an older tool list, refresh its connection and start a new chat.

- Change either color, switch modes, or choose **Compare** to see a second brand. **Button text** evaluates normal text. **Control boundary** evaluates a non-text pair. The preview measures the selected combination even when it falls outside the predefined CLI report.
- Select either swatch to copy its value or copy CSS and React Native examples for a theme. When the host denies clipboard access, the text is selected for manual copying.
- Search by semantic name, CSS variable or native key. The [standalone playground](https://hopetambala.github.io/style-dictionary-dlite/mcp.html#explorer) runs the same view and labels it as a preview.
- The iframe contains only the public catalog, heading fonts and display logic. It can work offline after loading. Changing the view never writes files, sends follow-up tool calls or changes the original report. In a text-only client use the existing JSON text or structured result.

## Start from this checkout

Use Node.js 22.12 or newer. From a checkout that contains this implementation, run the following commands once.

```sh
npm ci
npm run build
node lib/cli.js mcp --help
```

Run the line for your client. Each command prints settings with absolute paths to Node and dLite. Replace the final dot with the path to your app if you want to check a different project. Omit `--root .` for catalog access alone.

```sh
node lib/cli.js mcp config codex --root .
node lib/cli.js mcp config claude --root .
node lib/cli.js mcp config cursor --root .
node lib/cli.js mcp config vscode --root .
node lib/cli.js mcp config generic --root .
```

Merge the generated entry into the appropriate file. Keep the other servers you already have. Machine-specific paths belong in local settings. Restart or reload the client and approve the server if prompted.

| Client | Where the settings go |
| --- | --- |
| [Codex](https://developers.openai.com/codex/mcp/) | Use the TOML section in `~/.codex/config.toml` or a trusted project’s `.codex/config.toml`. |
| [Claude Code](https://code.claude.com/docs/en/mcp) | Use the Claude JSON in project `.mcp.json`, or use the registration command below for local settings. |
| [Claude Desktop](https://modelcontextprotocol.io/docs/develop/connect-local-servers) | Use the Claude JSON in `claude_desktop_config.json` under developer settings. For a hosted connector use the endpoint URL. |
| [Cursor](https://cursor.com/docs/context/mcp) | Use the Cursor JSON in `.cursor/mcp.json` or `~/.cursor/mcp.json`. |
| [VS Code](https://code.visualstudio.com/docs/agent-customization/mcp-servers) | Use the VS Code JSON in `.vscode/mcp.json`. Its top-level property is `servers`. |
| Other MCP clients | The generic entry contains a command and argument array for stdio, or an HTTP transport and URL. Use the host’s own configuration format. |

Alternatively, register directly from a checkout in a macOS or Linux shell. Run only the line for your client. Avoid registering the same server twice.

```sh
codex mcp add dlite -- node "$PWD/lib/cli.js" mcp --root "$PWD"
claude mcp add --transport stdio dlite -- node "$PWD/lib/cli.js" mcp --root "$PWD"
```

### Install in a consuming app

Use dLite 0.5.5 or later and install the optional peers beside it. Replace `node lib/cli.js` in the examples with `npx dlite-tokens`. Regular token imports and catalog commands work without the MCP peers.

```sh
npm install style-dictionary-dlite-tokens "style-dictionary@^5.3.3"
npm install -D @modelcontextprotocol/server@^2.6.0 zod@^4.6.7
npx dlite-tokens mcp config cursor --root .
```

To test local changes, use `npm pack` after building this checkout and install the resulting tarball in the app along with `style-dictionary@^5.3.3`.

## Choose access at startup

| Tool | Matching CLI command | Minimum access |
| --- | --- | --- |
| `dlite_list_themes` | `list themes` | Catalog |
| `dlite_find_tokens` | `find tokens` | Catalog |
| `dlite_contrast` | `contrast` | Catalog |
| `dlite_check` | `check` | Local `--root` |
| `dlite_lint` | `lint` | Local `--root` |
| `dlite_build` | `build` | Local `--root` and `--allow-write` |
| `dlite_scaffold_brand` | `scaffold brand` | Local `--root` and `--allow-write` |
| `dlite_scaffold_component` | `scaffold component` | Local `--root` and `--allow-write` |

- **Catalog** uses only bundled releases. Pass an exact theme path such as `survivor/jungle` and a mode. Query by role, native key or CSS variable. To page through all tokens, pass `query: "*"` with a numeric `offset` and a `limit` of 1–50. Contrast checks cover the [dLite pair list](../build/a11y/contrast.ts).
- **Project checks** read project-relative paths and apply defaults from the root’s [dlite.config.json](../preview/cli.html#config). Explicit arguments win. Check compares expected files in a temporary build. Lint evaluates one generated stylesheet per call. A successful diagnostic can return `passed: false` with actionable findings.
- **Writes** require a trusted local project. For example, use `node lib/cli.js mcp config claude --root ./my-app --allow-write`. Scaffolds refuse existing destinations. Build replaces generated outputs. A staged build keeps temporary files out of the target. Review diffs before committing. Avoid concurrent external edits during builds.
- **Limits** include 2 MiB per checked input file, no symlink traversal, no multiply linked files, and up to 100 displayed differences per check. The CLI continues to support its ordinary paths independently. The server returns JSON in both text and structured results.

## Serve the catalog over Streamable HTTP

From a built checkout, start the server with `node lib/cli.js mcp --http`. In a consuming app, also install `@modelcontextprotocol/node@^2.1.3`. The default endpoint is `http://127.0.0.1:8080/mcp`. Run the following in another terminal to check it and print settings.

```sh
node --import tsx scripts/verify/endpoint.ts http://127.0.0.1:8080/mcp
node lib/cli.js mcp config codex --url http://127.0.0.1:8080/mcp
```

Use `--port` or `PORT` to choose the port. Requests with a browser Origin require an exact matching `--origin https://your-client.example`. Repeat the flag for multiple origins. The endpoint serves public catalog data without authentication. It has no project tools. The server limits request bodies to 64 KiB and accepts 600 MCP requests per minute per instance. `/healthz` returns the package version.

### Update the public catalog on Vercel

From a clean, built checkout of the published release tag, run the following commands with the Vercel CLI signed into the project owner account. The function uses the exact npm release and direct peer versions from the lockfile. The deployment is separate from npm publication. Check the health version and all three tools after deploying.

```sh
host=$(mktemp -d)
vercel link --cwd "$host" --project dlite-mcp --yes
node deploy/vercel.mjs "$host"
vercel deploy --cwd "$host" --prebuilt --archive=tgz --prod
curl --fail https://dlite-mcp.vercel.app/healthz
node --import tsx scripts/verify/endpoint.ts https://dlite-mcp.vercel.app/mcp
```

### Host your own copy

[Claude.ai connectors](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) need an externally reachable HTTPS endpoint. This repo includes a [container](../deploy/mcp.Dockerfile) for a service such as [Cloud Run](https://docs.cloud.google.com/run/docs/host-mcp-servers). GitHub Pages continues to serve documentation.

```sh
docker build -f deploy/mcp.Dockerfile -t dlite-catalog .
docker run --rm -p 127.0.0.1:8080:8080 dlite-catalog
```

For a hosted release, push the tested image to the chosen registry, deploy its immutable digest with HTTPS termination, and verify `https://your-host.example/mcp` from outside the deployment network using the endpoint check above. Retain the previous revision for rollback. Put any private data behind a separate authorization design.

## Troubleshooting

- **Server appears idle** — stdio waits for protocol messages. Use `mcp config` to generate settings or connect with an MCP client. Do not wrap a stdio server in a command that prints a startup banner.
- **Unknown command or module** — rebuild the checkout, check `--help`, and install the peers next to the package being launched. Regenerate settings after moving the project or changing Node installations.
- **Missing tools** — three tools means catalog access. Five means project checks. Eight includes writes. Restart the server after changing startup flags or rebuilding the bundled catalog.
- **HTTP 403** — check the browser Origin and loopback hostname. Use the actual hosted URL for a cloud connector. A legacy SSE-only client needs a compatible transport.

## Verification record

Tests on 2027-01-01 UTC used isolated client settings and a locally installed tarball. HTTP ran on loopback.

| Client | Verified behavior |
| --- | --- |
| Codex CLI 0.180.0-alpha.5.1 app-server | Called all eight tools over stdio, including both scaffolds, build, check and lint. Queried the catalog and rejected an unknown theme over both transports. |
| Claude Code 2.1.358 | Connected to stdio and HTTP using `claude mcp list`. |
| Cursor Agent 2026.12.29-c9d2c23 | Discovered all eight tools with writes enabled, five on a read-only project and three over HTTP. |
| VS Code 1.151.1 | Accepted the generated stdio and HTTP registrations in an isolated profile through its CLI. |
| MCP Inspector 2.21.0 | Called catalog tools using stdio and HTTP. |
| TypeScript SDK 2.6.0 | Automated contract tests exercised legacy and modern connections, schemas, returned values and access boundaries. |

The Claude.ai web connector ran all three public tools in 0.5.5. Interactive rendering is a separate check from tool discovery.
