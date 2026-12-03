// The hidden paintings of the Drawing board (D-051). Public domain, from the museums' own open-access
// images; prepared by scripts/paintings/prepare-paintings.mjs into public/paintings/<id>.webp, with the
// source links in public/paintings/credits.json. Titles and names stay as the museums give them.
export const PAINTINGS = [
  { id: 'wheat-field', title: 'Wheat Field with Cypresses', artist: 'Vincent van Gogh', date: '1889', museum: 'The Met' },
  { id: 'self-portrait', title: 'Self-Portrait with a Straw Hat', artist: 'Vincent van Gogh', date: '1887', museum: 'The Met' },
  { id: 'milkmaid', title: 'The Milkmaid', artist: 'Johannes Vermeer', date: 'c. 1660', museum: 'Rijksmuseum' },
  { id: 'great-wave', title: 'The Great Wave off Kanagawa', artist: 'Katsushika Hokusai', date: 'c. 1830–32', museum: 'The Met' },
] as const
