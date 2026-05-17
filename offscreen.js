let mediaStreamSource;
let pitchShift;
let currentStream;

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'OFFSCREEN_START_CAPTURE') {
    startCapture(request.streamId, request.key, request.cents);
  } else if (request.type === 'OFFSCREEN_STOP_CAPTURE') {
    stopCapture();
  } else if (request.type === 'OFFSCREEN_UPDATE_PITCH') {
    if (pitchShift) {
      pitchShift.pitch = request.key + (request.cents / 100);
    }
  }
});

async function startCapture(streamId, initialKey, initialCents) {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        mandatory: {
          chromeMediaSource: 'tab',
          chromeMediaSourceId: streamId
        }
      },
      video: false
    });

    currentStream = stream;

    // Tone.context が Suspended の場合のみ resume する
    try {
      if (Tone.context.state !== 'running') {
        await Tone.context.resume();
      }
    } catch (e) {
      console.warn("Tone.context.resume failed", e);
    }
    
    // レイテンシ（遅延）を最小限に抑えるために lookAhead を 0 に設定
    Tone.context.lookAhead = 0;
    
    await Tone.start();
    
    mediaStreamSource = Tone.context.createMediaStreamSource(stream);
    
    pitchShift = new Tone.PitchShift({
      pitch: initialKey + (initialCents / 100),
      windowSize: 0.04, // 0.1から0.04に減らしてラグを軽減
      delayTime: 0,
      feedback: 0
    }).toDestination();

    Tone.connect(mediaStreamSource, pitchShift);

    stream.getTracks()[0].onended = () => {
      stopCapture();
    };

  } catch (err) {
    console.error('Failed to capture audio:', err);
  }
}

function stopCapture() {
  if (currentStream) {
    currentStream.getTracks().forEach(track => track.stop());
    currentStream = null;
  }
  if (mediaStreamSource) {
    mediaStreamSource.disconnect();
    mediaStreamSource = null;
  }
  if (pitchShift) {
    pitchShift.dispose();
    pitchShift = null;
  }
}

// スクリプトの読み込みが完了したらBackgroundに通知を送る
chrome.runtime.sendMessage({ type: 'OFFSCREEN_READY' });
