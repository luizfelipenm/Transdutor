/* video-converter.js — conversão de formato de vídeo e legendas via FFmpeg.wasm
   Carregado como <script type="module">. Expõe window.convertVideoToFormat,
   window.embedSubtitles e window.extractSubtitles para serem chamados pelos
   scripts clássicos (ui.js, subtitle-module.js). O motor (~25-30MB) só é
   baixado na primeira conversão de vídeo, não no carregamento da página. */

import { FFmpeg } from "https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.10/dist/esm/index.js";
import { fetchFile, toBlobURL } from "https://cdn.jsdelivr.net/npm/@ffmpeg/util@0.12.1/dist/esm/index.js";

var CORE_BASE = "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd";

var ffmpegInstance = null;
var loadingPromise = null;
var activeProgressCb = null; // (pct, message) — setado por conversão em andamento

function buildArgs(format, inputName, outputName){
  if (format === "mp4"){
    return ["-i", inputName, "-c:v", "libx264", "-preset", "ultrafast", "-crf", "26",
            "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", outputName];
  }
  if (format === "webm"){
    return ["-i", inputName, "-c:v", "libvpx", "-b:v", "1M", "-c:a", "libvorbis", outputName];
  }
  if (format === "gif"){
    return ["-i", inputName, "-vf", "fps=10,scale=480:-1:flags=lanczos", outputName];
  }
  return ["-i", inputName, outputName];
}

var MIME_TYPES = { mp4: "video/mp4", webm: "video/webm", gif: "image/gif" };

async function ensureLoaded(){
  if (ffmpegInstance && ffmpegInstance.loaded) return ffmpegInstance;
  if (loadingPromise) return loadingPromise;

  ffmpegInstance = new FFmpeg();
  ffmpegInstance.on("progress", function(evt){
    if (activeProgressCb && evt && typeof evt.progress === "number"){
      var pct = 15 + Math.min(80, Math.max(0, evt.progress * 80));
      activeProgressCb(Math.round(pct));
    }
  });

  loadingPromise = (async function(){
    if (activeProgressCb) activeProgressCb(5, "Baixando o motor de conversão de vídeo (~30 MB, só na primeira vez)…");
    var coreURL = await toBlobURL(CORE_BASE + "/ffmpeg-core.js", "text/javascript");
    var wasmURL = await toBlobURL(CORE_BASE + "/ffmpeg-core.wasm", "application/wasm");
    await ffmpegInstance.load({ coreURL: coreURL, wasmURL: wasmURL });
    return ffmpegInstance;
  })();

  try {
    return await loadingPromise;
  } catch (err){
    // permite tentar de novo em caso de falha de rede
    ffmpegInstance = null;
    loadingPromise = null;
    throw new Error("não foi possível carregar o motor de conversão de vídeo. Verifique sua internet e tente novamente.");
  }
}

async function convertVideoToFormat(file, targetFormat, onProgress){
  activeProgressCb = onProgress || null;
  try {
    var instance = await ensureLoaded();
    if (onProgress) onProgress(12, "Preparando conversão…");

    var inExt = (file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp4";
    var inputName = "input." + inExt;
    var outputName = "output." + targetFormat;

    await instance.writeFile(inputName, await fetchFile(file));
    if (onProgress) onProgress(15, "Convertendo…");

    await instance.exec(buildArgs(targetFormat, inputName, outputName));

    var data = await instance.readFile(outputName);
    var blob = new Blob([data.buffer], { type: MIME_TYPES[targetFormat] || "application/octet-stream" });

    try { await instance.deleteFile(inputName); } catch(e){}
    try { await instance.deleteFile(outputName); } catch(e){}

    if (onProgress) onProgress(98, "Finalizando…");
    return blob;
  } catch (err){
    console.error(err);
    if (err && /não foi possível carregar/.test(err.message)) throw err;
    throw new Error("não foi possível converter este vídeo. Ele pode ser grande demais para o navegador — tente um arquivo menor ou mais curto.");
  } finally {
    activeProgressCb = null;
  }
}

window.convertVideoToFormat = convertVideoToFormat;

async function embedSubtitles(videoFile, srtFile, targetFormat, onProgress){
  activeProgressCb = onProgress || null;
  try {
    var instance = await ensureLoaded();
    if (onProgress) onProgress(15, "Preparando arquivos…");

    var vidExt = (videoFile.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp4";
    var videoName = "input." + vidExt;
    var srtName = "subs.srt";
    var outputName = "output." + targetFormat;

    await instance.writeFile(videoName, await fetchFile(videoFile));
    await instance.writeFile(srtName, await fetchFile(srtFile));
    if (onProgress) onProgress(30, "Embutindo legenda…");

    // MP4 exige o codec mov_text para legendas; MKV aceita SRT nativamente.
    var subCodec = targetFormat === "mkv" ? "srt" : "mov_text";
    await instance.exec([
      "-i", videoName, "-i", srtName,
      "-map", "0:v:0", "-map", "0:a:0?", "-map", "1:0",
      "-c:v", "copy", "-c:a", "copy", "-c:s", subCodec,
      outputName
    ]);

    var data = await instance.readFile(outputName);
    var blob = new Blob([data.buffer], { type: targetFormat === "mkv" ? "video/x-matroska" : "video/mp4" });

    try { await instance.deleteFile(videoName); } catch(e){}
    try { await instance.deleteFile(srtName); } catch(e){}
    try { await instance.deleteFile(outputName); } catch(e){}

    if (onProgress) onProgress(98, "Finalizando…");
    return blob;
  } catch (err){
    console.error(err);
    if (err && /não foi possível carregar/.test(err.message)) throw err;
    throw new Error("não foi possível embutir a legenda. Confira se o arquivo .srt está correto e tente de novo.");
  } finally {
    activeProgressCb = null;
  }
}

async function extractSubtitles(videoFile, targetFormat, onProgress){
  activeProgressCb = onProgress || null;
  try {
    var instance = await ensureLoaded();
    if (onProgress) onProgress(15, "Lendo o vídeo…");

    var vidExt = (videoFile.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp4";
    var videoName = "input." + vidExt;
    var outputName = "output." + targetFormat;

    await instance.writeFile(videoName, await fetchFile(videoFile));
    if (onProgress) onProgress(35, "Extraindo legenda…");

    var subCodec = targetFormat === "vtt" ? "webvtt" : "srt";
    await instance.exec(["-i", videoName, "-map", "0:s:0", "-c:s", subCodec, outputName]);

    var data = await instance.readFile(outputName);
    var blob = new Blob([data.buffer], { type: "text/plain" });

    try { await instance.deleteFile(videoName); } catch(e){}
    try { await instance.deleteFile(outputName); } catch(e){}

    if (onProgress) onProgress(98, "Finalizando…");
    return blob;
  } catch (err){
    console.error(err);
    if (err && /não foi possível carregar/.test(err.message)) throw err;
    throw new Error("não foi possível extrair legenda deste vídeo — ele pode não ter uma legenda embutida.");
  } finally {
    activeProgressCb = null;
  }
}

window.embedSubtitles = embedSubtitles;
window.extractSubtitles = extractSubtitles;
