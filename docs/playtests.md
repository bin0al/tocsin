# Playtests (SPOILERS)
Newest first. His words, then our reading of them, kept separate. Entries marked *agent* are the `blind-playtester`, not a
person: evidence about what is clear on screen, never about fun, feel, sound or difficulty.

## 15. The second shaft, two testers (*agent*)
**Date, build:** 2026-12-31, uncommitted work after 0c0e7f1, from a finished first shaft, with `docs/briefs/after-the-ending.md` as the only briefing
**Reached:** both the bottom, 8 of 8, in 13 strikes each. h 1.90e84, i 2.96e115
**They said:**
- Both found the way in at once, read the walls as six closed rooms, and worked out alone that a dumb bell wakes kin of its colour.
  h: "the key to the whole frame". i: "Pointing at a disc lights the cells of its colour, which is what gave me the way across."
- Both expected a kin to repeat a cast bell's loudness, and it rang at 4. The sums explained it to both.
- h missed that a cast had been refused ("layers if cast now: 2 of 1" reads "like a statistic, not a 'no'") and undid 18 steps.
- i: "From 1.97e12 on I solved nothing new. I rebuilt the same nine-bell board three times." h: the last score "went to the bottom without stopping".
- i pressed strike after leaving the view from above and nothing happened. Both clicked silent frames to learn they do not open.

**Checked** (`credit.mjs`): swapping kin for plain bells takes h's last board down 84 powers of ten and i's down 115. Slow gave h 20. i used no slow, twin or yoke.

**We think:**
- The place does ask for its bell, and the asking is legible. That was the open question from playtest 14.
- The third layer undid the end: one board cast into itself clears everything after it. The first shaft can afford that, this one cannot.

**So we did:** seven finds and never more than two layers. The late gifts are a third and fourth cast bell on the frame. Needs 25, 400, 3e4, 1e7, 1e16,
1e35, 1e50. A refusal now begins "cannot cast" or "cannot hang" and stays 6 s. The view no longer opens over a strike after the last find.
Silent frames say "silent, for now". Left alone: kin and the size of a cast bell, since the sums teach it.
- Share of single tries that clear the last two (60 short searches, 24 long): find 6, 22% and 88%; find 7, 20% and 92%. The testers built like
  the long ones. Without kin the best long search came to 1e14 with three cast bells and 1e17 with four.
- Nobody has played the new last two finds.

**Watch for:** whether finds 6 and 7 are a puzzle or a wall; whether he expects a kin to repeat a cast bell.

## 14. Down again, on one method
**Date, build:** 2026-12-31, 0c0e7f1, a fresh start ("just to get myself out of that slight hole")
**Reached:** the ending, a second time. Two screenshots, read back bell by bell; both scores match his shelf exactly
**He said:**
- He won with "the basic method I essentially just iterated on to win, utilizing no advanced bells beyond casted bells".
- Afterwards he tried for a better first-layer bell with kin and other, "and couldn't get anywhere near my best without them".
- "I only got simultaneous hits with both the kin trigger and other projectiles twice; Otherwise, I largely seemed to end up using it
  just to go across the frame past blocked paths, and ultimately just wasted space." "Am I missing anything major as far as strategy?"

**Checked** (whole frame, one layer, 5 searches of 8 s a set; best found):
- His method: hammer in a corner, every bell speaking east and south-west (yokes, reeds on the edge). 1,777,639 in 13 ticks, 24 merges,
  nothing wasted. On the 19 cells the same pattern gives 6,889, which is the "6800k" of playtest 13.
- His kin board: 12,473 in 15 ticks, 12 merges, 10 sounds landing on spent bells, and no growth from tick 9 to 11.
- Basic parts 28M; with kin 4M (it finds less, and no swap of one to three kin into the 28M board helps); crown 36M; other 77M; twin 259M;
  everything 202M, with one kin in it. The better boards make fewer merges (17) in a longer line (20 ticks).
- With his 1.77M bell to hang, 10 searches a set, median log10: basic 45, kin 46 (short); 60 and 66 (long). The spread is wide.
- `repeat.mjs` held to the four basic bells: the patient player clears 23, 15, 10, 20, 5% of finds 10 to 14, against 83, 83, 73, 93, 68%.

**We think:**
- He is right about kin at one layer: it has no job there. Its caller must already have rung, so it moves sound without growing it.
  Its job is one more sound at a cast bell, where a sound is a power.
- The corner pattern fits any frame without thought, so new frames did not push him off it. The searches say basic bells alone should
  mostly fail, and he passed. Either he builds better than the short search, or the pattern casts better than its score. Not measured.
- We told him in playtest 13 that 6,800 was as good as careful work gets. True of short searches with no eye for twin: long ones reach 137,000.

**So we did:** answered the strategy question, in principles and without a layout. Changed nothing.

**Asked whether one method to the end was satisfying, he said** (with a third screenshot, his board for layer 2 and up):
- "It was satisfying, in a certain sense; What was disappointing wasn't that the basic method was able to be refined. Rather, it was
  that despite trying, I ultimately had trouble making kin bells (Or really, any other advanced bells) contribute significantly."
- The corner pattern was only his first layer. This other board was every layer above, "repeated several times": 5.68e582 in the cast,
  1.88e5246 on the frame.
- "Clever use of kin bells could have potentially saved some space, and allowed me to get a couple more simultaneous hits on the other
  casted bells. It just didn't end up being necessary, and the times I had tried ... they hadn't helped."

**Checked:** his board, with a stand-in for the cast bell (its total from the shelf, its two outlets from the picture), gives 1e5245.
- Four cast bells in a line, struck by 1, 5, 1 and 2 sounds. Each adds as many powers as it is struck by, so the board is a ninth power.
  Forks and four slows bring the five together, on 18 bells with 15 cells empty. So saving space is worth nothing up here.
- No edit of up to four bells raises the nine, whatever bells are allowed (beam of 60). Longer searches from his board, 8 a set, median and
  best powers: basic 9, 11; twin 9, 11; other 10, 10; crown 11, 11; kin 11, 12; everything 11, 12.
- Letting a cast bell hear like a kin or an other (tried outside the game) added nothing clear.
- With the middle row swallowing sound, one layer (7 searches each, median log10): basic 3.2, twin 3.2, crown 3.4, kin 4.7, other 5.5.
  On the open frame: 6.0, 6.2, 6.0, 5.5, 6.3. A test with few bells allowed was flawed (searches stuck on silent boards): no evidence.

**We think:**
- He is right twice. Kin does its best work as extra hits on a cast bell, and nothing asked for it: he passed 1e900 by 4,300 powers.
- It "hadn't helped" because the gain is behind a wide plateau. A whole number of powers changes only when a whole new route arrives on time.
- The advanced bells are not weak. An open frame lets sound go anywhere, so nothing needs what only they can do. Raising the needs would
  stop others first and still not ask for kin. The place itself has to ask.

**So we did:** he said to build it. The second shaft: walls everywhere, and every find past the first out of
reach without kin (4 long searches each). Find 3 was the narrow one, eased from 1e6 to 30,000. Its end was reworked in playtest 15.
**Watch for:** whether he can say, of a board there, what the kin in it was for.

## 13. The new frame, felt as a loss
**Date, build:** 2026-12-31, f0235d4, the same run as 12
**Reached:** find 9, on the core and rim
**He said:**
- "One bad-feeling situation": "My prior casted bell was vastly out-performing anything I've been able to make so far, but I already
  wiped it, not realizing I couldn't simply rebuild it after the changed frame layout, so now it's put me significantly further
  behind, which definitely feels like a loss."
- "I'm sure there are better casted bells that are theoretically possible now, but I've been unable to beat my basic ~6800k bell in
  a new, first-layer casted bell without recursion yet."

**Checked** (24 walks, 0.3 s searches; log10):
- One layer: the old frame 3.8 and the new one 4.0 at equal effort. 6,800 is 3.8, so his bell is as good as careful work gives on either.
  (We read "6800k" as 6,800: 3 s searches with one layer stop near 1e5.)
- Find 10 (1e90) is cleared in 79% of walks with the old peal kept, 88% with it lost and one new two-layer bell made, 75% with
  everything lost and both made again. Hanging only a one-layer bell never gets there (1e22).

**We think:**
- Two faults. The game let go of a bell that can never be made again, on one click, saying only that some of its bells "had no cell".
  And the new frame gives nothing back for a one-layer bell, so he is working where there is least to win. The room is in the layers.
- The real setback is one board. The felt one is much larger, and he is the one who has to feel it.

**So we did:** a bell this frame cannot make leaves the shelf only when asked twice, and says why. Opening it to look keeps it. Told him
that his first-layer bell does not need beating.
**Not done:** letting him go back to an old frame. It gained nothing here (79%), but was not walked further down.
**Watch for:** whether he recovers by layering, and how long the first board on the new frame takes. If it still feels like a loss, the
new frame needs to pay back at once, in the first bell made on it.

## 12. The first person to find `other`
**Date, build:** 2026-12-31, live build 9526c2c, from a fresh start
**Reached:** `other`; not stuck, still descending
**He said:**
- It works "extremely similarly to kin", but "the board doesn't gain any sort of indicator as to what the opposite color is,
  which seems to be what 'other' interacts with in place of the same color." Asked for one like kin's.

**We think:**
- He read a place as a colour. The guess survives most tests: opposite cells always hold inverse pitches, so the colours do pair
  up, but another cell of that colour does nothing. Kin had just taught him that colour is what links bells.
- Nothing on screen could have put him right, so this is a missing fact, not a puzzle.

**So we did:** with other in hand, pointing at a cell marks the one opposite. Told him it is a cell, not a colour.
**Watch for:** whether he mentions how he found it, and what he uses it for.

## 11. Frames that change shape, *agents*, blind
**Date, build:** 2026-12-31, the redesign at find 9 and 12 (uncommitted, on top of bd3c367), same save and briefing as before, from a
session that had not heard the question
**Reached:** both the ending. f: 4.78e1983, 12 strikes. g: 9.47e1325, 9 strikes
**They said:**
- Neither called a new frame a loss. Both used the board that was put on the shelf at once. g on the bells an old board lost when
  opened on a new frame: "The message said so plainly and offered undo, so this was a surprise but not a problem."
- Both first believed that only a kin can call a kin, and lost part of a big board when a slow bell called two.
- Early faint sounds from a cast bell still cost g a board. It had seen the marks and ticks, and understood them only afterwards.
- g could not get the shaft to say what the next find needs. f found that pointing at the line failed and a hair higher worked.
- New bells did not face the way the pictures in the list did (both; d in playtest 10 too).
- f read "7.56e1 166" as two numbers, and the ending hid what the last strike scored.
- "After the first big jump, the lines went by quickly" (f). Finds that come together still hide each other's messages.
- Neither knew whether the ending is the end.

**Checked:** scores match. Bells carried onto a new frame, at best over every turn and shift: f 4 of 18 and 2 of 23, g 3 of 16 and
2 of 17. In playtest 10: 12 of 14 at 9, then 13 to 15 of 14 or 15.
**We think:**
- The redesign works: three different designs, where there was one. Testers cannot say whether it is a pleasure.
- Six finds now fall to three or four boards. f broke 10, 11 and 12 with one strike, so the third hung cast and crown had no
  board of their own. Raising the needs would stop patient people first. If a person says it goes by too fast, spread the gifts.

**So we did:** pointing at the shaft reads the nearest line, and anywhere below reads the next find. Every bell in the list shows the
way it will face. Exponents have no gap. The last score stands for a moment before the ending.
**Watch for:** ask Travis whether a new frame felt like a gift or a loss.

## 10. The retuned late strata, *agents*, blind
**Date, build:** 2026-12-31, the late strata retune (uncommitted at the time, on top of 84ef655), save and briefing as in
playtests 8 and 9, from a session that had not heard the question
**Reached:** both the ending. d: 4.47e1456, 14 strikes. e: 1.76e1762, 12 strikes
**They said:**
- "After find 9 I made no new layout" (d). "From the ninth find on, I used one wiring pattern for everything" (e).
- Both tried a reed at a kin's lit partner cell first, and learned from a silent strike that it must be a kin.
- d mended a sound that was leaving the frame by turning it into two twins: 511 to 1 023, as predicted. e never used twin.
- d expected 3e1637 from a fourth cast bell and lost 180 orders: it had not allowed for the time a cast bell takes.
- e read the marks at a cast bell's mouth: "three little squares ... three sounds leaving on different beats, and only the first
  counts". It next wanted to stop the weak one leaving first. It still found the amounts by dividing.
- Both used "next at". "Your fewest" was understood as a record, not why one would want it. Crown was never needed.
- Two finds in one strike: both noticed the first message only by pointing at the shaft or by a lucky screenshot.

**Checked:** scores match. From find 9 to 14 each took four more scoring strikes and kept 12 to 15 of its 14 to 16 bells each time;
the only real edit was a third cast bell in one cell. Neither report mentions the strip shown by pointing at a shelved bell.
**We think:**
- The retune did not do its job. It added one small edit, not a new idea. No threshold can: d and e's boards beat the quick
  solver's median at 14 (1e1171), so a need that stopped them would stop most people first.
- The cause is the ladder itself. Each late find allows one more level or cast, and the old layout takes it as it stands. The last
  third needs something that makes the old layout not fit, so the player has to think again.
- The marks at the mouths work: one of two used them to diagnose the early weak sound, which nobody had managed from the screen.

**So we did:** kept those needs at first, then made the frame change shape at 9 and 12 and set the needs again (designer hat,
progression). Left the find messages: each is held for its reading time, which
a frozen clock skips past.
**Watch for:** the next change to the late strata must be judged by "kept N of M bells" between finds, not by strikes or loudness.

## 9. From just after kin twice more, *agents*, blind
**Date, build:** 2026-12-31, 476ab34, same save and briefing as playtest 8, started from a session that had not heard the
question. Neither report mentions Travis's words. Commit titles, one naming kin, may still have been visible
**Reached:** both the ending. b: 2.80e1661 in 13 strikes. c: 4.52e926 in 12
**They said:**
- Both tried kin first, on two matching marks, and built every later board on it. b learned by accident that it hears any bell.
- Neither chose twin for a board with casts. c put two in the board it cast. b's report never names it.
- Both were caught by *when* a cast bell speaks: "Nothing on screen told me" (c). An early weak sound spent the next bell. It cost
  b about 17 orders of magnitude and c about 700, as it cost the tester in playtest 8.
- Both found by dividing sums that a cast mouth passes on only what left by it.
- Both wanted to know how far the next find was. Both were puzzled by "bells 45 ticks 24". "Point here to read" did nothing
  when c pointed at the words, as in playtest 8. Neither was sure the ending was the end.
- Refusals and raised limits were clear. c missed one when three finds came at once.
- "From step 4 on I used essentially one layout" (c).

**Checked:** all scores match. Log10 of what each bell was worth on the final record boards, playtest 8 as a:

| | Final | twin | kin | twins on a frame with casts |
| --- | --- | --- | --- | --- |
| a | 6700 | 154 | 3280 | 0 |
| b | 1661 | 61 | 1623 | 0 |
| c | 926 | 26 | 923 | 0 |

In all three the only twins that did anything were one or two in the innermost, cast-free board, worth x1.4 to x1.6 there. The
powers above turn that into the figures in the table.

**We think:**
- Kin can be found and used without a nudge, by a player who plans. People have not yet, so it is reach or patience, not strength.
- Twin has no job once casts exist: its second ring follows its first out of the same mouth, into a bell that is already spent.
  Travis, his friends, three testers and the solver agree. It fails our own standard: it adds no new question after stratum 7.
- The last third is a stroll. One layout, cast and hung in itself, broke strata 9 to 14 in four strikes each time.
- When a cast bell speaks is a fact about it that the screen hides. Three of three lost a build to it.

**So we did:** gave the twin's second ring a mouth of its own (designer hat, open questions). Every cast
bell now shows what leaves each mouth and in what order, so the look-alikes of playtest 8 differ on the shelf, and pointing at one
plays its strip. Strata 10 to 14 ask for more and give in a new order (designer hat, progression). Pointing at the next find
says how loud it is and how loud the best strike was; pointing at the reading hint reads the latest lines; the record line says
"your fewest". Not touched: whether the ending is the end.
**Watch for:** these testers plan by arithmetic. Do not harden the late strata past what the solver says a patient person can reach.

## 8. From just after kin, *agent*, not blind
**Date, build:** 2026-12-31, 476ab34, from the save where playtest 7 ended, with `docs/briefs/eight-finds.md` as its only briefing
**Reached:** the ending and beyond, 7.39e6700, in 12 strikes and under 4 minutes of game time
**Not blind to the question:** its context held Travis's words to Claude, that nobody finds uses for kin or twin and that the
solver rates twin. Its choice to try them proves nothing. What it then managed with them still counts.
**It said:**
- Kin was "central": its reach lines sounds up. It first concluded that kin only hears kin, and learned otherwise by accident.
- Twin was "useful but small": its one job was the end of a cast-free board. "No use for twin in the towers with cast bells",
  because its second ring goes where the first went.
- "The biggest surprise": a cast bell leaked a stray 1 ahead of its main sound, and the bell it fed was spent on the 1. 1e131
  where it expected 1e155. "The bad and good bells look the same on the shelf", loudness included.
- Refusals are "clear when seen". It missed two by queueing clicks. Never knew how far the next find was, or if it had finished.
- "Same tower again": one feeder around the last cast, three times over, broke strata 10 to 14.

**Checked:** 12 strikes recorded, all scores match. `credit.mjs`, twin then kin, on the record boards:

| Loudest | Broken | twin | kin |
| --- | --- | --- | --- |
| 6.85e25 | 9 | x10 | x1e9 |
| 1.69e131 | 11 | x1e5 | x1e79 |
| 2.53e941 | 14 | x1e34 | x1e667 |
| 7.39e6700 | 14 | x1e154 | x1e3280 |

`worth.mjs`, 20 runs of 3 s a search, median lost without the bell, and how often having it wins:

| Broken | twin | kin |
| --- | --- | --- |
| 6 | 1e0.3, 53% | |
| 7 | 1e0.2, 57% | |
| 8 | 1e1.5, 66% | 1e6.0, 96% |
| 9 | gains 1e7, 33% | 1e48, 96% |

Swapping a bell out of a board built around it overstates it; searching without it does not. They agree on kin. For twin the
second number is the fair one: it can be built around.

**We think:**
- Kin is strong and its strength can be found. Whether a player finds it unprompted is still open.
- Twin is a convenience once casts exist. This revises playtest 4, which had measured boards without casts only.
- The late curve is still far too soft. Once one tower works, repeating it ends the game. Playtest 2 said the same of the old rules.
- The stray leak follows from the rules, but nothing on the shelf shows when each mouth speaks.

**So we did:** ran it twice more from a session that had not heard the question: playtest 9.

## 7. Blind run, *agent*
**Date, build:** 2026-12-31, 930eea1, through `tools/harness/play`, from an empty save
**Reached:** stratum 8 (kin), best 5.70e17, in 5 minutes of game time. Stopped by its turn limit, not stuck
**It said:**
- Read unaided: placing and striking, dotted paths, grey as "nothing reaches this" ("the most useful signal in the game"),
  deeper as louder, and the merge rule and the power, each from one look at the hover arithmetic.
- C "did nothing", twice, with a full shelf. "I had to guess the shelf was the reason." It called this the biggest problem.
- Right-clicked a shelved bell to throw it away. It opened over the board it had just built. Casting again "looked just like
  success", and "the two different cast bells looked the same on the shelf".
- Guessed wrong twice about which way a new bell faces. Found no way to turn a bell back but five more clicks.
- Expected an open cast to pass on all of its loudness, not only what left its frame.
- "Drag move" did not say that the hammer moves too.
- Next it wanted to try kin across the frame, and guessed from the shaft drawing that nesting comes next.

**Checked:** every score and unlock matches `playtest/log.jsonl`. Replayed:
- With no empty slot, `verbs.cast` returns before any sound or shake. A refusal for depth does get both, but a full shelf hides
  it, and at stratum 6 the shelf holds one, so nobody there can see it.
- Unfolding replaces the board without a sign. One undo brings it back. It never tried undo.

**We think:**
- Silence on a full shelf is a false statement: it looks like a missed key. A limit is a fact and should be stated (playtest 6).
- Unfolding over a board is the one place where a click seems to destroy work. Undo covers it, but nothing says so.
- It worked out layouts by arithmetic, so its speed says nothing about pace. It saw commit titles naming casting and kin.
- It went straight to four merges in a row, so the side-by-side rut of playtest 5 is not where everyone starts.
- It never mentioned the answer, but it mostly looked at the end of long waits, so that is weak evidence.

**So we did:** no rule changed.
- Opening a shelved bell onto a board swaps the two, so neither is lost, and says so. If the board is too deep to cast it is
  replaced as before, and the screen names undo.
- A refusal by any limit, the full shelf included, shakes, thuds and states the limit in the words its meter uses.
- Every shelved bell shows its loudness. The next bell faces like the last one turned or lifted. Hints name turning back and
  dragging the hammer.
- Left alone: what an open cast passes on, and what the marks are for. Both are discoveries.
**Watch for:** whether people hit the full shelf, the lost board or the facing. If a person reports any of them, it is settled.

## 6. Ties, limits and phones
**Date, build:** 2026-12-31, c27d401. His own notes, plus a few friends who have played
**Reached:** past stratum 9 (nest 2), so over the 1e21 wall
**He said:**
- A kin's trigger "looks exactly like the 'normal' ones, but can't contribute to a merge along its path, and in general,
  isn't really a projectile in the same sense". It makes the timeline "much harder to read".
- "Some of the unlocks are unclear; This is fine for bells, since experimentation is half of the fun." The one after kin is
  "somewhat similar in style to the first hex expansion", and "I think it allows for nested casted bells?" But he "can't go
  back and verify prior behavior", so "there simply isn't a practical way to get answers for myself".
- Several people are trying it on phones, where it does not scale or work well. Low priority to him.

**We think:**
- The kin link was a false statement: same mark, same motion, different rules. It could even lie along a real path.
- He drew the line better than we had. A bell is a question he can test. A raised limit is a fact, and the state before it
  is gone, so silence there is only obscurity. His guess was right, and he had to doubt it.
- On a phone there was no way to lift, undo or see a cell's sums, and upright it shrank to a strip.
- He did not say how he got past 1e21. Not asked yet.

**So we did:** ties are bows that light at once, with a ring closing on the hearer. Raised limits are stated, before and
after, when won and whenever that stratum is pointed at, and the thing raised is outlined on screen. A second meter shows
layers. Frame and nest glyphs no longer look alike. Touch: gestures, a button bar, sideways when upright.
**Watch for:** does the bow read without a word; does he use the layers; do the phone players stay.

## 5. Six per cent short
**Date, build:** 2026-12-25, c27d401
**Reached:** stratum 8 (kin), best 9.41e20 against a need of 1e21
**He said:**
- "Stuck *just* on the cusp." Several attempts "involving heavy use of kin bells, and more using just a few (primarily as a
  quick way to get ringing on an opposing side for earlier splitting)".
- Best layout is "still pretty basic": "a single powerful cast bell (1493, one outlet) to start, then a second copy of that
  cast bell ultimately receiving 5 simultaneous strikes".
- "This strata *feels* extremely difficult, but it's hard to say for sure, because I'm not sure if I'm missing any major
  strategies or features." Asked whether our testing shows a missing idea or a harder wall.

**We think:**
- The layout is nearly perfect and the bell is weak. With his 1493 cast hung twice, the solver without kin tops out at
  1e20.6 to 1e21.4 and with kin at 1e25. He has wrung it dry by hand.
- The same search with a better cast, still one outlet and only the four parts from before the twin (8,767), gives 1e25.8
  without kin and 1e29.8 with it. With twin and kin a one-outlet cast reaches about 20,000. The bell is where the room is.
- He piles sounds onto the last cast, so he uses the power. He has not said he sees why it makes the bell itself matter
  so much, and has not gone back to recast. That is the missing idea, and it is a strategy, not a feature.
- He does not mention the twin. Still open.
- He could not tell "hard" from "missing something". That is a fair complaint about the shaft, whichever it was.

**So we did:** no rule or threshold changed. Told him it is no wall, that no feature is missing, and to look at the bell
before the layout. Did not name the power or the twin.

**Then he said:** everything he recasts "seems to come up shorter than 1493". "I did see that the cast bells being struck is
exponentially louder as more projectiles hit at once, but this doesn't seem to apply to non-casted bells, and it doesn't
seem as if I can cast bells with casted bells inside them." His method: "maximizing the number of splits while minimizing
'wasted' projectiles (those hitting dead bells or leaving the board, outside of the few intended outlet projectiles)".

**We think:** he has the power, and both his limits are true at nest 1. His yardstick is what holds the bell down. Loudest
one-outlet casts found, radius 2, reed fork yoke slow unless noted:

| Constraint | Loudest | |
| --- | --- | --- |
| none | 9,712 | 5 of 10 runs agree; 6 to 9 sounds die in spent bells |
| nothing wasted | 6,889 | 2 of 10 runs agree |
| only one bell may merge | 138 | |
| twin allowed | 20,124 | |
| all his parts | 24,102 | runs vary, so a floor |
| all his parts, any outlets | 97,080 | runs vary, so a floor |

Waste costs a third at most. What the best boards share is six to ten small merges, nearly all of two sounds, one after
another. The frame runs out of cells before it runs out of sound.

**So we did:** told him the numbers, that waste is the smaller matter, and (marked as a nudge) to count merges in a row.
Did not mention nesting to come, or the twin.

**Then he showed the bell:** a picture, rebuilt exactly (1,493, one outlet of 1,032, nothing wasted). Reeds, forks and yokes
only. "This has 10 merges." Max splits and min waste "should, in theory, maximize merges".

**We think:**
- His theory is right about the number of merges and the number is the wrong thing. He has ten; the loudest bell has seven.
  But his fall side by side, at most five in a row, and the loudest has all seven in a row. "Count merges" was a poor nudge.
- Every mouth points down or right, so the sound crosses the frame once and is done by tick 6. The loudest bells, from
  the same three parts, wind about and take 11.
- His bell is a perfect local peak. Of all 2,030,625 boards one or two cells away (four early parts, empty cells, any
  hammer), none is louder. Careful editing could never have got him off it. That is what "everything comes up short" was.
- He has never put kin or twin inside a cast. Kin for the reed at -2,2 gives 1,682 (outlet 1,158, same tick), worth about
  1.9e21 in his frame. Kin at -2,1 gives 1,544, about 1.1e21.

**So we did:** told him in a row beats side by side, that small edits cannot improve this shape, and that one swap with a
part he owns reaches 1,682. Did not say which part or cell.
**Watch for:** does a recast carry him well past 1e21; does he say why; does the twin turn up in it.

## 4. Kin, on the reworked shaft
**Date, build:** 2026-12-25, 34ff8ff
**Reached:** stratum 8 (kin) under the new rules, still descending
**He said:**
- Struggling with "reliably identifying color pairs for kin; I've now, several times, planned out a series of rings, only
  to realize after following the timeline that two colors I thought were paired are slightly different." Blames the size
  of the mark, and hues "so similar that even at a larger size, it may be difficult".
- "I like the changes to the cast bells so far."
- The twin is "essentially a reed bell that can be rung twice!", understood "since the previous update". No good use yet:
  "either only usable in a chain, or in narrow cases where you have two final combinations hitting."

**We think:**
- Colour was a language with twelve words that differ by 30 degrees of hue. Reading it was never meant to be the puzzle.
- Keeping a bell bronze while it can still ring did teach the twin, with no text.
- The twin is sound. On boards without casts (4 parts plus twin, 3 runs each), dropping it cost the solver more than
  dropping any other part: 1e4.47 to 1e3.94, and every best board rang four or more twins twice. With casts in play the
  runs vary too much to rank parts. His doubt is a discovery he has not made yet, so nothing was changed.

**So we did:** every colour has its own shape, marks are larger and brighter, and once kin is unlocked, pointing at a cell
lights the others that share its colour. Told him the twin is worth more than he thinks, not where.
**Watch for:** does he still misread pairs; does he find the twin's place, probably inside a board he casts; the power.

## 3. Looking back up
**Date, build:** 2026-12-25, 85c9a47
**Reached:** as playtest 2; reread every stratum's lines on hovering
**He said:**
- "I spent a bit of time trying to time out synchronized strikes from well-placed kin bells, and it was a really
  interesting thing to tinker with!"
- "The way that the casted bells works made the dominant strategy rather boring; no matter what I did, simply filling the
  hex with a chain of my casted bells beat every alternative method." Splitting and recombining a cast bell "was never able
  to hold a candle to the brute force casted bell chain."
- "I get the impression these were intended to be used with restraint alongside the new tools."
- On the fiction: "I really like where this is going. It's bells all the way down." The rope pulling first "was also
  interesting". Guesses: "ascension through resonance", or "the universe containing itself in an infinitely nested fractal".
  "What's going on down there is likely the same as what's going on up there."

**We think:**
- He is exactly right, and it was measurable: under the old rule the best board the solver could find was 19 cast bells
  in a line, each hit once, and no ordinary bell at all. A cast multiplied by thousands per cell; a merge by at most 36.
- The fun he describes (synchronising) is the engine of the first five strata. Casting switched it off. The fix is to
  make casting depend on it.
- His reading of the fiction is the ending's reading. He also holds the frame-in-a-frame idea without being told.
  Neither confirmed nor denied.

**So we did:** see "Casting" in the designer hat. Sounds landing together on a cast bell are now a *power* of it, and a
frame bears one, then two, then three cast bells. Thresholds from stratum 7 down are new. Every stratum broken by a
strike has its lines read out in turn, and the shaft says it can be read. His save returns to stratum 5, where cast
bells begin; the old one is kept in his browser as `tocsin.save.v1`.
**Watch for:** does he find the power unaided (the hover arithmetic shows it); is the limit felt as a puzzle or a leash;
is the last third now a wall.

## 2. The bottom
**Date, build:** 2026-12-25, probably 85c9a47
**Reached:** all 14 strata and the ending, best 8.54e2043. Time not given
**He said:**
- "There. Did you hear it? We rang." (quoting the last line back)
- "The momentary fractal hint of bells within bells within bells was really cool!"
- "I'm hitting 8.54e2043 with only two casted bells, and I think I hit the bottom; is there more to unlock further along
  right now?" Describes the last two rocks correctly (red with curved stripes, then gold).

**We think:**
- The ending lands, and its first effect is to ask for more. A wider frame seen once is a promise, not a destination.
- The late curve is far too soft. His best is 1700 orders past the last need, with two casts, so the third nest and the
  extra slots were gifts he had no use for. Our own proofs agree: the stratum 6 board, one cast, is worth 1e48 and
  clears 6 to 11 in a single strike; the stratum 11 board clears 11 to 13.
- A strike that clears several strata shows only the last one's lines. He may never have seen up to half the lore.
  It is all there on hovering the shaft, but nothing says so. Told him.
- Not reported either way: the twin, the answer, the secret, any theory of the fiction. Not asked by name.

**So we did:** nothing yet; the fixes belong to whatever comes next.
**Watch for:** which of the unmentioned things he brings up himself.

## 1. First hour, blind
**Date, build:** 2026-12-24, b3152f4
**Reached:** stratum 6 (twin), best 1,362,022, about an hour, still playing
**He said:**
- "I'm having a lot of fun with this so far!" Not clear on many details: "This is a positive!"
- "I'm essentially trying to combine as many rings (bullets? pellets?) onto one bell simultaneously as possible, and
  these have associated values as they combine and split and recombine again."
- Unclear "how exactly the twin bell differs from the reed bell, but I'm still experimenting".
- Method: "repeated splitting with yoke, using reed at the edges and slow to ensure the timing works out for the final
  bell opposite my starting point."
- "I can hear that the colors seem to correlate with the tones; do these have an actual impact on the values?"

**We think:**
- Merging was found unaided, and so was casting. Both of the riskiest discoveries land.
- He builds one-focus boards where everything arrives together. There a twin gets one blow and behaves exactly like a
  reed, so his boards cannot show him the difference. The screen made it worse: a twin with a ring still in it went
  grey after its first, like a spent reed. That was a false statement, not a mystery.
- He noticed colour = pitch by ear, so the sound is on. Colour has no effect on loudness until kin at stratum 8, and he
  asked at the right moment for that to land. Told him only that nothing he has uses it.

**So we did:** a bell stays bronze while it can still ring, and a twin loses its inner groove after its first ring.
**Watch for:** does he find the twin's use without help; does he mention the answer; does he cast more than one board.

## Template
**Date, build:**
**Reached:** (stratum, best loudness, time played)
**He said:**
**We think:**
**So we did:**
**Watch for:**
