// Synthetic bedside-monitor traces. Each beat is built from Gaussian bumps for
// the P, Q, R, S and T waves, timed from the R wave so the trace stays
// readable at any heart rate.

const bump = (t: number, centre: number, width: number, height: number) =>
  height * Math.exp(-((t - centre) ** 2) / (2 * width * width))

/** QT shortens with faster rates; Bazett's relation with QTc = 0.40 s. */
function qt(rrInterval: number) {
  return 0.4 * Math.sqrt(rrInterval)
}

/** ECG lead II in millivolt-ish units. `t` is seconds since the last R wave. */
export function ecg(t: number, rrInterval: number) {
  const q = qt(rrInterval)
  let v = 0
  v += bump(t, -0.02, 0.008, -0.1)
  v += bump(t, 0, 0.011, 1.05)
  v += bump(t, 0.022, 0.01, -0.22)
  v += bump(t, q - 0.1, 0.045, 0.28)
  // The next beat's P wave arrives about 160 ms before its R.
  v += bump(t, rrInterval - 0.16, 0.025, 0.12)
  v += bump(t, rrInterval - 0.02, 0.008, -0.1)
  v += bump(t, rrInterval, 0.011, 1.05)
  return v
}

/** Fingertip pulse wave, arriving ~200 ms after the R wave, with a dicrotic notch. */
export function pleth(t: number, rrInterval: number) {
  const s = (t - 0.2 + rrInterval) % rrInterval
  const scale = Math.min(1, rrInterval / 0.8)
  return bump(s, 0.11 * scale, 0.055 * scale, 1) + bump(s, 0.3 * scale, 0.05 * scale, 0.32)
}

/** Fraction through ventricular contraction, 0 when relaxed, 1 at peak squeeze. */
export function ventricularSqueeze(t: number, rrInterval: number) {
  const end = qt(rrInterval)
  if (t < 0 || t > end) return 0
  return Math.sin((t / end) * Math.PI) ** 1.5
}

/** Atria contract just before the ventricles. */
export function atrialSqueeze(t: number, rrInterval: number) {
  const start = rrInterval - 0.14
  if (t < start) return 0
  return Math.sin(((t - start) / 0.14) * Math.PI)
}
