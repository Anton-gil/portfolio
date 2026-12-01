// Panorama backgrounds: community-made Minecraft panoramas with shaders, from Modrinth resource packs.
// Each one's licence asks for credit, which the site shows whenever that panorama is on screen.
// The six faces live in public/panoramas/<id>/0.webp to 5.webp (front, right, back, left, top, bottom).

export interface Panorama {
  id: string;
  name: string;
  author: string;
  license: string;
  licenseUrl: string;
  source: string;
}

const BY_NC = ['CC BY-NC 4.0', 'https://creativecommons.org/licenses/by-nc/4.0/'] as const;
const BY_SA = ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'] as const;
const BY = ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'] as const;
const CC0 = ['CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'] as const;
const MIT = ['MIT', 'https://opensource.org/license/mit'] as const;

const pack = (slug: string) => `https://modrinth.com/resourcepack/${slug}`;
const noice = (id: string, name: string): Panorama => ({ id, name, author: 'sumone_lol', license: BY_NC[0], licenseUrl: BY_NC[1], source: pack('noice-panoramas') });
const karbin = (id: string, name: string): Panorama => ({ id, name, author: 'Karbin_Drem', license: BY_SA[0], licenseUrl: BY_SA[1], source: pack('karbin-panoramas') });

/** Ordered roughly from the peaks down to the End, like the page itself. */
export const PANORAMAS: Panorama[] = [
  noice('noice-snowy-peaks', 'Snowy Peaks'),
  noice('noice-snowy-mountains', 'Snowy Mountains'),
  noice('noice-amplified', 'Amplified Cliffs'),
  karbin('karbin-glacium', 'Glacium'),
  noice('noice-cherry', 'Cherry Peaks'),
  { id: 'natures-spirit', name: 'Blooming Forest', author: 'Taygeta', license: MIT[0], licenseUrl: MIT[1], source: pack('panorama-natures-spirit-blooming-forest') },
  { id: 'simple-beautiful', name: 'Cherry Sunset', author: 'Mr-Smiley', license: MIT[0], licenseUrl: MIT[1], source: pack('simple-beautiful') },
  { id: 'classic-shaders', name: 'Classic, Shaded', author: 'GAMING_SHORTS (RAMA)', license: BY[0], licenseUrl: BY[1], source: pack('classic-panorama-with-shaders') },
  { id: 'japan', name: 'Japanese Village', author: 'GAMING_SHORTS (RAMA)', license: CC0[0], licenseUrl: CC0[1], source: pack('japan-atmosphere-panorama') },
  karbin('karbin-day', 'Blossom Day'),
  karbin('karbin-night', 'Aurora Night'),
  karbin('karbin-faewild', 'The Faewild'),
  noice('noice-coral', 'Coral Reef'),
  noice('noice-lush-cave', 'Lush Cave'),
  noice('noice-sinkhole', 'Sinkhole'),
  noice('noice-nether', 'The Nether'),
  noice('noice-end-city', 'End City'),
  karbin('karbin-end', 'End Aurora'),
];

/** Used until a default is picked in the editor. */
export const DEFAULT_PANORAMA = 'karbin-night';

export const isPanorama = (id: unknown): id is string => typeof id === 'string' && PANORAMAS.some((p) => p.id === id);
