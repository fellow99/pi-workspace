[中文](./README_zh.md) | English

---

# Pi Desktop Workspace

> A single-repo workspace aggregating every project required to ship [Pi](https://github.com/earendil-works/pi) (an
> extensible agent harness) and its browser UI [Pi Web](https://github.com/agegr/pi-web) as desktop apps across
> Windows, macOS, Linux, HarmonyOS and Android, in **four** product forms:
> **Pi Desktop** (Electron shell · Windows / macOS / Linux) ·
> **Pi Desktop · Electron on HarmonyOS Edition** (`pi-desktop-hos`) ·
> **Pi Desktop · HarmonyOS Edition** (`pi-desktop-ark`, ArkWeb + a real in-process Node runtime from the `@fellow99/node-bridge` + `@fellow99/node-runtime` ohpm packages) ·
> **Pi Desktop · Android Edition** (`pi-desktop-android`, system WebView + an in-process Node runtime from the `aosp-node-bridge` + Maven Central `node-runtime`).
> The upstream repositories, the runtimes and the brand material sit side by side as **git submodules plus plain
> sibling directories**, so the workspace layout reproduces the exact sibling-directory structure each wrapper's build
> scripts expect (`../pi`, `../pi-web`, `../assets`, `../harmonypc-electron`).

---

## What is this

`Pi` is an upstream open-source, extensible agent harness (MIT, [earendil-works/pi](https://github.com/earendil-works/pi))
with four integration entry points — CLI / RPC / JSON / SDK. `Pi Web` is its community browser UI (MIT,
[agegr/pi-web](https://github.com/agegr/pi-web)) where **a single Node process serves both the SPA and `/api/*`**, and
the agent is created inside that process. Four wrapper projects move this whole stack onto the desktop
(the HarmonyOS Edition's Node runtime ships as two ohpm packages, `@fellow99/node-bridge` + `@fellow99/node-runtime`; the Android Edition uses `aosp-node-bridge` + the Maven Central `node-runtime` AAR):

- **`pi-desktop`** — an Electron desktop shell (Windows / macOS / Linux), Electron **43.7.9**: the main process hosts
  `pi-web`'s Next server (agent and `/api/*` included) **in-process**, and the renderer loads the official Pi Web UI
  from that same origin.
- **`pi-desktop-hos`** — **Pi Desktop · Electron on HarmonyOS Edition**: a HarmonyOS PC / tablet port built on the
  Electron-on-HarmonyOS runtime from `harmonypc-electron` (Electron **37.2.3** / Node **22.17.0**), packaged as a
  signable, distributable **HAP**.
- **`pi-desktop-ark`** — **Pi Desktop · HarmonyOS Edition**: the same product **without Chromium or Electron** — an
  ArkTS host whose **ArkWeb** view loads the local `pi-web` server, which runs on a **real Node.js runtime embedded in
  the app process** (`@fellow99/node-bridge` + `@fellow99/node-runtime`: `dlopen` + `node::Start`). Smaller payload,
  system WebView, no Electron runtime; functional target is parity with the Electron on HarmonyOS Edition.
- **`pi-desktop-android`** — **Pi Desktop · Android Edition**: like the HarmonyOS Edition but for Android — no Chromium
  or Electron, a Kotlin host whose **system WebView** loads the local pi-web server, which runs on a **real Node.js
  runtime inside the app process** (`aosp-node-bridge` **0.2.0** + the Maven Central `io.github.fellow99:node-runtime`
  AAR, Node **26.13.0** small-ICU, `dlopen` of `libnode.so`). Ships as a **signed APK** published from a tag-triggered
  GitHub Actions workflow; engine provenance is gated by `scripts/verify-runtime.mjs` against `runtime.lock.json`.
- **`@fellow99/node-bridge` / `@fellow99/node-runtime`** — **the runtime packages behind the HarmonyOS Edition**
  (an ArkTS HAR + NAPI loader, plus the Node engine as a separate HAR; both published on the OpenHarmony ohpm registry,
  source: [github.com/fellow99/ohos-node-bridge](https://github.com/fellow99/ohos-node-bridge)). They are **not** an app
  and **not** an edition — they are the pieces that let any HarmonyOS application host Node in-process. Their only
  registered consumer is `pi-desktop-ark` (regular ohpm dependency, no side-by-side checkout needed).

The wrappers only **assemble**: the UI is reused 100% from upstream and no upstream source is forked (see
`pi-desktop/docs/工程规划.md` §1.1–§1.2, `pi-desktop-hos/docs/工程规划.md` §1.1–§1.2,
`pi-desktop-ark/docs/000-工程规划.md`). Patch policy is counted **per edition**: the desktop shell ships **1** patch,
the Electron on HarmonyOS Edition **4** registered patches, and the HarmonyOS Edition applies its `pi-web` patches as
idempotent, reversible files (`pi-desktop-ark/patches/v0.25.0/`, **7** at v0.25.0), and the Android Edition applies the
parallel **7** idempotent patches in `pi-desktop-android/patches/v0.25.0/`.

This repository itself contains no product code — it is the **container** that holds these projects, so every sibling
directory reference resolves as soon as the workspace is cloned.

## Repository layout

```
pi-workspace/                       # this repo — submodule container (the parent project)
├── pi/                             # [submodule] upstream agent harness (host + SDK, MIT)
├── pi-web/                         # [submodule] upstream browser UI + Next server (MIT)
├── pi-desktop/                     # [submodule] Electron desktop shell (Windows / macOS / Linux)
├── pi-desktop-hos/                 # [submodule] Pi Desktop · Electron on HarmonyOS Edition (HAP)
├── pi-desktop-ark/                 # [submodule] Pi Desktop · HarmonyOS Edition (ArkWeb + in-process Node, HAP)
├── pi-desktop-android/             # [submodule] Pi Desktop · Android Edition (system WebView + in-process Node, APK)
├── pi-desktop-website/             # [submodule] product website of the four editions (static, two pages)
├── harmonypc-electron/             # [submodule] Electron-on-HarmonyOS runtime (Electron 37.2.3 / Node 22.17.0)
├── assets/                         # (plain dir) single source of brand material: logo.* + screenshots/
├── harmonypc-electron-versions/    # (plain dir, not in git) runtime release archives + native-module guides
└── LICENSE · README.md · README_zh.md
```

### Roles at a glance

| Directory | Role | Consumed by |
|---|---|---|
| `pi` | Upstream agent harness (host + SDK) | all wrappers (source reference and upstream pin baseline) |
| `pi-web` | Upstream browser UI + Next server | all wrappers (its production build is collected at build time) |
| `pi-desktop` | Electron desktop shell (Windows / macOS / Linux) | — |
| `pi-desktop-hos` | **Pi Desktop · Electron on HarmonyOS Edition** (HAP) | — |
| `pi-desktop-ark` | **Pi Desktop · HarmonyOS Edition** (HAP) | — |
| `pi-desktop-android` | **Pi Desktop · Android Edition** (signed APK; system WebView + Maven Central `node-runtime`) | — |
| `@fellow99/node-bridge` + `@fellow99/node-runtime` (ohpm) | In-process Node runtime packages (source: `ohos-node-bridge`) | `pi-desktop-ark` |
| `aosp-node-bridge` + Maven `node-runtime` | In-process Node runtime for Android (`dlopen libnode.so`) | `pi-desktop-android` |
| `pi-desktop-website` | Product website of the four editions | — |
| `harmonypc-electron` | Electron-on-HarmonyOS runtime (native SOs + ArkTS shell) | `pi-desktop-hos` only |
| `assets` | **The single source of brand material**: app icons / window icons / status-bar glyphs / page logo for the wrappers, plus the website's logo and screenshots | all wrappers + the website |
| `harmonypc-electron-versions` | Runtime release archives (v34 / v37) + material for rebuilding native modules | harmony tooling |

### The two plain directories (not submodules)

- **`assets/`** — brand material: `logo.svg`, `logo.png`, `logo-1024-with-bg.png`, `logo-200-with-bg.png`, `logo.ico`,
  `logo.icns`, plus `screenshots/` (`pc/` and `hos/`; `pc/` currently holds `1.png`–`6.png`, `hos/` is still empty ⬜).
  It is not shipped with any wrapper; instead the wrappers' brand-resource scripts and the website read it as their
  **only source of material**, which is why it has to stay a sibling of all of them.
- **`harmonypc-electron-versions/`** — the HarmonyOS runtime release archives and native-module build guides:
  `v34.8.5-*.zip`, `v37.2.3-*.zip`, `electron144_ohos_hap/`, `libelectron/`, `better-sqlite3编译指导（Electron37）/`,
  and two archives of Node-header (Headers) usage guides for Electron 34 / 37. Use them when you need a runtime version
  other than the pinned submodule, or when rebuilding a native module (such as `better-sqlite3`) for the HarmonyOS side.
  The directory is **not in version control** (`.gitignore` carries a `/harmonypc-electron-versions` entry); `assets/`
  is likewise currently untracked by git.

## How the pieces fit

Every build script of the wrappers derives upstream and material paths from "the parent of this project's root",
and there is **no fallback** to an installed location:

| Sibling path needed | File-level evidence |
|---|---|
| `../pi-web` | `pi-desktop/scripts/prepare-next.mjs`, `collect-pi.mjs`, `smoke-desktop.mjs` (`REPO_PARENT = resolve(ROOT, '..')`, then `join(REPO_PARENT, 'pi-web')`); `pi-desktop-hos/scripts/prepare-next.mjs`, `collect-pi.mjs`, `smoke-node22.mjs` |
| `../pi` | `pi-desktop/scripts/pin-upstream.mjs` (writes the commit / describe / branch of `../pi` and `../pi-web` into `upstream.lock.json`); `pi-desktop-hos/scripts/prepare-next.mjs` (hard existence check: `pi-web`'s `@earendil-works/*` resolves through the sibling `../pi`); `pi-desktop/.github/workflows/ci.yml` |
| `../assets` | `pi-desktop/scripts/brand-assets.mjs` and `pi-desktop-hos/scripts/brand-assets.mjs` (the material directory defaults to the parent project's `../assets`, falling back to the in-repo mirror `resources/brand/` only when it is absent) |
| `../harmonypc-electron` | `pi-desktop-hos/scripts/collect-runtime.mjs` (copies the runtime shell from the sibling `../harmonypc-electron/ohos_hap`) |
| `../harmonypc-electron-versions` | `pi-desktop-hos/scripts/collect-runtime.mjs` (that stage unpacks the v37 archive from the same-named directory for native SOs and Chromium resources) |

These projects therefore **must** live under the same parent directory, with unchanged directory names: cloning a single
wrapper elsewhere, or moving upstream somewhere else, breaks the build outright (`pi-desktop-hos/scripts/prepare-next.mjs`
`fail`s when `../pi-web` / `../pi` is missing; `pi-desktop/scripts/brand-assets.mjs` fails just as hard when neither the
parent material nor the in-repo mirror exists). CI works on the same assumption: the file header of
`pi-desktop/.github/workflows/ci.yml` states that "CI only checks out this repository, while the build scripts resolve
upstream sources at `../pi` and `../pi-web`", so it `git clone`s both into siblings of `pi-desktop`.

**The data plane is shared**: all four wrappers take the same shape — an in-process Next server from `pi-web`, with
the view loading it same-origin. On the Electron shells (`pi-desktop`, and `pi-desktop-hos` on the Electron-on-HarmonyOS
runtime) the agent and `/api/*` live inside the Electron main process; on the HarmonyOS Edition they live inside the
HarmonyOS app process itself (ArkWeb + embedded Node); on the Android Edition they live inside the Android app process
(system WebView + embedded Node via `dlopen`). Either way there is no CORS, no custom protocol, no login page, and no
upstream source fork. Differences are confined to the runtime and platform integration (runtime version,
packaging form, network binding, platform capability gaps) and are documented by each wrapper's own README and
`docs/工程规划.md`; the HarmonyOS Edition's runtime contract lives in [`ohos-node-bridge` `docs/000-工程规划.md`](https://github.com/fellow99/ohos-node-bridge/blob/main/docs/000-工程规划.md) §6.

## Plugin architecture

There are **three plugin layers**, kept strictly apart — see [`docs/014-插件机制.md`](docs/014-插件机制.md) for the
full analysis and design:

| Layer | Mechanism | Who owns it |
|---|---|---|
| **pi (agent core)** | TypeScript extension system (`ExtensionAPI`: tools, commands, shortcuts, providers, renderers, system-prompt hooks, event interception) plus the file-based resource quartet: Skills, prompt templates, Themes, and Pi Packages (npm/git bundles). Also MCP servers and built-in extensions (`builtin:codemode/tool-search/mcp/llama`). | upstream — loaded from `~/.pi/agent/` and `.pi/`, project-trust gated |
| **pi-web (browser UI)** | Reuses the pi extension system in-process (binding `ctx.mode="tui"` so extension UI works in the browser) and layers exactly **three integration hooks** on top: web cards (`pi-web/v1/tool-card` + `claim-ui`, ADR 0008 — extension-drawn browser UI for tool calls), the session-row context-menu event, and the session-liveness keep-alive registry. No plugin marketplace of its own; plugin management is pi-packages via Settings. | upstream |
| **Pi Desktop shells** | A **shell-native plugin platform** (spec `014-plugin-platform`, patch `P014-1`): an ordinary npm/git package whose manifest carries a `PiDesktop` marker is taken over by this mechanism. One small pi-web patch (applied at build time, rolled back after) opens **generic slots**: right-panel tabs (`kind:"plugin"`), dynamically registered Settings sections, and a same-origin `/api/platform-plugins/*` + SSE channel. A plugin ships one Node entry (lifecycle, native capabilities, shell-private config) plus an optional self-contained UI module (sandboxed `srcDoc` iframe, theme-aware). Communication stays on the data-plane discipline: same-origin HTTP up, SSE down. | this workspace — installed under `~/.pi-desktop/`, never touching `~/.pi` |

Why a third layer instead of reusing pi extensions: lifecycle (product-level, survives sessions vs. per-session), UI expression (arbitrary panels vs. web cards only), config (shell-private vs. shared agentDir), capability surface (shell/native + background services vs. agent behavior), and a product-level management plane (enable/disable/update/logs) — pi's system answers none of these. The platform patch is registered per upstream tag (currently `v0.25.0`), idempotent, round-trip SHA-256 verified, and reverted after each build so `../pi-web` stays pristine.

Per-shell availability: the Electron shells (`pi-desktop`, `pi-desktop-hos`) additionally support **isolated-process** plugins (Electron `utilityProcess` / `ELECTRON_RUN_AS_NODE` fork) with hard-enforced permission gates; `pi-desktop-ark` and `pi-desktop-android` are in-process only (their embedded Node runtime cannot fork). Isolated plugins get crash isolation and real sandbox boundaries; in-process plugins rely on declaration + audit. The design's open questions (shared host package vs. vendored, marketplace) are tracked in the doc's §7.

## Submodules

All entries are recorded in [`.gitmodules`](.gitmodules):

| Path | Remote |
|---|---|
| `pi` | https://github.com/earendil-works/pi.git |
| `pi-web` | https://github.com/agegr/pi-web.git |
| `pi-desktop` | https://github.com/fellow99/pi-desktop.git |
| `pi-desktop-hos` | https://github.com/fellow99/pi-desktop-hos.git |
| `pi-desktop-ark` | https://github.com/fellow99/pi-desktop-ark.git |
| `pi-desktop-android` | https://github.com/fellow99/pi-desktop-android.git |
| `pi-desktop-website` | https://github.com/fellow99/pi-desktop-website.git |
| `harmonypc-electron` | https://github.com/fellow99/harmonypc-electron.git |

```bash
git clone --recursive https://github.com/fellow99/pi-workspace.git
cd pi-workspace
git submodule update --init --recursive   # fetch/refresh all pinned submodules
```

> `assets/` and `harmonypc-electron-versions/` are not in version control and will not show up after cloning; prepare
> them yourself per "The two plain directories" above when you need to build brand resources or a HarmonyOS runtime
> archive (without the former, the desktop wrapper falls back to the in-repo mirror `resources/brand/`; the harmony
> wrapper's `collect-runtime` needs the v37 archive from `../harmonypc-electron-versions`).

To advance the pinned commits, run `git submodule update --remote` and commit the new pointers.

## Status

| Item | Status |
|---|---|
| Upstream baseline | `pi` **v1.11.0** + `pi-web` **v0.25.0** (tags `v1.11.0`/`v0.25.0`) consumed by all four editions; pinned commits recorded per wrapper (`upstream.lock.json` / `runtime.lock.json`) |
| `pi-desktop` | Version **0.25.0**; packaged build on Windows this round with `smoke-desktop` **10 PASS / 0 FAIL** (served from the packaged pi-dist; BUILD_ID `aRLjdMQ8kNLHRNiOIcqBA`, 197.9 MB payload); the packaged-state renderer probe moves to a clean test machine (this box runs the daily driver); version badge reads `web v0.25.0 · pi v1.11.0`; **install-launch-uninstall, packaged e2e and Linux arm64 still pending (Linux arm64 test host unreachable this round)**; tag `v0.25.0` |
| `pi-desktop-hos` · **Electron on HarmonyOS Edition** | Version **0.25.0** / `versionCode` **2500**; built this round (HAP unsigned — no local signing material, same as the previous round; host-side `smoke-node22` 8 PASS / 2 SKIP / 0 FAIL, the Node-version item SKIPped as this box has no Node 22 — `--allow-any-node` escape); device re-verification passed on HAD-W32 (version badge + DeepSeek text chat). Tag `v0.25.0` |
| `pi-desktop-ark` · **HarmonyOS Edition** | Version **0.25.0** / `versionCode` **2500**; in-process Node `v24.2.0`, in-process Next server, ArkWeb front end, host bridge, permission/picker/notification; **built this round** (138,547,004 B unsigned HAP, payload rebuilt from the v0.25.0 baseline); device re-verification passed on HAD-W32 (version badge + session load + live DeepSeek reply). Tag `v0.25.0` |
| `pi-desktop-android` · **Android Edition** | Version **0.25.0** / `versionCode` **2500**; in-process Node **26.13.0** (small-ICU) via Maven Central `node-runtime`, system WebView, 7 idempotent patches (`patches/v0.25.0/`); tag `v0.25.0`; debug (503,997,233 B) and release (493,662,567 B) APKs built this round, `versionCode` asserted in the release manifest; **real-device verification passed on MIX (Android 8.0.0): cover-install preserved data, version badge + live DeepSeek text reply; image analysis not retested** |
| Runtime packages | HarmonyOS: `@fellow99/node-bridge` **0.1.0** + `@fellow99/node-runtime` **24.2.0** (ohpm); Android: `aosp-node-bridge` **0.2.0** + `io.github.fellow99:node-runtime` **26.13.0** (Maven Central) |
| Upstream changes | **1** patch in the desktop shell · **4** registered patches in the Electron on HarmonyOS Edition · **7** idempotent patches in the HarmonyOS Edition · **7** in the Android Edition — no upstream source is forked |
| `pi-desktop-website` | Static two-page site (`index.html` / `index_zh.html`, no framework, zero external requests), deployed to GitHub Pages via GitHub Actions |
| This repo | Bilingual README (`README.md` English / `README_zh.md` Chinese) + MIT `LICENSE`; `assets/` and `harmonypc-electron-versions/` are local plain directories, untracked |

The authoritative word on capabilities and verification state is each product repo's own documentation — this file is
only an overview and may lag behind it.

## Capability matrix

A simplified, status-icon view across the four editions. Legend: ✅ implemented **and** real-device verified ·
🔧 implemented / shipped but **no real-device record** yet · ⚠️ limited or partial · ❌ unavailable / by design not done ·
⬜ not implemented / unverified · ➖ not applicable. The full, source-verified matrix with per-item evidence lives in
[`docs/能力对照清单.md`](./docs/能力对照清单.md).

| Capability | Desktop | Android | HOS | Ark |
|---|---|---|---|---|
| Streaming chat / SSE | ✅ | ✅ | ✅ | ✅ |
| Models / provider / auth UI | ✅ | ✅ | ✅ | ✅ |
| Session persistence & restore | ✅ | ✅ | ✅ | ✅ |
| Session export | ✅ | 🔧 | ⚠️ | 🔧 |
| Image attachments / vision | ✅ | ✅ | ✅ | ✅ |
| `read` / `write` / `edit` / `ls` | ✅ | ✅ | ✅ | ✅ |
| `bash` (replacement shell) | ✅ | ✅ | ✅ | ✅ |
| `find` / `grep` (pure-JS replacement) | ✅ | ✅ | ✅ | ✅ |
| Git (isomorphic-git extension) | ✅ | ✅ | 🔧 | 🔧 |
| pnpm (in-process vendored) | ✅ | ✅ | ❌ | ❌ |
| Terminal / PTY panel | ✅ | ✅ | ❌ | ❌ |
| codemode (JS sandbox) | ✅ | ⬜ | ⚠️ | ❌ |
| MCP stdio (real server) | ✅ | ⚠️ | ⚠️ | ⚠️ |
| Directory picker | ✅ | ✅ | ✅ | 🔧 |
| User-directory access | ✅ | ⚠️ | ⚠️ | 🔧 |
| Native notifications | ✅ | 🔧 | ❌ | 🔧 |
| Background keep-alive / foreground service | ❌ | ✅ | ❌ | ❌ |
| Update check (semi-automatic) | ✅ | ❌ | ❌ | ❌ |
| System tray | ✅ | ➖ | ❌ | ❌ |
| External links → system browser | ✅ | ✅ | ✅ | ✅ |
| Project trust gate | ✅ | ✅ | ✅ | ✅ |
| Patch count vs. pi-web v0.25.0 | 1 | 4 | 7 | 7 |

## License

This repository: [MIT](./LICENSE) © 2026 fellow99.

Each subproject keeps its own license and this repository does not change them: `pi` is MIT (`earendil-works/pi`,
© 2025 Mario Zechner), `pi-web` is MIT (`agegr/pi-web`, © 2026 agegr), and the wrappers, the website and the runtimes
each carry their own in-repo `LICENSE` (MIT). When reusing content from a subdirectory, that directory's `LICENSE`
governs.

## Unofficial notice

The desktop wrappers aggregated by this workspace are **third-party projects**: they are not products of the Pi or
Pi Web teams and have **no affiliation with, and no endorsement from, the upstream authors**. `Pi` (MIT,
earendil-works/pi) and `Pi Web` (MIT, agegr/pi-web) are upstream open-source projects owned by their respective authors;
the wrappers merely **assemble** them — no fork, no upstream source changes. `harmonypc-electron` belongs to its own
authors; this repository only references it as a sibling.
