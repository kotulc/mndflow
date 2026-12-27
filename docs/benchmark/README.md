# Layout benchmark

**Step 1 of layout-plan.md: the example's flow-type diagrams, as mndflow draws them and as mermaid would.** Each later step is judged against `before/`.

## What is here

| File | Is |
|---|---|
| `*.mmd` | each diagram written as mermaid, from the sample named in its first line |
| `before/<diagram>.png` | mndflow in a landscape window, mndflow in a portrait window, mermaid 11 (dagre), side by side (2026-12-16) |

The Checkout model is left out: a model draws as a treemap, without lines, so there is no flow to compare.

## How to redo it

| Side | Recipe |
|---|---|
| mndflow | `npx vite-node scripts/shots.ts samples/example.json <out> <port> "Payment retry$\|Order states$\|› Shop$"` with the dev server up (prefix `MSYS_NO_PATHCONV=1` in Git Bash) |
| mermaid | `npx -p @mermaid-js/mermaid-cli mmdc -i <file>.mmd -o <file>.png`, or paste into mermaid.live. mermaid is not a dependency of this repo |

## What the renders show (2026-12-16)

| # | Finding | Seen in |
|---|---|---|
| 1 | **The direction flips with the window**, and the arrangement changes entirely rather than turning: Cancel order sits above the line in landscape, bottom-left in portrait | all three |
| 2 | **Ranks don't follow the flow**: mermaid puts the three outcomes (Confirm, Wait, Cancel) on one rank; ours scatters them, and Retries left? sits beside Confirm order | Payment retry |
| 3 | **Lines merge and cross**: Confirm and Cancel share a trunk into Done; the retry loop crosses other lines; Payment failed's retry joins Pending → Paid, so that line reads as two-way | Payment retry, Order states |
| 4 | **Line labels go missing**: charged, handed over and signed for are not drawn, in either window | Order states |
| 5 | **Small in the wrong window**: Shop fills a third of a landscape window's height | Shop |
| 6 | **Where mermaid is worse**: its unconnected subgraphs (Data, How it runs) float top-left, out of the file's order, and it has no ports or sides. Ours keeps region order and the externals at the sides. Step 3 must keep both | Shop |

Findings 1–3 are what steps 2–4 address. Finding 4 is a bug on its own; it may be the router dropping labels it has no room for.

## After step 2 (2026-12-21)

Swept over 16 generated flow-type diagrams: the example's two, a 15-step branching flow, and 13 of the code sample's call chains (6–64 steps), each written to mermaid from the graph. The benchmark composites redone are in after/.

| # | Finding | Status |
|---|---|---|
| 1 | direction flips with the window | fixed: one layout in every window |
| 2 | ranks don't follow the flow | fixed where the file lists a loop out of order (inputs first, list order breaks ties); Payment retry's outcomes still sit on different ranks: step 3 |
| 3 | lines merge and cross | open: steps 3–4 |
| 4 | labels go missing | fixed: ELK makes rank room for each name; an upright leg is measured by the name's height |
| 5 | small in the wrong window | worse for tall flows on a wide window; the accepted cost of a fixed direction. `direction: across` is the answer per package or diagram |
| 7 | **a long chain is a thin strip**, in mermaid too: every code-sample flow is a plain call chain | fixed past mermaid: a plain chain past 12 steps folds into equal columns, by count, never by the canvas |
| 8 | **a 60-step chain is a list, not a flow** | open, for the translator: a call chain that long says little as a picture; sub flows or a table read better |
