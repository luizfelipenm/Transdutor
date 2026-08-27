/* utils.js — funções auxiliares compartilhadas pelos módulos */

function formatBytes(bytes){
  if (bytes === 0) return "0 B";
  var k = 1024, sizes = ["B","KB","MB","GB"];
  var i = Math.floor(Math.log(bytes)/Math.log(k));
  return parseFloat((bytes/Math.pow(k,i)).toFixed(1)) + " " + sizes[i];
}

function escapeHtml(str){
  return str.replace(/[&<>"']/g, function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
  });
}

function writeString(view, offset, string){
  for (var i=0;i<string.length;i++) view.setUint8(offset+i, string.charCodeAt(i));
}

function floatTo16BitPCMArray(floatArr){
  var out = new Int16Array(floatArr.length);
  for (var i=0;i<floatArr.length;i++){
    var s = Math.max(-1, Math.min(1, floatArr[i]));
    out[i] = s < 0 ? s*0x8000 : s*0x7FFF;
  }
  return out;
}
