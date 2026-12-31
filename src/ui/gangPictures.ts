import type { ImageSourcePropType } from 'react-native';

/** GÉNÉRÉ par `docs/gang/decouper.py` : ne pas modifier à la main. */

export interface GangPose {
  source: ImageSourcePropType;
  /** Largeur divisée par hauteur. */
  ratio: number;
  /** Hauteur, celle du plus grand adulte valant 1. */
  tall: number;
  /** Écart du corps, de côté, avec la pose debout (même unité). */
  shift?: number;
}

export interface GangPicture extends GangPose {
  /** En l’air (ou en pleine course, pour un animal). */
  jump?: GangPose;
  /** Genoux pliés, bras écartés : il vient de toucher le sol. */
  land?: GangPose;
  /** À mobilité réduite : en fauteuil roulant ; un bébé, dans sa poussette adaptée. */
  sit?: GangPose;
}

/** Des voyageurs illustrés, dans le style des pochettes : « Qui vient ? » et l’ouverture dessinée. */
export const GANG_PICTURES = {
  adultHat: { source: require('@/assets/images/gang/adultHat.webp'), ratio: 0.41, tall: 0.97, jump: { source: require('@/assets/images/gang/adultHatJump.webp'), ratio: 0.554, tall: 0.952, shift: -0.008 }, land: { source: require('@/assets/images/gang/adultHatLand.webp'), ratio: 0.523, tall: 0.948, shift: -0.002 }, sit: { source: require('@/assets/images/gang/adultHatSit.webp'), ratio: 0.497, tall: 0.795, shift: 0 } },
  adultGlasses: { source: require('@/assets/images/gang/adultGlasses.webp'), ratio: 0.398, tall: 1.0, jump: { source: require('@/assets/images/gang/adultGlassesJump.webp'), ratio: 0.516, tall: 0.972, shift: -0.001 }, land: { source: require('@/assets/images/gang/adultGlassesLand.webp'), ratio: 0.497, tall: 0.981, shift: -0.0 }, sit: { source: require('@/assets/images/gang/adultGlassesSit.webp'), ratio: 0.493, tall: 0.82, shift: 0 } },
  adultBun: { source: require('@/assets/images/gang/adultBun.webp'), ratio: 0.395, tall: 0.985, jump: { source: require('@/assets/images/gang/adultBunJump.webp'), ratio: 0.51, tall: 0.936, shift: 0.001 }, land: { source: require('@/assets/images/gang/adultBunLand.webp'), ratio: 0.5, tall: 0.963, shift: 0.0 }, sit: { source: require('@/assets/images/gang/adultBunSit.webp'), ratio: 0.47, tall: 0.808, shift: 0 } },
  adultCurly: { source: require('@/assets/images/gang/adultCurly.webp'), ratio: 0.404, tall: 0.996, jump: { source: require('@/assets/images/gang/adultCurlyJump.webp'), ratio: 0.531, tall: 0.96, shift: 0.001 }, land: { source: require('@/assets/images/gang/adultCurlyLand.webp'), ratio: 0.5, tall: 0.974, shift: -0.0 }, sit: { source: require('@/assets/images/gang/adultCurlySit.webp'), ratio: 0.496, tall: 0.817, shift: 0 } },
  adultSilver: { source: require('@/assets/images/gang/adultSilver.webp'), ratio: 0.418, tall: 0.934, jump: { source: require('@/assets/images/gang/adultSilverJump.webp'), ratio: 0.545, tall: 0.914, shift: -0.001 }, land: { source: require('@/assets/images/gang/adultSilverLand.webp'), ratio: 0.502, tall: 0.914, shift: -0.0 }, sit: { source: require('@/assets/images/gang/adultSilverSit.webp'), ratio: 0.496, tall: 0.766, shift: 0 } },
  adultBraids: { source: require('@/assets/images/gang/adultBraids.webp'), ratio: 0.392, tall: 0.957, jump: { source: require('@/assets/images/gang/adultBraidsJump.webp'), ratio: 0.523, tall: 0.921, shift: -0.01 }, land: { source: require('@/assets/images/gang/adultBraidsLand.webp'), ratio: 0.504, tall: 0.935, shift: 0.0 }, sit: { source: require('@/assets/images/gang/adultBraidsSit.webp'), ratio: 0.499, tall: 0.785, shift: 0 } },
  adultStripes: { source: require('@/assets/images/gang/adultStripes.webp'), ratio: 0.403, tall: 0.993, jump: { source: require('@/assets/images/gang/adultStripesJump.webp'), ratio: 0.53, tall: 0.972, shift: -0.004 }, land: { source: require('@/assets/images/gang/adultStripesLand.webp'), ratio: 0.502, tall: 0.972, shift: -0.001 }, sit: { source: require('@/assets/images/gang/adultStripesSit.webp'), ratio: 0.492, tall: 0.814, shift: 0 } },
  childPuffs: { source: require('@/assets/images/gang/childPuffs.webp'), ratio: 0.524, tall: 0.707, jump: { source: require('@/assets/images/gang/childPuffsJump.webp'), ratio: 0.664, tall: 0.698, shift: -0.001 }, land: { source: require('@/assets/images/gang/childPuffsLand.webp'), ratio: 0.648, tall: 0.691, shift: -0.0 }, sit: { source: require('@/assets/images/gang/childPuffsSit.webp'), ratio: 0.6, tall: 0.58, shift: 0 } },
  childTeddy: { source: require('@/assets/images/gang/childTeddy.webp'), ratio: 0.506, tall: 0.7, jump: { source: require('@/assets/images/gang/childTeddyJump.webp'), ratio: 0.625, tall: 0.684, shift: 0.055 }, land: { source: require('@/assets/images/gang/childTeddyLand.webp'), ratio: 0.621, tall: 0.684, shift: 0.008 }, sit: { source: require('@/assets/images/gang/childTeddySit.webp'), ratio: 0.601, tall: 0.574, shift: 0 } },
  childSun: { source: require('@/assets/images/gang/childSun.webp'), ratio: 0.474, tall: 0.695, jump: { source: require('@/assets/images/gang/childSunJump.webp'), ratio: 0.667, tall: 0.681, shift: 0.001 }, land: { source: require('@/assets/images/gang/childSunLand.webp'), ratio: 0.634, tall: 0.678, shift: -0.001 }, sit: { source: require('@/assets/images/gang/childSunSit.webp'), ratio: 0.61, tall: 0.57, shift: 0 } },
  childPinwheel: { source: require('@/assets/images/gang/childPinwheel.webp'), ratio: 0.668, tall: 0.677, jump: { source: require('@/assets/images/gang/childPinwheelJump.webp'), ratio: 0.712, tall: 0.67, shift: 0.01 }, land: { source: require('@/assets/images/gang/childPinwheelLand.webp'), ratio: 0.746, tall: 0.662, shift: 0.003 }, sit: { source: require('@/assets/images/gang/childPinwheelSit.webp'), ratio: 0.709, tall: 0.555, shift: 0 } },
  teenHoodie: { source: require('@/assets/images/gang/teenHoodie.webp'), ratio: 0.403, tall: 0.856, jump: { source: require('@/assets/images/gang/teenHoodieJump.webp'), ratio: 0.603, tall: 0.826, shift: -0.01 }, land: { source: require('@/assets/images/gang/teenHoodieLand.webp'), ratio: 0.595, tall: 0.841, shift: 0.002 }, sit: { source: require('@/assets/images/gang/teenHoodieSit.webp'), ratio: 0.498, tall: 0.702, shift: 0 } },
  teenSkate: { source: require('@/assets/images/gang/teenSkate.webp'), ratio: 0.513, tall: 0.883, jump: { source: require('@/assets/images/gang/teenSkateJump.webp'), ratio: 0.567, tall: 0.866, shift: -0.026 }, land: { source: require('@/assets/images/gang/teenSkateLand.webp'), ratio: 0.531, tall: 0.867, shift: -0.014 }, sit: { source: require('@/assets/images/gang/teenSkateSit.webp'), ratio: 0.525, tall: 0.724, shift: 0 } },
  teenVarsity: { source: require('@/assets/images/gang/teenVarsity.webp'), ratio: 0.407, tall: 0.901, jump: { source: require('@/assets/images/gang/teenVarsityJump.webp'), ratio: 0.552, tall: 0.892, shift: 0.001 }, land: { source: require('@/assets/images/gang/teenVarsityLand.webp'), ratio: 0.532, tall: 0.884, shift: 0.001 }, sit: { source: require('@/assets/images/gang/teenVarsitySit.webp'), ratio: 0.492, tall: 0.738, shift: 0 } },
  babySun: { source: require('@/assets/images/gang/babySun.webp'), ratio: 0.753, tall: 0.44, sit: { source: require('@/assets/images/gang/babySunSit.webp'), ratio: 0.676, tall: 0.66, shift: 0 } },
  babyLagoon: { source: require('@/assets/images/gang/babyLagoon.webp'), ratio: 0.768, tall: 0.44, sit: { source: require('@/assets/images/gang/babyLagoonSit.webp'), ratio: 0.676, tall: 0.66, shift: 0 } },
  dog: { source: require('@/assets/images/gang/dog.webp'), ratio: 0.709, tall: 0.5, jump: { source: require('@/assets/images/gang/dogJump.webp'), ratio: 1.057, tall: 0.44, shift: 0 } },
  cat: { source: require('@/assets/images/gang/cat.webp'), ratio: 0.644, tall: 0.42, jump: { source: require('@/assets/images/gang/catJump.webp'), ratio: 1.175, tall: 0.42, shift: 0 } },
  rabbit: { source: require('@/assets/images/gang/rabbit.webp'), ratio: 0.66, tall: 0.4, jump: { source: require('@/assets/images/gang/rabbitJump.webp'), ratio: 1.072, tall: 0.38, shift: 0 } },
  rodent: { source: require('@/assets/images/gang/rodent.webp'), ratio: 0.866, tall: 0.3, jump: { source: require('@/assets/images/gang/rodentJump.webp'), ratio: 0.892, tall: 0.33, shift: 0 } },
  bird: { source: require('@/assets/images/gang/bird.webp'), ratio: 1.062, tall: 0.28, jump: { source: require('@/assets/images/gang/birdJump.webp'), ratio: 0.99, tall: 0.36, shift: 0 } },
  turtle: { source: require('@/assets/images/gang/turtle.webp'), ratio: 1.34, tall: 0.26, jump: { source: require('@/assets/images/gang/turtleJump.webp'), ratio: 1.33, tall: 0.27, shift: 0 } },
} as const satisfies Record<string, GangPicture>;

export type GangPictureId = keyof typeof GANG_PICTURES;

export const PARACHUTE_PICTURE: GangPose = { source: require('@/assets/images/gang/parachute.webp'), ratio: 0.956, tall: 1 };
