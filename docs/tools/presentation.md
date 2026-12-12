# presentation

**Model tool.** Drafts, checks and lists a model's presentations: ordered, narrated ways through it, played like a slide deck. The format and how one plays are in presentations.md.

| | |
|---|---|
| **use case** | explaining a system stop by stop (mndsite: Build a site, 3 stops) |
| **takes** | a model file; to draft, a start: a flow or sequence diagram, or a chain of relations |
| **writes** | the model file's `presentations:` list: stops (`title`, `at`, `open`, `fit`, `show`, `summary`, `into`, `pace`) and their steps (`relation` or `mark`, `text`) |
| **you decide** | the stops and their one point each, what opens, the words |
| **surface** | `mnd presentation draft <folder> [--force]` (the whole model's tour: each model file's own, and the overview's leading into each; presentations.md *Drafted*), `mnd presentation draft <model> --from <diagram>`, `mnd presentation check <model or folder>` (warns of a diagram no tour visits and of lines stepped on a treemap), `mnd presentation list <model>` (the tours as played: stops, what each is at and shows, every step), `mnd presentation deck <model> [presentation] [--out deck.json]` (2026-12-07: a tour as an mndmap deck, laid out and routed as the app does: a stop a slide drawing its diagram or the model's treemap, a step a build marking its line, else its ends or nearest drawn block; `into` not followed yet) |
| **open** | whether a draft stops at every step of a flow or groups them |
