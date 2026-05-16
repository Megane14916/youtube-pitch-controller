let currentSpeed = 1.0;

function applySpeed() {
  const video = document.querySelector('video');
  if (video && Math.abs(video.playbackRate - currentSpeed) > 0.01) {
    video.playbackRate = currentSpeed;
  }
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'SET_SPEED') {
    currentSpeed = request.speed;
    applySpeed();
  }
});

chrome.storage.local.get(['speed'], (data) => {
  if (data.speed !== undefined) {
    currentSpeed = data.speed;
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
