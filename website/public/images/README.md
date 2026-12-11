# Editheraphy — Image Asset Guide

Drop your Google Drive images into the folders below using **exactly these filenames**.
The website will automatically use them — no code changes needed.

## Syncing from Google Drive

`packages/mcp-google-drive` is an MCP server that reads a **public** Drive folder ("Anyone
with the link can view") and writes files directly into the folders below — no manual
download/rename/upload round-trip required. See that package's README for setup. The
workflow inside Claude Code:

1. `drive_list_files` — list the Drive folder's contents (id/name/thumbnailLink per file).
2. `drive_get_file_preview` — view a thumbnail for any ambiguous filename (e.g. `IMG_4521.jpg`)
   to identify which slot below it belongs to.
3. `drive_download_file` — download the confirmed file straight to its target path (e.g.
   `before-after/single-exposure-before.jpg`), overwriting any existing placeholder.

This doesn't replace manually dragging files in if that's easier for a one-off — it's there
for repeat syncs as the Drive folder's contents change.

---

## Before/After Slider Images

Folder: `public/images/before-after/`

| Filename                       | Used in                                 |
| ------------------------------ | --------------------------------------- |
| `single-exposure-before.jpg`   | Single Exposure slider — before         |
| `single-exposure-after.jpg`    | Single Exposure slider — after          |
| `multiple-exposure-before.jpg` | Multiple Exposure (HDR) slider — before |
| `multiple-exposure-after.jpg`  | Multiple Exposure (HDR) slider — after  |
| `object-removal-before.jpg`    | Object Removal slider — before          |
| `object-removal-after.jpg`     | Object Removal slider — after           |
| `sky-replacement-before.jpg`   | Sky Replacement slider — before         |
| `sky-replacement-after.jpg`    | Sky Replacement slider — after          |
| `twilight-before.jpg`          | Twilight Conversion slider — before     |
| `twilight-after.jpg`           | Twilight Conversion slider — after      |
| `virtual-staging-before.jpg`   | Virtual Staging slider — before         |
| `virtual-staging-after.jpg`    | Virtual Staging slider — after          |

**Recommended size:** 1200×900px (4:3), JPEG, ≤300 KB each.

---

## Portfolio Images

Folder: `public/images/portfolio/`

Name them `portfolio-01.jpg` through `portfolio-12.jpg` (or however many you have). These
are displayed in the standalone gallery grid (`components/PortfolioGallery.tsx`) — each
image stands alone with no before/after pairing.

**Source these from the Drive folder's "Portfolio" subfolder, not the "Servives" one.**
The shared Drive root has 3 subfolders: "Portfolio" (8 before/after category pairs — the
right source for this grid), "Servives" (the 6 categories that map 1:1 to the before/after
sliders below), and "Home Page" (currently unused). Picking portfolio images from
"Servives" `*-after.jpg` files just duplicates a slider image already shown elsewhere on
the same homepage — use a category from "Portfolio" that isn't already pictured in the
sliders for genuine variety. Drive files use a trailing underscore (`Add Sky_.jpg`) for the
edited/"after" version and no suffix (`Add Sky.jpg`) for the raw "before" — use the
underscore version for this gallery, since it's showcasing finished work.

Drive originals here run 5000×3000+ / 1.5–3.6MB — downscale before writing to
`public/` (e.g. via `sharp`, width ~1600px, JPEG quality ~78) to stay in the same
~100–350KB range as the existing files; don't commit the raw multi-megabyte export.

---

## Hero / Feature Images

Folder: `public/images/hero/`

| Filename         | Used in                                       |
| ---------------- | --------------------------------------------- |
| `hero-bg.jpg`    | Hero section background (optional full-bleed) |
| `feature-01.jpg` | Extra attraction images                       |
| `feature-02.jpg` | Extra attraction images                       |
| `feature-03.jpg` | Extra attraction images                       |

---

> Until images are placed here, all sliders fall back to the dark gradient placeholders already on the site.
