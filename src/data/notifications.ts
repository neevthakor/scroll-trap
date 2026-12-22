import type { DayBand, NotificationItem } from '../game/types';

export interface NotificationTemplate {
  title: string;
  body: string;
  category: NotificationItem['category'];
  minBand: DayBand;
}

export const NOTIFICATION_TEMPLATES: readonly NotificationTemplate[] = [
  {
    title: 'New short video',
    body: 'Just 15 seconds, then right back to work.',
    category: 'video',
    minBand: 'morning',
  },
  {
    title: 'Someone liked your post',
    body: 'Check who it was before you forget.',
    category: 'social',
    minBand: 'morning',
  },
  {
    title: 'Group chat: 47 new',
    body: 'Everyone already replied except you.',
    category: 'chat',
    minBand: 'morning',
  },
  {
    title: 'Everyone is arguing about this',
    body: 'One quick peek at the replies.',
    category: 'debate',
    minBand: 'afternoon',
  },
  {
    title: 'Offer ends soon',
    body: 'Only 9 minutes left to check this drop.',
    category: 'offer',
    minBand: 'morning',
  },
  {
    title: 'One more episode',
    body: 'Autoplay starts right where it left off.',
    category: 'episode',
    minBand: 'evening',
  },
  {
    title: 'Quick break?',
    body: "You've done enough for today, right?",
    category: 'personal',
    minBand: 'afternoon',
  },
  {
    title: 'You earned a scroll',
    body: 'That assignment can wait another hour.',
    category: 'personal',
    minBand: 'afternoon',
  },
  {
    title: 'Still working?',
    body: "Everyone else is already taking it easy.",
    category: 'personal',
    minBand: 'evening',
  },
  {
    title: 'Just check once',
    body: 'Then you will stop thinking about it.',
    category: 'personal',
    minBand: 'evening',
  },
  {
    title: 'New short video',
    body: 'The ending is actually crazy, wait for it.',
    category: 'video',
    minBand: 'afternoon',
  },
  {
    title: 'Group chat: 47 new',
    body: 'Someone dropped a screenshot of you?!',
    category: 'chat',
    minBand: 'evening',
  },
];

export const REBOUND_NOTIFICATION_TEMPLATES: readonly NotificationTemplate[] = [
  {
    title: 'One more clip',
    body: 'Wait — you never saw part 2 of that video.',
    category: 'video',
    minBand: 'morning',
  },
  {
    title: 'Someone replied to you',
    body: 'Just put it down too soon?',
    category: 'personal',
    minBand: 'morning',
  },
  {
    title: 'New short video',
    body: 'Only five more minutes. You already lost some.',
    category: 'personal',
    minBand: 'morning',
  },
];

export function bandRank(band: DayBand): number {
  switch (band) {
    case 'morning':
      return 0;
    case 'afternoon':
      return 1;
    case 'evening':
      return 2;
    case 'night':
      return 3;
  }
}

export function getTemplatesForBand(band: DayBand): NotificationTemplate[] {
  const rank = bandRank(band);
  return NOTIFICATION_TEMPLATES.filter((t) => bandRank(t.minBand) <= rank);
}
