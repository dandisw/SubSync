const SAMPLE_SRT = `1
00:00:00,120 --> 00:00:03,260
(Disalin oleh TurboScribe. Tingkatkan ke Tanpa Batas untuk menghapus pesan ini.) Hasil uji homogenitas Levene gagal?

2
00:00:03,600 --> 00:00:06,900
Eits, jangan langsung panik dan turun ke uji Kruskal-Wallis!

3
00:00:07,250 --> 00:00:12,100
Kalau datamu masih berdistribusi normal tetapi sebarannya tidak seragam,

4
00:00:12,350 --> 00:00:16,800
gunakan Welch's ANOVA yang otomatis menyesuaikan bobot dan derajat bebasnya.`;

// ---------- DOM Refs ----------
const elEngineBadge = document.getElementById('engine-badge');
const elInputTabAi = document.getElementById('input-tab-ai');
const elInputTabSrt = document.getElementById('input-tab-srt');
const elPanelAi = document.getElementById('panel-input-ai');
const elPanelSrt = document.getElementById('panel-input-srt');

const elWhisperModel = document.getElementById('whisper-model');
const elComputeDevice = document.getElementById('compute-device');
const elChunkDuration = document.getElementById('chunk-duration');
const elOverlapDuration = document.getElementById('overlap-duration');
const elVadToggle = document.getElementById('vad-toggle');
const elContextPrompt = document.getElementById('context-prompt');
const elMediaDropZone = document.getElementById('media-drop-zone');
const elMediaFileInput = document.getElementById('media-file-input');
const elMediaFileInfo = document.getElementById('media-file-info');
const elBtnTranscribe = document.getElementById('btn-transcribe');
const elBtnTranscribeText = document.getElementById('btn-transcribe-text');
const elBtnCancelAi = document.getElementById('btn-cancel-ai');
const elAiProgressBox = document.getElementById('ai-progress-box');
const elAiStatusLabel = document.getElementById('ai-status-label');
const elAiProgressPct = document.getElementById('ai-progress-pct');
const elAiProgressBar = document.getElementById('ai-progress-bar');
const elAiStatusDetail = document.getElementById('ai-status-detail');

const elSrtInput = document.getElementById('srt-input');
const elJsonOutput = document.getElementById('json-output');
const elViewJson = document.getElementById('view-json');
const elViewTimeline = document.getElementById('view-timeline');
const elTabJson = document.getElementById('tab-json');
const elTabTimeline = document.getElementById('tab-timeline');
const elTimestampSourceBadge = document.getElementById('timestamp-source-badge');

const elLangCode = document.getElementById('lang-code');
const elSpeakerId = document.getElementById('speaker-id');
const elSpeakerName = document.getElementById('speaker-name');
const elTimeOffset = document.getElementById('time-offset');
const elOffsetBadge = document.getElementById('offset-badge');
const elBtnOffsetMinus = document.getElementById('btn-offset-minus');
const elBtnOffsetPlus = document.getElementById('btn-offset-plus');
const elInterpolate = document.getElementById('interpolate-toggle');
const elAutoClean = document.getElementById('autoclean-toggle');

const elCleanBanner = document.getElementById('clean-banner');
const elCleanBannerText = document.getElementById('clean-banner-text');
const elParseStatus = document.getElementById('parse-status');

const elDropZone = document.getElementById('drop-zone');
const elFileInput = document.getElementById('file-input');
const elFileInfo = document.getElementById('file-info');
const elOutputFilename = document.getElementById('output-filename');
const elOutputModeBadge = document.getElementById('output-mode-badge');

const elStatCues = document.getElementById('stat-cues');
const elStatWords = document.getElementById('stat-words');
const elStatDuration = document.getElementById('stat-duration');

const elBtnSample = document.getElementById('btn-sample');
const elBtnClear = document.getElementById('btn-clear');
const elBtnCopy = document.getElementById('btn-copy');
const elBtnDownload = document.getElementById('btn-download');
const elBtnDownloadSrt = document.getElementById('btn-download-srt');

let selectedMediaFile = null;
let worker = null;
let cancelRequested = false;
let isTranscribing = false;
let aiExactWords = null;
let aiExactCues = null;
let currentBaseName = 'output_motion';
let lastJsonString = '';
let lastSrtString = '';
let toastTimer = null;

// ---------- Toast ----------
function showToast(message, isError = false) {
  const toast = document.getElementById('toast');
  const inner = document.getElementById('toast-inner');
  const icon = document.getElementById('toast-icon');
  const msg = document.getElementById('toast-msg');

  msg.textContent = message;
  icon.textContent = isError ? '!' : '✓';
  icon.className = isError
    ? 'flex items-center justify-center w-5 h-5 rounded-full bg-white/20 text-white text-xs font-bold'
    : 'flex items-center justify-center w-5 h-5 rounded-full bg-teal/25 text-teal-300 text-xs font-bold';
  inner.className = isError
    ? 'flex items-center gap-2.5 bg-red-600 text-white text-sm font-medium px-4 py-3 rounded-xl shadow-xl'
    : 'flex items-center gap-2.5 bg-navy text-white text-sm font-medium px-4 py-3 rounded-xl shadow-xl border border-slate-700/80';

  toast.classList.remove('hidden');
  requestAnimationFrame(() => toast.classList.remove('translate-y-3', 'opacity-0'));

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.add('translate-y-3', 'opacity-0');
    setTimeout(() => toast.classList.add('hidden'), 260);
  }, 2800);
}

// ---------- Tabs ----------
function setInputTab(tab) {
  if (tab === 'ai') {
    elPanelAi.classList.remove('hidden');
    elPanelSrt.classList.add('hidden');
    elInputTabAi.className = 'text-xs font-semibold px-3 py-1.5 rounded-lg bg-white text-navy shadow-sm transition cursor-pointer';
    elInputTabSrt.className = 'text-xs font-semibold px-3 py-1.5 rounded-lg text-slate-600 hover:text-navy transition cursor-pointer';
  } else {
    elPanelAi.classList.add('hidden');
    elPanelSrt.classList.remove('hidden');
    elInputTabSrt.className = 'text-xs font-semibold px-3 py-1.5 rounded-lg bg-white text-navy shadow-sm transition cursor-pointer';
    elInputTabAi.className = 'text-xs font-semibold px-3 py-1.5 rounded-lg text-slate-600 hover:text-navy transition cursor-pointer';
  }
}
elInputTabAi.addEventListener('click', () => setInputTab('ai'));
elInputTabSrt.addEventListener('click', () => setInputTab('srt'));

function setOutputTab(tab) {
  if (tab === 'json') {
    elViewJson.classList.remove('hidden');
    elViewTimeline.classList.add('hidden');
    elTabJson.className = 'text-xs font-semibold px-3 py-1.5 rounded-lg bg-white text-navy shadow-sm transition cursor-pointer';
    elTabTimeline.className = 'text-xs font-semibold px-3 py-1.5 rounded-lg text-slate-600 hover:text-navy transition cursor-pointer';
  } else {
    elViewJson.classList.add('hidden');
    elViewTimeline.classList.remove('hidden');
    elTabTimeline.className = 'text-xs font-semibold px-3 py-1.5 rounded-lg bg-white text-navy shadow-sm transition cursor-pointer';
    elTabJson.className = 'text-xs font-semibold px-3 py-1.5 rounded-lg text-slate-600 hover:text-navy transition cursor-pointer';
  }
}
elTabJson.addEventListener('click', () => setOutputTab('json'));
elTabTimeline.addEventListener('click', () => setOutputTab('timeline'));

// ---------- Helpers ----------
function roundTime(val) {
  return Math.max(0, Math.round(val * 1000) / 1000);
}

function formatSrtTimestamp(sec) {
  const s = Math.max(0, sec);
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = Math.floor(s % 60);
  const ms = Math.round((s - Math.floor(s)) * 1000);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(Math.min(ms, 999)).padStart(3, '0')}`;
}

function formatDisplayTime(sec) {
  const m = Math.floor(sec / 60);
  const s = (sec % 60).toFixed(2).padStart(5, '0');
  return `${String(m).padStart(2, '0')}:${s}`;
}

function parseSrtTime(timeStr) {
  const clean = timeStr.trim().replace(',', '.');
  const parts = clean.split(':');
  if (parts.length !== 3) return 0;
  return (parseFloat(parts[0]) || 0) * 3600 + (parseFloat(parts[1]) || 0) * 60 + (parseFloat(parts[2]) || 0);
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function highlightJson(jsonStr) {
  const escaped = escapeHtml(jsonStr);
  return escaped.replace(
    /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
    (match) => {
      let cls = 'json-number';
      if (/^"/.test(match)) cls = /:$/.test(match) ? 'json-key' : 'json-string';
      return `<span class="${cls}">${match}</span>`;
    }
  );
}

function cleanWatermark(text) {
  let cleaned = text;
  let removed = false;
  const patterns = [
    /\(\s*Disalin oleh TurboScribe[\s\S]*?\)/gi,
    /\(\s*Transcribed by TurboScribe[\s\S]*?\)/gi,
    /\(\s*Generated by[\s\S]*?\)/gi,
  ];
  for (const regex of patterns) {
    if (regex.test(cleaned)) {
      removed = true;
      cleaned = cleaned.replace(regex, '');
    }
  }
  return { text: cleaned.replace(/\s+/g, ' ').trim(), removed };
}

function cuesToSrtString(cues) {
  return cues.map((c, idx) =>
    `${idx + 1}\n${formatSrtTimestamp(c.start_time)} --> ${formatSrtTimestamp(c.end_time)}\n${c.text}`
  ).join('\n\n');
}

// ---------- Simple Energy-Based VAD (Silence Detection) ----------
function computeRms(float32Array) {
  if (!float32Array || float32Array.length === 0) return 0;
  let sumSq = 0;
  const step = 4; // Sample every 4th value for speed
  let count = 0;
  for (let i = 0; i < float32Array.length; i += step) {
    const v = float32Array[i];
    sumSq += v * v;
    count++;
  }
  return Math.sqrt(sumSq / Math.max(count, 1));
}

// ---------- Decode Audio/Video (MP3/WAV/MP4) to 16kHz Mono Float32Array ----------
async function decodeMediaTo16kMono(file) {
  const arrayBuffer = await file.arrayBuffer();
  const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const decoded = await audioCtx.decodeAudioData(arrayBuffer);
  await audioCtx.close();

  const targetSampleRate = 16000;
  const length = Math.ceil(decoded.duration * targetSampleRate);
  const offlineCtx = new OfflineAudioContext(1, length, targetSampleRate);
  const source = offlineCtx.createBufferSource();
  source.buffer = decoded;
  source.connect(offlineCtx.destination);
  source.start(0);
  const rendered = await offlineCtx.startRendering();
  return {
    data: rendered.getChannelData(0),
    sampleRate: targetSampleRate,
    duration: decoded.duration
  };
}

// ---------- Group Word Timestamps into Clean SRT Cues ----------
function groupWordsIntoCues(words, maxChars = 48, maxGapSec = 0.65) {
  if (!words || words.length === 0) return [];
  const cues = [];
  let current = [];
  let charLen = 0;

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const prev = current[current.length - 1];
    const gap = prev ? (w.start_time - prev.end_time) : 0;

    if (current.length > 0 && (charLen + w.text.length + 1 > maxChars || gap > maxGapSec || /[.!?]$/.test(prev.text))) {
      cues.push({
        start_time: current[0].start_time,
        end_time: current[current.length - 1].end_time,
        text: current.map(x => x.text).join(' ').trim()
      });
      current = [];
      charLen = 0;
    }
    current.push(w);
    charLen += w.text.length + 1;
  }

  if (current.length > 0) {
    cues.push({
      start_time: current[0].start_time,
      end_time: current[current.length - 1].end_time,
      text: current.map(x => x.text).join(' ').trim()
    });
  }
  return cues;
}

// ---------- Web Worker Management ----------
function getOrCreateWorker() {
  if (!worker) {
    worker = new Worker('./worker.js', { type: 'module' });
  }
  return worker;
}

function terminateWorker() {
  if (worker) {
    worker.terminate();
    worker = null;
  }
}

function processChunkInWorker(payload) {
  return new Promise((resolve, reject) => {
    const w = getOrCreateWorker();

    const handleMessage = (e) => {
      const msg = e.data || {};
      if (msg.type === 'status') {
        if (typeof msg.progress === 'number') {
          elAiProgressBar.style.width = `${Math.max(5, msg.progress)}%`;
          elAiProgressPct.textContent = `${msg.progress}%`;
        }
        if (msg.label) elAiStatusLabel.textContent = msg.label;
        if (msg.detail) elAiStatusDetail.textContent = msg.detail;
        if (msg.device) {
          elEngineBadge.textContent = `Worker • ${msg.device.toUpperCase()}`;
        }
      } else if (msg.type === 'chunk_result' && msg.chunkIndex === payload.chunkIndex) {
        cleanup();
        resolve(msg);
      } else if (msg.type === 'error') {
        cleanup();
        reject(new Error(msg.message || 'Worker error'));
      }
    };

    const handleError = (err) => {
      cleanup();
      reject(new Error(err?.message || 'Terjadi kesalahan pada Web Worker.'));
    };

    const cleanup = () => {
      w.removeEventListener('message', handleMessage);
      w.removeEventListener('error', handleError);
    };

    w.addEventListener('message', handleMessage);
    w.addEventListener('error', handleError);

    // Copy subarray so transferring buffer won't detach parent audioData
    const transferableChunk = new Float32Array(payload.chunkAudio);
    w.postMessage(
      {
        type: 'transcribe_chunk',
        payload: { ...payload, chunkAudio: transferableChunk }
      },
      [transferableChunk.buffer]
    );
  });
}

// ---------- Run Whisper AI via Web Worker ----------
async function runTranscription() {
  if (!selectedMediaFile || isTranscribing) return;

  const modelId = elWhisperModel.value;
  const preferredDevice = elComputeDevice.value;
  const chunkSec = parseInt(elChunkDuration.value, 10) || 25;
  const overlapSec = Math.min(parseInt(elOverlapDuration.value, 10) || 3, Math.floor(chunkSec / 3));
  const useVad = elVadToggle.checked;
  const langMap = { ind: 'indonesian', eng: 'english', jpn: 'japanese', msa: 'malay', auto: null };
  const whisperLang = langMap[elLangCode.value] ?? 'indonesian';
  const contextHint = elContextPrompt.value.trim();

  isTranscribing = true;
  cancelRequested = false;
  elBtnTranscribe.disabled = true;
  elBtnCancelAi.classList.remove('hidden');
  elBtnTranscribeText.textContent = 'Sedang memproses di Worker...';
  elAiProgressBox.classList.remove('hidden');
  elAiProgressBar.style.width = '3%';
  elAiProgressPct.textContent = '3%';
  elAiStatusLabel.textContent = 'Mengekstrak audio (16 kHz mono)...';
  elAiStatusDetail.textContent = `Membaca ${selectedMediaFile.name}`;

  try {
    const { data: audioData, sampleRate, duration } = await decodeMediaTo16kMono(selectedMediaFile);

    const stepSec = chunkSec - overlapSec;
    const totalChunks = Math.max(1, Math.ceil((duration - overlapSec) / stepSec));
    const allWords = [];
    let skippedSilent = 0;

    currentBaseName = selectedMediaFile.name.replace(/\.[^/.]+$/, '').replace(/\s+/g, '_') || 'output_motion';
    aiExactWords = [];
    aiExactCues = [];

    for (let i = 0; i < totalChunks; i++) {
      if (cancelRequested) {
        showToast('Transkripsi dihentikan. Hasil sementara disimpan.');
        break;
      }

      const startSec = i * stepSec;
      const endSec = Math.min(startSec + chunkSec, duration);
      const startSample = Math.floor(startSec * sampleRate);
      const endSample = Math.floor(endSec * sampleRate);
      const chunkAudio = audioData.subarray(startSample, endSample);

      // Silence Detection (VAD)
      if (useVad && computeRms(chunkAudio) < 0.004) {
        skippedSilent++;
        const pct = Math.round(((i + 1) / totalChunks) * 100);
        elAiProgressBar.style.width = `${pct}%`;
        elAiProgressPct.textContent = `${pct}%`;
        elAiStatusLabel.textContent = `Melewati bagian hening (${i + 1}/${totalChunks})`;
        elAiStatusDetail.textContent = `${formatDisplayTime(startSec)} – ${formatDisplayTime(endSec)} terdeteksi diam.`;
        continue;
      }

      const pct = Math.round((i / totalChunks) * 100);
      elAiProgressBar.style.width = `${Math.max(5, pct)}%`;
      elAiProgressPct.textContent = `${pct}%`;
      elAiStatusLabel.textContent = `Bagian ${i + 1} / ${totalChunks} (${formatDisplayTime(startSec)} – ${formatDisplayTime(endSec)})`;
      elAiStatusDetail.textContent = `Total: ${formatDisplayTime(duration)} • ${allWords.length} kata terkumpul`;

      const res = await processChunkInWorker({
        modelId,
        preferredDevice,
        chunkAudio,
        language: whisperLang,
        prompt: contextHint,
        chunkIndex: i,
        totalChunks,
        startSec,
        endSec
      });

      if (res.deviceUsed) {
        elEngineBadge.textContent = `Worker • ${res.deviceUsed.toUpperCase()}`;
      }

      const keepStart = i === 0 ? startSec : startSec + overlapSec * 0.5;
      const keepEnd = i === totalChunks - 1 ? endSec + 1 : endSec - overlapSec * 0.5;

      for (const ch of res.chunks || []) {
        const wordText = (ch.text || '').trim();
        if (!wordText) continue;

        const relStart = ch.timestamp?.[0] ?? 0;
        const relEnd = ch.timestamp?.[1] ?? (relStart + 0.12);
        const absStart = roundTime(startSec + relStart);
        const absEnd = roundTime(Math.max(startSec + relEnd, absStart + 0.02));
        const midPoint = (absStart + absEnd) / 2;

        if (midPoint >= keepStart && midPoint < keepEnd) {
          const prev = allWords[allWords.length - 1];
          if (prev && prev.text.toLowerCase() === wordText.toLowerCase() && Math.abs(absStart - prev.start_time) < 0.35) {
            continue;
          }
          allWords.push({ text: wordText, start_time: absStart, end_time: absEnd });
        }
      }

      if (allWords.length > 0) {
        aiExactWords = [...allWords];
        aiExactCues = groupWordsIntoCues(aiExactWords);
        elSrtInput.value = cuesToSrtString(aiExactCues);
        updateConversion();
      }
    }

    if (!cancelRequested && allWords.length === 0) {
      throw new Error('Tidak ada ucapan yang terdeteksi pada file audio.');
    }

    elAiProgressBar.style.width = '100%';
    elAiProgressPct.textContent = cancelRequested ? 'Stop' : '100%';
    elAiStatusLabel.textContent = cancelRequested ? 'Transkripsi dihentikan' : 'Transkripsi selesai!';
    const vadInfo = skippedSilent > 0 ? ` (${skippedSilent} bagian hening dilewati)` : '';
    elAiStatusDetail.textContent = `${allWords.length} kata diekstrak dari ${formatDisplayTime(duration)} audio${vadInfo}.`;

    if (!cancelRequested) {
      showToast('Transkripsi selesai! JSON & SRT siap diunduh.');
    }
  } catch (err) {
    if (cancelRequested) {
      elAiStatusLabel.textContent = 'Transkripsi dihentikan oleh pengguna';
    } else {
      console.error(err);
      elAiStatusLabel.textContent = 'Gagal memproses audio';
      elAiStatusDetail.textContent = err.message || 'Pastikan file MP3/WAV/MP4 valid.';
      showToast(`Error: ${err.message || 'Gagal transkripsi'}`, true);
    }
  } finally {
    isTranscribing = false;
    elBtnTranscribe.disabled = !selectedMediaFile;
    elBtnCancelAi.classList.add('hidden');
    elBtnTranscribeText.textContent = 'Mulai Transkripsi Akurat (Worker AI)';
  }
}

elBtnCancelAi.addEventListener('click', () => {
  cancelRequested = true;
  terminateWorker();
  isTranscribing = false;
  elBtnCancelAi.classList.add('hidden');
  elBtnTranscribe.disabled = !selectedMediaFile;
  elBtnTranscribeText.textContent = 'Mulai Transkripsi Akurat (Worker AI)';
  elAiStatusLabel.textContent = 'Transkripsi dihentikan seketika.';
  elEngineBadge.textContent = 'Worker Stopped';
  showToast('Proses dihentikan seketika. Hasil sementara aman.');
});

// ---------- Media File Selection ----------
function selectMediaFile(file) {
  if (!file) return;
  selectedMediaFile = file;
  const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
  elMediaFileInfo.textContent = `File siap: ${file.name} (${sizeMb} MB)`;
  elBtnTranscribe.disabled = false;
  showToast(`File ${file.name} siap ditranskrip`);
}

elMediaDropZone.addEventListener('click', () => elMediaFileInput.click());
elMediaFileInput.addEventListener('change', (e) => selectMediaFile(e.target.files[0]));
elMediaDropZone.addEventListener('dragover', (e) => { e.preventDefault(); elMediaDropZone.classList.add('drop-active'); });
elMediaDropZone.addEventListener('dragleave', () => elMediaDropZone.classList.remove('drop-active'));
elMediaDropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  elMediaDropZone.classList.remove('drop-active');
  if (e.dataTransfer.files?.length > 0) selectMediaFile(e.dataTransfer.files[0]);
});
elBtnTranscribe.addEventListener('click', runTranscription);

// ---------- Parse SRT ----------
function parseSrt(raw) {
  if (!raw || !raw.trim()) return { cues: [], watermarkRemovedCount: 0 };
  const offsetSec = (parseFloat(elTimeOffset.value) || 0) / 1000;
  const shouldClean = elAutoClean.checked;
  const normalized = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  const blocks = normalized.split(/\n\s*\n/);
  const cues = [];
  let watermarkRemovedCount = 0;

  for (const block of blocks) {
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) continue;
    const timeLineIdx = lines.findIndex(l => l.includes('-->'));
    if (timeLineIdx === -1) continue;
    const timeParts = lines[timeLineIdx].split('-->');
    if (timeParts.length !== 2) continue;

    const rawStart = parseSrtTime(timeParts[0]) + offsetSec;
    const rawEnd = parseSrtTime(timeParts[1]) + offsetSec;
    const startTime = roundTime(rawStart);
    const endTime = roundTime(Math.max(rawEnd, rawStart + 0.05));

    let text = lines.slice(timeLineIdx + 1).join(' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (shouldClean) {
      const result = cleanWatermark(text);
      if (result.removed) watermarkRemovedCount++;
      text = result.text;
    }
    if (!text) continue;
    cues.push({ start_time: startTime, end_time: Math.max(endTime, roundTime(startTime + 0.05)), text });
  }
  return { cues, watermarkRemovedCount };
}

// ---------- Build ElevenLabs-Compatible JSON ----------
function buildMotionJson(cues, usingNativeAi) {
  const langCode = elLangCode.value || 'ind';
  const speakerId = elSpeakerId.value.trim() || 'speaker_0';
  const speakerName = elSpeakerName.value.trim() || 'Speaker 0';
  const interpolate = elInterpolate.checked;
  const offsetSec = (parseFloat(elTimeOffset.value) || 0) / 1000;

  elOutputModeBadge.textContent = interpolate ? 'word-level' : 'cue-level';

  if (usingNativeAi && aiExactWords && aiExactWords.length > 0 && interpolate) {
    const wordsArray = [];
    const shifted = aiExactWords.map(w => ({
      text: w.text,
      start_time: roundTime(w.start_time + offsetSec),
      end_time: roundTime(Math.max(w.end_time + offsetSec, w.start_time + offsetSec + 0.01))
    }));

    shifted.forEach((w, idx) => {
      wordsArray.push(w);
      if (idx < shifted.length - 1) {
        wordsArray.push({
          text: ' ',
          start_time: w.end_time,
          end_time: Math.max(shifted[idx + 1].start_time, w.end_time)
        });
      }
    });

    const fullText = shifted.map(w => w.text).join(' ');
    const startT = shifted[0].start_time;
    const endT = shifted[shifted.length - 1].end_time;

    return {
      json: {
        language_code: langCode,
        segments: [{
          text: fullText,
          start_time: startT,
          end_time: endT,
          speaker: { id: speakerId, name: speakerName },
          words: wordsArray
        }]
      },
      wordCount: shifted.length,
      duration: roundTime(endT - startT)
    };
  }

  if (cues.length === 0) {
    return { json: { language_code: langCode, segments: [] }, wordCount: 0, duration: 0 };
  }

  const fullText = cues.map(c => c.text).join(' ');
  const overallStart = cues[0].start_time;
  const overallEnd = cues[cues.length - 1].end_time;
  let totalWords = 0;

  if (interpolate) {
    const wordsArray = [];
    cues.forEach((cue, cueIdx) => {
      const cueWords = cue.text.split(/\s+/).filter(Boolean);
      if (cueWords.length === 0) return;
      const cueDuration = cue.end_time - cue.start_time;
      const weights = cueWords.map(w => Math.max(w.length, 2));
      const totalWeight = weights.reduce((a, b) => a + b, 0);
      let cursor = cue.start_time;

      cueWords.forEach((word, wIdx) => {
        totalWords++;
        const portion = (weights[wIdx] / totalWeight) * cueDuration;
        const wordStart = roundTime(cursor);
        const wordEnd = (wIdx === cueWords.length - 1) ? roundTime(cue.end_time) : roundTime(cursor + portion);
        wordsArray.push({ text: word, start_time: wordStart, end_time: Math.max(wordEnd, wordStart) });
        if (wIdx < cueWords.length - 1) {
          wordsArray.push({ text: ' ', start_time: Math.max(wordEnd, wordStart), end_time: Math.max(wordEnd, wordStart) });
        }
        cursor += portion;
      });

      if (cueIdx < cues.length - 1) {
        const nextStart = cues[cueIdx + 1].start_time;
        wordsArray.push({ text: ' ', start_time: roundTime(cue.end_time), end_time: roundTime(Math.max(nextStart, cue.end_time)) });
      }
    });

    return {
      json: {
        language_code: langCode,
        segments: [{
          text: fullText,
          start_time: overallStart,
          end_time: overallEnd,
          speaker: { id: speakerId, name: speakerName },
          words: wordsArray
        }]
      },
      wordCount: totalWords,
      duration: roundTime(overallEnd - overallStart)
    };
  } else {
    const segments = cues.map(c => {
      totalWords += c.text.split(/\s+/).filter(Boolean).length;
      return { text: c.text, start_time: c.start_time, end_time: c.end_time, speaker: { id: speakerId, name: speakerName } };
    });
    return { json: { language_code: langCode, segments }, wordCount: totalWords, duration: roundTime(overallEnd - overallStart) };
  }
}

function renderTimeline(cues) {
  if (cues.length === 0) {
    elViewTimeline.innerHTML = '<div class="text-xs text-slate-400 text-center py-12">Belum ada data subtitle untuk ditampilkan.</div>';
    return;
  }
  elViewTimeline.innerHTML = cues.map((cue, idx) => `
    <div class="bg-white border border-slate-200/80 rounded-xl p-3 flex items-start gap-3 hover:border-royal/40 transition">
      <span class="shrink-0 text-[10px] font-bold font-mono bg-slate-100 text-slate-600 px-2 py-1 rounded-md">#${idx + 1}</span>
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2 text-[11px] font-mono text-royal font-semibold mb-1">
          <span>${formatDisplayTime(cue.start_time)}</span>
          <span class="text-slate-300">→</span>
          <span>${formatDisplayTime(cue.end_time)}</span>
          <span class="text-slate-400 font-normal">(${roundTime(cue.end_time - cue.start_time).toFixed(2)}s)</span>
        </div>
        <p class="text-xs text-navy leading-relaxed">${escapeHtml(cue.text)}</p>
      </div>
    </div>
  `).join('');
}

function updateConversion() {
  const offsetVal = parseInt(elTimeOffset.value, 10) || 0;
  elOffsetBadge.textContent = `${offsetVal > 0 ? '+' : ''}${offsetVal} ms`;

  const { cues, watermarkRemovedCount } = parseSrt(elSrtInput.value);
  const usingNativeAi = Boolean(aiExactWords && aiExactWords.length > 0);
  const { json, wordCount, duration } = buildMotionJson(cues, usingNativeAi);

  lastJsonString = JSON.stringify(json, null, 2);
  lastSrtString = cuesToSrtString(cues);

  if (lastJsonString.length < 180000) {
    elJsonOutput.innerHTML = highlightJson(lastJsonString);
  } else {
    elJsonOutput.textContent = lastJsonString;
  }

  renderTimeline(cues);
  elStatCues.textContent = cues.length;
  elStatWords.textContent = wordCount;
  elStatDuration.textContent = `${duration.toFixed(1)}s`;
  elOutputFilename.textContent = `${currentBaseName}.json`;

  if (usingNativeAi) {
    elTimestampSourceBadge.textContent = '✨ Native Whisper AI Timestamps';
    elTimestampSourceBadge.className = 'text-[11px] font-semibold px-2.5 py-1 rounded-full bg-teal/15 text-teal';
  } else if (cues.length > 0) {
    elTimestampSourceBadge.textContent = 'SRT Interpolasi';
    elTimestampSourceBadge.className = 'text-[11px] font-semibold px-2.5 py-1 rounded-full bg-royal/10 text-royal';
  } else {
    elTimestampSourceBadge.textContent = 'Menunggu data';
    elTimestampSourceBadge.className = 'text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600';
  }

  if (cues.length > 0) {
    elParseStatus.textContent = `Valid • ${cues.length} cue`;
    elParseStatus.className = 'text-[11px] font-semibold text-emerald-600';
  } else {
    elParseStatus.textContent = elSrtInput.value.trim() ? 'Format SRT belum dikenali' : 'Menunggu input';
    elParseStatus.className = elSrtInput.value.trim() ? 'text-[11px] font-semibold text-red-500' : 'text-[11px] font-medium text-slate-400';
  }

  if (watermarkRemovedCount > 0) {
    elCleanBanner.classList.remove('hidden');
    elCleanBannerText.textContent = `${watermarkRemovedCount} watermark transkripsi terdeteksi dan otomatis dihapus.`;
  } else {
    elCleanBanner.classList.add('hidden');
  }
}

// ---------- Manual SRT Events ----------
function handleSrtFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    aiExactWords = null;
    aiExactCues = null;
    elSrtInput.value = e.target.result || '';
    currentBaseName = file.name.replace(/\.[^/.]+$/, '').replace(/\s+/g, '_') || 'output_motion';
    elFileInfo.textContent = `File aktif: ${file.name}`;
    updateConversion();
    showToast(`Berhasil memuat ${file.name}`);
  };
  reader.readAsText(file, 'utf-8');
}

elSrtInput.addEventListener('input', () => {
  aiExactWords = null;
  aiExactCues = null;
  updateConversion();
});

[elLangCode, elSpeakerId, elSpeakerName, elTimeOffset, elInterpolate, elAutoClean].forEach(el => {
  el.addEventListener('input', updateConversion);
  el.addEventListener('change', updateConversion);
});

elBtnOffsetMinus.addEventListener('click', () => { elTimeOffset.value = (parseInt(elTimeOffset.value, 10) || 0) - 100; updateConversion(); });
elBtnOffsetPlus.addEventListener('click', () => { elTimeOffset.value = (parseInt(elTimeOffset.value, 10) || 0) + 100; updateConversion(); });

elDropZone.addEventListener('click', () => elFileInput.click());
elFileInput.addEventListener('change', (e) => handleSrtFile(e.target.files[0]));
elDropZone.addEventListener('dragover', (e) => { e.preventDefault(); elDropZone.classList.add('drop-active'); });
elDropZone.addEventListener('dragleave', () => elDropZone.classList.remove('drop-active'));
elDropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  elDropZone.classList.remove('drop-active');
  if (e.dataTransfer.files?.length > 0) handleSrtFile(e.dataTransfer.files[0]);
});

elBtnSample.addEventListener('click', () => {
  aiExactWords = null;
  aiExactCues = null;
  elSrtInput.value = SAMPLE_SRT;
  currentBaseName = 'contoh_welchs_anova';
  elFileInfo.textContent = 'Contoh SRT dimuat (termasuk uji watermark)';
  updateConversion();
  showToast('Contoh SRT dimuat!');
});

elBtnClear.addEventListener('click', () => {
  aiExactWords = null;
  aiExactCues = null;
  elSrtInput.value = '';
  elFileInput.value = '';
  elTimeOffset.value = 0;
  currentBaseName = 'output_motion';
  elFileInfo.textContent = 'Mendukung SRT standar (HH:MM:SS,mmm --> HH:MM:SS,mmm)';
  updateConversion();
  showToast('Workspace dibersihkan');
});

// ---------- Copy & Downloads ----------
elBtnCopy.addEventListener('click', async () => {
  if (!lastJsonString) return showToast('Tidak ada JSON untuk disalin', true);
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(lastJsonString);
    } else {
      const ta = document.createElement('textarea');
      ta.value = lastJsonString;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    showToast('JSON berhasil disalin!');
  } catch {
    showToast('Gagal menyalin JSON.', true);
  }
});

function triggerDownload(content, filename, mime) {
  if (!content) return showToast('Tidak ada data untuk diunduh', true);
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast(`Mengunduh ${filename}`);
}

elBtnDownload.addEventListener('click', () => triggerDownload(lastJsonString, `${currentBaseName}.json`, 'application/json;charset=utf-8'));
elBtnDownloadSrt.addEventListener('click', () => triggerDownload(lastSrtString, `${currentBaseName}.srt`, 'text/plain;charset=utf-8'));

updateConversion();
