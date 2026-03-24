# VideoStudio — Browser-Based Video Editor

A high-performance, fully client-side video editor built with React + Vite + FFmpeg.wasm. No backend required.

---

## Features

- **Drag & Drop** — Drop video, audio, and image files directly into the editor
- **Multi-Track Timeline** — Video, Audio, Music, and Image overlay tracks with frame-accurate trimming
- **Video Merging** — Concatenate multiple video clips on the timeline
- **Audio Mixing** — Mute video audio, control video/music volume independently
- **Background Music** — Drop audio onto the Music Track for background scoring
- **Color Filters** — Brightness, Contrast, Saturation, Blur + presets: Cinematic, Vintage, Vivid, Noir, Dreamy
- **Watermark** — Text overlay with position, opacity control, live preview
- **Render & Download** — FFmpeg.wasm renders MP4 or GIF in-browser with real-time progress toasts
- **Live Preview** — Video player with filter/watermark preview as you edit
- **Dark Studio UI** — Sleek dark-mode interface with Syne + JetBrains Mono typography

---

## Getting Started

### Prerequisites
- Node.js 18+
- A modern browser (Chrome/Edge recommended for SharedArrayBuffer support)

### Install & Run

```bash
npm install
npm run dev
```

Open http://localhost:5173

> **Important:** The app requires Cross-Origin Isolation for FFmpeg.wasm multi-threading. The Vite dev server is already configured with `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` headers.

### Build for Production

```bash
npm run build
npm run preview
```

If deploying to your own server, you **must** set these HTTP headers:
```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

---

## How to Use

### 1. Import Media
- Drag files into the **drop zone** (left panel), or click to browse
- Supported: `.mp4`, `.webm`, `.mov`, `.mp3`, `.wav`, `.ogg`, `.jpg`, `.png`, `.gif`
- Files auto-populate onto the appropriate timeline track

### 2. Edit on Timeline
- **Drag clips** left/right to reposition
- **Drag left/right edge handles** to trim clip in/out points
- **Click a clip** to select it (shows trim controls in Inspector)
- **Delete selected clip** with the trash icon in timeline toolbar
- **Zoom** the timeline with the zoom slider

### 3. Apply Filters
- Use the **Inspector** (right panel) to adjust color settings
- Apply one-click presets: Cinematic, Vintage, Vivid, Noir, Dreamy
- Preview updates live in the player

### 4. Add Watermark
- Enable watermark in Inspector
- Type your text, choose position (TL, TR, BL, BR, Center)
- Adjust opacity — shows in live preview

### 5. Mix Audio
- Toggle **Mute Video** to silence original audio
- Adjust **Video Volume** (0–200%)
- Adjust **Music Volume** for files on the Music Track

### 6. Render & Export
1. Click **Initialize FFmpeg** (first time only — downloads ~30MB WASM binary)
2. Choose format: **MP4** or **GIF**
3. Choose quality: Low / Medium / High
4. Click **Render & Download**
5. Progress shown via toast notifications
6. File downloads automatically when complete

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18 + Vite 7 |
| Styling | Tailwind CSS v4 |
| Icons | Lucide React |
| State | Zustand |
| Video Processing | FFmpeg.wasm 0.12 |
| Notifications | React Hot Toast |
| Threading | SharedArrayBuffer (requires COOP/COEP) |

---

## Architecture

```
src/
├── components/
│   ├── DropZone.jsx      # File import & media library
│   ├── PreviewPlayer.jsx # Live video preview with filter CSS
│   ├── Timeline.jsx      # Multi-track timeline with drag/trim
│   ├── Inspector.jsx     # Filters, watermark, audio, export settings
│   └── RenderButton.jsx  # FFmpeg render trigger + progress UI
├── hooks/
│   └── useFFmpeg.js      # FFmpeg.wasm loader + render pipeline
├── store/
│   └── editorStore.js    # Zustand global state
├── App.jsx               # Main layout shell
└── index.css             # Global styles + Tailwind v4
```

---

## Notes

- FFmpeg WASM core (~30MB) is loaded from unpkg CDN on first use
- All processing is 100% in-browser — no data leaves your machine
- GIF export uses FFmpeg's palette-based encoder for quality output
- For large files, rendering may take several minutes depending on device
