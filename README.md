# SubSync v3.0 AI — Audio/Video Transcriber & SRT to Motion JSON Converter

> A lightweight, zero-server static web application that transcribes **MP3, WAV, and MP4** locally using **Whisper AI (`Transformers.js`)** and converts `.srt` / `.vtt` subtitle files into **ElevenLabs-compatible word-level Motion JSON** — running 100% in your browser with no API key required.

Designed specifically for **motion graphic creators**, video editors, and automated animation workflows (such as After Effects, Remotion, or DaVinci Resolve) who need accurate word-level timestamps without paid API quotas, watermarks, or server uploads.

## ✨ Key Features

* **🎙️ Local AI Audio/Video Transcription (NEW in v3.0):** Upload **`.mp3`, `.wav`, or `.mp4`** files directly. Audio is decoded and resampled locally to **16 kHz mono** via the Web Audio API, then transcribed in-browser with **Whisper AI (`@huggingface/transformers`)** using `return_timestamps: 'word'`.
  * **Whisper Small (~240 MB):** Default model for high accuracy in Indonesian and technical terminology.
  * **Whisper Base (~75 MB):** Balanced speed and accuracy.
  * **Whisper Tiny (~40 MB):** Fastest lightweight option.
  * *Models are downloaded once into browser cache and run offline afterward.*

* **⚡ ElevenLabs-Compatible Motion JSON Output:** Generates structured JSON with `language_code`, `segments`, `speaker`, and `words` timestamps (complete with `" "` space tokens between words and cues). Uses **native Whisper word timestamps** in AI mode, or proportional interpolation in manual SRT mode.

* **📝 Dual Export (`.json` & `.srt`):** One-click download for both **Motion `.json`** and grouped **`.srt`** subtitle files directly from AI transcriptions or cleaned SRT inputs.

* **🧹 Auto-Clean Watermark:** Automatically detects and strips annoying transcription watermarks (e.g., `(Disalin oleh TurboScribe...)`, `(Transcribed by TurboScribe...)`) **before** timestamp interpolation so opening cues never shift or delay.

* **⏱️ Global Time Offset (ms):** Fine-tune synchronization across the entire file with quick **`-100 ms` / `+100 ms`** buttons or custom millisecond offsets.

* **👁️ Visual Cue Timeline Checker:** Switch between the **Syntax-Highlighted JSON Preview** and the **Cek Timeline Cue** tab to inspect exact cue boundaries, durations, and cleaned text before exporting.

* **📁 Drag & Drop + UTF-8 BOM Safe:** Supports `.mp3`, `.wav`, `.mp4`, `.m4a`, `.ogg`, `.srt`, `.vtt`, and `.txt` uploads with automatic stripping of hidden UTF-8 BOM characters.

* **🔒 100% Client-Side & Private:** Zero backend servers, zero databases, and zero tracking. Your audio, video, scripts, and subtitle files never leave your device.

## 🎯 How It Solves Sync Delays

1. **Native word-level AI timestamps:** When using the **AI Audio/Video** tab, timestamps come directly from Whisper's word alignment rather than evenly dividing a sentence block.
2. **Watermark removal first:** In manual **Input .SRT** mode, injected watermark text in cue #1 is stripped before calculating word durations, preventing multi-second delays at the start of your animation.
3. **Manual offset control:** If your audio file has a constant leading silence, use the **Time Offset (ms)** field (e.g., `-300` or `+200`) to align everything in one click.

## 🛠️ Tech Stack

* **HTML5 & Vanilla ES6+ JavaScript** (single-file architecture, no build step required)
* **Transformers.js (`@huggingface/transformers@3.3.3`)** — In-browser Whisper AI inference
* **Web Audio API (`AudioContext` & `OfflineAudioContext`)** — Local audio extraction & 16 kHz mono resampling
* **Tailwind CSS** (via CDN)
* **Inter & JetBrains Mono** (Google Fonts)

## 🚀 Cara Menjalankan (Usage)

### Option 1: Jalankan Langsung di Browser

1. Download atau clone repositori ini.
2. Rename file HTML utama menjadi `index.html` (jika belum).
3. Buka `index.html` melalui local server (direkomendasikan agar ES Module & cache model berjalan optimal):
   ```bash
   python -m http.server 8000
   ```
   lalu akses `http://localhost:8000`.

### Option 2: Deploy Gratis via GitHub Pages

1. Buat repositori baru di GitHub (misal: `subsync`).
2. Upload file **`index.html`** dan **`README.md`** ini ke branch `main`.
3. Masuk ke **Settings → Pages**.
4. Pada bagian **Build and deployment**, pilih Source: **Deploy from a branch**, lalu pilih branch **`main`** dan folder **`/ (root)`**.
5. Klik **Save** dan tunggu beberapa detik—SubSync v3.0 AI siap diakses online secara gratis!

## 📂 Output JSON Format

```json
{
  "language_code": "ind",
  "segments": [
    {
      "text": "Hasil uji homogenitas Levene gagal?",
      "start_time": 0.12,
      "end_time": 3.26,
      "speaker": {
        "id": "speaker_0",
        "name": "Speaker 0"
      },
      "words": [
        { "text": "Hasil", "start_time": 0.12, "end_time": 0.68 },
        { "text": " ", "start_time": 0.68, "end_time": 0.68 },
        { "text": "uji", "start_time": 0.68, "end_time": 1.02 }
      ]
    }
  ]
}
```

## 🤝 Contributing

Pull requests, bug reports, and feature suggestions (such as additional watermark regex patterns or custom export schemas) are very welcome!

## 📄 Lisensi

Proyek ini dirilis dengan lisensi **MIT** — bebas digunakan, dimodifikasi, dan dibagikan untuk kebutuhan personal maupun produksi konten.
