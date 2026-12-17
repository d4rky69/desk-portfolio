/**
 * Single source of truth for all portfolio links and identity info.
 * Edit here and everything (3D labels, terminal commands, focus controls,
 * phone screen, framed photo, and accessible anchors) updates automatically.
 */
export const SITE_INFO = {
  handle: 'SHREYAS',
  fullName: 'Shreyas Sahoo',
  domain: 'theshreyas.cv',
  bio: 'Growing Dev — building interactive 3D web, Python tools & systems',
  aboutText:
    'Shreyas Sahoo — developer crafting interactive 3D web experiences, Python automation, entity resolution pipelines, and research software.',
  copyrightName: 'Shreyas Sahoo',
  year: 2026,
};

export const DESK_LINKS = [
  {
    id: 'monitor',
    slug: 'projects',
    name: 'Projects',
    hoverLabel: 'projects ->',
    description: 'Full interactive portfolio & projects showcase at portfolio.theshreyas.cv.',
    url: 'https://portfolio.theshreyas.cv',
  },
  {
    id: 'notebook',
    slug: 'blog',
    name: 'Notes & Builds',
    hoverLabel: 'notes ->',
    description: 'Featured repositories, experiments, and engineering notes.',
    url: 'https://github.com/d4rky69',
  },
  {
    id: 'phone',
    slug: 'contact',
    name: 'Contact',
    hoverLabel: 'contact ->',
    description: 'Reach out via email, GitHub, LinkedIn, or LeetCode.',
    url: 'mailto:shrssahoo@gmail.com',
  },
  {
    id: 'frame',
    slug: 'about',
    name: 'About',
    hoverLabel: 'about ->',
    description: 'Shreyas Sahoo — background, bio, and LinkedIn profile.',
    url: 'https://www.linkedin.com/in/shreyas-sahoo-6a6089380/',
  },
  {
    id: 'bookshelf',
    slug: 'resume',
    name: 'Resume',
    hoverLabel: 'resume ->',
    description: 'Experience, projects, skills, and education.',
    url: 'https://portfolio.theshreyas.cv',
  },
];

export const LINK_BY_ID = Object.fromEntries(DESK_LINKS.map((l) => [l.id, l]));
export const LINK_BY_SLUG = Object.fromEntries(DESK_LINKS.map((l) => [l.slug, l]));
