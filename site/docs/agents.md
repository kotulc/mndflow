---
title: Work with agents
description: Read, check and change a model from the command line
---

# Work with agents

Everything in mndflow is JSON, and its command line runs without a browser. An agent can write a model, check it
and draw it, and you can open the result in [the app](/app).

Run it from a copy of the [repository](https://github.com/kotulc/mndflow):

```bash
npm run start -w @mnd/cli -- fold related     # print a sample model as a tree
```

| Command | Does |
|---|---|
| `fold` | Prints the tree of blocks |
| `check` | Lists what is wrong with a model, and what was repaired |
| `project` | Draws one layer as text, or as a picture with `--svg` |
| `run` | Applies a change and prints what it wrote |
| `collect` | Turns a folder of definitions, diagrams and Markdown into one file. With `--workspace`, the app can import it |

`npm run mcp -w @mnd/cli` serves its modeling tools over MCP.

The [full list](https://github.com/kotulc/mndflow/blob/main/apps/cli/README.md) is in the repository.
