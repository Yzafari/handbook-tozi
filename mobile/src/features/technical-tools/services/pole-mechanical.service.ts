/**
 * Mechanical check of distribution poles (rows 46–52 of the standard sheet):
 * conductor tension, sag, span limit, pole load, wind, cross loading and
 * conductor stress.
 *
 * Ported 1:1 from the supplied simulator. The conductor/pole tables are sample
 * values and must be matched against the manufacturer catalogue and the
 * utility standard before design use; results are preliminary.
 */

export type NetworkLevel = 'LV' | 'MV';
export type PoleType = 'susp' | 'angle' | 'dead';
export type ConductorKey = 'lv1' | 'lv2' | 'mv1' | 'mv2' | 'mv3';
export type PoleKey = 'p1' | 'p2' | 'p3' | 'p4' | 'p5';

export type ConductorSpec = {
  key: ConductorKey;
  name: string;
  network: NetworkLevel;
  /** Cross section, mm². */
  area: number;
  /** Diameter, mm. */
  diameter: number;
  /** Weight per metre, daN/m. */
  weight: number;
  /** Ultimate tensile strength, daN. */
  uts: number;
  /** Elastic modulus, daN/mm². */
  elasticModulus: number;
  /** Linear expansion coefficient, 1/°C. */
  expansion: number;
  /** Conductors per phase string. */
  circuits: number;
};

export type PoleSpec = {
  key: PoleKey;
  name: string;
  /** Pole length, m. */
  length: number;
  /** Nominal tip strength, daN. */
  strength: number;
};

export const CONDUCTORS: Record<ConductorKey, ConductorSpec> = {
  lv1: {
    key: 'lv1',
    name: 'کابل خودنگهدار 3×70+54.6',
    network: 'LV',
    area: 54.6,
    diameter: 32,
    weight: 1,
    uts: 1560,
    elasticModulus: 6000,
    expansion: 23e-6,
    circuits: 1,
  },
  lv2: {
    key: 'lv2',
    name: 'کابل خودنگهدار 3×95+54.6',
    network: 'LV',
    area: 54.6,
    diameter: 38,
    weight: 1.35,
    uts: 1560,
    elasticModulus: 6000,
    expansion: 23e-6,
    circuits: 1,
  },
  mv1: {
    key: 'mv1',
    name: 'ACSR خرگوش (Rabbit) ۳ فاز',
    network: 'MV',
    area: 61.7,
    diameter: 10.05,
    weight: 0.214,
    uts: 1840,
    elasticModulus: 7700,
    expansion: 19.1e-6,
    circuits: 3,
  },
  mv2: {
    key: 'mv2',
    name: 'ACSR سگ (Dog) ۳ فاز',
    network: 'MV',
    area: 118.5,
    diameter: 14.15,
    weight: 0.394,
    uts: 3300,
    elasticModulus: 7700,
    expansion: 19.2e-6,
    circuits: 3,
  },
  mv3: {
    key: 'mv3',
    name: 'ACSR 150/25 ۳ فاز',
    network: 'MV',
    area: 173.1,
    diameter: 17.1,
    weight: 0.6,
    uts: 5200,
    elasticModulus: 7700,
    expansion: 19e-6,
    circuits: 3,
  },
};

export const CONDUCTOR_KEYS: ConductorKey[] = ['lv1', 'lv2', 'mv1', 'mv2', 'mv3'];

export const POLES: Record<PoleKey, PoleSpec> = {
  p1: { key: 'p1', name: '۹ متر / ۳۰۰ daN', length: 9, strength: 300 },
  p2: { key: 'p2', name: '۹ متر / ۴۰۰ daN', length: 9, strength: 400 },
  p3: { key: 'p3', name: '۱۲ متر / ۴۰۰ daN', length: 12, strength: 400 },
  p4: { key: 'p4', name: '۱۲ متر / ۶۰۰ daN', length: 12, strength: 600 },
  p5: { key: 'p5', name: '۱۲ متر / ۸۰۰ daN', length: 12, strength: 800 },
};

export const POLE_KEYS: PoleKey[] = ['p1', 'p2', 'p3', 'p4', 'p5'];

export const NETWORK_DEFAULTS: Record<
  NetworkLevel,
  { conductorKey: ConductorKey; poleKey: PoleKey; span: number }
> = {
  LV: { conductorKey: 'lv1', poleKey: 'p1', span: 40 },
  MV: { conductorKey: 'mv2', poleKey: 'p3', span: 80 },
};

/** Minimum conductor height above ground, m. */
export const MIN_CLEARANCE: Record<NetworkLevel, number> = { LV: 5.5, MV: 6 };

export const POLE_TYPE_LABELS: Record<PoleType, string> = {
  susp: 'عبوری',
  angle: 'زاویه',
  dead: 'انتهایی / مهاری‌نشده',
};

/** 0 ideal, 1 threshold, 2 over capacity, 3 broken. */
export type UtilizationLevel = 0 | 1 | 2 | 3;

export const UTILIZATION_LABELS: Record<UtilizationLevel, string> = {
  0: 'ایده‌آل',
  1: 'آستانه',
  2: 'خطر',
  3: 'شکسته',
};

export function classifyUtilization(ratio: number): UtilizationLevel {
  if (ratio >= 2) return 3;
  if (ratio > 1) return 2;
  if (ratio >= 0.7) return 1;
  return 0;
}

export function classifyWind(windSpeed: number): UtilizationLevel {
  if (windSpeed >= 35) return 2;
  if (windSpeed >= 25) return 1;
  return 0;
}

export function classifyClearance(clearance: number, minimum: number): UtilizationLevel {
  if (clearance < minimum) return 2;
  if (clearance < minimum + 0.5) return 1;
  return 0;
}

export function classifySpan(span: number, maxSpan: number): UtilizationLevel {
  if (span > maxSpan) return 2;
  if (span > 0.9 * maxSpan) return 1;
  return 0;
}

export type PoleMechanicalInput = {
  network: NetworkLevel;
  conductorKey: ConductorKey;
  poleKey: PoleKey;
  poleType: PoleType;
  /** Span length, m. */
  span: number;
  /** Wind speed, m/s. */
  windSpeed: number;
  /** Air temperature, °C. */
  temperature: number;
  /** Line deviation angle, degrees (used by angle poles). */
  lineAngle: number;
};

export type PoleMechanicalResult = {
  conductor: ConductorSpec;
  pole: PoleSpec;
  /** Horizontal conductor tension, daN. */
  tension: number;
  /** Conductor stress, daN/mm². */
  stress: number;
  /** Allowable stress (50% UTS), daN/mm². */
  allowableStress: number;
  stressRatio: number;
  /** Sag at the entered temperature/wind, m. */
  sag: number;
  /** Worst-case sag (50 °C, no wind), m. */
  maxSag: number;
  /** Wind pressure, daN/m². */
  windPressure: number;
  /** Wind force per metre of conductor, daN/m. */
  windPerMetre: number;
  /** Wind load per conductor, daN. */
  windLoad: number;
  /** Deviation (angle) load, daN. */
  angleLoad: number;
  /** Transverse load, daN. */
  transverseLoad: number;
  /** Longitudinal load, daN. */
  longitudinalLoad: number;
  /** Wind load on the pole body, daN. */
  poleWindLoad: number;
  /** Transverse moment, daN·m. */
  transverseMoment: number;
  /** Longitudinal moment, daN·m. */
  longitudinalMoment: number;
  /** Resultant moment, daN·m. */
  moment: number;
  /** Equivalent tip load, daN. */
  equivalentTipLoad: number;
  /** Tip load utilization (1 = nominal strength). */
  utilization: number;
  /** Free height of the pole, m. */
  freeHeight: number;
  /** Load application height, m. */
  loadHeight: number;
  /** Conductor height above ground, m. */
  clearance: number;
  /** Minimum allowed clearance, m. */
  minClearance: number;
  /** Vertical conductor load, daN. */
  verticalLoad: number;
  /** Base tension (EDS, 20% at 15 °C), daN. */
  baseTension: number;
  /** Wind-exposed length used for the transverse load, m. */
  exposedLength: number;
};

/**
 * States the conductor at a given temperature and wind speed, then derives all
 * row 46–52 quantities from the resulting tension.
 */
export function calculatePoleMechanics(input: PoleMechanicalInput): PoleMechanicalResult {
  const conductor = CONDUCTORS[input.conductorKey];
  const pole = POLES[input.poleKey];

  if (!conductor) throw new Error('هادی انتخاب‌شده شناخته نشد.');
  if (!pole) throw new Error('پایه انتخاب‌شده شناخته نشد.');
  if (!(input.span > 0)) throw new Error('طول اسپن باید بزرگ‌تر از صفر باشد.');
  if (!(input.windSpeed >= 0)) throw new Error('سرعت باد نمی‌تواند منفی باشد.');

  const span = input.span;
  const weight = conductor.weight * 0.981;
  const area = conductor.area;
  const elasticModulus = conductor.elasticModulus;

  const baseStress = (0.2 * conductor.uts) / area;
  const unitWeight = weight / area;
  const stateConstant =
    (unitWeight * unitWeight * span * span * elasticModulus) / (24 * baseStress * baseStress);

  const stateAt = (temperature: number, windSpeed: number) => {
    const windPressure = 0.0625 * windSpeed * windSpeed;
    const windPerMetre = (windPressure * conductor.diameter) / 1000;
    const combined = Math.hypot(weight, windPerMetre) / area;
    const equation = (stress: number) =>
      stress *
        stress *
        (stress +
          conductor.expansion * elasticModulus * (temperature - 15) +
          stateConstant -
          baseStress) -
      (combined * combined * span * span * elasticModulus) / 24;

    let low = 0.001;
    let high = 100;

    for (let i = 0; i < 60; i += 1) {
      const mid = (low + high) / 2;
      if (equation(mid) > 0) high = mid;
      else low = mid;
    }

    return { stress: (low + high) / 2, windPressure, windPerMetre };
  };

  const state = stateAt(input.temperature, input.windSpeed);
  const hotState = stateAt(50, 0);

  const tension = state.stress * area;
  const sag = (weight * span * span) / (8 * tension);
  const maxSag = (weight * span * span) / (8 * hotState.stress * area);

  // Embedded depth is 10% of the pole length plus 0.6 m; the load arm is
  // measured from 0.4 m above the ground line.
  const freeHeight = pole.length - (0.1 * pole.length + 0.6);
  const loadHeight = freeHeight - 0.4;
  const topDiameter = 0.17;
  const baseDiameter = topDiameter + 0.015 * pole.length;

  const exposedLength = input.poleType === 'dead' ? span / 2 : span;
  const windLoad = state.windPerMetre * exposedLength;
  const angleRadians = input.poleType === 'angle' ? (input.lineAngle * Math.PI) / 180 : 0;
  const angleLoad = 2 * tension * Math.sin(angleRadians / 2);
  const transverseLoad = conductor.circuits * (windLoad + angleLoad);
  const longitudinalLoad = input.poleType === 'dead' ? conductor.circuits * tension : 0;

  const poleWindLoad =
    state.windPressure * 0.8 * ((topDiameter + baseDiameter) / 2) * freeHeight;
  const windArm = (freeHeight * (baseDiameter + 2 * topDiameter)) / (3 * (baseDiameter + topDiameter));
  const windMoment = poleWindLoad * windArm;

  const transverseMoment = transverseLoad * loadHeight + windMoment;
  const longitudinalMoment = longitudinalLoad * loadHeight;
  const moment = Math.hypot(transverseMoment, longitudinalMoment);
  const equivalentTipLoad = moment / (freeHeight - 0.25);
  const utilization = equivalentTipLoad / pole.strength;

  const allowableStress = (0.5 * conductor.uts) / area;
  const stressRatio = state.stress / allowableStress;
  const minClearance = MIN_CLEARANCE[input.network];
  const clearance = loadHeight - maxSag;

  return {
    conductor,
    pole,
    tension,
    stress: state.stress,
    allowableStress,
    stressRatio,
    sag,
    maxSag,
    windPressure: state.windPressure,
    windPerMetre: state.windPerMetre,
    windLoad,
    angleLoad,
    transverseLoad,
    longitudinalLoad,
    poleWindLoad,
    transverseMoment,
    longitudinalMoment,
    moment,
    equivalentTipLoad,
    utilization,
    freeHeight,
    loadHeight,
    clearance,
    minClearance,
    verticalLoad: conductor.circuits * weight * span,
    baseTension: baseStress * area,
    exposedLength,
  };
}

/**
 * Largest span that keeps the pole, conductor stress and clearance within
 * limits, scanning 10…300 m in 1 m steps. Returns 300 when nothing fails.
 */
export function findMaxSpan(input: PoleMechanicalInput): number {
  for (let span = 10; span <= 300; span += 1) {
    const result = calculatePoleMechanics({ ...input, span });

    if (
      result.utilization > 1 ||
      result.stressRatio > 1 ||
      result.clearance < result.minClearance
    ) {
      return span - 1;
    }
  }

  return 300;
}