# What we tried before this

This starter is what was left over, on purpose, from a larger project (`blood-skateboard`) with a dozen realtime demos in Blood. This is what we learned from them.

## What we built

| | How people meet in it | What it taught us |
|---|---|---|
| A shared board, with undo and a history | Edits that everyone ends up with in the same order | Good for documents. Too much for a game |
| Small games: votes, connect four, pong | One room each | They worked, and were boring. Scale and speed are what shows off realtime |
| A village for hundreds | Steps from tile to tile | Needs no clever timing. Tell each person only about what is near |
| Bumper ships | Newton, and collisions | The snapping back, and how to end it |
| A robot arena | 3D physics, five fighters | The same timing works for heavy, complicated things |
| A race | Cars and motorbikes | Trembling comes from drawing for the wrong time |
| A pizza-eating race | Pages say where they are, and the server checks | Fine when people hardly touch each other |
| Monster battles | Turns | Plain messages are enough. Give people time to come back after losing the connection |
| Robots, cars and monsters built by AIs | An MCP server in the same program | Every error should say what to do about it |

## How we got to the movement

1. **First, pages played on from the last message.** That felt immediate, and we thought it was enough.
2. **Then the bumper ships snapped back.** The page and the server each counted moments from when a key press reached them, so the same press could happen one moment apart on the two sides.
3. **Numbering the moments the same way fixed it.** With 80 ms there and back, four players and 100 NPCs, a player's own ship was more than half a ship off 12 to 18 times a minute
   before, and 0 to 0.4 times after.
4. **The race still trembled.** It was drawn for `performance.now()`. Drawing for the time of the frame took the car from about 4 pixels off an even motion to 0.3.
5. **Corrections still kicked.** They kept the place but not the speed. A damped spring that takes over both fixed that. Other cars went from 4.4 to 1.4 pixels off at 80 ms.
6. **Three games had their own copy, so it became one piece**, `live/beat.blood`. The robot arena went from 27 visible corrections to 1, in about 3,360 messages at 80 ms.

What it can't do: at 200 ms with five people who fight each other, the arena got no better. Nobody can foresee what somebody else is about to do.

## What we measured

On one computer, with simulated delay and simulated phones. We haven't measured with real phones.

- **The server is not the limit.** On one core it was 8% busy with 1,000 people in the village, and about as much with 580 ships in the ring.
- **Sending is.** Either of those took 100 to 120 Mbit/s. 300 people in the village took 15.
- **Phones in crowds are.** On a processor slowed down four times, the page took 38 ms for a frame with 1,000 people in the village, and 5 ms with 300. 60 frames a second leave 16.

## What we would do again

- The rules in one package that can't touch a clock or a socket, for both sides.
- Tests that play random games over slow connections. They found what trying it out didn't.
- Measuring before and after. Twice, what we were sure of was wrong.
- Real connections in demos and tests, never pretend players.
- One process, one thread, one file for each idea.

## What we left behind

Not in this starter, but known to work in Blood if you need it:

- **Things that are kept**: SQLite, saved before it is sent.
- **Editing something together**: a page keeps what the server said and its own edits apart, and puts them on top of each other.
- **Names that belong to somebody**: a key in the browser, of which the server only keeps the hash.
- **AIs that take part**: MCP over HTTP, in the same server.
- **Crowds**: only what is near, in squares, at 10 times a second.
- **NPCs** that pages can foresee.
