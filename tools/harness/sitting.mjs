#!/usr/bin/env node
// Lets a tester play over several sittings. Each player's past sittings live where the tester cannot open them.
//   node tools/harness/sitting.mjs begin NAME [SAVE.json]   clear the table and set out NAME's last save, or the one given
//   node tools/harness/sitting.mjs end NAME                 file everything from this sitting under playtest/players/NAME/N
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../../playtest', import.meta.url)), at = (...p) => join(OUT, ...p);
const TABLE = ['shots', 'log.jsonl', 'strikes.jsonl', 'save.json', 'resume.json', 'daemon.log'];
const fail = (m) => { console.error(m); process.exit(1); };
const [cmd, name, from] = process.argv.slice(2);
if (!['begin', 'end'].includes(cmd) || !/^[a-z0-9-]+$/.test(name ?? '')) fail('Usage: sitting.mjs begin NAME [SAVE.json] | end NAME');
if (existsSync(at('session.json'))) fail('A game is still running. Stop it first: tools/harness/play stop');
const home = at('players', name), past = existsSync(home) ? readdirSync(home).map(Number).filter(Boolean).sort((a, b) => a - b) : [];

if (cmd === 'begin') {
  if (existsSync(at('log.jsonl'))) fail('The last sitting has not been filed. Run: sitting.mjs end NAME');
  const save = from ?? (past.length ? join(home, String(past.at(-1)), 'save.json') : null);
  if (save && !existsSync(save)) fail(`No save at ${save}`);
  for (const f of TABLE) rmSync(at(f), { recursive: true, force: true });
  mkdirSync(at('shots'), { recursive: true });
  if (save) copyFileSync(save, at('resume.json'));
  console.log(`${name}, sitting ${(past.at(-1) ?? 0) + 1}, ${save ? 'from ' + save : 'from nothing'}`);
} else {
  if (!existsSync(at('log.jsonl'))) fail('Nothing to file.');
  const to = join(home, String((past.at(-1) ?? 0) + 1));
  mkdirSync(to, { recursive: true });
  for (const f of TABLE) if (existsSync(at(f))) renameSync(at(f), join(to, f));
  console.log(to.replaceAll('\\', '/'));
}
