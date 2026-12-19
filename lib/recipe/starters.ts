import type { Recipe } from './types';

/** Three complete, deliberately varied recipes. The first loads by default. */
export const starters: Array<{ name: string; recipe: Recipe }> = [
  {
    name: 'Night Garden Walk',
    recipe: {
      name: 'Night Garden Walk',
      idea: 'Explore the route, check the schedule and safety notes, then RSVP for a guided garden walk after dark.',
      audience: 'Local nature lovers and amateur photographers',
      direction: 'cinematic',
      shape: 'event',
      sections: ['hero', 'how-it-works', 'gallery', 'proof', 'cta'],
      patterns: ['bento', 'accordion'],
      motion: 'expressive',
      access: 'public',
    },
  },
  {
    name: 'Sunday Kiln',
    recipe: {
      name: 'Sunday Kiln',
      idea: 'Browse a small collection of hand-thrown cups, bowls and serving pieces, then order directly from the ceramicist.',
      audience:
        'Home cooks and gift shoppers who value useful, handmade objects',
      direction: 'editorial',
      shape: 'shop',
      sections: ['hero', 'gallery', 'faq', 'cta'],
      patterns: ['accordion', 'carousel', 'dialog'],
      motion: 'subtle',
      access: 'public',
    },
  },
  {
    name: 'Freelance Ledger',
    recipe: {
      name: 'Freelance Ledger',
      idea: 'See how to track projects, send invoices and follow up on late payments, then try the app.',
      audience: 'Independent creatives who manage their own billing',
      direction: 'precise',
      shape: 'product',
      sections: ['hero', 'how-it-works', 'features', 'pricing', 'faq', 'cta'],
      patterns: ['tabs', 'accordion'],
      motion: 'subtle',
      access: 'google',
    },
  },
];

export const defaultRecipe: Recipe = starters[0].recipe;
