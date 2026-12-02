import type { ComponentType } from 'react';
import type { MDXComponents } from 'mdx/types';
import type { Transmission } from '../blog/data';
import Demonstration from './Demonstration';
import Launch from './Launch';
import NightTrain from './NightTrain';
import Performance from './Performance';
import Doorway from './Doorway';
import FieldGuide from './FieldGuide';
import Tether from './Tether';
import Rooms from './Rooms';

export interface StageProps {
  t: Transmission;
  /** the post's MDX body, already carrying the site's base components */
  Body: ComponentType<{ components?: MDXComponents }>;
}

/* Each transmission staged as its own piece. A transmission with no entry here
 * is not an error: it gets the shared frame (Plain in frame.tsx), the arrival,
 * the receiver rail and the end, around its words as written. Staging one is a
 * separate, deliberate piece of work; see the new-transmission skill. */
export const STAGES: Record<string, ComponentType<StageProps>> = {
  'brutalist-y2k': Demonstration,
  'wanting-things': Launch,
  'doesnt-have-to-be-from-anywhere': NightTrain,
  performative: Performance,
  'whats-a-god-to-a-non-believer': Doorway,
  'youll-pick-it-up': FieldGuide,
  'to-let-go': Tether,
  'family-resemblances': Rooms,
};
