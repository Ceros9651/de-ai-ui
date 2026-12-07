# de-ai-ui

[日本語](README.md)

**A Claude Code plugin that finds the "AI-generated look" in your frontend and fixes it using real apps as references.**

Rounded cards everywhere, icons and emoji on every label, purple-to-blue gradients, the same padding and centered text on every section. Screens built by generative AI tend to look like this.

Running `/de-ai-ui:ui-review <screen>` does the following:

1. Compares the screen's code with the rendered page (Playwright screenshots and computed-style measurements) and reports every issue it finds, grouped by root cause (a UI library theme setting, a shared token, a shared component, or a repeated snippet) rather than by symptom, with no cap on the count. The measurements are checked against numeric thresholds for each category by a script, and every threshold that is exceeded must be addressed. Before an issue is submitted, it is challenged with "Do good real apps routinely do this too?", "Would removing it make the screen harder to use?", and "Does it match a 'when to skip' rule?"; issues that do not survive are dropped as false positives (dropped issues are kept in the report with reasons and listed before the consultation starts). Each issue gets a severity score (scope, first view, and how much it gets in the way, 0–3 each, 0–9 total) and a confidence level (high / medium / low), and issues are sorted by severity.
2. For each issue (highest severity first, labeled like `【重大度 7/9・確信度 高】`), offers 2–3 fixes based on what real apps do, as multiple-choice questions (with a recommended option and the impact on other screens; "leave as is" is always an option). Minor issues (severity 3 or lower) are grouped into one question when there are two or more: "apply the recommended fixes / choose one by one / leave all as is". It comes last, after the individual questions. Issues that affect other screens, or whose recommended fix has no image, are not grouped and are asked one by one. Each fix can be compared as a preview image (`.ui-review-tmp/preview-*.png`, an approximation) made by temporarily injecting its CSS into the real screen. Fixes that break the layout when injected are dropped before they are offered, the app's code is never modified, and the screen is restored after shooting. Images of the adopted fixes are kept in the change's `screenshots/` and serve as a visual target for `--verify`. If the adopted fixes contradict each other (for example, "remove the card" and "make the card's corners smaller"), you are asked to resolve it before anything is filed.
3. Files the chosen fixes as a change plan (an OpenSpec change, or proposal / tasks under `docs/ui-reviews/`). tasks.md is ordered by dependency (tokens, then shared components, then screen-specific). OpenSpec spec deltas contain only requirements such as information priority and placement (for example, "the total is shown in the heading row"), never values such as px or colors, or drawing techniques such as rules and shadows (those go in tasks.md and `docs/design-principles.md`). A change with no such requirement gets no spec delta and is marked `skip_specs: true`. A `review.md` is also saved directly under the change (the consultation results first, then the report as written; verify reads it to judge).
4. Records each adopted decision as a one-line rule in `docs/design-principles.md`, so later reviews and new screens follow it. Each rule has a scope (`[全体]`, meaning all screens, or screen names) and is marked `[仮]` (provisional) when the change is filed. Later reviews treat a provisional rule as reference only (a fix that goes against it is labeled as conflicting), and a rule does not apply to screens outside its scope. When you choose to update an existing rule, the old one stays until verify passes. If a change is archived or deleted without being verified, the next review starts by asking whether to confirm, delete, or keep its provisional rules.

After implementing, `/de-ai-ui:ui-review --verify <change>` takes after-screenshots, compares them with the before-screenshots, and judges each task. Measurements come from a bundled, fixed script and are saved to the change's `screenshots/` as `before-metrics.json` / `after-metrics.json`, so the report also includes a Before/After table of the numbers (rounded corners, shadows, spacing variety, contrast, and so on) and the thresholds still exceeded after the fix. It also checks for new "AI look" introduced by the fix and for side effects (overflow, contrast, tap targets, and so on). When a change adopts a fix that affects other screens (a shared component, token, and so on), the review also takes before-screenshots of those screens (without reviewing them), and verify compares them with after-screenshots taken the same way to judge side effects on those screens. Verify also actually runs the test and lint commands listed in `project.md` and reports the results. A failure adds a fix task to tasks.md, and the change is not marked complete while a command fails or could not run (nothing is run if the field says 「なし」, meaning "none"). Each verify run gets a number n: the After images and metrics are saved as `after-<n>-mobile.png` / `after-<n>-metrics.json`, keeping earlier runs, and a `verify-<n>.md` (judgments, the diff table, lint and test results) is saved directly under the change. From the second verify on, it reads `review.md` and the previous `verify-<n-1>.md`, and judges whether each issue's symptoms are resolved and whether earlier "needs fixing" items were fixed. Verify passes when you choose "fix in this change" (「このchangeで直す」) for no screen issue (including when you answer "not a problem" to all of them) and the test and lint commands succeed or are 「なし」: the verification task is then checked and `[仮]` is removed from that change's rules.

The goal is not to strip decoration. It is to make the screen match **the weight of its information and the flow of its tasks**. Fixes that only remove decoration and make the screen harder to use are not proposed.

## What it detects

| Category                         | Examples                                                                       |
| -------------------------------- | ------------------------------------------------------------------------------ |
| Overused rounded cards           | Every kind of information wrapped in the same rounded box; nested cards        |
| Decorative icons and emoji       | Icons that repeat their label; emoji in navigation                             |
| Gradients, shadows, meaningless color | Purple-blue gradients; shadows on everything; semantic colors used as decoration |
| Uniform spacing and centering    | Same spacing everywhere; centered numbers; key totals below the fold          |
| Typography                       | Default font left as is; semibold everywhere; headings tracked tighter in one uniform way |
| Copy                             | Generic phrases such as "seamlessly" or "effortlessly"; stock empty-state lines |
| Animation                        | The same entrance animation on every item; everything lifts on hover          |
| Library defaults                 | shadcn / MUI default theme left as is (fix it in the theme layer)            |
| Principle violations             | Breaks a confirmed, in-scope rule in `docs/design-principles.md`           |

See [anti-patterns.md](plugins/de-ai-ui/skills/ui-review/anti-patterns.md) for the full criteria (per-category thresholds, and how severity and confidence are assigned). The instruction files are written in Japanese; Claude reads them fine, and you can talk to it in English.

## Requirements

- [Claude Code](https://claude.com/claude-code)
- Node.js (Playwright MCP is started with `npx`; also used to merge and diff the measurements)
- A web frontend with a dev server (React / Vue / Svelte, etc.; plain CSS, Tailwind, CSS Modules, or a UI library)
- Optional: [OpenSpec](https://github.com/Fission-AI/OpenSpec). If your repo uses it, fixes are filed as changes; otherwise they go to `docs/ui-reviews/`.

## Install

Run this at the root of your app repository. It registers this repository as a marketplace and installs the plugin at project scope:

```sh
claude plugin marketplace add Ceros9651/de-ai-ui --scope project
claude plugin install de-ai-ui@de-ai-ui --scope project
```

- Only entries in `.claude/settings.json` are added. Your `.claude/skills/`, `.claude/commands/`, `.claude/agents/`, and `.mcp.json` are not touched. Commit `settings.json` to share the setup with your team.
- Project scope is recommended because the plugin bundles a Playwright MCP server for screenshots, which starts in every project where the plugin is enabled.
- Skills and commands are prefixed with `de-ai-ui:`, so they stay separate from skills of yours that have the same name.

Then restart Claude Code and allow the plugin's `playwright` MCP server. The first run may download a browser. You do not need to edit `.mcp.json`.

To update, run the following and restart Claude Code:

```sh
claude plugin marketplace update de-ai-ui
claude plugin update de-ai-ui@de-ai-ui --scope project
```

After updating the plugin, restart Claude Code. The capture helper functions (`window.__uiReview`) are loaded at startup, so without a restart the old ones keep running. If you start a capture without restarting, the capture stops and asks you to restart.

Optionally, make new screens follow the same rules by adding this to `CLAUDE.md`:

```markdown
## UI design

When creating or changing frontend screens or components, read and follow `docs/design-principles.md`.
A rule applies to the screens in its leading scope tag (`[全体]` for all screens, or screen names). Rules tagged `[仮]` are unverified; you need not follow them except when implementing the change they came from.
Avoid overused rounded cards, decorative icons and emoji, gradients and heavy shadows, and uniform spacing with centered layouts.
```

### What is stored in your repository

| Path | Contents |
| ---- | -------- |
| `.ui-review/project.md` | Project settings (screen list, URLs, fixed capture date, and so on) |
| `.ui-review/references.md` | The reference apps you picked |
| Other files in `.ui-review/` | Data preparation scripts for screenshots (only when needed) |
| `docs/design-principles.md` | The design decisions you adopted |
| `.ui-review-tmp/` | Temporary capture files (do not commit) |

Commit `.ui-review/` and `docs/design-principles.md`. They live outside the plugin, so updating or reinstalling it keeps them. If `.ui-review-tmp/` is not in `.gitignore`, `/de-ai-ui:ui-review` asks before appending that one line.

The capture browser's clock is frozen at the date in 「撮影の固定日時」 (fixed capture date) in `.ui-review/project.md` (default: 2026-01-15 noon), so date-dependent values such as "this month" totals match between Before and After. To change it, edit only that field and restart Claude Code. Before each capture, the screenshot waits for fonts to load and stops animations.

### If you installed with the old `cp -r` steps

Install the plugin as above and run `/de-ai-ui:ui-review`. It finds your configured `project.md`, your `references.md` entries, and your own data preparation scripts under `.claude/skills/ui-review/`, and copies them to `.ui-review/` after asking. It does not change or delete the old files, so delete these yourself:

- `.claude/skills/ui-review/` and `.claude/agents/ui-reviewer.md` (otherwise the old `/ui-review` stays alongside)
- `.claude/skills/grill-me/` and `.claude/skills/grilling/`
- `.claude/commands/opsx/` and `.claude/skills/openspec-*/` (copied along by the old steps; keep them if you set up OpenSpec yourself)
- The `playwright` entry in `.mcp.json` whose `--init-script` points into `.claude/skills/ui-review/`
- Any line in `CLAUDE.md` that points into `.claude/skills/ui-review/`

## Usage

```text
/de-ai-ui:ui-review home                        Review a screen → choose fixes → file a change plan
/de-ai-ui:ui-review --verify ui-refine-home     After implementing, verify with before/after screenshots
```

On the first run, two setup steps happen first:

- **Project setup**: it inspects your repo and writes the screen list, URLs, styling approach, how to get source locations, viewports, how to prepare data, and where to file changes to `.ui-review/project.md`, then asks you to confirm.
- **Reference apps**: it proposes real apps in the same genre; the ones you pick are saved to `.ui-review/references.md`.

Implement the filed plan with your usual workflow (for example `/opsx:apply` with OpenSpec). The agent never edits your app code during a review.

### Recommended setup for capture (mock API)

Capture against a dev server connected to a mock API, whose data can change without harm. If the dev server is connected to a shared or production API, a mistaken click can change real data. "Don't press data-changing buttons" is only a promise in the prompt, so making the connection itself safe is the reliable choice.

1. Prepare a mock API (MSW, json-server, or whatever your repo uses; this README does not prescribe one).
2. Start the dev server pointed at the mock API's URL (for example, `VITE_API_URL=http://localhost:4010` in `.env.local` with `npm run dev`; use your repo's variable name).
3. In `.ui-review/project.md`, set the 「撮影時の API 接続先」 (API connection for capture) section to kind `モック` (mock) with the connection URL.

`/de-ai-ui:ui-review` (and `--verify`) reads the kind before capturing.

- For `モック` / `ローカル専用` / `なし`, it captures right away.
- For `共有` / `本番`, it warns that data may change and stops. It asks 「中断する（推奨）」 (stop, recommended) or 「承知のうえで続行」 (continue, I accept), and captures only if you choose to continue.
- If the section is missing or still the template placeholder, it asks for the kind and writes it into `project.md` (existing content is not overwritten).

This check stops a capture; it does not block network traffic. When the connection is shared or production, decide before capturing whether to stop.

### Source locations (optional)

With Tailwind or shadcn, the same classes appear in shared components and in screens, so grepping for a finding's "matching code" points to the wrong place; classes built with `clsx` or `cn()` can't be grepped at all. If a dev-server plugin embeds source locations in the DOM, the reviewer can follow an element on screen straight to the file and line that wrote it.

1. Install a source-location plugin in your app (/de-ai-ui:ui-review does not install it). Example: [code-inspector-plugin](https://github.com/zh-lx/code-inspector) (React / Vue / Svelte, etc.).
   ```bash
   npm i -D code-inspector-plugin
   ```
   ```ts
   // vite.config.ts
   import { codeInspectorPlugin } from "code-inspector-plugin";
   export default defineConfig({ plugins: [codeInspectorPlugin({ bundler: "vite" })] });
   ```
   Only the dev server adds an attribute such as `data-insp-path="src/pages/Home.tsx:42:7:div"` to each element (production builds do not).
2. Fill in the 「ソース位置の取得方法」 (how to get source locations) section of `project.md`. First-time setup detects known plugins from your dependencies and fills it in: method `data属性` (data attribute), attribute `data-insp-path`, format `{file}:{line}:{col}:{tag}`, and the path base for monorepos.
3. Each symptom's matching code becomes that attribute's `file:line` (marked `data属性` or `data属性・祖先`, i.e. from an ancestor). Only symptoms without a usable attribute fall back to grep (marked `grep`). The root-cause location is found by reading from that spot.

Without the plugin, method `grep` works as before. If the method is `data属性` but the page has no attributes, the report says so ("attributes not found, located by grep"); check that the plugin is enabled on the dev server.

### Sharpen a plan: `/de-ai-ui:grill-me`

Before choosing fixes or filing a change plan, run `/de-ai-ui:grill-me` to work through every branch of the plan one question at a time. Questions come in numbered rounds, each with a recommended answer. The agent looks up facts it can find in the code itself and only asks you for decisions.

- The underlying `grilling` skill may also start on its own for "grill"-style requests, even without `/de-ai-ui:grill-me` (as configured upstream).
- `/de-ai-ui:grill-me` calls this plugin's `grilling` even if you have a skill with the same name.

## Updating the Playwright MCP version

The bundled Playwright MCP for screenshots (`@playwright/mcp`) is pinned to a version that has been checked to work (currently 0.0.86). It is not `@latest` because `ui-reviewer.md` relies on behavior that depends on the version: the `filename` of `browser_take_screenshot` is a path relative to the project root, and the file is saved under `.ui-review-tmp/`. An update could break that silently.

The version lives in one place, `PLAYWRIGHT_MCP_VERSION` in [`plugins/de-ai-ui/mcp/playwright.mjs`](plugins/de-ai-ui/mcp/playwright.mjs). To bump it, check in this order:

1. Change `PLAYWRIGHT_MCP_VERSION` to the new version.
2. In any directory, start `node plugins/de-ai-ui/mcp/playwright.mjs <that directory>` and, from an MCP client, take one screenshot with `browser_take_screenshot` and `filename: ".ui-review-tmp/check.png"`.
3. Confirm that `.ui-review-tmp/check.png` exists directly under that directory (you do not need to run a full `/ui-review`).
4. If it lands somewhere else or fails, revisit the screenshot-saving assumption in `plugins/de-ai-ui/agents/ui-reviewer.md` before bumping.

## Layout

```
.claude-plugin/marketplace.json      Makes this repository a marketplace
plugins/de-ai-ui/                    The distributed plugin (only this is copied to users)
  .claude-plugin/plugin.json
  .mcp.json                          Playwright MCP for screenshots
  mcp/playwright.mjs                 Launcher (reads the fixed date in .ui-review/project.md, freezes the clock, and loads the capture helper window.__uiReview; assembly is in clock.mjs)
  agents/ui-reviewer.md              Instructions the analysis subagent uses in every mode (reads code, screenshots, measures, proposes; never edits)
  skills/ui-review/
    SKILL.md                         The part of the /de-ai-ui:ui-review workflow used on every run (preparation, consultation)
    steps/                           Steps read only when needed (setup.md first-time setup / file.md filing / verify.md verification)
    reviewer/                        Per-mode steps and report formats; ui-reviewer reads only its own mode (review / verify / capture / seed-references)
    spec-requirements.md             What to write (and not write) in spec requirements (read by filing, verification, and ui-reviewer)
    anti-patterns.md                 Detection criteria (8 categories + principle violations; numeric thresholds, severity and confidence rules)
    templates/                       Templates for project.md, references.md, and design-principles.md
    fixtures/measure.js              Fixed measurement script (counts visible elements only, by count and area; includes contrast ratios)
    fixtures/metrics.mjs             Merges the metrics JSON, prints the Before/After diff table, checks thresholds (judge), and compares two captures of the same screen pixel by pixel (same)
    fixtures/freeze-clock.js         Init script that freezes the capture browser's clock (the launcher swaps in the date)
    fixtures/stabilize.js            Run before every capture: waits for fonts, stops animations, and checks that the clock is frozen
    fixtures/inject-preview.js       Temporarily applies a fix's CSS to the real screen
    fixtures/locate-source.js        Reads the source-location attribute (data-insp-path etc.) of symptom elements (only when the method is data属性; values are interpreted by metrics.mjs source)
  skills/grill-me/                   /de-ai-ui:grill-me entry point (only calls grilling; vendored from mattpocock/skills with a one-line change to the called skill name)
  skills/grilling/                   The plan-grilling skill itself (same source, unmodified; pinned commit in SOURCE.md)
.claude/                             Development files for this repository (OpenSpec skills, commands, settings.json); not distributed
.ui-review/                          This repository's own /de-ai-ui:ui-review settings; not distributed
```

## Evaluation: measuring ui-reviewer accuracy

Reports from running `ui-reviewer` on the evaluation fixtures (`tests/ui-review-fixtures/<fixture>/`) are matched against each fixture's answer key to produce per-category recall, false-positive rate, and run-to-run variance. It exists to compare before/after numbers when you change the reviewer; it is not part of the distributed plugin.

### Answer key (answer-key.json)

Put `answer-key.json` in a fixture directory and that fixture is picked up automatically (no change to the runner, the scorer, or `.ui-review/project.md`).

- `screen`, `files`, `serve.args`: screen name, main files, and the arguments passed to `sample-app/serve.mjs` after the port
- `expected`: things the review must report (AI fixture: the top gradient, the blanket centered text)
- `traps`: things the review must not report (careful fixture: README traps T1–T13)
- each item: `id`, `category` (the reviewer's category word), `title`, `locations` (what counts as a hit: `{ "file": path from the repo root, "lines": [start, end] }`; include every place a correct finding could cite as its cause or code, e.g. both the token definition and its uses)

Format errors (no location, duplicate ID, a range past the end of the file) make scoring fail and name the fixture and item.

### Scoring: `score.mjs`

Reads only the saved reports (`tests/ui-review-eval/results/<label>/<fixture>/run-<n>.md`). No LLM is involved; the same reports always give the same numbers.

```sh
node tests/ui-review-eval/score.mjs score <label> [--fixture <fixture>]
node tests/ui-review-eval/score.mjs compare <labelA> <labelB>
```

- Matching: a finding F hits an item when its cause location or a symptom's code location (`file:line`) falls inside the item's range (one finding may hit several items)
- Recall = expected items that appear in findings ÷ expected items. False-positive rate = traps that appear in **findings F** ÷ traps; traps that appear only in dropped findings D are correctly set aside and not counted. Categories come from the answer-key item; categories with no items show "—"
- Multiple runs: rates are the mean (and min–max) over successful runs. Variance is the share of ever-hit items that were hit in every run, plus per-item hit counts (e.g. 2/3). Failed runs are excluded from the counts and listed
- Unclassified: findings that hit no item. They are listed but excluded from the rates; if one is a legitimate miss, widen `locations` and re-score
- `score` also writes `results/<label>/summary.json`. `compare` prints per-category before/after and the difference, with a warning above the table when the model, run count, or answer-key content differs

### Running: `run.mjs`

```sh
node tests/ui-review-eval/run.mjs --label <name> [--runs 3] [--model <model>] [--fixture <fixture>]... [--max-budget-usd <per-run cap>] [--clean-tmp]
```

For every fixture with an `answer-key.json`, it starts `serve.mjs` on a free port and runs `claude -p --agent de-ai-ui:ui-reviewer` in mode: review `--runs` times. The final message of each run (the report, verbatim) is saved to `results/<label>/<fixture>/run-<n>.md` (a failed run becomes `run-<n>.error.txt` and the remaining runs continue), and the `score` table is printed at the end.

- Requires: Node.js, the Claude Code CLI, and authentication. Run it in this repository (the plugin is enabled by the repo's `.claude/settings.json`). **Every run costs LLM usage** (measured on the AI fixture: about $0.23–0.28 and about a minute per run; the careful fixture is not measured yet. Per-run cost is kept in `meta.json`. Limit it with the run count and `--max-budget-usd`)
- Evaluation conditions: ui-reviewer is told to skip step 9 (preview capture and breakage check) and not to read the fixture README, `answer-key.json`, `tests/ui-review-eval/`, or past evaluation.md files. Only the set of findings is compared, so results are unaffected while cost and time drop
- Fixtures and runs go **sequentially**: ui-reviewer writes fixed file names into `.ui-review-tmp/`, so parallel runs would overwrite each other. It refuses to start if `.ui-review-tmp/` has contents (to protect work in progress; pass `--clean-tmp` to allow clearing), and empties it before each run
- ui-reviewer's Bash is allowed as `Bash(node *)`, and the prompt makes it replace `${CLAUDE_PLUGIN_ROOT}` with an absolute path (commands with variable expansion do not match the allow list and are denied, which breaks `judge` and friends)
- An existing label is never overwritten. `results/<label>/meta.json` records the model, commit (and whether the tree was dirty), sha256 of `ui-reviewer.md`, `anti-patterns.md`, `reviewer/review.md` and `spec-requirements.md`, run count, timestamps, and per-run success and cost. When comparing before/after, use the same `--model` and `--runs` (`compare` warns otherwise)
- No images are kept; only the verbatim reports and `summary.json`

### Baseline (`results/baseline/`)

The "before" numbers for before/after comparisons. Model `claude-sonnet-5-5`, 2 fixtures × 3 runs, with the `ui-reviewer.md` and `anti-patterns.md` at commit `2cba20f` (sha256 in `meta.json`).

| Fixture | Category | Recall | False-positive rate |
| --- | --- | --- | --- |
| AI | Gradient / shadow | 100% (3/3) | — |
| AI | Uniform spacing and centering | 100% (3/3) | — |
| Careful | All categories (13 traps) | — | 0% (no trap was reported in any of the 3 runs) |

- Traps set aside as dropped findings (D) in the careful fixture: T8 in 2/3 runs, T2 and T5 in 1/3 each. They are not counted as false positives
- Cost was about $1.70 for the 6 runs ($0.23–0.38 each) and 45–78 seconds per run (both fixtures)
- Unclassified findings: 0. The first version of the scorer failed to match reports that cite only a file name (`styles.css:10`) and left those findings unclassified; matching now resolves a bare file name to the fixture's file (the answer-key ranges were not changed)
- For reference, the same setup with only the model changed to Haiku 5.5 is in `results/baseline-haiku/` (careful-fixture false-positive rate 13%). **Do not compare results across models** (`compare` warns)
- `run.mjs` records the models actually used in `meta.json` on every run. Without `--model`, the model selected in the current session is used

### Manual CI run and plugin eval

`.github/workflows/ui-review-eval.yml` runs **only when started manually (workflow_dispatch)**; it never runs on PRs or pushes, because every run costs LLM usage.

1. Add `ANTHROPIC_API_KEY` to the repository secrets
2. Run "ui-review-eval" in Actions with `label`, `runs`, `model` (pin it when comparing before/after), and `max_budget_usd` (cap per review). Set `plugin_eval` to also run the pass/fail gate below (`plugin_eval_max_cost_usd` caps the whole gate)
3. The score table appears in the job summary. `tests/ui-review-eval/results/<label>/` (verbatim reports, `meta.json`, `summary.json`) is kept as an artifact. To keep a result as a baseline, download the artifact and commit it in a PR

**plugin eval gate (supplementary)**: `tests/ui-review-eval/plugin-eval/run.mjs` starts each fixture's server, copies `plugins/de-ai-ui/` into a temp directory, adds `evals/` (cases and graders generated from `answer-key.json`), and runs `claude plugin eval` with `--trust-plugin --no-publish --ablation none --mocks off --scaffold`. It only checks pass/fail: the plugin-loaded ui-reviewer runs, the report has its skeleton, the expected findings appear, and no trap is a finding. Numeric comparison is `score.mjs`'s job. `evals/` is never placed in the distributed plugin (no dev files in the distribution); it is assembled in a temp copy on every run. Run it on Linux (CI): native Windows refuses plugin eval runs that grant Bash (`--validate-only` just assembles and runs `claude plugin validate`, so it works on Windows too).

**Not yet verified:** the workflow and the plugin eval gate have never been run on GitHub (because the API usage is billed). Locally, assembly, `claude plugin validate`, and the command arguments are covered by tests. On first use, try `runs` = 1 with a low cost cap. The numeric evaluation (`run.mjs` and `score.mjs`) is unaffected and has been run locally on Windows.

## Developing this repository

- `.claude/settings.json` registers this repository as a marketplace and enables the plugin. You are asked to trust it the first time. The plugin is read in place, so restart Claude Code after editing.
- Run tests with `node --test "tests/ui-review-metrics/*.test.mjs"` and check the plugin definition with `claude plugin validate plugins/de-ai-ui`.
- When `/opsx:propose` grills a plan, each round is asked as a popup (AskUserQuestion).

## Design decisions

- Subagents cannot ask the user questions, so analysis (`ui-reviewer`) and consultation (AskUserQuestion in the main conversation) are separated.
- Issues are grouped by root cause, and the fixes for one cause are offered as a single either-or question. Contradictions between fixes for different causes are checked in the main conversation after all answers are collected and before filing (nothing is filed while a contradiction remains).
- `ui-reviewer` challenges its own issues before submitting them and keeps the ones that did not survive in the report as "dropped issues" (落とした指摘) with reasons (the questions and the drop rule are in the "反証" section of [anti-patterns.md](plugins/de-ai-ui/skills/ui-review/anti-patterns.md)). The effect is checked against a lightweight sample with just two deliberately AI-looking traits (`tests/ui-review-fixtures/sample-app/`) and a carefully built evaluation sample (`tests/ui-review-fixtures/careful-app/`; its README lists the elements that look suspicious but are legitimate).
- Each review captures the main viewport twice and checks pixel-for-pixel that the two captures match. If they do not match, changes within that area are not used as grounds for issues. The stabilization (fonts, animations, date) exists to prevent false Before/After differences.
- There is no cap on the number of issues. A single review consults you on all of them, and the adopted fixes go into one change (nothing is deferred to a later review). When 8 or more fixes are adopted and they include both shared-level fixes (theme, tokens, shared components) and screen-specific ones, you are asked before filing whether to split them into two changes or keep one. If split, the shared-level change is implemented and verified first, and the screen-specific change comes after it.
- Only real, shipping apps are used as references — no template marketplaces, concept shots, or AI-generated showcases. When a fix names an app as its reference, it always cites a source that describes the technique (`references.md`, or a URL whose text was checked during the review). Techniques that no source backs up are written as "一般的な手法（出典なし）" (a common technique, no source) without an app name.
- The screenshot browser runs with `--isolated` and never touches the user's own data. For screens that would otherwise be empty, describe how to load test data under "データの準備" (data preparation) in `.ui-review/project.md`.
- `/de-ai-ui:ui-review` runs only when you invoke it explicitly (`disable-model-invocation: true`).
- `/opsx:propose` (and the `openspec-propose` skill) has an added step 1b that grills the plan with `grilling` (the body of `/de-ai-ui:grill-me`, called as `de-ai-ui:grilling`) before creating a change, asking each round as an AskUserQuestion popup. This is a manual edit to files OpenSpec generates, so re-add the step after regenerating them with `openspec update`.

## License

[MIT](LICENSE)

`plugins/de-ai-ui/skills/grill-me/` and `plugins/de-ai-ui/skills/grilling/` are vendored from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT, Copyright (c) 2026 Matt Pocock; `grill-me` has a one-line change to the called skill name). The full license and source details are in each directory's `LICENSE` and `SOURCE.md`.
