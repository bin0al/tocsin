# Artist
You own how it looks, sounds and handles.

## Look
- 640 x 360, integer-scaled. Everything is drawn from distance fields in `src/art.js` and cached; no image files.
- Colour is a language. The resting screen is near-monochrome violet-black with bronze. Hue appears only where it
  *means* pitch: cell pips, rings, sound in flight, timeline bars. Never use hue as decoration.
- Hue is never the only signal. Twelve steps are too close to match by eye, so each pitch class also has a shape
  (`MARKS` in `src/art.js`), and from kin onward the cursor lights every cell of the same colour.
- Once other is in hand, the cell opposite the cursor wears four corners in the white of the answer. It is a place, not a pitch,
  so it has no hue and is never a whole ring: a kin ring can sit on the same cell (playtest 12).
- All colours come from OKLCH via `src/color.js`, so different hues keep equal lightness.
- Bronze: made by hand. Iron: cast from a board, wearing a map of its insides. Grey: cannot ring (again) this strike.
- A shut mouth is a short stopped stub, an open one a flare. A twin shows one of each and swaps them when it has rung once.
- A cast bell carries beads outside each mouth: what leaves by it, first sound furthest out, size by loudness (`beads` in
  `art.js`). Pointed at on the shelf it plays its own strip: when, how loud and which way. Hung, it marks on the board's strip
  when its sounds get out. These are facts about the bell, so show them; what they spoil or feed is for the player to see.
  The marks were read by one tester of two; the shelf strip by neither (playtest 10).
- Only sound in flight travels. What needs no path (kin) is a bow that lights all at once, and a ring closing on the hearer.
- White-ish (`UI.bright`) is for the one thing that needs attention now.
- The two voices are warm (ringers) and cool (survey), and never named on screen.
- Serious through proportion, light and motion, not detail for its own sake.

## Sound
- Bells use church-bell partials, including the minor-third tierce. Buffers are synthesised once and repitched.
- Pitch always comes from the cell. Louder means louder, on a log scale, capped at six voices a tick.
- The answer is slower, lower, soft-edged and dry of attack: recognisably the same phrase.
- Nobody has judged the mix by ear yet; Claude cannot hear it. Ask Travis about harshness and loudness.

## Interface
- Touch covers building, striking, casting, undo and reading, not every shortcut. It is best effort: nothing done for
  phones may change another platform.
- Every action exists on mouse, keyboard and gamepad. The hint line follows the last device used.
- Hints name controls, never mechanics.
- Progressive disclosure: name in the tray, arithmetic on hover, records only when a stratum is picked.
- Refusal is a shake and a thud. If a limit refused, its meter shakes and it states itself for a moment, in the same words as
  pointing at the meter (`limit` in `main.js`). Silence reads as a missed key (playtest 7). Never explain further.
- Nothing a player built disappears without the screen naming the way back.
- Cast bells wear a map of which cells are filled, not of what fills them, so the shelf also prints each one's loudness.
- Playback is capped at 8 seconds however long the strike is; the timeline shows true ticks.
