---
title: Use the app
description: What each part of the window does, and where your work is kept
---

# Use the app

[The app](/app) opens on an example shop. Choosing something shows what it is; opening it (a double click, or
Enter in the explorer) goes inside.

## The window

| Part | What you do there |
|---|---|
| **Header** | Undo and redo, export and import, or start a new workspace |
| **Explorer** | Browse the library of definitions and the models. Choosing a row selects it; opening one moves the canvas |
| **Stage** | See one layer as a diagram, and change it |
| **Tray** | Read and edit the details of whatever you picked |

## On the stage

**The left button works with what is there. The right button makes something new.** A right click adds
something at that point, and a right drag draws something with a size, or a line between two blocks.

You don't place cards by hand; mndflow lays them out.

## Your work

- It is saved in this browser as you go. It is not sent anywhere.
- **Export** writes the whole workspace to a file, and **import** reads it back.
- Clearing your browser's site data removes it, so export what you want to keep.

## Run it yourself

You need Node 18 or later.

```bash
git clone https://github.com/kotulc/mndflow
cd mndflow
npm install
npm run dev        # http://localhost:5173
```
