# Deep Thought Education

Story-driven JEE Advanced lessons with a question after every idea, fully solved previous-year
problems, interactive labs, handwriting on every lesson, and ambient study sound.

## Use it

- **Online:** enable GitHub Pages for this repository (Settings → Pages → deploy from branch, root folder)
  and open the site.
- **Offline:** clone or download the repository and open `index.html`. It works straight from disk,
  with no server and no internet connection.

**Search** (🔍 in the top bar, `Ctrl/⌘ K` or `/`) finds anything inside the lessons: ideas, formulas,
key results, JEE traps, questions, solutions and labs. It understands formulas typed loosely (`F=qvB`,
`mu0 I/2 pi r`, `qB/m`), typos, abbreviations (emf, KVL, RHR…) and words like *formula*, *trap*, *pyq 2019*
or *lab*. Picking a result opens the lesson at that exact spot, highlighted. The Library search box shows
matches from inside the lessons too.

**Lessons unfold one question at a time.** Everything after a concept check or PYQ stays folded away (only the start of
the next part shows through, under a lock) until that question has been tried — right, wrong, or with *Show solution*.
A part that has opened once stays open, even after *Try again*; *Clear all saved answers* folds every lesson up again.

**Start one lesson or one chapter over.** Once a lesson has progress, a small *Reset lesson* link appears at the end of
the line above its title, and a chapter overview gets *Reset chapter progress* at the bottom. Either clears just those
answers and folds those lessons back up; other lessons and chapters, handwritten notes and settings are kept.
Search is free to browse: opening a result that is still folded away opens the lesson down to it, and it stays open.

**Coming back after a break.** Open a lesson 12 hours or more after you last worked in its chapter and a *Welcome back* recap
comes up first: the Recap box of every earlier lesson, then the parts of the current lesson you had already read, with their
key ideas and JEE traps, stopping exactly where you left off. *Continue where I left off* takes you to that spot. *Recap so far*,
in the line above a lesson's title, shows the same recap whenever you want it.

Progress, answers, handwritten notes and settings are kept on the device. Use **Export backup** /
**Import backup** at the bottom of the Library page to save them to a `.json` file or move them to
another device or browser. Backups are interchangeable with the single-file version of the app.

## How it's laid out

| Path | What it is |
| --- | --- |
| `index.html` | The app shell: layout, navigation, syllabus manifest |
| `assets/app.css` | All styles, with fonts embedded |
| `assets/app.js` | App core: router, quiz engine, lab framework, handwriting, ambient sound, backup |
| `chapters/<id>.js` | One file per chapter (its lessons and interactive labs). It loads the first time one of that chapter's lessons is opened |
| `tools/build.py` | Builds all of the above from the single-file version of the app |
| `assets/search-index.js` | The search index (every lesson cut into findable pieces). It loads the first time you search |
| `tools/backup.js` | The Export / Import backup module |
| `content/shared/gate.js` | Lesson gates: a lesson unfolds one question at a time (every chapter). Patched into the end of `assets/app.js`, its styles (in `content/shared/styles.css`) into `assets/app.css`, by `tools/build.py site`, `tools/add_chapter.py` and `tools/enrich_chapter.py` |
| `content/shared/reset.js` | *Reset lesson* / *Reset chapter progress*: start one lesson or chapter over without touching anything else. Patched into `assets/app.js` right after the lesson gates, the same way |
| `content/shared/recap.js` | *Welcome back*: opening a lesson 12 hours or more after last working in its chapter first shows a recap of the chapter so far: each earlier lesson's Recap box, then the current lesson's parts (with their key ideas and JEE traps) only as far as the learner had read, and where to pick up. *Recap so far* above each lesson's title opens it any time. Patched into `assets/app.js` after the resets, the same way |
| `tools/search.js`, `tools/search.css` | Search: ranking, the search panel, jumping to a result |
| `tools/search_index.py` | Builds the search index, turning each rendered formula back into searchable text |
| `content/<id>/` | Source of a chapter written on its own (outside the single-file app): `chapter.json`, `lessons/NN.html`, `labs.js`, and optionally `theme.css`, `ambient.js`, `synonyms.txt` |
| `tools/add_chapter.py` | Builds one `content/<id>/` chapter into the site (see below) |
| `tools/chemfig.py`, `tools/tex.js` | Chemistry figures (rings, formulas, reaction arrows) as themed SVG; TeX/mhchem → KaTeX HTML |
| `tools/physfig.py` | Physics figures (springs, walls, pendulums, waves, pipes, standing-wave envelopes) as themed SVG |
| `tools/vecfig.py` | Vector figures (arrows with named vectors, angle arcs, right-angle marks, slanted grids, an oblique 3D view for boxes and parallelepipeds) as themed SVG |
| `tools/check_chapter.js` | Browser check: opens every lesson, makes sure every lab draws, answers every question with its key; optional screenshots |
| `tools/verify_answers.py` | Re-derives the answer to every question of the physics, physical-chemistry, mathematics and Fundamental Mechanisms source chapters and compares it with the key |
| `tools/verify_vectors.py` | The Vector Algebra checks used by `verify_answers.py`: builds vectors that meet each question’s conditions, and reads every option’s LaTeX so only the keyed one may match |
| `tools/calcfig.py` | Calculus figures (graphs drawn in their own data coordinates, families of curves, slope fields, shaded areas, tangents, sectors, reference triangles, flowchart boxes, an animated hourglass) as themed SVG |
| `tools/emfig.py` | Electromagnetism figures (field regions of dots and crosses, field lines, bar magnets, coils seen from the side that a magnet can sit inside, loops, circulation arrows, induced-field circles, and circuit symbols: resistor, inductor, cell, switch, capacitor, bulb, meter, a galvanometer dial whose needle can swing) as themed SVG |
| `tools/verify_emi.py` | The Electromagnetic Induction checks used by `verify_answers.py`: re-derives every answer independently (rods on rails, falling magnets and LR circuits are simulated step by step, rotating-rod emfs integrated, the square-loop mutual inductance summed from the Biot–Savart law) and reads every option’s numbers, with their units, so only the keyed one may match |
| `tools/verify_integrals.py` | The Indefinite Integration checks used by `verify_answers.py`: reads every option’s LaTeX as a function and differentiates it numerically, so only the keyed antiderivative may give back the integrand; values are recomputed by numerical integration, and the Antiderivative Pairs cards are checked too |
| `tools/orgfig.py` | Organic mechanism figures (skeletal fragments with lone pairs, formal and partial charges, glowing attacker and target halos, and curved electron-pushing arrows) as themed SVG |
| `tools/verify_mechanisms.py` | The Fundamental Mechanisms checks used by `verify_answers.py` (needs RDKit): pushes each question's reactants through the chapter's own engines written as reaction rules (Grignard, condensation, acyl substitution, aldol and ring closure, haloform, Cannizzaro, decarboxylation, Hofmann, carbylamine, diazonium), compares every option's structure and its printed formula, ranks acids and bases from the NCERT pK<sub>a</sub> and pK<sub>b</sub> tables, and counts on the molecule graph, so only the keyed option may match |

The first visit loads about 0.6 MB instead of the whole 16 MB course. Each chapter (1–6.9 MB; at most about 0.35 MB once compressed) loads when
you need it, and opening a chapter overview fetches it in the background.

## Adding or updating chapters

The app is authored as one self-contained HTML file. To publish a new version:

```bash
python3 tools/build.py site path/to/single-file.html
```

That regenerates `index.html`, `assets/` and `chapters/`. To add Export / Import to a single-file copy:

```bash
python3 tools/build.py single path/to/single-file.html path/to/output.html
```

The script checks every place it patches and stops with a message if the source has changed shape.

### Chapters written as their own source folder

Eight chapters live in `content/<id>/` rather than in the single-file app:

| Chapter | Folder | Tone · ambient sound |
| --- | --- | --- |
| Alcohols, Phenols & Ethers | `content/alcohols-phenols-and-ethers/` | vine · Still-room |
| Oscillations & SHM | `content/simple-harmonic-motion/` | tide · Slow swell |
| Waves & Sound | `content/waves-and-sound/` | chorus · Resonant hall |
| Chemical Thermodynamics | `content/chemical-thermodynamics/` | dusk · Evening café |
| Vector Algebra | `content/vector-algebra/` | fjord · Wind harp |
| Indefinite Integration | `content/indefinite-integration/` | dune · Hourglass |
| Electromagnetic Induction | `content/emi/` | copper · Night substation |
| Fundamental Mechanisms | `content/fundamental-mechanisms/` | orchid · Fume hood |

Their lessons use light markup — `<card>`, `<callout kind="…">`, `<q type="…" answer="…" pyq="…">`, `<lab sim="…">`,
`$…$` maths with `\ce{…}` chemistry, and `<?py fig(…) ?>` figures drawn with `tools/chemfig.py`, `tools/physfig.py`, `tools/vecfig.py`, `tools/calcfig.py`, `tools/emfig.py` and `tools/orgfig.py`
(a figure can animate by wrapping parts in `g(…, 'osc-swing' | 'wav-travel' | …)`, classes defined in the chapter's
`theme.css`). A lab can start in a given state with extra `data-…` attributes on `<lab>`, and a line
`/* include: shared/rush.js */` in `labs.js` pulls in the shared quick-fire game engine. `"compactVec": true` in
`chapter.json` (used by Vector Algebra) redraws KaTeX's `\vec` arrows with a lighter, pixel-identical markup, which
keeps a chapter with thousands of vectors fast. `"revision": 2` (3, …) in `chapter.json` marks a chapter that has been
rewritten so that its lessons and questions no longer line up with the earlier version (Vector Algebra is at revision 2):
its question ids become `<id>.v2.<lesson>.<k>` and its handwriting pages `<id>.v2/<lesson>`, so answers and notes saved
for the old version — in a browser or in an old backup — are never shown on the new lessons. They are not deleted, just
no longer read. Everything else is ordinary HTML and passes through, which Indefinite
Integration uses twice: a `<div class="ii-steps">` worked example is revealed one line at a time (wired up in its `labs.js`),
and a `<template class="ii-data">` placed right after a `<lab>` holds formulas, typeset at build time, that the lab shows
inside its own controls. Electromagnetic Induction keeps its thirteen labs as one file each in `content/emi/labs/` (pulled
in by `/* include: emi/labs/… */` lines), and adds a few page elements of its own, styled in its `theme.css`: “Spot the slip”
worked solutions (`<div class="emi-slip">`), “Myth or physics?” cards (`<details class="emi-myth">`), “Try it” boxes,
“By the numbers” strips and a timeline. Fundamental Mechanisms does the same with its nine labs in
`content/fundamental-mechanisms/labs/` and its own elements in its `theme.css`: an engine badge on every lesson (`fm-plate`),
attacker / target / leaving group / outcome cards (`fm-run`), “Spot the slip” (`fm-slip`), “Myth or mechanism?” cards
(`fm-myth`), memory hooks (`fm-hook`) and tap-to-flip flashcards (`fm-card`). The full syntax is in the docstring of `tools/add_chapter.py`. To build them (or a new chapter written the same way):

```bash
(cd tools && npm install)        # once: KaTeX 0.19.1, the version the site's CSS and fonts are for
```

```bash
for c in content/*/chapter.json; do python3 tools/add_chapter.py "$(dirname "$c")"; done
```

To check them:

```bash
pip install rdkit                # once: verify_answers.py works out the Fundamental Mechanisms answers with it
```

```bash
python3 tools/verify_answers.py
```

```bash
node tools/check_chapter.js simple-harmonic-motion waves-and-sound --shots /tmp/shots
```

(Check one or two chapters per run: each chapter adds 1–2 MB of lessons to the page, and checking all of them at once
can run a small machine out of memory.)

That writes `chapters/<id>.js`, adds the chapter to the manifest in `index.html` and to the search index, and adds its
colour tone (`assets/app.css`), ambient soundscape and search synonyms (`assets/app.js`, `tools/search.js`) between
`chapter:<id>` marker comments. It is safe to run again. **`tools/build.py site` regenerates those files from the
single-file app, which does not contain these chapters — so run `add_chapter.py` again for each of them after it.**

### Enriching a chapter that came from the single-file app

`content/enrich/<id>/` holds additions to an existing chapter — story openers, a breather in every lesson,
memory hooks, splits of overlong cards and a closing game — written in the same light markup, each placed
relative to a heading, question, lab or callout of the original lesson (see the docstring of
`tools/enrich_chapter.py`). Current Electricity and Magnetism are enriched this way:

```bash
python3 tools/enrich_chapter.py current-electricity magnetism
```

The original lessons are not edited: every addition is wrapped in `<!--enrich-->` comments, so the tool removes
its previous output before applying, and is safe to re-run. **Run it again after `tools/build.py site`**, which
rebuilds those chapter files from the single-file app. Styles shared by every chapter (breathers, lesson gates) live in
`content/shared/styles.css`, and the lesson gates themselves in `content/shared/gate.js`; the quick-fire game engine both enriched chapters use is `content/shared/rush.js`.

