# Nutrition unpacked

An English interactive nutrition storytelling project: **Is your food giving you the nutrients you think it is?**

## Homepage style studies

`directions.html` offers three switchable editorial treatments: Tomato table (Fraunces), Aubergine atelier (Cormorant Garamond), and Blue plate special (Archivo Black), all with DM Sans body text. The original SVG overhead table illustration uses theme-aware colors, with the existing photographic food stickers. Google Fonts are self-hosted with their OFL licenses in `assets/fonts/`. The primary prototype remains at `index.html`.

## Current status

Homepage and chapter 02 interactive design preview, not the finished four-chapter story. The preview includes three photographic ingredients for classification and nine raw/uncooked USDA food records for prediction and D3 ranking. Colors and typography are provisional.

Classification supports pointer dragging or selecting a food then a tray. Ranking supports drag ordering and accessible up/down controls, nutrient selection, comparison per 100 kcal or 100 g, and source-record disclosure. The previous asset study is preserved at `material-study.html`.
Three processed photographic prototypes out of 27 planned raw-food assets. The photos are sourced online and edited with built-in imagegen for background extraction and white borders. They are generative edits, not pixel-identical masks. All three still need final camera-angle/style harmonization; they are not a finished strict overhead set.

Open `index.html` through a local HTTP server, for example `python3 -m http.server 8000`. No build step. GitHub Pages serves the repository root on `main`.

## Structure

- `assets/vendor/`: D3 7.9.0 and its ISC license
- `data/ranking-preview.json`: nine selected source records for chapter 02
- `assets/food/`: transparent PNG sticker prototypes
- `assets/originals/`: downloaded source photographs; the misidentified rejected image is excluded from Git
- `assets/manifest.json`: image provenance, license, edits, and review notes
- `assets/inventory.json`: all 27 planned foods with honest asset status
- `credits.html`: human-readable image attribution
- `data/foods.json`: 155 USDA food profiles; independent raw/cooked records, not paired experiments
- `data/cooking-studies.json` and `.csv`: 36 observations across 10 conditions, with study protocols, units and limitations

## Planned story

1. A balanced plate: food-group guidance, distinguished from calorie proportions.
2. Sort and rank: raw-food groups, prediction and reveal. Bread remains an as-sold exception.
3. Cooking changes: separate within-study comparisons; never combine incompatible units or treat cooking loss as nutrient loss.
4. Your plate: illustrative cooked-meal scenarios and a fixed-scale nutrient display. Recipes and weights remain to be finalized.

Images are illustrative, not evidence of serving size, cultivar, experimental sample or nutrient amount. The current material study is not a meal recommendation. Missing data must not be converted to zero.

## Rights

Source photographs are CC0, linked individually in `credits.html`. Image edits are disclosed in the manifest. USDA data are public-domain US government data. Study measurements retain citation to their original research; this repository does not distribute the papers. No blanket license is asserted over third-party research.

## Image edit prompts

Each photo was supplied separately to the built-in imagegen tool. The prompts requested extraction of the original photographed food, preservation of its silhouette, texture and viewing angle, removal of background/other objects, transparent padding and a narrow white contour. Chicken: keep the fillet cluster. Broccoli: isolate the far-left foreground floret. Sweet potato: isolate the top horizontal potato. No text or cartoon rendering. Results require visual review because generative extraction can alter pixels.
