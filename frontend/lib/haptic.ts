// Item 10: Haptic feedback for mobile PWA
// Provides native-feel vibration on button taps

export function haptic(pattern: number | number[] = 10) {
  if (typeof window !== "undefined" && "vibrate" in navigator) {
    try { navigator.vibrate(pattern); } catch { /* not supported */ }
  }
}

export function hapticLight() { haptic(8); }
export function hapticMedium() { haptic(15); }
export function hapticSuccess() { haptic([10, 50, 10]); }
export function hapticError() { haptic([30, 20, 30]); }
