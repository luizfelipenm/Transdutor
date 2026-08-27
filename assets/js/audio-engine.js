/* audio-engine.js — decodificação e codificação de áudio (WAV / MP3)
   Depende de utils.js e da lib lamejs (carregada via CDN no index.html) */

async function decodeAudioFile(file){
  var arrayBuffer = await file.arrayBuffer();
  var Ctx = window.AudioContext || window.webkitAudioContext;
  var ctx = new Ctx();
  try {
    var audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    return audioBuffer;
  } finally {
    ctx.close();
  }
}

function encodeWAV(audioBuffer){
  var numChannels = audioBuffer.numberOfChannels;
  var sampleRate = audioBuffer.sampleRate;
  var samples;
  if (numChannels >= 2){
    var l = floatTo16BitPCMArray(audioBuffer.getChannelData(0));
    var r = floatTo16BitPCMArray(audioBuffer.getChannelData(1));
    samples = new Int16Array(l.length + r.length);
    for (var i=0, j=0; i<l.length; i++, j+=2){
      samples[j] = l[i];
      samples[j+1] = r[i];
    }
    numChannels = 2;
  } else {
    samples = floatTo16BitPCMArray(audioBuffer.getChannelData(0));
  }
  var dataLength = samples.length * 2;
  var buffer = new ArrayBuffer(44 + dataLength);
  var view = new DataView(buffer);
  writeString(view,0,"RIFF");
  view.setUint32(4, 36+dataLength, true);
  writeString(view,8,"WAVE");
  writeString(view,12,"fmt ");
  view.setUint32(16,16,true);
  view.setUint16(20,1,true);
  view.setUint16(22,numChannels,true);
  view.setUint32(24,sampleRate,true);
  view.setUint32(28, sampleRate*numChannels*2, true);
  view.setUint16(32, numChannels*2, true);
  view.setUint16(34,16,true);
  writeString(view,36,"data");
  view.setUint32(40,dataLength,true);
  var offset = 44;
  for (var k=0;k<samples.length;k++, offset+=2){
    view.setInt16(offset, samples[k], true);
  }
  return new Blob([view], {type:"audio/wav"});
}

async function encodeMP3Async(audioBuffer, onProgress){
  var channels = Math.min(audioBuffer.numberOfChannels, 2);
  var sampleRate = audioBuffer.sampleRate;
  var mp3encoder = new lamejs.Mp3Encoder(channels, sampleRate, 128);
  var sampleBlockSize = 1152;
  var left16 = floatTo16BitPCMArray(audioBuffer.getChannelData(0));
  var right16 = channels > 1 ? floatTo16BitPCMArray(audioBuffer.getChannelData(1)) : null;
  var mp3Data = [];
  var total = left16.length;
  for (var i=0;i<total;i+=sampleBlockSize){
    var leftChunk = left16.subarray(i, i+sampleBlockSize);
    var mp3buf;
    if (right16){
      var rightChunk = right16.subarray(i, i+sampleBlockSize);
      mp3buf = mp3encoder.encodeBuffer(leftChunk, rightChunk);
    } else {
      mp3buf = mp3encoder.encodeBuffer(leftChunk);
    }
    if (mp3buf.length > 0) mp3Data.push(new Uint8Array(mp3buf));
    if (i % (sampleBlockSize*150) === 0){
      if (onProgress) onProgress(50 + Math.floor((i/total)*45));
      await new Promise(function(r){ setTimeout(r,0); });
    }
  }
  var end = mp3encoder.flush();
  if (end.length > 0) mp3Data.push(new Uint8Array(end));
  if (onProgress) onProgress(98);
  return new Blob(mp3Data, {type:"audio/mpeg"});
}
