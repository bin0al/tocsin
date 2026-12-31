# Roadmap (SPOILERS)

```mermaid
graph TD
  slice[First shaft: 14 strata, casting, answer, ending]:::done --> play1[Blind playtest: to the ending]:::done
  slice --> deploy[GitHub Pages]:::done
  deploy --> play1
  play1 --> onboard[Tune first ten minutes]:::done
  play1 --> mix[Sound mix by ear]
  play1 --> inside[Look inside: zoom into a cast bell]
  play1 --> valley{Is one shaft enough?}:::done
  play1 --> curve[Casting rework, late curve, skipped lore]:::done
  curve --> play2[Playtest the second half]:::next
  play2 --> sites
  valley --> sites[The other six frames: shafts with odder shapes, fixed bells, scarce metal]
  inside --> sites
  sites --> library[Peal book: named casts, share codes]
  sites --> join[Frames that hear each other]
  library --> join
  join --> end2[Second ending]
  classDef done fill:#2f4f3a,color:#fff
  classDef next fill:#6a5320,color:#fff
```

| Node | Done when |
| --- | --- |
| Deploy | Travis opens a URL, and pushing updates it |
| Blind playtest | He has played to the ending without spoilers and the log holds his words. Met: playtests 1 and 2 |
| Is one shaft enough? | He says whether he wants more after the ending. He asked for it unprompted. More, once casting is fun |
| Casting rework | Craft beats a chain of cast bells at every stratum (`prove.mjs`, brute column), and every cleared stratum gets its lines read out. Met |
| Playtest the second half | He says casting is a puzzle, not a formula, and the last strata are neither a stroll nor a wall |
| Tune first ten minutes | He, or a fresh player, casts a bell without being told to. Met in playtest 1, no tuning needed |
| Sound mix | He leaves the sound on |
| Look inside | Any cast bell can be entered during a paused strike, to any depth |
| Other six frames | Each needs a different way of thinking; `prove.mjs` covers all of them |
| Peal book | Casts persist across shafts and copy as text |
| Frames that hear each other | One frame's answer is another's hammer |

Everything after the second-half playtest is provisional. If the core does not grip him, change the core, not the list.
