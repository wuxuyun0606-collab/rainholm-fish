# Asset provenance

This document records the provenance and release checks for artwork added after
the initial Rainholm Fish release. It supplements, but does not replace,
[`LICENSE`](../LICENSE), [`LICENSING.md`](../LICENSING.md), or [`NOTICE`](../NOTICE).

## 2026-09-02 P0 art pack

The repository maintainer supplied this pack for inclusion in Rainholm Fish on
2026-09-02. The delivery archive did not identify any third-party source files,
authors, URLs, or separate license terms. The files are therefore distributed
as project artwork under the repository-wide copyright and licensing terms.

The pack fills the first-priority illustration gaps:

| Directory | Files | Purpose |
| --- | ---: | --- |
| `web/assets/fish/` | 60 | Remaining surface and dive fish illustrations |
| `web/assets/events/` | 11 | Three surface events and four closed/open chest pairs |
| `web/assets/ui/` | 4 | Dive, oxygen, chest, and catch-log icons |

All 75 files are transparent RGBA PNGs. Fish and event illustrations are 220
pixels wide; UI icons are 195×199 pixels. The original delivery report is kept
at [`web/assets/P0-ASSET-REPORT.json`](../web/assets/P0-ASSET-REPORT.json), and
the original checksums are kept at
[`web/assets/P0-SHA256SUMS.txt`](../web/assets/P0-SHA256SUMS.txt).

To verify the delivered files from `web/assets/`:

```bash
shasum -a 256 -c P0-SHA256SUMS.txt
```

If a later contributor identifies third-party material or conflicting terms,
do not assume this record overrides them. Open an issue with the affected file
paths and evidence so the maintainers can correct the attribution or remove the
files.

## 2026-09-02 P1 art pack

The repository maintainer supplied this pack for inclusion in Rainholm Fish on
2026-09-02. As with the P0 delivery, the archive did not identify third-party
source files, authors, URLs, or separate license terms. The files are
distributed as project artwork under the repository-wide copyright and
licensing terms.

| Directory | Files | Purpose |
| --- | ---: | --- |
| `web/assets/items/` | 25 | Art for every treasure and key in the engine catalog |
| `web/assets/shop/` | 4 | Three bait products and the oxygen product |

All 29 files are transparent RGBA PNGs, 220 pixels wide and between 85 and 204
pixels high. The original delivery report and checksums are kept at
[`web/assets/P1-ASSET-REPORT.json`](../web/assets/P1-ASSET-REPORT.json) and
[`web/assets/P1-SHA256SUMS.txt`](../web/assets/P1-SHA256SUMS.txt).

To verify this delivery from `web/assets/`:

```bash
shasum -a 256 -c P1-SHA256SUMS.txt
```

## 2026-12-21 · 荷风与小塔

The Lotus update uses project artwork for 11 fishing spots. Each spot has a
landscape, portrait and thumbnail WebP in `web/assets/lotus/maps/`. The public
client also includes the otter animation sheets, underwater poses and interface
decorations. The original pond backgrounds remain available as fallbacks.

The bundled title font is a web subset of LXGW WenKai. Its copyright notices,
additional permission and SIL Open Font License are in
[OFL.txt](../web/assets/lotus/OFL.txt).
