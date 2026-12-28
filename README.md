SubSync — SRT to Motion JSON Converter

A lightweight, zero-dependency static web application that converts standard .srt / .vtt subtitle files into ElevenLabs-compatible word-level Motion JSON — running 100% locally in your browser.

Designed specifically for motion graphic creators, video editors, and automated animation workflows (such as After Effects, Remotion, or DaVinci Resolve) who need reliable word-level timestamps without relying on paid API quotas or server uploads.

✨ Key Features

⚡ ElevenLabs-Compatible JSON Output: Generates structured JSON with language_code, segments, speaker, and proportional words timestamps (complete with " " space tokens between words and cues).

🧹 Auto-Clean Watermark: Automatically detects and strips annoying transcription watermarks (e.g., (Disalin oleh TurboScribe...), (Transcribed by TurboScribe...)) before timestamp interpolation so your opening cues never shift or delay.

⏱️ Global Time Offset (ms): Fine-tune synchronization across the entire file with quick -100 ms / +100 ms buttons or custom millisecond offsets.

👁️ Visual Cue Timeline Checker: Switch between the Syntax-Highlighted JSON Preview and the Cek Timeline Cue tab to inspect exact cue boundaries, durations, and cleaned text before exporting.

📁 Drag & Drop + UTF-8 BOM Safe: Supports .srt, .vtt, and .txt uploads with automatic stripping of hidden UTF-8 BOM characters.

🔒 100% Client-Side & Private: Zero backend servers, zero databases, and zero tracking. Your scripts and subtitle files never leave your device.

📋 One-Click Export: Instant clipboard copy (modern Clipboard API with fallback) and .json file download.

🎯 How It Solves Sync Delays

Standard .srt files only store timestamps per sentence/cue, not per word. When converting .srt to word-level JSON:

Watermark removal first: Any injected watermark text in cue #1 is stripped before calculating word durations, preventing multi-second delays at the start of your animation.

Proportional interpolation: Each cue's duration is distributed across its words proportionally by character length (with a balanced floor so short words remain readable).

Manual offset control: If your audio file has a constant leading silence, use the Time Offset (ms) field (e.g., -300 or +200) to align everything in one click.

🛠️ Tech Stack

HTML5 & Vanilla ES6+ JavaScript (single-file architecture, no build step required)

Tailwind CSS (via CDN)

Inter & JetBrains Mono (Google Fonts)

🚀 Cara Menjalankan (Usage)

Option 1: Jalankan Langsung di Browser

Download atau clone repositori ini.

Rename file HTML utama menjadi index.html (jika belum).

Klik dua kali index.html untuk membukanya di browser modern (Chrome, Edge, Firefox, Safari).

Option 2: Deploy Gratis via GitHub Pages

Buat repositori baru di GitHub (misal: subsync).

Upload file index.html dan README.md ini ke branch main.

Masuk ke Settings → Pages.

Pada bagian Build and deployment, pilih Source: Deploy from a branch, lalu pilih branch main dan folder / (root).

Klik Save dan tunggu beberapa detik—SubSync siap diakses online secara gratis!

📂 Output JSON Format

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


🤝 Contributing

Pull requests, bug reports, and feature suggestions (such as additional watermark regex patterns or custom export schemas) are very welcome!

📄 Lisensi

Proyek ini dirilis dengan lisensi MIT — bebas digunakan, dimodifikasi, dan dibagikan untuk kebutuhan personal maupun produksi konten.
