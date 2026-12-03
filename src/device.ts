/** iPad / iPhone (iPadOS 13+ reports itself as a Mac, so also check for touch support). */
export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua)) return true;
  return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
}

/** iPad browsers other than Chrome cannot hand a program over to the micro:bit app (Chrome on iOS says "CriOS"). */
export function iosWithoutChrome(): boolean {
  return isIOSDevice() && !/CriOS/.test(navigator.userAgent);
}
