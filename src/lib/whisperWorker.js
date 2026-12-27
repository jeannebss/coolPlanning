// Runs Whisper entirely on this computer, in a background thread.
// Everything is served by the app itself (public/models, public/ort): no request
// leaves the machine, and the audio is never stored, only turned into text.
import { env, pipeline } from "@huggingface/transformers";
import voice from "./voiceModel.json";

env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = "/models/";
env.backends.onnx.wasm.wasmPaths = {
    mjs: "/ort/ort-wasm-simd-threaded.asyncify.mjs",
    wasm: "/ort/ort-wasm-simd-threaded.asyncify.wasm",
};
// Several CPU cores when the page is cross-origin isolated (headers set in vite.config.js).
env.backends.onnx.wasm.numThreads = self.crossOriginIsolated ? Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 4) - 1)) : 1;

let asr = null;
const getAsr = () => {
    if (!asr) {
        asr = pipeline("automatic-speech-recognition", voice.id, {
            dtype: voice.dtype,
            device: "wasm",
            progress_callback: p => { if (p.status === "progress") self.postMessage({ type:"loading", progress:p.progress }); },
        }).catch(e => { asr = null; throw e; });
    }
    return asr;
};

self.onmessage = async ({ data }) => {
    try {
        if (data.type === "warmup") { await getAsr(); self.postMessage({ type:"ready" }); return; }
        if (data.type === "transcribe") {
            const run = await getAsr();
            const out = await run(data.audio, {
                language: data.lang,
                task: "transcribe",
                chunk_length_s: 30,
                stride_length_s: 5,
            });
            self.postMessage({ type:"result", id:data.id, text:(out.text || "").trim() });
        }
    } catch (e) {
        self.postMessage({ type:"error", id:data.id, message:String(e?.message || e) });
    }
};
