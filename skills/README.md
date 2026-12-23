# Skills

What an AI should read before it works here. People can too.

| | Read it | Copied from |
|---|---|---|
| [blood/](blood/SKILL.md) | **Before writing or changing any `.blood` file** | [anomalyco/blood](https://github.com/anomalyco/blood), `skills/blood` at `1783fd5`, for Blood 0.0.19 |
| [baku/](baku/SKILL.md) | Before making pictures or models. [art/README.md](../art/README.md) comes first | The skill that comes with [Baku](https://github.com/anomalyco/baku) 0.7.5 |

Both are unchanged copies, each with its own license in its folder (Blood's is MIT, Baku's is GPL 3 or later). To change what an AI does here, write it in `AGENTS.md` or
`docs/`, so that a newer copy can simply replace these.

Claude Code looks for skills in `.claude/skills/`. The two files there only point here. Other tools find them through `AGENTS.md`.
