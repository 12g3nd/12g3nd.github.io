/* My own footage and photographs, re-encoded for the web: the clips are short
 * ambient loops with no speech worth hearing, and the photos are one per home.
 * None of it is generated. */
import londonClip from './media/london.mp4';
import londonPoster from './media/london-poster.jpg';
import torontoClip from './media/toronto.mp4';
import torontoPoster from './media/toronto-poster.jpg';
import columbus from './media/lived-columbus.jpg';
import kitchener from './media/lived-kitchener.jpg';
import oakville from './media/lived-oakville.jpg';
import ajax from './media/lived-ajax.jpg';

export type Footage = { src: string; poster: string; label: string };

/** Clips by place id: TSJ stations, and Toronto as the terminus. */
export const CLIPS: Record<string, Footage> = {
  'london-uk': { src: londonClip, poster: londonPoster, label: 'Harrods at night, from a cab, Oct 2026' },
  toronto: { src: torontoClip, poster: torontoPoster, label: 'The skyline from a window, Oct 2026' },
};

/** One photograph per home on the Lived ride, by home id. */
export const LIVED_PHOTOS: Record<string, { src: string; alt: string }> = {
  columbus: { src: columbus, alt: 'On a bike in a red jacket and helmet, at a park in Columbus' },
  kitchener: { src: kitchener, alt: 'A plane on the runway at the Waterloo airfield, Jun 2014' },
  oakville: { src: oakville, alt: 'A ball diamond under a pink dusk, Oakville' },
  ajax: { src: ajax, alt: 'A cat at the window, watching early snow on the street in Ajax' },
  toronto: { src: torontoPoster, alt: 'The CN Tower from a window, Oct 2026' },
};
