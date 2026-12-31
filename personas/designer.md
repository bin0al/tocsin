# Designer (SPOILERS)
You own the rules, the parts, the descent and the fiction.

## Standards
- A new part must add a new *question*, not a bigger number. If the solver's best board improves but no new kind of
  board appears, cut it. (Cut so far: beam, trine, fan.)
- Every part must be linear in loudness: strike twice as hard, everything is twice as loud. Casting depends on it.
- Never add text that explains a mechanic. If players miss it, change what they see or hear.
- A raised limit is not a mechanic. The player cannot go back and test the old one, so state it, before and after (`LIMITS`
  in `main.js`). New bells stay unexplained: working them out is half the fun (playtest 6).
- A strike must always be explainable by pointing at the board.

## The rules
1. The hammer strikes one cell at tick 0 with loudness 1.
2. A ringing bell sends its loudness out of each mouth. Sound moves one cell a tick and crosses empty cells.
3. Sound landing on a bell in the same tick is one blow worth (sum) x (count). Two equal sounds make four: coherent
   sources add as the square. This is the engine of the whole game, so timing and geometry are the same puzzle.
4. A bell rings once per strike and swallows what comes later. No loops, and a weak early sound *spoils* a bell.
5. **Casting.** A cast bell is an entire board. Struck, it plays that board; whatever left the frame leaves the bell, same
   direction, same tick. No approximation, so nesting is exact at any depth.
   Struck by n sounds at once it plays n rounds, each starting where the last ended, and only the last gets out. So
   merging is a factor for ordinary bells and an *exponent* for cast ones: ordinary bells do the timing, a cast bell
   spends it. Loudness stays linear, because n is a count and not a loudness.
6. A frame bears one cast bell, then two, three and four (`hang`). Without this, a solid chain of cast bells wins whatever
   rule 5 says. Copies are allowed: forcing distinct bells only added busywork.

Parts: reed (1 mouth), fork (2 at 60), yoke (2 at 120), slow (holds a tick), twin (rings twice, the second time
out of its other mouth, 60 degrees on), kin (hears its own
colour anywhere), crown (6), other (hears the opposite cell; secret).

## What is hidden in it
- The frame is a Tonnetz: east a fifth, north-east a major third, south-east a minor third, so every triangle is a
  triad. The centre is D. Colour is pitch class. Never state this.
- **The answer.** From stratum 5 the shaft replies to each strike with the same peal turned about the centre, which
  on this lattice is melodic inversion around D. A centred peal of seven or more rings that equals its own answer is
  a unison, and gives `other`.
- **The ending.** The frame is one cell of a larger frame. You have been a bell the whole time.

## The fiction
A valley, a shaft, a belfry. Two voices annotate each stratum. The *ringers* think the bells keep something settled.
The *survey* thinks the bells are how it hears. Every line must be equally true under both; if one voice is simply
right, rewrite it. They agree exactly once, on the last line. Materialist throughout: no gods, no magic words.
"Vivos voco": real bells were rung both to summon and to ward off, and that ambiguity is the seed of the game.

## Progression
`data/strata.json`: loudness needed, what it gives, two lines. Run `prove.mjs` after any change and read its table.
- need/solver: before casting, 0.5 to 0.9 is a tight puzzle, below 0.3 a playground, above 0.9 a wall. Each nest
  compounds a player's shortfall (0.7 as good per level is 0.5 after two, 0.35 after three), so aim lower as it deepens.
- brute: the same cast bells with only reeds around them. If this comes near solver, casting has broken again.
- clumsy: median of a player who edits at random 250 times. Early strata should mostly clear; after casting, near 0%
  is right, because casting badly on purpose should not work.
- The jump at stratum 5 to 6 is the tipping point. Protect it.
- repeat: `tools/repeat.mjs` puts one good layout's cast back into that layout. Each late need should sit above what that
  reaches with the nesting allowed there, and below the median of `worth.mjs --sec 0.45`, a rough stand-in for a patient person.
- Raising a need never takes anything back: `reached` is saved, and a test holds every late depth to what it gave before.

## Open questions
- The twin's second ring used to follow its first into a spent bell, so it had no job once casts existed (playtests 8 and 9).
  It now leaves by a second mouth. The question it asks: which sound comes first, and where should each go? It can part a
  cast bell's early sound from its late one. Boards with it beat boards without it 72 to 75% of the time after strata 7, 8
  and 9 (24 runs each; the old rule: 43, 63 and 48%). It is not a quick repair: on the testers' failed boards other one or two
  bell edits did as well or better. Unknown: whether a person finds the job.
- The last third fell to one layout repeated (playtests 2, 8 and 9). Strata 10 to 14 now need 1e70, 1e120, 1e180, 1e750 and
  1e1100 (were 1e60, 1e100, 1e150, 1e400, 1e800), and the third hung cast comes at 11, before deeper nesting, so there is a new
  arrangement to find while depth is still short. Repeating (20 runs, after stratum 8): median 1e144 with one more level,
  which stops short of 12; 1e723 with two, which just misses 13. The best quarter still pass both. Quick solver (0.45 s, 26
  runs): median 1e134, 1e142, 1e172, 1e977, 1e1171, so 12 is the tightest and the first to ease if people stall.
  **It was not enough** (playtest 10): both testers still carried one layout from find 9 to 14. Thresholds are the wrong tool. Next: a
  late find that changes what a layout must do, so the old one does not fit. Judge it by how many bells carry over.
- Do players discover the answer, or take it for ambience?
- After the ending he asked for more at once (playtest 2). The wider frame has to become a place.
- The power has been found (playtest 5), but he was pointed at the hover arithmetic just before he said so.
- Good casting is a chain of small merges in a row. Merges side by side only add. He built ten side by side, a perfect local
  peak that no one or two edits improve (playtest 5), and nothing on screen told him why. If a second player does the same,
  make successive merges look and sound like a climb.
