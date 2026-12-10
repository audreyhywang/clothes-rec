export interface AvatarMeasurements {
  heightCm: number;
  bustCm?: number | null;
  waistCm?: number | null;
  hipCm?: number | null;
  shoulderCm?: number | null;
  /** Crotch-to-floor leg length (inseam). */
  legLengthCm?: number | null;
}

/** Must match the values used to author public/models/avatar-base.glb in blender/build-avatar.py. */
export const BASE_MEASUREMENTS = {
  heightCm: 165,
  bustCm: 88,
  waistCm: 70,
  hipCm: 94,
  shoulderCm: 38,
} as const;

function circumferenceToRadius(cm: number) {
  return cm / (2 * Math.PI) / 100;
}

export interface BoneScale {
  x: number;
  y: number;
  z: number;
}

/**
 * Maps body measurements to per-bone local scale factors for the rigged
 * base mesh (public/models/avatar-base.glb), relative to the neutral
 * proportions it was authored with. X/Z widen or narrow a region; Y
 * lengthens or shortens it (glTF/Blender bones use local +Y as the
 * head-to-tail axis, so this holds regardless of a bone's world orientation).
 */
export function computeBoneScales(input: AvatarMeasurements): Record<string, BoneScale> {
  const heightCm = input.heightCm ?? BASE_MEASUREMENTS.heightCm;
  const bustCm = input.bustCm ?? BASE_MEASUREMENTS.bustCm;
  const waistCm = input.waistCm ?? BASE_MEASUREMENTS.waistCm;
  const hipCm = input.hipCm ?? BASE_MEASUREMENTS.hipCm;
  const shoulderCm = input.shoulderCm ?? BASE_MEASUREMENTS.shoulderCm;

  const heightRatio = heightCm / BASE_MEASUREMENTS.heightCm;
  const bustRatio = circumferenceToRadius(bustCm) / circumferenceToRadius(BASE_MEASUREMENTS.bustCm);
  const waistRatio = circumferenceToRadius(waistCm) / circumferenceToRadius(BASE_MEASUREMENTS.waistCm);
  const hipRatio = circumferenceToRadius(hipCm) / circumferenceToRadius(BASE_MEASUREMENTS.hipCm);
  const shoulderRatio = shoulderCm / BASE_MEASUREMENTS.shoulderCm;

  // Leg length overrides the height-driven default for the legs specifically.
  const defaultLegLengthCm = BASE_MEASUREMENTS.heightCm * 0.475;
  const legLengthRatio = input.legLengthCm
    ? input.legLengthCm / defaultLegLengthCm
    : heightRatio;

  const torsoLengthRatio = heightRatio / Math.sqrt(legLengthRatio || 1);

  const widthOnly = (ratio: number, lengthRatio = 1): BoneScale => ({
    x: ratio,
    y: lengthRatio,
    z: ratio,
  });

  return {
    Hips: widthOnly(hipRatio, torsoLengthRatio),
    Spine: widthOnly((hipRatio + waistRatio) / 2, torsoLengthRatio),
    Chest: widthOnly((waistRatio + bustRatio) / 2, torsoLengthRatio),
    UpperChest: widthOnly((bustRatio + shoulderRatio) / 2, torsoLengthRatio),
    Neck: widthOnly(1, heightRatio),
    Head: widthOnly(1, 1),
    Shoulder_L: widthOnly(1),
    Shoulder_R: widthOnly(1),
    UpperArm_L: widthOnly(bustRatio, heightRatio),
    UpperArm_R: widthOnly(bustRatio, heightRatio),
    ForeArm_L: widthOnly(bustRatio, heightRatio),
    ForeArm_R: widthOnly(bustRatio, heightRatio),
    UpperLeg_L: widthOnly(hipRatio, legLengthRatio),
    UpperLeg_R: widthOnly(hipRatio, legLengthRatio),
    LowerLeg_L: widthOnly(hipRatio, legLengthRatio),
    LowerLeg_R: widthOnly(hipRatio, legLengthRatio),
  };
}
