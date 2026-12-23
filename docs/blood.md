# Working in Blood

[Blood](https://blood-lang.org/) is a young language that calls itself pre-alpha. This project uses 0.0.19. Its own guide is [skills/blood/SKILL.md](../skills/blood/SKILL.md): read that first. Also, `blood guide` prints
documentation that fits your version. Here is what helped, and what cost time.

## Every day

```sh
export PATH="$HOME/.blood/bin:$PATH"
blood check --all-errors          # types and ownership, in seconds
blood test                        # all tests
blood test live --seeds 0:48      # random tests with more cases
blood test --replay TOKEN         # a case that failed, again
blood map --sig 'std.json.*'      # which functions there really are
scripts/dev.sh                    # builds and runs. Files in web/ only need a reload
```

A test with a parameter, `test "…" (random: u64)`, gets another number each time. Make it the seed of `std.rand.seeded`, and one test covers thousands of different games.

## Setting up

- The page needs **Clang 19** or newer and `wasm-ld`. Clang 18 stops at `getelementptr nuw`.
- Behind a proxy, the installer can't look up the latest version. Say which: `install.sh --version 0.0.19`.
- `package.lock` pins the packages, and `blood pkg fetch` gets them. `scripts/build.sh` does that.
- `workspace.blood` lists what packages inside of packages may use. When one is missing, `blood check` says which.

## What cost time

- **Without `--release`, the page's WebAssembly is broken** in 0.0.19 (`i64.load[0] expected type i32`). `scripts/build.sh` never does that.
- `BLOOD_CPU=generic` makes a server for any 64-bit PC, and stops Clang when it makes WebAssembly. So it is only set for the server.
- Two `blood build`s in the same folder at the same time stop each other.
- A closure can only be a direct argument, not a variable. In one that goes to `Map.modify` there can't be another one.
- `Vec.remove` can fail, so it needs `?`, `??` or `try`.
- A function without `->` can't end in a value. Write `let _ = ...`.
- `match try f() { ... }` doesn't parse. Put the result in a variable first.
- In a `for x in mut xs`, `x` can be changed, and is written without another `mut`.
- Whole numbers stop the program when they go below 0 or too high. For `a - b`, know that `a` is larger. That is a feature: the tests find it.
- `Map` can be slowed down on purpose by whoever chooses the keys. Rooms are named by strangers here, so for a big public server use `std.SecureMap`.

## Patterns that worked

- **`caps: []` for the rules.** The compiler makes sure that nobody reads a clock in there.
- **`Type.name(mut x: Type)`** for everything that belongs to a type, and one file for each idea, with what it is for at the top.
- **Take a thing out of the map while you work on it.** The server removes a client before it reads from it, and puts it back after. Then it can change everything else meanwhile.
- **JavaScript can't be handed memory**, so an answer waits in the module until `live_take` copies it out. Text and lists go as JSON, what comes 60 times a second as plain
  numbers.
- `@derive(bind.Pack)` packs messages. For thousands a second, write the bytes by hand (`Room.sight`).

## Comments and names

Comments say why, in plain words, and what goes together with what. Names are ordinary words: `Orders.take`, `Beat.hear`, `Drift.settle`.
