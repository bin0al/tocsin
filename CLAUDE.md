# Tocsin
A deterministic puzzle-instrument about bells, designed and built by Claude for one player, Travis.
Browser game: plain ES modules, canvas, Web Audio. No dependencies, no build step.

## The arrangement
- Claude makes every design, art, audio and scope decision. Travis playtests, answers broad questions about
  experience, and handles accounts and installs. Do not ask him to choose between design options.
- **Do not spoil the game.** He plays blind, and discovery is the point. In chat, never explain a mechanic he has
  not reported finding, never quote late strata, never hint that a specific secret exists. Files marked SPOILERS
  below are fine to edit but not to quote. If a change touches a secret, say "changed something you haven't met yet".
- Free/CC assets are allowed (mind licences and repo size). Travis owns Quaternius UAL 1 Pro and UAL 2 Source and
  will supply them if asked. So far everything is generated in code, which is a preference, not a rule.

## Hats
Read the one that fits the work. Each file holds that role's standards and the knowledge it needs.
| Hat | For | |
| --- | --- | --- |
| [director](personas/director.md) | planning, talking to Travis, reading playtests, choosing what is next | |
| [designer](personas/designer.md) | rules, parts, progression, lore | SPOILERS |
| [artist](personas/artist.md) | look, sound, interface | |
| [engineer](personas/engineer.md) | architecture, tests, tools, deployment | |

Plan: [docs/roadmap.md](docs/roadmap.md) (dependency graph, SPOILERS).
Play history: [docs/playtests.md](docs/playtests.md) (SPOILERS).
Taste profile: `inspo/user-taste.md` (long; the hats already carry what matters).

## Commands
- `npm start` serves http://localhost:8420. Add `?fresh` to ignore the save.
- `npm test` runs rules and reachability proofs, well under a second.
- `node tools/prove.mjs` re-proves progression after changing parts or strata (about 15 s; pass 9 for truer ceilings, 45 s). `prove.mjs 2.5 2` does the second shaft.
- `tools/harness/play start`, `do STEP...`, `state`, `stop` plays the real game from the shell (Bash tool). Used by the
  `blind-playtester` agent; its output in `playtest/` is spoilers and git-ignored.
- `node tools/worth.mjs "8 twin,kin"` measures what a bell is worth to a player who has broken 8 strata (4 min at `--sec 3 --runs 20`).
- `node tools/repeat.mjs` walks a player who keeps one layout and one who rethinks down the late strata (15 s; `3 0.45 40` for truer figures).
- `node tools/credit.mjs playtest/players/*/*/strikes.jsonl` shows what each special bell did for a tester's record boards.
- `node tools/solve.mjs "2 reed,fork,yoke"` finds the loudest board for a radius and part list (`--hang`, `--casts`).

## Hard rules
- `inspo/` holds personal details and is git-ignored. Never commit or publish it.
- `src/sim.js` is the rulebook: pure, deterministic, exact. Presentation never changes a result.
- Changing `data/*.json` or `sim.js` means rerunning `prove.mjs` and `npm test`.
