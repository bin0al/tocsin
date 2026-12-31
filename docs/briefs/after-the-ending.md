The game is Tocsin, a browser puzzle game about bells: hang bells, strike them, see how far down it goes.

You are picking up a game whose first shaft has already been finished, down to its last find. You have not seen that part, so here is what a player would know by now. The board on the frame and the bells on the shelf were made by someone else. There is more to the game than this shaft: find it, and get as far as you can there.

**How it works**
- The hammer (the pale ball) strikes one bell. A bell that rings sends its sound out of each of its mouths. Sound crosses one cell a beat, passes over empty cells, and rings the next bell it meets or leaves the frame.
- Sounds that reach a bell on the same beat are added together, then multiplied by how many there were: (1 + 1) × 2 = 4.
- A bell rings once in a strike. Sound that reaches it later is lost.
- The score is the loudness of every ring added up. Point at a bell to see its sum. The dotted lines in the shaft on the right are finds. Point at the shaft to read them, and below the last one to see what the next needs.
- `c` casts the whole board into one bell and puts it on the shelf, once a shaft allows it. Struck by one sound, a cast bell multiplies it by the loudness of the board inside. Struck by several at once, that loudness is raised to a power. It has a mouth wherever sound left the board it was made from.

**The bells**
- reed: one mouth
- fork: two mouths, side by side
- yoke: two mouths, one step further apart
- slow: one mouth, and it holds the sound a beat before passing it on
- twin: two mouths, side by side, one open and one shut. It can ring twice in a strike, the second time out of the other mouth
- kin: two mouths, side by side. It also rings, a beat later, when any bell on a cell of its own colour rings, with no path between them. Pointing at a cell lights the others of its colour
- crown: six mouths

**Controls**
You have a mouse and a keyboard. 60 frames are one second.
- `aim@X,Y` moves the mouse pointer there
- `click:N` presses and releases the left button; `rightclick:N` the right button
- `grab:1` presses the left button and keeps it down; `drop:1` lets go. To drag: `aim@A,B grab:1 aim@C,D drop:1`
- Any key by its name: letters (`a:2`), `space`, `tab`, `escape`, `left`, `right`, `up`, `down`, `comma`, `period`, `digit1` to `digit9`. Hold shift with `shift+`, as in `shift+a:2`
- `wait:N` lets time pass

In the game: click a bell in the list to hold it, click a cell to hang it, click a hung bell to turn it one step anticlockwise, `q` to turn it back. A new bell faces like the last one turned or lifted. Right click lifts a bell. Drag moves bells and the hammer. `space` strikes, `z` undoes, `n` clears the frame, `c` casts. Right click on a shelved bell swaps it with the board on the frame. Nothing is ever used up.

Positions: the middle cell is 0.4625,0.4556. One cell right adds 0.0563 to X. One row down adds 0.0861 to Y and 0.0281 to X. The list is at X 0.08, with reed at Y 0.067 and each next bell 0.061 lower. The shelf places start at 0.047,0.631 and are 0.059 apart, three to a row, with the second row 0.139 lower.

One `do` can hold many steps and several `shot`s, which is the way to watch something move, for example `space:2 shot wait:15 shot wait:15 shot`. A long strike can take 8 seconds to play. The game has sound, which you won't be able to hear.

You have about 80 turns in all, and each command or screenshot you open is one, so keep a few back for `stop` and your report.
