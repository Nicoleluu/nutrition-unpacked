# Nutrition unpacked

An English interactive nutrition storytelling project: **Is your food giving you the nutrients you think it is?**

## Homepage style studies

`directions.html` offers three switchable editorial treatments: Tomato table (Fraunces), Aubergine atelier (Cormorant Garamond), and Blue plate special (Archivo Black), all with DM Sans body text. The original SVG overhead table illustration uses theme-aware colors, with the existing photographic food stickers. Google Fonts are self-hosted with their OFL licenses in `assets/fonts/`. The primary prototype remains at `index.html`.

## Current status

Homepage prototype and a complete 27-food chapter 02 interaction, not the finished four-chapter story. Chapter 02 uses the selected Tomato table palette, Fraunces headings and DM Sans body text.

All 27 food stickers are available from the first classification round, in a scrollable counter. Foods can be dragged with mouse/pen or selected and assigned with buttons; touch supports tap-to-select and page scrolling. The reference groups contain nine foods each: Staples, Protein and Vegetables. Checking the groups reports matches and shows the project's reference grouping.

Classification and ranking are consecutive sections in a single scrolling story. Chapter 02's D3 diagram connects draggable predicted ranks on the left to nutrient values on the right. Before reveal, the right-hand positions are explicitly alphabetical placeholders, hiding all nutrient values. Reveal moves those same connections onto a zero-based linear scale. Selected connections are highlighted; leaders separate crowded labels without moving the underlying measurements. Equal values share competition ranks and dot heights. Line angles are not a numerical error score.

The reveal adds an inversion count (excluding ties), a closest-pair explanation, and a two-food paired-dot comparison for protein, fiber, carbohydrate, fat and energy. Each nutrient row has an independent zero-based scale, fixed across the current category. Ranking uses grams per 100 g edible portion: fiber for Staples and Vegetables, protein for Protein. Prediction and reveal state survive category switching for the current page session. Pointer dragging, arrow/Home/End keys and move buttons support ordering; reduced motion skips reveal animation. The compact chart uses numeric endpoint labels with selectable food traces.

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

Checked 27 unique food IDs and matching sticker files, nine foods per group, numeric ranking values and shrimp fiber 0. Browser checks covered moving a food back to the counter, all 27 assignments, correction of two intentional misclassifications (25/27), saved prediction order across category switches, drag reordering, all three D3 reveals, tied rank 6 for red bell pepper and asparagus, and the shrimp source table. The narrow 320 px layout has no page overflow; the chart fits its container. Predictions are page-session state and reset on reload.

The linked-diagram revision was checked at narrow and desktop widths: pointer drag changed Brown rice from position 1 to 3; keyboard Home moved Shrimp to first; reveals, category switching, tied vegetable values, closest-pair selection, same-food comparison, zero-fiber display and console errors were checked. Nutrient profile rows preserve independent category-wide domains.
