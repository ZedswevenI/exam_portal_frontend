type FullscreenDocument = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };

export function isExamFullscreen(): boolean {
  return Boolean(document.fullscreenElement || (document as FullscreenDocument).webkitFullscreenElement);
}

export async function engageScreenLock(): Promise<boolean> {
  try {
    const docEl = document.documentElement as any;
    if (!isExamFullscreen()) {
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen({ navigationUI: 'hide' });
      } else if (docEl.webkitRequestFullscreen) {
        await docEl.webkitRequestFullscreen();
      }
    }
    return isExamFullscreen();
  } catch {
    return isExamFullscreen();
  }
}

export async function releaseScreenLock(): Promise<void> {
  try {
    const nav = navigator as any;
    if (nav.keyboard && typeof nav.keyboard.unlock === 'function') {
      nav.keyboard.unlock();
    }
  } catch {
    // Ignore
  }
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    } else if ((document as FullscreenDocument).webkitFullscreenElement) {
      (document as FullscreenDocument).webkitExitFullscreen?.();
    }
  } catch {
    // Ignore
  }
}

