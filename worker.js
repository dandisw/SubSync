import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.3.3';

env.allowLocalModels = false;

let transcriberInstance = null;
let loadedModelId = null;
let activeDevice = 'wasm';

async function checkWebGPU() {
  try {
    if (!self.navigator || !self.navigator.gpu) return false;
    const adapter = await self.navigator.gpu.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

async function loadModel(modelId, preferredDevice = 'auto') {
  if (transcriberInstance && loadedModelId === modelId && (preferredDevice === 'auto' || preferredDevice === activeDevice)) {
    return activeDevice;
  }

  let targetDevice = 'wasm';
  if (preferredDevice === 'webgpu') {
    targetDevice = (await checkWebGPU()) ? 'webgpu' : 'wasm';
  } else if (preferredDevice === 'auto') {
    targetDevice = (await checkWebGPU()) ? 'webgpu' : 'wasm';
  } else {
    targetDevice = 'wasm';
  }

  self.postMessage({
    type: 'status',
    label: `Memuat model ${modelId.split('/')[1]} (${targetDevice.toUpperCase()})...`,
    detail: targetDevice === 'webgpu'
      ? 'Akselerasi GPU aktif! Proses akan jauh lebih cepat.'
      : 'Menggunakan CPU/WASM. Pengunduhan pertama disimpan di cache browser.',
    progress: 5,
    device: targetDevice
  });

  const buildOptions = (device) => ({
    device,
    dtype: device === 'webgpu' ? { encoder_model: 'fp32', decoder_model_merged: 'q4' } : 'q8',
    progress_callback: (info) => {
      if (info.status === 'progress' && typeof info.progress === 'number') {
        const pct = Math.min(95, Math.round(info.progress));
        self.postMessage({
          type: 'status',
          label: `Mengunduh model AI (${pct}%)...`,
          detail: info.file || '',
          progress: pct,
          device
        });
      } else if (info.status === 'ready') {
        self.postMessage({
          type: 'status',
          label: `Model siap (${device.toUpperCase()})!`,
          detail: 'Memulai pemrosesan bertahap...',
          progress: 100,
          device
        });
      }
    }
  });

  try {
    transcriberInstance = await pipeline('automatic-speech-recognition', modelId, buildOptions(targetDevice));
    loadedModelId = modelId;
    activeDevice = targetDevice;
    return activeDevice;
  } catch (err) {
    if (targetDevice === 'webgpu') {
      self.postMessage({
        type: 'status',
        label: 'WebGPU tidak didukung penuh, beralih ke CPU/WASM...',
        detail: err?.message || 'Fallback otomatis ke mode kompatibilitas tinggi.',
        progress: 10,
        device: 'wasm'
      });
      transcriberInstance = await pipeline('automatic-speech-recognition', modelId, buildOptions('wasm'));
      loadedModelId = modelId;
      activeDevice = 'wasm';
      return activeDevice;
    }
    throw err;
  }
}

self.addEventListener('message', async (e) => {
  const { type, payload } = e.data || {};

  if (type === 'transcribe_chunk') {
    const {
      modelId,
      preferredDevice,
      chunkAudio,
      language,
      prompt,
      chunkIndex,
      totalChunks,
      startSec,
      endSec
    } = payload;

    try {
      const deviceUsed = await loadModel(modelId, preferredDevice);

      const options = {
        language: language || null,
        task: 'transcribe',
        return_timestamps: 'word',
        temperature: 0,
        no_repeat_ngram_size: 3,
      };
      if (prompt) options.prompt = prompt;

      const result = await transcriberInstance(chunkAudio, options);

      self.postMessage({
        type: 'chunk_result',
        chunkIndex,
        totalChunks,
        startSec,
        endSec,
        deviceUsed,
        chunks: result.chunks || [],
        text: result.text || ''
      });
    } catch (err) {
      self.postMessage({
        type: 'error',
        chunkIndex,
        message: err?.message || 'Gagal memproses potongan audio di Web Worker.'
      });
    }
  }
});
