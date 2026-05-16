document.addEventListener('DOMContentLoaded', async () => {
  const toggleCaptureBtn = document.getElementById('toggleCaptureBtn');
  const statusText = document.getElementById('statusText');

  const keySlider = document.getElementById('keySlider');
  const keyValue = document.getElementById('keyValue');
  const resetKeyBtn = document.getElementById('resetKeyBtn');
  const minusKeyBtn = document.getElementById('minusKeyBtn');
  const plusKeyBtn = document.getElementById('plusKeyBtn');

  const centsSlider = document.getElementById('centsSlider');
  const centsValue = document.getElementById('centsValue');
  const resetCentsBtn = document.getElementById('resetCentsBtn');
  const minusCentsBtn = document.getElementById('minusCentsBtn');
  const plusCentsBtn = document.getElementById('plusCentsBtn');

  const speedSlider = document.getElementById('speedSlider');
  const speedValue = document.getElementById('speedValue');
  const resetSpeedBtn = document.getElementById('resetSpeedBtn');
  const minusSpeedBtn = document.getElementById('minusSpeedBtn');
  const plusSpeedBtn = document.getElementById('plusSpeedBtn');

  let currentKey = 0;
  let currentCents = 0;
  let currentSpeed = 1.0;

  const data = await chrome.storage.local.get(['key', 'cents', 'speed', 'isCapturing']);
  
  if (data.key !== undefined) currentKey = data.key;
  if (data.cents !== undefined) currentCents = data.cents;
  if (data.speed !== undefined) currentSpeed = data.speed;

  updateKeyUI();
  updateCentsUI();
  updateSpeedUI();

  let isCapturing = data.isCapturing || false;
  updateCaptureUI(isCapturing);

  toggleCaptureBtn.addEventListener('click', async () => {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tabs[0] || !tabs[0].url.includes('youtube.com')) {
      statusText.textContent = "YouTubeのページを開いてください。";
      return;
    }

    if (isCapturing) {
      chrome.runtime.sendMessage({ type: 'STOP_CAPTURE' }, () => {
        isCapturing = false;
        chrome.storage.local.set({ isCapturing: false });
        updateCaptureUI(isCapturing);
      });
    } else {
      statusText.textContent = "処理中...";
      chrome.runtime.sendMessage({ type: 'START_CAPTURE', tabId: tabs[0].id }, (response) => {
        if (response && response.success) {
          isCapturing = true;
          chrome.storage.local.set({ isCapturing: true });
          updateCaptureUI(isCapturing);
        } else {
          statusText.textContent = "エラー: " + (response ? response.error : '不明なエラー');
        }
      });
    }
  });

  // --- Key ---
  function updateKeyUI() {
    keySlider.value = currentKey;
    keyValue.textContent = currentKey > 0 ? `+${currentKey}` : currentKey;
  }
  function sendKeyAndCents() {
    chrome.runtime.sendMessage({ type: 'UPDATE_PITCH', key: currentKey, cents: currentCents });
  }

  keySlider.addEventListener('input', (e) => {
    currentKey = parseInt(e.target.value, 10);
    updateKeyUI();
    sendKeyAndCents();
  });
  minusKeyBtn.addEventListener('click', () => {
    if (currentKey > -12) { currentKey -= 1; updateKeyUI(); sendKeyAndCents(); }
  });
  plusKeyBtn.addEventListener('click', () => {
    if (currentKey < 12) { currentKey += 1; updateKeyUI(); sendKeyAndCents(); }
  });
  resetKeyBtn.addEventListener('click', () => {
    currentKey = 0; updateKeyUI(); sendKeyAndCents();
  });

  // --- Cents ---
  function updateCentsUI() {
    centsSlider.value = currentCents;
    centsValue.textContent = currentCents > 0 ? `+${currentCents}` : currentCents;
  }

  centsSlider.addEventListener('input', (e) => {
    currentCents = parseInt(e.target.value, 10);
    updateCentsUI();
    sendKeyAndCents();
  });
  minusCentsBtn.addEventListener('click', () => {
    if (currentCents > -100) { currentCents -= 1; updateCentsUI(); sendKeyAndCents(); }
  });
  plusCentsBtn.addEventListener('click', () => {
    if (currentCents < 100) { currentCents += 1; updateCentsUI(); sendKeyAndCents(); }
  });
  resetCentsBtn.addEventListener('click', () => {
    currentCents = 0; updateCentsUI(); sendKeyAndCents();
  });

  // --- Speed ---
  function updateSpeedUI() {
    speedSlider.value = currentSpeed;
    speedValue.textContent = Number(currentSpeed).toFixed(2);
  }
  function sendSpeed() {
    chrome.runtime.sendMessage({ type: 'UPDATE_SPEED', speed: currentSpeed });
  }

  speedSlider.addEventListener('input', (e) => {
    currentSpeed = parseFloat(e.target.value);
    updateSpeedUI();
    sendSpeed();
  });
  minusSpeedBtn.addEventListener('click', () => {
    if (currentSpeed > 0.25) { 
      // parseFloatとtoFixedを使って浮動小数点誤差を防ぐ
      currentSpeed = parseFloat((Math.max(0.25, currentSpeed - 0.05)).toFixed(2)); 
      updateSpeedUI(); sendSpeed(); 
    }
  });
  plusSpeedBtn.addEventListener('click', () => {
    if (currentSpeed < 3.0) { 
      currentSpeed = parseFloat((Math.min(3.0, currentSpeed + 0.05)).toFixed(2)); 
      updateSpeedUI(); sendSpeed(); 
    }
  });
  resetSpeedBtn.addEventListener('click', () => {
    currentSpeed = 1.0; updateSpeedUI(); sendSpeed();
  });

  function updateCaptureUI(capturing) {
    if (capturing) {
      toggleCaptureBtn.textContent = "無効化する";
      toggleCaptureBtn.classList.add('active');
      statusText.textContent = "ステータス: 動作中";
    } else {
      toggleCaptureBtn.textContent = "有効化する";
      toggleCaptureBtn.classList.remove('active');
      statusText.textContent = "ステータス: 停止中";
    }
  }
});
