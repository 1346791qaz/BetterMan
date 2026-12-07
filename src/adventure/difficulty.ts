/** Per-sub-area difficulty, calibrated by simulation (see balance.calibrate.test.ts). Multiplies enemy HP (and ATK by its square root). */
export const SUB_DIFF: Record<string, number> = {
  'briarhollow:0': 1.57,
  'briarhollow:1': 2.08,
  'briarhollow:2': 3.01,
  'briarhollow:3': 2.44,
  'briarhollow:4': 1.66,
  'saltglass:0': 2.82,
  'saltglass:1': 2.47,
  'saltglass:2': 2.55,
  'saltglass:3': 2.17,
  'saltglass:4': 1.77,
  'ashen:0': 2.44,
  'ashen:1': 3.06,
  'ashen:2': 1.58,
  'ashen:3': 3.39,
  'ashen:4': 1.75,
  'gloamwood:0': 2.3,
  'gloamwood:1': 2.58,
  'gloamwood:2': 2.87,
  'gloamwood:3': 3.54,
  'gloamwood:4': 1.68,
  'spire:0': 2.74,
  'spire:1': 3.37,
  'spire:2': 2.41,
  'spire:3': 2.57,
  'spire:4': 1.7,
};

/** Enemy strength by party size (1-4), calibrated so smaller parties clear about as often as a full one. */
export const SIZE_DIFF: Record<number, number> = { 1: 0.06, 2: 0.33, 3: 0.68, 4: 1 };
