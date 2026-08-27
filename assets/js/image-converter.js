/* image-converter.js — conversão de imagem via Canvas API */

function convertImage(file, targetFormat, quality){
  return new Promise(function(resolve, reject){
    var img = new Image();
    img.onload = function(){
      var canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      var ctx = canvas.getContext("2d");
      if (targetFormat === "image/jpeg"){
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0,0,canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(function(blob){
        if (blob) resolve(blob); else reject(new Error("Falha ao gerar a imagem convertida."));
        URL.revokeObjectURL(img.src);
      }, targetFormat, quality);
    };
    img.onerror = function(){ reject(new Error("Não foi possível ler este arquivo de imagem.")); };
    img.src = URL.createObjectURL(file);
  });
}
