export { SandstormBlur } from './SandstormBlur';
export { AncientCurse, useAncientCurse } from './AncientCurse';
export { MirageEffect } from './MirageEffect';
export { MirageEffectWrapper } from './MirageEffectWrapper';
export { WeightOfGold, HeavySubmitButton } from './WeightOfGold';
export { GravityShift } from './GravityShift';
export { EclipseRiddle, EclipseRiddleCSS } from './EclipseRiddle';
export { VoidDarkness } from './VoidDarkness';
export { ChaosStorm } from './ChaosStorm';

export type TwistType = 'sandstorm' | 'curse' | 'mirage' | 'weight' | 'eclipse' | 'chaos' | 'none';

export interface QuizTwist {
  type: TwistType;
  name: string;
  description: string;
  difficulty: number;
}

export const QUIZ_TWISTS: Record<TwistType, QuizTwist> = {
  none: {
    type: 'none',
    name: 'Normal',
    description: 'A standard quiz with no special effects',
    difficulty: 1
  },
  sandstorm: {
    type: 'sandstorm',
    name: 'Sandstorm Blurring',
    description: 'The desert wind is blowing. Wipe the screen to see clearly.',
    difficulty: 2
  },
  curse: {
    type: 'curse',
    name: 'Ancient Curse',
    description: 'A timer is ticking. If you take too long, answers start swapping!',
    difficulty: 3
  },
  mirage: {
    type: 'mirage',
    name: 'Mirage Effect',
    description: 'The heat causes hallucinations. Some answers are mirages that fade away.',
    difficulty: 3
  },
  weight: {
    type: 'weight',
    name: 'Weight of Gold',
    description: 'You found treasure! Buttons are heavy and flee from your cursor.',
    difficulty: 4
  },
  eclipse: {
    type: 'eclipse',
    name: 'Eclipse Riddles',
    description: 'The sun has gone dark. Use your flashlight to find the question.',
    difficulty: 5
  },
  chaos: {
    type: 'chaos',
    name: 'Chaos Storm',
    description: 'BOSS BATTLE! Screen shakes, glitches, time pressure, and pure chaos!',
    difficulty: 10
  }
};
