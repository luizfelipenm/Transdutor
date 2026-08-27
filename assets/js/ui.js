/* ui.js — controlador genérico de módulo (dropzone, formatos, conversão)
   e o registro dos 3 módulos do site. Depende de utils.js, audio-engine.js
   e image-converter.js, carregados antes deste arquivo. */

function setupModule(cfg){
  var drop = document.getElementById(cfg.prefix + "-drop");
  var input = document.getElementById(cfg.prefix + "-input");
  var fileInfo = document.getElementById(cfg.prefix + "-fileinfo");
  var fileNameEl = fileInfo.querySelector(".file-name");
  var fileSizeEl = fileInfo.querySelector(".file-size");
  var clearBtn = fileInfo.querySelector(".file-clear");
  var formatButtons = document.querySelectorAll("#" + cfg.prefix + "-formats button");
  var convertBtn = document.getElementById(cfg.prefix + "-convert");
  var status = document.getElementById(cfg.prefix + "-status");
  var progressBar = document.getElementById(cfg.prefix + "-progressbar");
  var resultArea = document.getElementById(cfg.prefix + "-result");

  var currentFile = null;
  var selectedFormat = formatButtons.length ? formatButtons[0].dataset.format : null;

  formatButtons.forEach(function(btn){
    btn.addEventListener("click", function(){
      formatButtons.forEach(function(b){ b.classList.remove("active"); });
      btn.classList.add("active");
      selectedFormat = btn.dataset.format;
    });
  });

  function resetState(){
    currentFile = null;
    input.value = "";
    fileInfo.classList.remove("visible");
    convertBtn.disabled = true;
    resultArea.innerHTML = "";
    status.textContent = "";
    status.className = "status-line";
    progressBar.style.width = "0%";
  }

  function handleFile(file){
    currentFile = file;
    fileNameEl.textContent = file.name;
    fileSizeEl.textContent = formatBytes(file.size);
    fileInfo.classList.add("visible");
    convertBtn.disabled = false;
    resultArea.innerHTML = "";
    status.textContent = "";
    status.className = "status-line";
    progressBar.style.width = "0%";
  }

  clearBtn.addEventListener("click", function(e){
    e.stopPropagation();
    resetState();
  });

  drop.addEventListener("click", function(e){
    if (e.target === clearBtn) return;
    if (e.target.tagName !== "INPUT") input.click();
  });
  drop.addEventListener("keydown", function(e){
    if (e.key === "Enter" || e.key === " "){ e.preventDefault(); input.click(); }
  });
  drop.addEventListener("dragover", function(e){ e.preventDefault(); drop.classList.add("dragover"); });
  drop.addEventListener("dragleave", function(){ drop.classList.remove("dragover"); });
  drop.addEventListener("drop", function(e){
    e.preventDefault();
    drop.classList.remove("dragover");
    if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
  });
  input.addEventListener("change", function(e){
    if (e.target.files.length) handleFile(e.target.files[0]);
  });

  convertBtn.addEventListener("click", async function(){
    if (!currentFile) return;
    convertBtn.disabled = true;
    convertBtn.classList.add("working");
    status.className = "status-line";
    status.textContent = "Processando…";
    progressBar.style.width = "5%";
    resultArea.innerHTML = "";
    try {
      var blob = await cfg.convert(currentFile, selectedFormat, function(pct){
        progressBar.style.width = pct + "%";
      });
      var fmtDef = cfg.formats.find(function(f){ return f.value === selectedFormat; });
      var ext = fmtDef ? fmtDef.ext : "bin";
      var baseName = currentFile.name.replace(/\.[^.]+$/, "");
      var outName = baseName + "." + ext;
      var url = URL.createObjectURL(blob);
      resultArea.innerHTML =
        '<a class="download-btn" href="'+url+'" download="'+escapeHtml(outName)+'">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><polyline points="7 11 12 16 17 11"/><line x1="5" y1="20" x2="19" y2="20"/></svg>' +
        'Baixar '+escapeHtml(outName)+'</a>';
      status.className = "status-line is-success";
      status.textContent = "Conversão concluída (" + formatBytes(blob.size) + ").";
      progressBar.style.width = "100%";
    } catch (err){
      console.error(err);
      status.className = "status-line is-error";
      status.textContent = "Erro: " + err.message;
      progressBar.style.width = "0%";
    } finally {
      convertBtn.disabled = false;
      convertBtn.classList.remove("working");
    }
  });
}

document.addEventListener("DOMContentLoaded", function(){

  // Módulo 1: Imagem
  setupModule({
    prefix: "img",
    formats: [
      {value:"image/png", ext:"png"},
      {value:"image/jpeg", ext:"jpg"},
      {value:"image/webp", ext:"webp"}
    ],
    convert: async function(file, format, onProgress){
      onProgress(30);
      var blob = await convertImage(file, format, 0.92);
      onProgress(100);
      return blob;
    }
  });

  // Módulo 2: Áudio
  setupModule({
    prefix: "audio",
    formats: [
      {value:"wav", ext:"wav"},
      {value:"mp3", ext:"mp3"}
    ],
    convert: async function(file, format, onProgress){
      onProgress(10);
      var audioBuffer = await decodeAudioFile(file);
      onProgress(45);
      if (format === "wav"){
        var wavBlob = encodeWAV(audioBuffer);
        onProgress(95);
        return wavBlob;
      }
      return await encodeMP3Async(audioBuffer, onProgress);
    }
  });

  // Módulo 3: Vídeo -> Áudio
  setupModule({
    prefix: "video",
    formats: [
      {value:"wav", ext:"wav"},
      {value:"mp3", ext:"mp3"}
    ],
    convert: async function(file, format, onProgress){
      onProgress(10);
      var audioBuffer;
      try {
        audioBuffer = await decodeAudioFile(file);
      } catch (e){
        throw new Error("não foi possível extrair o áudio deste vídeo neste navegador. Tente o Chrome ou outro arquivo.");
      }
      onProgress(45);
      if (format === "wav"){
        var wavBlob = encodeWAV(audioBuffer);
        onProgress(95);
        return wavBlob;
      }
      return await encodeMP3Async(audioBuffer, onProgress);
    }
  });

});
