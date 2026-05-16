let offscreenCreating;
let offscreenReadyDeferred = null;

async function setupOffscreenDocument(path) {
  if (await chrome.offscreen.hasDocument()) return;

  if (offscreenCreating) {
    await offscreenCreating;
  } else {
    offscreenReadyDeferred = {};
    offscreenReadyDeferred.promise = new Promise(resolve => {
      offscreenReadyDeferred.resolve = resolve;
    });

    offscreenCreating = chrome.offscreen.createDocument({
      url: path,
      reasons: ['USER_MEDIA', 'AUDIO_PLAYBACK'],
      justification: 'Recording audio for pitch shifting'
    });
    await offscreenCreating;
    offscreenCreating = null;

    // offscreen.js のリスナー準備が整うまで待つ
    await offscreenReadyDeferred.promise;
  }
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'OFFSCREEN_READY') {
    if (offscreenReadyDeferred) {
      offscreenReadyDeferred.resolve();
    }
    return;
  }

  if (request.type === 'START_CAPTURE') {
    handleStartCapture(request.tabId)
      .then(() => sendResponse({ success: true }))
      .catch((error) => sendResponse({ success: false, error: error.message }));
    return true; 
  }

  if (request.type === 'STOP_CAPTURE') {
    chrome.runtime.sendMessage({ type: 'OFFSCREEN_STOP_CAPTURE' });
    sendResponse({ success: true });
    return;
  }
  
  if (request.type === 'UPDATE_PITCH') {
    chrome.runtime.sendMessage({ type: 'OFFSCREEN_UPDATE_PITCH', key: request.key, cents: request.cents });
    chrome.storage.local.set({ key: request.key, cents: request.cents });
  }

  if (request.type === 'UPDATE_SPEED') {
    chrome.tabs.query({ url: "*://*.youtube.com/*" }, (tabs) => {
      tabs.forEach(tab => {
        chrome.tabs.sendMessage(tab.id, { type: 'SET_SPEED', speed: request.speed }).catch(() => {});
      });
    });
    chrome.storage.local.set({ speed: request.speed });
  }
});

async function handleStartCapture(tabId) {
  // 1. 先にOffscreenドキュメントを準備し、準備完了通知を待つ
  await setupOffscreenDocument('offscreen.html');

  // 2. 現在の設定値を取得
  const data = await chrome.storage.local.get(['key', 'cents']);
  const initialKey = data.key !== undefined ? data.key : 0;
  const initialCents = data.cents !== undefined ? data.cents : 0;

  // 3. ストリームIDを取得（有効期限が短いため、すぐに使用する必要がある）
  const streamId = await new Promise((resolve, reject) => {
    chrome.tabCapture.getMediaStreamId({ targetTabId: tabId }, (id) => {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
      } else {
        resolve(id);
      }
    });
  });

  // 4. 即座にメッセージ送信
  chrome.runtime.sendMessage({
    type: 'OFFSCREEN_START_CAPTURE',
    streamId: streamId,
    key: initialKey,
    cents: initialCents
  });
}
