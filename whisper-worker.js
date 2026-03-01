import { pipeline, env } from './transformers-lib.js';

// allowRemoteModels is true by default, which is needed for the first 40MB download.
// Subsequent runs will be 100% offline using the cache.
env.allowLocalModels = false;

let transcriber = null;

// Initialize the pipeline
async function init() {
    try {
        self.postMessage({ type: 'status', message: 'Loading Whisper model (~40MB)...' });
        transcriber = await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny.en', {
            device: 'webgpu', // Try WebGPU first
        });
        self.postMessage({ type: 'status', message: 'Whisper ready' });
        self.postMessage({ type: 'ready' });
    } catch (e) {
        console.error('WebGPU failed, falling back to WASM:', e);
        try {
            transcriber = await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny.en');
            self.postMessage({ type: 'status', message: 'Whisper ready (WASM)' });
            self.postMessage({ type: 'ready' });
        } catch (err) {
            self.postMessage({ type: 'error', message: 'Failed to load Whisper: ' + err.message });
        }
    }
}

init();

self.onmessage = async (e) => {
    const { type, audio } = e.data;

    if (type === 'process' && transcriber) {
        try {
            const output = await transcriber(audio, {
                chunk_length_s: 30,
                stride_length_s: 5,
                language: 'english',
                task: 'transcribe',
                return_timestamps: false
            });

            self.postMessage({
                type: 'result',
                text: output.text
            });
        } catch (err) {
            console.error('Transcription error:', err);
            self.postMessage({ type: 'error', message: 'Transcription error: ' + err.message });
        }
    }
};
