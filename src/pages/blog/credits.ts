/* What each poster is made from. Every poster on /blog is built from archive
 * images that are public domain or CC0; this is where they are credited, at the
 * foot of each transmission (BlogPostPage). The full record, with the file each
 * was downloaded as, is scripts/fixtures/transmissions/sources.jsonl.
 *
 * Keyed by post slug. A poster with no entry simply shows no credit, so a new
 * poster's sources go here in the same change as its master. */

export interface Credit {
  /** what it is, and who made it */
  work: string;
  licence: 'Public domain' | 'CC0';
  /** the Wikimedia Commons page it came from */
  url: string;
}

const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}`;

export const posterCredits: Record<string, Credit[]> = {
  'brutalist-y2k': [
    { work: 'IBM 7090 computer room, NASA', licence: 'Public domain', url: commons('NASAComputerRoom7090.NARA.jpg') },
  ],
  'wanting-things': [
    { work: 'Apollo 4 Saturn V lifting off from Complex 39A, NASA Kennedy Space Center, 1967', licence: 'Public domain', url: commons('Saturn 501 - Apollo Saturn V liftoff from Complex 39A at 7 a m (KSC-67PC-0435).jpg') },
  ],
  'doesnt-have-to-be-from-anywhere': [
    { work: 'Night view of part of the Santa Fe railroad yard, Jack Delano', licence: 'Public domain', url: commons('Night view of part of Santa Fe R.R. yard1a34717v.jpg') },
  ],
  performative: [
    { work: 'Noh Mask, Okina, Shibata Zeshin, The Metropolitan Museum of Art', licence: 'Public domain', url: commons('Shibata Zeshin - Noh Mask, Okina - 1975.268.136 - Metropolitan Museum of Art.jpg') },
  ],
  'whats-a-god-to-a-non-believer': [
    { work: 'The Western Gopuram, Linnaeus Tripe, The Metropolitan Museum of Art', licence: 'CC0', url: commons('The Western Gopuram MET DP132598.jpg') },
    { work: 'Asteridea, Ernst Haeckel', licence: 'Public domain', url: commons('Haeckel Asteridea.jpg') },
  ],
  'youll-pick-it-up': [
    { work: "Bird's Eye View of London, Ontario, Canada, E. S. Glover, 1872", licence: 'Public domain', url: commons("Bird's Eye View of London, Ontario, Canada, 1872.jpg") },
  ],
  'to-let-go': [
    { work: 'The Montgolfier balloon of 1783, from Meyers Blitz-Lexikon, Leipzig, 1932', licence: 'Public domain', url: commons('Montgolfier 1783 LA2-Blitz-0246.jpg') },
  ],
  'family-resemblances': [
    { work: 'Kalamkari Panel with Niche, The Metropolitan Museum of Art', licence: 'CC0', url: commons('Kalamkari Panel with Niche MET DP272843.jpg') },
    { work: 'Kalamkari Hanging with Figures in an Architectural Setting, The Metropolitan Museum of Art', licence: 'CC0', url: commons('Kalamkari Hanging with Figures in an Architectural Setting MET DT4563.jpg') },
  ],
  'and-now-i-see-my-father-everywhere': [
    { work: 'Paris Street; Rainy Day, Gustave Caillebotte, 1877, The Art Institute of Chicago', licence: 'Public domain', url: commons('Gustave Caillebotte - Paris Street; Rainy Day - Google Art Project.jpg') },
  ],
};
