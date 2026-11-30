# Nutrition unpacked

An English interactive nutrition storytelling project: **Is your food giving you the nutrients you think it is?**

## Homepage style studies

`directions.html` offers three switchable editorial treatments: Tomato table (Fraunces), Aubergine atelier (Cormorant Garamond), and Blue plate special (Archivo Black), all with DM Sans body text. The original SVG overhead table illustration uses theme-aware colors, with the existing photographic food stickers. Google Fonts are self-hosted with their OFL licenses in `assets/fonts/`. The primary prototype remains at `index.html`.

## Current status

Homepage prototype and a complete 27-food chapter 02 interaction, not the finished four-chapter story. Chapter 02 uses the selected Tomato table palette, Fraunces headings and DM Sans body text.

All 27 food stickers are available from the first classification round, in a scrollable counter. Foods can be dragged with mouse/pen or selected and assigned with buttons; touch supports tap-to-select and page scrolling. The reference groups contain nine foods each: Staples, Protein and Vegetables. Checking the groups reports matches and shows the project's reference grouping.

Classification and ranking are consecutive sections. A separate sticker queue supports pointer dragging, arrow buttons and keyboard reordering. D3 reveals the same nine foods as a dodged distribution: x is the exact nutrient value, y only avoids collisions. The distribution axis can start above zero and has explicit ticks. Before reveal, foods occupy a labelled prediction holding area without nutrient values. True positions do not change when predictions are edited.

The next section uses five parallel nutrient axes with independent zero-based domains fixed across all 27 records. Select up to two food stickers, hover paths, brush ranges on one or more axes, clear filters, or expand to all foods. Missing values break paths rather than becoming zero. Nutrient rankings remain fiber for Staples and Vegetables and protein for Protein, per 100 g. Narrow layouts scroll the charts horizontally to retain readable labels.

`stickers.html` previews the full photographic collection. Photos are generative edits of sourced images, not pixel-identical masks or strict overhead views. Source and derivative licenses vary; see individual credits.

Open `index.html` through a local HTTP server, for example `python3 -m http.server 8000`. No build step. GitHub Pages serves the repository root on `main`.

## Structure

- `assets/vendor/`: D3 7.9.0 and its ISC license
- `data/chapter-02.json`: 27 selected records, display groups, image IDs and field-specific provenance
- `data/ranking-preview.json`: archived nine-record prototype dataset
- `assets/food/`: 27 transparent PNG food stickers
- `assets/originals/`: downloaded source photographs; the misidentified rejected image is excluded from Git
- `assets/manifest.json`: image provenance, license, edits, and review notes
- `assets/inventory.json`: all 27 selected foods, categories and asset paths
- `credits.html`: human-readable image attribution
- `data/foods.json`: 155 USDA food profiles; independent raw/cooked records, not paired experiments
- `data/cooking-studies.json` and `.csv`: 36 observations across 10 conditions, with study protocols, units and limitations

## Planned story

1. A balanced plate: food-group guidance, distinguished from calorie proportions.
2. Sort and rank: raw-food groups, prediction and reveal. Bread remains an as-sold exception.
3. Cooking changes: separate within-study comparisons; never combine incompatible units or treat cooking loss as nutrient loss.
4. Your plate: illustrative cooked-meal scenarios and a fixed-scale nutrient display. Recipes and weights remain to be finalized.

Images are illustrative, not evidence of serving size, cultivar, experimental sample or nutrient amount. The current material study is not a meal recommendation. Missing data must not be converted to zero. Shrimp fiber is an explicitly documented exception: the project supplements the missing source field with 0 g using a raw shrimp product label, while preserving the original null in provenance.

## Rights

Source photographs use individual CC0, public-domain, CC BY or CC BY-SA terms, linked in `credits.html`; ShareAlike derivatives retain the corresponding license. The lamb image’s CC0 status is reported by its linked secondary source; its original MaxPixel page was unavailable. Image edits are disclosed in the manifest. USDA data are public-domain US government data. Study measurements retain citation to their original research; this repository does not distribute the papers. No blanket license is asserted over third-party research.

## Image edit prompts

Each photo was supplied separately to the built-in imagegen tool. The prompts requested extraction of the original photographed food, preservation of its silhouette, texture and viewing angle, removal of background/other objects, transparent padding and a narrow white contour. Chicken: keep the fillet cluster. Broccoli: isolate the far-left foreground floret. Sweet potato: isolate the top horizontal potato. No text or cartoon rendering. Results require visual review because generative extraction can alter pixels.

## Chapter 02 verification

27 unique foods, nine per category, retained source records and shrimp fiber 0 g. Browser verification covers reveal, category switching, all-food exploration, nutrient range brushing (6 of 27 matched a tested protein interval), filter reset, and console checks. Photographic stickers remain present in classification, prediction, distribution and profile selection. The diagrams are inspired by D3's [Beeswarm](https://observablehq.com/@d3/beeswarm) and [Parallel coordinates](https://observablehq.com/@d3/parallel-coordinates); implementation is custom for these records.

The current distribution compares all three groups on one shared zero-based nutrient scale, with small dodged dots and row ranges/medians. Switching the ranking group updates the nutrient for all rows together. Selected food details include predicted and actual within-group ranks. Chart photos have been removed; prediction stickers remain. Parallel coordinates now use a text selection legend on a neutral surface.

Latest chapter layout: three simultaneous independent sticker rankings, each paired with an always-visible labelled beeswarm. Staples and Vegetables share a fiber domain; Protein has a protein domain. Every food has a direct name/value label. CSS motion is strictly vertical (±1.8 px), pauses on chart hover/focus or ranking, has a global pause control, and respects reduced-motion preferences. Browser checks confirmed independent reordering, three charts, 27 labels, motion pause/resume and no narrow-page overflow.

Prediction-gap revision: randomized initial ranks, editable relative-index sliders (top = 100), explicitly labelled unconfirmed starting gaps, and three confirmations before Reveal. Adjustments preserve ordering, moving neighbouring estimates when necessary. Reveal freezes a snapshot, shows hollow estimate markers and filled actual-relative markers with connecting segments and a 1.1 s transition (reduced-motion aware). Actual grams, ranks, source table and parallel coordinates are hidden until Reveal. Edit hides answers again and requires reconfirmation. Verified slider-to-chart updates, extreme gaps/ties, 27 comparison markers, source gating, and edit/reorder behavior.

Free-spacing revision: removed sliders and rank-arrow controls. Each food has a persistent vertical coordinate on its group board. Pointer movement and keyboard arrows change that coordinate directly; order is derived by sorting y, and relative estimates use remaining distance to a fixed board baseline normalized to the highest food. Other foods never move vertically on drop. Nearby chips dodge sideways without changing their y or values. Verified a 23 px drag persisted exactly, crossing foods changed rank, other coordinates stayed fixed, no sliders remained, and Reveal still created 27 comparison markers.


Two-step dot-stack revision: all three groups first predict calorie positions, then protein (Protein) or fiber (Staples/Vegetables) heights. Each step preserves independent free-position sticker ranks and gaps without sliders or snapping. The chart uses explicitly labelled relative indices (within each group, maximum = 100); each dot is five nutrient-index points, rounded, with an exact endpoint tick. Reveal retains hollow prediction stacks, transitions filled stacks to actual normalized values, and exposes exact kcal and grams per 100 g on selection. These are relative comparisons, not estimates in kcal or grams. Verified step gating, independent X/Y updates, reveal, editing, mobile and desktop layout, and no browser console errors.

Simultaneous ranking revision: calories and protein/fiber rankings are both visible, without confirmation checkboxes or step gates. Drag position maps to fixed assumed prediction ranges (0–400 kcal; 0–30 g protein or 0–12 g fiber), independent of measured records. Actual chart coordinates now use kcal and grams per 100 g, not normalized indices. One dot represents 1 g protein or 0.5 g fiber; the exact endpoint and selected readout retain decimal values. Tested independent calorie/nutrient updates, pointer dragging, immediate Reveal, and edit preservation.

Compact dot landscape: transparent chart surface with no frame, grid, or numerical Y axis. SVG height reduced from 630 to 400 while preserving calorie ticks, dot-unit legend, direct labels, exact endpoints, and prediction comparison. Staggered ±1.6 px horizontal dot motion gives each stack a wave; hover, keyboard focus, dragging, pause, and reduced-motion preference restore stationary marks. Checked Reveal, pause/resume, computed animation and transparent styling, and console errors.

Desktop workspace revision: at widths >=1200px, all six sticker rankings sit on the left and three compact dot charts on the right, ordered Protein, Vegetables, Staples. Drag coordinates scale with board height so free spacing remains consistent. At narrower widths rankings can scroll horizontally and charts stack below. Verified desktop workspace height about 800px in the 1440×900 test, six lists, independent chart updates, Reveal, and no console errors.

Vegetable ranking now uses Kale (4.1 g fiber), Brussels sprouts (3.8 g), Broccoli (2.6 g), Zucchini (1.0 g), and cucumber with peel (0.5 g), all per 100 g raw edible portion. New records verified via USDA FDC API: 323505 (Foundation kale), 170383 and 168409 (SR Legacy). Exact source responses saved in data/sources. Three new transparent food stickers are AI-generated illustrations, disclosed in credits and manifest. Collection expands to 30, ranking remains 15. Each dot = 1 g; filled circular sectors encode the exact remainder by area (4.1 = four whole circles plus a 10% sector). Prediction snapshots retain fractional ring arcs. Verified all five fraction sums, image loading, dragging, Reveal, and no browser errors.

Reveal transition: rankings slide left and retire; charts expand into a centered 1180px comparison area. Actual dots use tomato red (#b43c2a), preserved prediction rings remain pale gray. Edit restores the rankings and existing estimates. Motion respects reduced-motion preferences, guards repeated Reveal clicks, and maintains fractional dots. Verified hidden rankings, enlarged chart width, colors, return-to-edit, and console errors.


## Chapter 03 cooking studies (2026-11-30)

`#cooking` now renders independent D3 charts from `data/chapter-03.json`: chicken mass balance, sweet-potato composition waffles and a separate GI point-range plot, broccoli vitamin C true retention, and aligned myrosinase/sulforaphane time plots. This curated file uses the verified chicken loss of 11.7% (not the earlier export's 11.71%).

Sources, protocols, uncertainty and comparison limits appear beside each plot. MEXT composition and Allen GI results must not be treated as matched samples. Lee vitamin C and Sarvan enzyme/product results remain separate studies. Enzyme activity is approximate, and the 3-minute zero means no activity reported, with no specified detection limit.

Interaction: Replay mass reveal; hover or keyboard-focus chart groups for context; select a measured steaming time by pointer or buttons to update both time plots. Reduced motion is respected. Small screens scroll plots horizontally to preserve legible labels. Accessible data tables and JSON download accompany the graphics.

Validation: JS syntax and diff checks; browser rendering, assets, replay, time selection and keyboard activation checked; no browser console errors observed.


### Chicken scroll experiment
The chicken band diagram is replaced by a sticky, reversible scroll-driven particle allocation. Each complete circle represents 1 g; the fractional boundary circle is split into complementary sectors so cooked and lost weights sum to 100 g. Particle positions follow staggered curved paths, not experimental time or evaporation rates. Final results remain 88.3/11.7 g (sous vide) and 73.5/26.5 g (roasted). Start/results buttons offer keyboard navigation; reduced-motion preferences use endpoint states. On small screens, the two equal-scale diagrams can be swiped horizontally.

Verified initial 100/0 values, final measured values, intermediate 89.1/10.9 and 75.2/24.8 allocations, reverse scrolling, mobile width/height, and no console errors. Other chapter 03 graphics are unchanged.


### Sweet potato scroll comparison
A single sticky SVG replaces the composition waffle and separate GI plot. Scroll stages switch energy (0–200 kcal/100 g), water (0–100 g/100 g), and GI (0–100 index). Persistent steamed/baked markers animate between positions; labels hide during repositioning and return with exact reported values. GI adds SEM bars and a separate-study label/source. No interpolated nutrient values are presented as measurements. Three accessible navigation buttons scroll to stages; reduced motion removes transitions. Expandable prose retains all results and limits.

Verified one SVG, all three units/value pairs, separate GI source, PageDown-triggered water stage, reverse navigation, mobile label spacing and desktop stage fit.


### Sweet potato measured roasting series (replaces metric-switching view)
One sticky D3 canvas follows Kiribuchi & Kubota (1976), Table 2: raw / 30 / 60 / 90 min = 69.4 / 61.4 / 61.3 / 53.8% moisture. A fixed 100% composition column and accumulating time-series points share the percentage scale. Scroll or time buttons select measured snapshots; transitions do not invent intermediate observations. Water fraction is not cooked weight or water mass lost. The historical cut-portion protocol, missing error estimates and source are visible beside the chart and in an accessible table. Earlier energy/GI datasets remain archived in JSON but are not plotted in this view.

### Broccoli steaming scroll study
A sticky, responsive SVG replaces the static enzyme/product explorer. Five scroll stages (raw, 0.5, 1, 2, 3 min) reveal synchronized trajectories on separate fixed scales, with shared proportional time positions. Activity remains approximate; sulforaphane retains reported error bars. Animated cursors and clipping are visual transitions, not additional measurements. Exact snapshot values remain visible, and a table supplies all values and reported uncertainties. Keyboard-operable time buttons provide alternate navigation; reduced motion disables transitions. The broccoli sticker and existing palette remain. Vitamin C stays available in a separate expandable section, without implying a shared experiment.

Validated JS syntax, clean diff, mobile visual layout, desktop sticky stage fit, 1-minute and 3-minute values, reverse navigation, PageDown-driven 0.5-minute stage, and no browser console errors.

### Chapter 04 — Your plate
Four verified cooked-food scenarios power a sticky desktop plate-and-chart stage. Scroll or meal buttons switch the plate, ingredient weights, energy dot matrix and fiber/food-weight rulers. One full dot represents 10 estimated kcal using 4/4/9; partial sectors retain ingredient-level remainders. USDA total energy remains separately labeled. The fixed reference rings use Everyday balance, not the previous meal. Ingredient hover/keyboard focus isolates its contribution. Mobile uses explicit meal buttons and a stacked layout rather than an oversized sticky stage. Motion respects reduced-motion preferences.

The source JSON includes exact USDA IDs, preparation and portions; source links, a totals table and JSON download are available in the chapter. Three new code-authored SVG ingredient illustrations (avocado, lentils, olive oil) supplement the existing photo stickers. Stickers are ingredient identifiers, not depictions of cooked appearance or proportional portions.

Checked syntax/diff, meal values, asset loading, desktop stage fit and scroll transition, mobile meal switching and browser errors.

### Chapter 01 — A balanced plate
Inserted between the homepage and chapter 02, with the primary homepage link and chapter navigation updated. A sticky D3 plate progressively reveals the Harvard Healthy Eating Plate proportions (half vegetables/fruit, quarter whole grains, quarter protein). Food-group area is distinct from calories, nutrient percentages and portion weights; the source and interpretation are visible. Clicking or keyboard-activating a revealed segment cycles ingredient examples without changing proportions. Two authored SVG fruit stickers supplement existing assets. Oils and water appear outside the quantitative plate; chapter 02's broader Staples category is explicitly distinguished.

Validated mobile label placement, desktop stage fit, initial disabled unrevealed groups, scroll-triggered whole-grain reveal, all three ingredient swaps via keyboard, JS syntax and diff checks. Reduced-motion preferences remove the visual transitions.
