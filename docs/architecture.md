# How it fits together

One set of rules, written once in Blood, runs in two places: on the server as a native program, and in every page as WebAssembly. JavaScript only draws,
listens for keys, and moves bytes.

```
 page                                                   server
 ┌──────────────────────────────┐                      ┌──────────────────────────────┐
 │ web/app.js, lobby.js, hold.js│  screens, keys       │ server/main.blood            │  one loop, sockets
 │ web/live.js                  │  socket, bytes       │ server/web.blood             │  files, HTTP
 │ page/page.blood              │  what JS can call    │                              │
 ├──────────────────────────────┤                      ├──────────────────────────────┤
 │ live/view.blood              │ ◄── live/wire.blood ──► live/room.blood             │
 │      live/beat.blood         │     the messages     │      live/beat.blood         │
 │      live/space.blood        │     the same rules   │      live/space.blood        │
 └──────────────────────────────┘                      └──────────────────────────────┘
```

## Three packages

- **`live`** has the rules, and may use nothing outside of itself (`caps: []`): no socket, no clock, no file. Whoever calls it says what time it is. This one
  decision pays for most of the rest. The same code runs on both sides, and a test can play a room with four people and bad connections in a
  moment.
- **`server`** has everything that touches the world. It waits for something to happen on any connection, tells the rooms, and sends what they have to say.
- **`page`** is a thin list of functions for JavaScript.

## The server's loop

One thread for everyone, so there are no locks, and nothing in it may wait. Each time round:

1. Read what arrived, and tell the rooms.
2. Every 50 ms, let a moment pass in every room that is started, and send everyone where the others are.
3. Send every room that changed to everyone in it.
4. Hang up on who is gone, and forget rooms that are of no use to anyone.

When nobody is on board of any ship, it sleeps until a message comes.

## Two kinds of news

It helps to decide early which kind something is.

| | Little and slow | Much and fast |
|---|---|---|
| For example | Who is here, names, whether it started | Where everyone is |
| Message | `ToPage.Room` | `ToPage.Sight` |
| When | Whenever any of it changes | Every 50 ms |
| What | All of it, every time | All of it, every time, packed by hand in `live/sight.blood` |
| When someone is behind | They get it anyway | They miss it, and the next one has everything again |

Neither ever says what changed, only how things are. So there is nothing to get out of step, and coming back after a lost connection is the same as
coming in.

## Joining

```
page    opens a WebSocket at /live
page    Hello { room, name, pass, key }
server  Welcome(your number), You(your stoker), then Room, and Sight if it is started
```

- **The room** is what stands after the `#` in the address. The first one there makes it. A lobby goes away with the last one, and a run waits for them (see below).
- **The pass** is a secret that each tab makes up for itself. Who comes back with the same one gets their place back. In the holding screen a place is
  kept for 30 seconds, and in the lobby not at all, because there is nothing to lose there. When a tab is copied, the last copy wins and the
  other one says so.
- **The key** is the secret of a stoker, what someone keeps between runs. It is the same in every tab of a browser, and [progress.md](progress.md) says more.
- **A number** (`id`) belongs to one person for as long as they are in the room, and is never used again there.
- **A round** starts when everyone in the lobby is ready (`Room.start_if_ready`). Whoever changes their role or talents isn't ready any more, and when the map changes or someone leaves, nobody is. What someone did in an earlier one doesn't count, however late it comes in.

## Leaving and coming back

Nobody is the host. The run is on the server, so it doesn't matter who drops out.

- **Someone is away** when their connection is gone, or when we heard nothing from them for 3 seconds (`LOST_AFTER`), as with a phone without a signal or a tab that is hidden.
  The others see them faintly. Their place is kept for 30 seconds after the connection has ended (`AWAY`), and after that they come in as someone new, into the same run.
- **While everyone is away, the run stands still.** `Room.tick` only counts moments then, so that pages keep in step, and with no connection at all not even that.
  It goes on with the first one who is back. All places are kept meanwhile, and the 30 seconds of the others begin when that one is there.
- **It waits for a day** (`KEPT`), and at most 1,000 runs do (`WAITING` in `server/main.blood`). A run that is over doesn't wait.
- **Exit game** takes only oneself out, to a lobby of one's own. It is only in the menu (`web/menu.js`), so that nobody leaves by mistake. Esc closes the map or leaves a post first, and only then opens the menu.
- **The way back.** The page keeps the code and the pass of its last run in `localStorage`. The lobby asks `/game/CODE` who is on board, which answers `{"names": ["Ann"]}`, or
  `null` when there is no such run, and offers Rejoin. A new tab with the link of that run is the same person again, if no other tab still is: each one holds a lock (`navigator.locks`) with
  the name of its pass.

## Saving

With the setting `DATA`, each run is a file in that folder, `CODE.json`: written every 10 seconds while someone plays, and once more when the server is told to stop, and removed when the run is over.
After an update, the new server reads them, and each run waits for its crew. If the server is killed, up to 10 seconds are lost.

- `live/save.blood` makes the text and reads it. It has the names of everything, so a later version can read it. **A new field in `Space`, or in anything in it, needs a default** (`pub foam: u64 = 0`), or
  every update that has it ends all runs. A test fails without one.
- `best_runs.json` there has the 50 best runs (`live/board.blood`), written whenever one gets in. `/best` answers with all of them. Without `DATA`, they are only in memory.
- A file is removed before its run is used, and written anew 10 seconds later. So a run that would stop the server does that twice at most.

## The end of a run

Some seconds after a run is over, `Room.back` takes everyone to the lobby and leaves a `Tally` in the room: points, numbers, and who did what (`live/score.blood`). The server puts it on the board and adds its place, and then everybody gets it in
`ToPage.Room`. Each page shows it for as long as one likes, while the room is a lobby already. The next run takes it away.

## Messages

`live/wire.blood` lists all of them. They are packed by position, without names, so both sides have to come from the same build. `VERSION` goes in front
of each. When a page and the server don't have the same one, the page loads itself again, once, and gets the new one. That is all it takes to
update while people are playing.

## When things go wrong

| | |
|---|---|
| The connection drops | The page tries again after 1/4 s, then more slowly, up to 5 s, each a bit at random so that not everybody comes at once |
| It hangs without closing | The page sends a ping every 2 seconds, and gives up after 8 seconds of silence |
| A tab is hidden | It draws no frames, so it says nothing. After a second, the server lets go of its keys, and after 3 seconds, they are away |
| Everyone is away | The run stands still until someone is back |
| Someone is too slow | They miss some of where people are. Far behind, they are disconnected, and start over from now |
| The server restarts | Runs go on where they were saved, and wait for the first one to be back. Lobbies are empty, with the same address. Everyone comes back by themselves |
| A message makes no sense | The connection ends |

## Adding to it

- **Something everyone should know**, such as a score or a ready mark: a field in `ToPage.Room`, set by `Room`, with `is_new = true`. Pages get it in `live_news` in
  `page/page.blood`.
- **Something someone can do now and then**, such as picking a color: a new `ToServer` message, a function in `Room`, and one in `page.blood` and
  `live.js`. The server checks everything it is told, because a message can come from anyone.
- **Something that moves**: see [movement.md](movement.md).
- **Something that is kept**: Blood has SQLite (`Dep { name: "sql.sqlite", source: .Blood }`). Save first and send after, so that nobody sees what could still
  get lost.

## Limits

- 6 people in a room (`PEOPLE`), also on the ship for three, and 4,000 connections. Above some tens in one room, don't send everyone to everyone any more. [movement.md](movement.md) says what to do instead.
- One process and one thread. More rooms than one core can take means a second server and something in front that sends each room to one of them.
- No sign-in. Whoever has a key is that stoker. Whoever has the link is in, and anyone in a lobby can choose the map.
- Blood calls itself pre-alpha.
