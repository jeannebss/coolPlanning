import { useEffect, useRef, useState } from "react";
import { L, _LANG } from "./i18n.js";

// ── Private voice dictation, 100 % on this computer ───────────────────────────
// Records the mic in memory, then Whisper (running in a Web Worker, model files
// served by the app from public/models) turns it into text. Nothing is sent to
// any server and the recording is dropped as soon as it has been transcribed.

export const dictationSupported = typeof window !== "undefined"
    && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined" && typeof Worker !== "undefined";

let worker = null, nextId = 0;
const pending = new Map();
const loadListeners = new Set();
function getWorker() {
    if (worker) return worker;
    worker = new Worker(new URL("./whisperWorker.js", import.meta.url), { type:"module" });
    worker.onmessage = ({ data }) => {
        if (data.type === "loading") { loadListeners.forEach(f => f(data.progress)); return; }
        if (data.type === "ready") { loadListeners.forEach(f => f(100)); return; }
        const p = pending.get(data.id);
        if (!p) return;
        pending.delete(data.id);
        if (data.type === "result") p.resolve(data.text); else p.reject(new Error(data.message));
    };
    return worker;
}
function transcribe(audio) {
    const id = ++nextId;
    return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        getWorker().postMessage({ type:"transcribe", id, audio, lang: _LANG === "fr" ? "french" : "english" }, [audio.buffer]);
    });
}
// Whisper wants 16 kHz mono samples.
async function toMono16k(blob) {
    const ctx = new AudioContext({ sampleRate:16000 });
    try {
        const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
        if (buf.numberOfChannels === 1) return buf.getChannelData(0).slice();
        const a = buf.getChannelData(0), b = buf.getChannelData(1), out = new Float32Array(a.length);
        for (let i = 0; i < a.length; i++) out[i] = (a[i] + b[i]) / 2;
        return out;
    } finally { ctx.close(); }
}

// state: "idle" | "recording" | "working"
export function useDictation(onText) {
    const [state, setState] = useState("idle");
    const [seconds, setSeconds] = useState(0);
    const [loadPct, setLoadPct] = useState(null);
    const [error, setError] = useState("");
    const recRef = useRef(null);
    const cbRef = useRef(onText);
    useEffect(() => { cbRef.current = onText; });

    useEffect(() => {
        const f = p => setLoadPct(p >= 100 ? null : Math.round(p));
        loadListeners.add(f);
        return () => { loadListeners.delete(f); recRef.current?.cancel(); };
    }, []);

    useEffect(() => {
        if (state !== "recording") return;
        const start = Date.now();
        const iv = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 500);
        return () => clearInterval(iv);
    }, [state]);

    const start = async () => {
        setError(""); setSeconds(0);
        let stream;
        try { stream = await navigator.mediaDevices.getUserMedia({ audio:true }); }
        catch { setError("mic"); return; }
        getWorker().postMessage({ type:"warmup" }); // load the model while the user speaks
        const chunks = [];
        const mr = new MediaRecorder(stream);
        let cancelled = false;
        mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
        mr.onstop = async () => {
            stream.getTracks().forEach(tr => tr.stop());
            recRef.current = null;
            if (cancelled || !chunks.length) { setState("idle"); return; }
            setState("working");
            try {
                const audio = await toMono16k(new Blob(chunks, { type:mr.mimeType }));
                chunks.length = 0;
                const text = await transcribe(audio);
                if (text) cbRef.current(text);
            } catch (e) { console.warn("[dictation]", e); setError("other"); }
            setState("idle");
        };
        recRef.current = { stop: () => mr.state !== "inactive" && mr.stop(), cancel: () => { cancelled = true; if (mr.state !== "inactive") mr.stop(); } };
        mr.start();
        setState("recording");
    };

    const toggle = () => { if (state === "recording") recRef.current?.stop(); else if (state === "idle") start(); };
    const mmss = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
    const status = state === "recording" ? `${L("J'écoute", "Listening")} · ${mmss}`
        : state === "working" ? (loadPct != null ? `${L("Préparation de la dictée", "Getting dictation ready")} ${loadPct} %` : L("J'écris…", "Writing…"))
        : "";

    return { supported: dictationSupported, listening: state === "recording", working: state === "working", status, error, toggle };
}

// Appends a dictated chunk to existing text with a sensible space / capital letter.
export function appendSpoken(prev, chunk) {
    if (!chunk) return prev;
    const c = chunk.charAt(0).toUpperCase() + chunk.slice(1);
    if (!prev) return c;
    const endsSentence = /[.!?…\n]\s*$/.test(prev);
    return prev.replace(/\s*$/, "") + (endsSentence ? " " + c : " " + chunk);
}
