# Roadmap (SPOILERS)

```mermaid
graph TD
  slice[First shaft: 14 strata, casting, answer, ending]:::done --> play1[Blind playtest 1]:::next
  slice --> deploy[GitHub Pages]:::done
  deploy --> play1
  play1 --> onboard[Tune first ten minutes]:::done
  play1 --> mix[Sound mix by ear]
  play1 --> inside[Look inside: zoom into a cast bell]
  play1 --> valley{Is one shaft enough?}
  valley --> sites[The other six frames: shafts with odd shapes, fixed bells, scarce metal]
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
| Blind playtest 1 | He has played without spoilers and the log holds his words. Under way: first hour logged |
| Tune first ten minutes | He, or a fresh player, casts a bell without being told to. Met in playtest 1, no tuning needed |
| Sound mix | He leaves the sound on |
| Look inside | Any cast bell can be entered during a paused strike, to any depth |
| Other six frames | Each needs a different way of thinking; `prove.mjs` covers all of them |
| Peal book | Casts persist across shafts and copy as text |
| Frames that hear each other | One frame's answer is another's hammer |

Everything after playtest 1 is provisional. If the core does not grip him, change the core, not the list.
