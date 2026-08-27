/* subtitle-module.js — controla o módulo "Legenda" (adicionar .srt a um vídeo
   ou extrair a legenda embutida de um vídeo). É um módulo à parte porque
   precisa de dois arquivos (vídeo + .srt) no modo "adicionar", o que foge do
   padrão de um único arquivo usado pelo setupModule() genérico em ui.js.
   Depende de utils.js e video-converter.js, carregados antes deste arquivo. */

document.addEventListener("DOMContentLoaded", function(){
  var modeButtons = document.querySelectorAll("#subs-mode button");
  var addBlock = document.getElementById("subs-add-block");
  var extractBlock = document.getElementById("subs-extract-block");
  var addFormatButtons = document.querySelectorAll("#subs-add-formats button");
  var extractFormatButtons = document.querySelectorAll("#subs-extract-formats button");
  var convertBtn = document.getElementById("subs-convert");
  var status = document.getElementById("subs-status");
  var progressBar = document.getElementById("subs-progressbar");
  var resultArea = document.getElementById("subs-result");

  if (!convertBtn) return; // módulo não presente nesta página

  var mode = "add";
  var addVideoFile = null, addSrtFile = null, extractVideoFile = null;
  var addFormat = addFormatButtons.length ? addFormatButtons[0].dataset.format : "mp4";
  var extractFormat = extractFormatButtons.length ? extractFormatButtons[0].dataset.format : "srt";
  var lastResultUrl = null;

  function clearResult(){
    if (lastResultUrl){ URL.revokeObjectURL(lastResultUrl); lastResultUrl = null; }
    resultArea.innerHTML = "";
    status.textContent = "";
    status.className = "status-line";
    progressBar.style.width = "0%";
  }

  function updateConvertEnabled(){
    convertBtn.disabled = mode === "add" ? !(addVideoFile && addSrtFile) : !extractVideoFile;
  }

  modeButtons.forEach(function(btn){
    btn.addEventListener("click", function(){
      modeButtons.forEach(function(b){ b.classList.remove("active"); });
      btn.classList.add("active");
      mode = btn.dataset.mode;
      addBlock.hidden = mode !== "add";
      extractBlock.hidden = mode !== "extract";
      clearResult();
      updateConvertEnabled();
    });
  });

  function wireFormatRow(buttons, setValue){
    buttons.forEach(function(btn){
      btn.addEventListener("click", function(){
        buttons.forEach(function(b){ b.classList.remove("active"); });
        btn.classList.add("active");
        setValue(btn.dataset.format);
      });
    });
  }
  wireFormatRow(addFormatButtons, function(v){ addFormat = v; });
  wireFormatRow(extractFormatButtons, function(v){ extractFormat = v; });

  function wireDropzone(prefix, onFile){
    var drop = document.getElementById(prefix + "-drop");
    var input = document.getElementById(prefix + "-input");
    var fileInfo = document.getElementById(prefix + "-fileinfo");
    var nameEl = fileInfo.querySelector(".file-name");
    var sizeEl = fileInfo.querySelector(".file-size");
    var clearBtn = fileInfo.querySelector(".file-clear");

    function setFile(file){
      onFile(file);
      nameEl.textContent = file.name;
      sizeEl.textContent = formatBytes(file.size);
      fileInfo.classList.add("visible");
      clearResult();
      updateConvertEnabled();
    }

    clearBtn.addEventListener("click", function(e){
      e.stopPropagation();
      onFile(null);
      input.value = "";
      fileInfo.classList.remove("visible");
      clearResult();
      updateConvertEnabled();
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
      if (e.dataTransfer.files.length) setFile(e.dataTransfer.files[0]);
    });
    input.addEventListener("change", function(e){
      if (e.target.files.length) setFile(e.target.files[0]);
    });
  }

  wireDropzone("subs-add-video", function(file){ addVideoFile = file; });
  wireDropzone("subs-add-srt", function(file){ addSrtFile = file; });
  wireDropzone("subs-extract", function(file){ extractVideoFile = file; });

  convertBtn.addEventListener("click", async function(){
    convertBtn.disabled = true;
    convertBtn.classList.add("working");
    status.className = "status-line";
    status.textContent = "Processando…";
    progressBar.style.width = "5%";
    clearResult();
    try {
      var blob, outName;
      if (mode === "add"){
        if (typeof window.embedSubtitles !== "function"){
          throw new Error("o motor de vídeo ainda está carregando. Aguarde um instante e tente de novo.");
        }
        blob = await window.embedSubtitles(addVideoFile, addSrtFile, addFormat, function(pct, msg){
          progressBar.style.width = pct + "%";
          if (msg) status.textContent = msg;
        });
        outName = addVideoFile.name.replace(/\.[^.]+$/, "") + "-legendado." + addFormat;
      } else {
        if (typeof window.extractSubtitles !== "function"){
          throw new Error("o motor de vídeo ainda está carregando. Aguarde um instante e tente de novo.");
        }
        blob = await window.extractSubtitles(extractVideoFile, extractFormat, function(pct, msg){
          progressBar.style.width = pct + "%";
          if (msg) status.textContent = msg;
        });
        outName = extractVideoFile.name.replace(/\.[^.]+$/, "") + "." + extractFormat;
      }

      var url = URL.createObjectURL(blob);
      lastResultUrl = url;

      var previewHtml = "";
      if (blob.type.indexOf("video/") === 0){
        previewHtml = '<video class="preview-media preview-video" controls preload="metadata" playsinline src="'+url+'"></video>';
      } else {
        var text = await blob.text();
        var snippet = text.length > 800 ? text.slice(0, 800) + "…" : text;
        previewHtml = '<pre class="preview-media preview-text">'+escapeHtml(snippet)+'</pre>';
      }

      resultArea.innerHTML =
        previewHtml +
        '<a class="download-btn" href="'+url+'" download="'+escapeHtml(outName)+'">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><polyline points="7 11 12 16 17 11"/><line x1="5" y1="20" x2="19" y2="20"/></svg>' +
        'Baixar '+escapeHtml(outName)+'</a>';
      status.className = "status-line is-success";
      status.textContent = "Concluído (" + formatBytes(blob.size) + ").";
      progressBar.style.width = "100%";
    } catch (err){
      console.error(err);
      status.className = "status-line is-error";
      status.textContent = "Erro: " + err.message;
      progressBar.style.width = "0%";
    } finally {
      convertBtn.disabled = false;
      convertBtn.classList.remove("working");
      updateConvertEnabled();
    }
  });
});
