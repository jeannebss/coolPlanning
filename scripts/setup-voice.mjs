// Installs the offline voice dictation into public/ so the app never has to
// reach the internet to transcribe:
//   - the ONNX runtime (WebAssembly) copied from node_modules → public/ort/
//   - the Whisper model named in src/lib/voiceModel.json (small multilingual,
//     ≈ 250 MB, good French) → public/models/
// Runs on `npm install` (postinstall) and can be re-run with `npm run setup:voice`.
// Files already present are skipped, so it only downloads once.
import fs from "fs";
import path from "path";

const root = path.resolve(import.meta.dirname, "..");
const pub = path.join(root, "public");

// 1. ONNX runtime files
const ortSrc = path.join(root, "node_modules", "onnxruntime-web", "dist");
const ortDst = path.join(pub, "ort");
fs.mkdirSync(ortDst, { recursive: true });
for (const f of ["ort-wasm-simd-threaded.asyncify.mjs", "ort-wasm-simd-threaded.asyncify.wasm"]) {
    const src = path.join(ortSrc, f);
    if (!fs.existsSync(src)) { console.warn(`[voice] missing ${src} — run npm install first`); process.exit(0); }
    fs.copyFileSync(src, path.join(ortDst, f));
}

// 2. Whisper model (downloaded once from Hugging Face, then served locally)
const voice = JSON.parse(fs.readFileSync(path.join(root, "src", "lib", "voiceModel.json"), "utf8"));
const MODEL = voice.id;
const FILES = [
    "config.json", "generation_config.json", "preprocessor_config.json",
    "tokenizer.json", "tokenizer_config.json", "special_tokens_map.json",
    "added_tokens.json", "vocab.json", "merges.txt", "normalizer.json",
    `onnx/encoder_model${voice.suffix}.onnx`, `onnx/decoder_model_merged${voice.suffix}.onnx`,
];
const modelDir = path.join(pub, "models", ...MODEL.split("/"));

for (const f of FILES) {
    const dst = path.join(modelDir, ...f.split("/"));
    if (fs.existsSync(dst) && fs.statSync(dst).size > 0) continue;
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    const url = `https://huggingface.co/${MODEL}/resolve/main/${f}`;
    process.stdout.write(`[voice] downloading ${f}… `);
    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buf = Buffer.from(await res.arrayBuffer());
        fs.writeFileSync(dst + ".part", buf);
        fs.renameSync(dst + ".part", dst);
        console.log(`${(buf.length / 1e6).toFixed(1)} MB`);
    } catch (e) {
        console.log(`failed (${e.message}). Re-run: npm run setup:voice`);
        process.exit(0); // never break npm install
    }
}
console.log("[voice] offline dictation ready.");
