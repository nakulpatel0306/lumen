// Gas exchange: altitude to barometric pressure, alveolar oxygen, and the
// oxygen-haemoglobin dissociation curve.

const WATER_VAPOUR_MMHG = 47
const FIO2 = 0.2093
const RESPIRATORY_QUOTIENT = 0.8

/**
 * Barometric pressure (mmHg) at altitude, from West's model atmosphere fitted to
 * measurements on Everest (J Appl Physiol 1996). The ICAO standard atmosphere
 * underestimates pressure at Himalayan latitudes by ~15 mmHg on the summit.
 */
export function barometricPressure(altitudeM: number): number {
  const km = altitudeM / 1000
  return Math.exp(6.63268 - 0.1112 * km - 0.00149 * km * km)
}

export function inspiredO2(altitudeM: number): number {
  return (barometricPressure(altitudeM) - WATER_VAPOUR_MMHG) * FIO2
}

/** Simplified alveolar gas equation. */
export function alveolarO2(altitudeM: number, paco2: number): number {
  return inspiredO2(altitudeM) - paco2 / RESPIRATORY_QUOTIENT
}

/** Henderson-Hasselbalch with dissolved CO2 at 0.03 mmol/L per mmHg. */
export function bloodPh(paco2: number, bicarbonate: number): number {
  return 6.1 + Math.log10(bicarbonate / (0.03 * paco2))
}

/**
 * Severinghaus (1979) saturation equation, with the standard corrections that
 * shift the curve for temperature, pH and CO2 (the Bohr effect).
 */
export function saturation(po2: number, ph = 7.4, paco2 = 40, tempC = 37): number {
  const shift = 0.024 * (37 - tempC) + 0.4 * (ph - 7.4) + 0.06 * Math.log10(40 / paco2)
  const p = Math.max(1, po2 * Math.pow(10, shift))
  return 100 / (1 + 23400 / (p * p * p + 150 * p))
}

/** Arterial O2 content, mL O2 per dL blood. */
export function oxygenContent(hb: number, spo2: number, pao2: number): number {
  return 1.34 * hb * (spo2 / 100) + 0.003 * pao2
}
