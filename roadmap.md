# dLite roadmap

Make dLite an interactive design system people can use inside their AI assistant. A designer should be able to compare palettes, preview a component and check contrast in a conversation. A developer should be able to take the same tokens into a web or React Native project and reproduce the result from the CLI.

This roadmap builds on [Philipp Schmid’s article about MCP in 2027](https://www.philschmid.de/mcp-2027). The versions below are planning targets. See the [changelog](CHANGELOG.md) for shipped changes and the [MCP guide](docs/mcp.md) for current setup.

## Starting point

- **Shared implementation.** The [command registry](cli/src/registry.ts) connects the CLI and MCP to the same token data and operations. Tools declare input and output schemas and return versioned structured results with a JSON text fallback.
- **Two access levels for projects.** Local stdio provides five tools with a project root and eight with explicit write access. The stateless [hosted catalog](https://dlite-mcp.vercel.app/mcp) exposes only theme discovery, token lookup and contrast over Streamable HTTP.
- **Cross-client testing.** Codex, Claude.ai, Claude Code, Cursor and VS Code have been tested to different depths. The Claude.ai test on 0.5.5 took five calls to identify Puente’s theme, look up its primary button fill and check label contrast in both modes. That workflow is our benchmark.
- **A working interface.** The [playground](https://hopetambala.github.io/style-dictionary-dlite/mcp.html#playground) already lets people explore the catalog and try sample project operations in a browser.

## Release sequence

| Target | Priority | Outcome |
| --- | --- | --- |
| 0.6.0 | Highest | Explore tokens and preview components inside compatible MCP clients. |
| 0.7.0 | High | Resolve, compare and audit tokens across themes and modes in fewer calls. |
| 0.8.0 | High | Distribute reusable design-system workflows as skills. |
| 0.9.0 | High | Improve discovery, monitoring and release reliability. |
| 1.0.0 | High | Publish stable contracts and compatibility guarantees. |
| Future | Medium | Notify agents about changes when a real workflow needs continuous monitoring. |

**Start release automation now.** npm publishing and hosted deployment are separate steps. Automating the handoff can proceed alongside 0.6.0, with monitoring and recovery work continuing through 0.9.0.

## 0.6.0 · Interactive token explorer

> Show me Puente’s tokens and help me choose an accessible primary button.

Reuse the [playground interface](preview/mcp.ts) and [data preparation](preview/playground-data.ts) to build an [MCP App](https://modelcontextprotocol.io/extensions/apps/overview). Start with a button preview that updates when the user changes the theme, mode, fill or label.

- [ ] Show copyable color swatches, typography samples and component previews.
- [ ] Compare brands side by side and switch between light and dark modes.
- [ ] Display the measured ratio, applicable threshold and pass or fail result alongside each color pair. Keep the result readable without color alone.
- [ ] Provide copyable CSS, React Native and Tailwind examples derived from the selected tokens.
- [ ] Keep the standalone playground and structured text results usable when a client cannot render an embedded view.

**Release check.** Run the Puente example in an app-capable client and a text-only client. Verify that both agree with the CLI on names, values and contrast. Test keyboard navigation and narrow layouts. The embedded view must respect the server’s access level.

## 0.7.0 · Batch operations and token metadata

Give clients enough information to combine results programmatically. Keep individual lookups available for simple questions.

| Proposed command | Proposed MCP tool | Result |
| --- | --- | --- |
| `compare themes` | `dlite_compare_themes` | Selected tokens across brands and modes, with differences highlighted. |
| `audit contrast` | `dlite_audit_contrast` | A summary across themes and modes with details for failing pairs. |
| `resolve tokens` | `dlite_resolve_tokens` | Exact values and platform names for a list of tokens, with missing entries identified. |
| `describe token` | `dlite_describe_token` | Semantic purpose, inheritance, aliases and platform equivalents. |
| `diff tokens` | `dlite_diff_tokens` | Added, removed and changed tokens between two releases. |

- [ ] Define predictable ordering, batch limits, pagination and per-item errors. Include release identifiers in results.
- [ ] Preserve platform-specific units and types. Let clients request summaries or failures without loading an entire catalog.
- [ ] Make the Puente benchmark possible in three calls or fewer, including discovery. Compare response size and correctness against the five-call baseline.

**Release check.** A batch must agree with the equivalent individual calls. Test mixed valid and missing tokens, both modes, pagination boundaries and an upgrade with known changes.

## 0.8.0 · Design-system skills

Maintain one source for each workflow. Publish it as a conventional `SKILL.md` and through the [MCP Skills extension](https://modelcontextprotocol.io/seps/2640-skills-extension) where supported. Let clients discover short descriptions and load full instructions on demand.

| Proposed skill | What it helps someone do |
| --- | --- |
| `dlite-create-brand` | Create a brand using inheritance and intentional overrides. |
| `dlite-build-component` | Build a component with semantic tokens and verify both modes. |
| `dlite-accessibility-audit` | Identify failing pairs across themes and verify proposed fixes. |
| `dlite-migrate` | Replace hardcoded styles with matching tokens and flag ambiguous matches. |
| `dlite-react-native` | Choose native keys, types and platform-appropriate values. |
| `dlite-design-review` | Find inconsistencies in token usage, spacing, typography and color. |

**Release check.** Exercise each skill against a sample project. Verify that the standalone and MCP versions describe the same workflow, use registered tools and explain when a step needs local write access.

## 0.9.0 · Discovery, monitoring and deployment

- [ ] Extend the [release workflow](.github/workflows/publish.yml) to deploy the exact verified npm version to the public MCP endpoint. Check the hosted version and catalog results against the released CLI before declaring success.
- [ ] Keep the previous working deployment available for rollback. Allow a failed hosted deployment to be retried without republishing npm.
- [ ] Monitor availability, latency, error rates and aggregate usage by tool and version. Exclude prompts, raw tool arguments, project paths and token values from telemetry.
- [ ] Publish setup details in relevant MCP registries and keep tool descriptions and endpoint information current.
- [ ] Maintain a client compatibility table covering registration, discovery, calls and optional extensions. Automate repeatable checks and record manual end-to-end checks separately.

**Release check.** Rehearse a mismatched hosted version and a failed deployment. Verify detection, recovery and the public endpoint from outside the deployment environment.

## 1.0.0 · Stable public contracts

Document the compatibility guarantees for token names and values, CSS and React Native exports, TypeScript APIs, CLI flags and JSON, MCP schemas and errors. Define how breaking changes, deprecations and migrations will be communicated.

**Release check.** Upgrade representative consumer projects from the previous supported release. Verify that documented workflows still work, intentional changes have migration examples and clients without optional MCP extensions retain core functionality.

## Future · Events and continuous monitoring

Start when a consumer needs an assistant to respond to changes while the user is away. Candidate events include a token change, contrast regression, stale generated files, an npm release or use of a deprecated token in an application.

A first pilot could notify an assistant when a release changes a token, identify affected components and propose a fix. Keep project inspection local or explicitly authorized. Verify event sources, deduplicate deliveries and let users unsubscribe. Receiving an event must never grant write access.

## How we build and verify each milestone

Keep token logic in the shared TypeScript implementation. Add operations to the command registry, expose them through CLI and MCP adapters, and let apps and skills consume those contracts.

1. **Red.** Add a failing [contract test](__tests__/mcp-contract.test.ts) for the intended behavior. Confirm the failure identifies the missing capability or mismatch.
2. **Green.** Implement the shared behavior and update the affected interfaces, examples and guides. Compare token outputs, CLI JSON, MCP structured results and the text fallback.
3. **Refactor.** Remove duplication while preserving the fixtures. Check that a deliberate mismatch in any affected layer fails the suite.
4. **Verify.** Run `npm run test:contracts` and the [project checks](CONTRIBUTING.md#build-commands). Exercise the installed package and both transports. For a hosted release, run the [endpoint check](scripts/verify/endpoint.ts) from a built checkout of the same release.

## End-to-end goal

> Create a brand for my coffee shop. Show me three palettes, let me preview them, check accessibility and generate design tokens for my web and mobile apps.

The user previews and selects a palette in chat, sees the contrast results and approves a local build. The generated CSS and React Native values match the preview and pass the same checks in CI.
