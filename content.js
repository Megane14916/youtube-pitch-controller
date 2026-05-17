let currentSpeed = 1.0;
let isCapturing = false;

function applySpeed() {
  const video = document.querySelector('video');
  const targetSpeed = isCapturing ? currentSpeed : 1.0;
  if (video && Math.abs(video.playbackRate - targetSpeed) > 0.01) {
    video.playbackRate = targetSpeed;
  }
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'SET_SPEED') {
    currentSpeed = request.speed;
    applySpeed();
  }
});

chrome.storage.local.get(['speed', 'isCapturing'], (data) => {
  if (data.speed !== undefined) {
    currentSpeed = data.speed;
  }
  if (data.isCapturing !== undefined) {
    isCapturing = data.isCapturing;
  }
  applySpeed();
});

chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'local' && changes.isCapturing !== undefined) {
    isCapturing = changes.isCapturing.newValue;
    applySpeed();
  }
});

window.addEventListener('yt-navigate-finish', () => {
  setTimeout(() => {
    applySpeed();
  }, 500);
});

const observer = new MutationObserver(() => {
  applySpeed();
});
observer.observe(document.body, { childList: true, subtree: true });
