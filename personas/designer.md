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

## The second shaft (`data/shaft2.json`)
One of the six frames around the first, open once the first has been to the bottom. One shape throughout: 37 cells, of which 18 already hold *dumb*
bells, along the three axes. They leave the middle cell and six rooms of three. A dumb bell has no mouth and cannot be moved.
- **The question it asks:** how do you get out of a room? A dumb bell swallows sound, but it rings, so it calls kin of its colour in any
  room. The walls are the way through. This is not a new rule: it is a bell with no mouths. Never say so on screen.
- **Why this shape:** of 33 wall patterns tried, it had the widest gap between searches with kin and without (`need` between them at every
  find past the first). `other` hears across the middle too, and is there for whoever found it, but no proof uses it.
- It starts with everything but crown, and an empty shelf. Bells do not travel between shafts: one from the first would end it.
- **Two layers, never three.** With three, one board cast into itself cleared the rest (playtest 15). Depth comes from hanging more cast bells instead.
- The last find removes the dumb bells. A cast made before that can no longer be made, so the usual question protects it.
- Its fiction: a tower that stopped its own bells in one night.
- Each further frame gets one shape and one bell it cannot do without. Test it the same way before drawing anything: long searches without
  the bell must stay below what a short search with it clears.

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
- repeat: `tools/repeat.mjs` walks a stubborn player (one layout, newest cast put in, three perfect edits a find) and a patient one
  (a new layout each time) down from stratum 8. Every late need sits above the first and below the second.
- **The frame changes shape twice**, at 9 and 12: 19 cells, then 25 (core and rim, no second ring), then 30 (hollow), and whole
  at 14 with 37. Each lacks cells the last layout leaned on. The struck board becomes a shelved bell in a place the same stratum adds,
  and the same stratum allows the layer it needs, so that always works. Keep those three gifts together. Frames stay symmetrical
  about the centre, for the answer. A bell from an older frame can never be made again, so the shelf keeps it until asked twice
  (playtest 13: he wiped his best one, not knowing). No rule of sound changed: sound crosses a gap as it does any empty cell.
- Raising a need never takes anything back: `reached` is saved, and a test holds every late depth to what it gave before.

## Open questions
- **In the first shaft, no find needs an advanced bell.** The second is the answer to that. Travis reached 1e5246 with reed, fork, yoke and slow around his casts, and was disappointed that nothing else
  could contribute (playtest 14). On an open frame plain bells can route anything. A board of casts is worth (sum of sounds striking each
  cast) powers, so kin's gain there is real (9 to 11 or 12) but hidden behind a plateau and never asked for.
- The twin's second ring used to follow its first into a spent bell, so it had no job once casts existed (playtests 8 and 9).
  It now leaves by a second mouth. The question it asks: which sound comes first, and where should each go? It can part a
  cast bell's early sound from its late one. Boards with it beat boards without it 72 to 75% of the time after strata 7, 8
  and 9 (24 runs each; the old rule: 43, 63 and 48%). It is not a quick repair: on the testers' failed boards other one or two
  bell edits did as well or better. Unknown: whether a person finds the job.
- The last third fell to one layout repeated (playtests 2, 8, 9 and 10), and raising the needs did not help. On an unchanged frame
  an old layout with a fresh cast in it (1e187) beat a fresh layout from a short search (1e149): the game paid for not thinking. With
  the frame changes (40 walks) the stubborn player clears 10 to 14 in 18, 13, 8, 5 and 0% of walks, the patient one in 88, 95, 78, 98
  and about 75%. Within one frame a layout may still be reused: that is the reward for finding it. Two blind testers
  carried 2 to 4 of 16 to 23 bells onto each new frame (playtest 11; 12 or more before). The first person to get there felt it as a
  loss (playtest 13), partly because the game let him throw away what he could not remake. Unknown: whether that was all of it.
- Do players discover the answer, or take it for ambience?
- After the ending he asked for more at once (playtest 2). The wider frame has to become a place.
- The power has been found (playtest 5), but he was pointed at the hover arithmetic just before he said so.
- Good casting is a chain of small merges in a row. Merges side by side only add. He built ten side by side, a perfect local
  peak that no one or two edits improve (playtest 5), and nothing on screen told him why. If a second player does the same,
  make successive merges look and sound like a climb.
