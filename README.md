# PDFSign

**Free, open-source PDF editor and signer that runs entirely in your browser.**

No uploads, no accounts, no cost. Your files never leave your device. All processing happens client-side using PDF.js and pdf-lib.

![PDFSign Screenshot](screenshot.png)

## Features

- **Draw signatures** — freehand, typed, or upload an image
- **Add text** — click anywhere to place editable text annotations
- **Highlight** — draw semi-transparent color overlays
- **Redact** — permanently black out sensitive content
- **Date stamp** — place formatted date annotations with a rubber-stamp look
- **Checkmarks** — add ✓ or ✗ for filling form checkboxes
- **Page tools** — rotate, delete, and reorder pages
- **Export** — download your edited PDF with all annotations baked in
- **Undo/Redo** — full history with Ctrl+Z / Ctrl+Y
- **Keyboard shortcuts** — fast workflow for power users
- **Win95 aesthetic** — charming retro UI with modern functionality

## Privacy

**No data is ever sent to any server. All processing happens in your browser.**

PDFSign is a 100% static site with zero backend, zero database, zero analytics, and zero tracking. Your PDF never leaves your device.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Build for Production

```bash
npm run build
```

The static output is generated in the `out/` directory.

## Deploy

### Vercel

Push to GitHub and import in [Vercel](https://vercel.com). It will auto-detect Next.js and deploy as a static site.

### GitHub Pages

1. Run `npm run build`
2. Push the contents of `out/` to your `gh-pages` branch
3. Enable GitHub Pages in your repository settings

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14+ (App Router, static export) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS + custom Win95 CSS |
| PDF Rendering | PDF.js (mozilla/pdf.js) |
| PDF Manipulation | pdf-lib |
| Signature Pad | signature_pad by szimek |
| Icons | Lucide React |
| State | Zustand |
| File Handling | Native File API + react-dropzone |

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| V | Select/move tool |
| S | Signature tool |
| T | Text tool |
| H | Highlight tool |
| R | Redact tool |
| D | Date stamp tool |
| C | Checkmark tool |
| Ctrl+Z | Undo |
| Ctrl+Y | Redo |
| Ctrl+S | Save As (download) |
| Delete | Delete selected annotation |
| Escape | Deselect / cancel |
| +/- | Zoom in/out |
| Ctrl+0 | Fit page |
| ←/→ | Previous/next page |

## License

MIT
