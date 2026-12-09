# kaueprata

one repo for my site

| folder | site | used to be |
| --- | --- | --- |
| `main/` | https://kaueprata.com | `github.com/sonderzudo-lab/kaueprata.com` (full history kept) |
| `lab/` | https://lab.kaueprata.com | `github.com/sonderzudo-lab/lab.kaueprata.com` (full history kept, the corrida da tabuada game lives in `lab/tabuada/`) |

both folders came in with `git subtree add` (no squash) so every old commit is still here. `git log` shows all of them but `git log -- main/index.html` stops at the import because the old commits used root paths, use `git log --follow` for that

## hosting (vercel)

each site has its own vercel project and domain. in each project settings set **root directory** to `main` or `lab`. each folder keeps its own `vercel.json`. to only rebuild the site that changed set the project **ignored build step** to

```bash
git diff HEAD^ HEAD --quiet -- .
```

## tests

```bash
cd lab
node --test tests/game-core.test.cjs
```

## about ai

i use ai tools (claude code, cursor) to help build this stuff. i still review and ship everything myself
