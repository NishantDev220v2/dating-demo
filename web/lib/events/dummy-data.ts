import type { EverBondEvent, EventAttendee, EventCategory } from "@/lib/events/types";

const COVER = {
  concert:
    "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800&q=80",
  party:
    "https://images.unsplash.com/photo-1533174072545-7a4b6d7c86ef?w=800&q=80",
  social:
    "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800&q=80",
  show: "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=800&q=80",
  network:
    "https://images.unsplash.com/photo-1511578314322-379afb476865?w=800&q=80",
  sports:
    "https://images.unsplash.com/photo-1461896836934-ffe607ba7951?w=800&q=80",
  food: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800&q=80",
};

function daysFromNow(days: number, hour = 19): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

export const EVENT_CATEGORIES: EventCategory[] = [
  "Concert",
  "Party",
  "Social Gathering",
  "Show",
  "Networking Event",
  "Sports",
  "Food & Drink",
];

export const DUMMY_EVENTS: EverBondEvent[] = [
  {
    id: "evt-1",
    name: "Sunset Rooftop Jazz",
    description:
      "Live jazz on a downtown rooftop with city views. Casual dress, drinks available. A relaxed evening to meet fellow music lovers in Austin.",
    category: "Concert",
    startsAt: daysFromNow(3, 19),
    location: "The Line Hotel Rooftop",
    city: "Austin",
    state: "TX",
    coverImage: COVER.concert,
    distanceMiles: 2.4,
    interestedCount: 48,
    goingCount: 22,
  },
  {
    id: "evt-2",
    name: "Singles Mixer & Cocktails",
    description:
      "Curated mixer for professionals looking to connect. Ice-breaker prompts, curated playlists, and reserved lounge seating.",
    category: "Social Gathering",
    startsAt: daysFromNow(5, 20),
    location: "The Roosevelt Room",
    city: "Austin",
    state: "TX",
    coverImage: COVER.party,
    distanceMiles: 1.8,
    interestedCount: 86,
    goingCount: 41,
  },
  {
    id: "evt-3",
    name: "Tech Founders Networking Night",
    description:
      "Meet founders, product leaders, and investors. Lightning talks followed by open networking with name tags by interest area.",
    category: "Networking Event",
    startsAt: daysFromNow(7, 18),
    location: "Capital Factory",
    city: "Austin",
    state: "TX",
    coverImage: COVER.network,
    distanceMiles: 3.1,
    interestedCount: 112,
    goingCount: 67,
  },
  {
    id: "evt-4",
    name: "Indie Film Premiere — East Side",
    description:
      "Local filmmakers premiere three short films. Q&A with directors after the screening. Perfect for arts & culture enthusiasts.",
    category: "Show",
    startsAt: daysFromNow(9, 19),
    location: "AFS Cinema",
    city: "Austin",
    state: "TX",
    coverImage: COVER.show,
    distanceMiles: 4.5,
    interestedCount: 34,
    goingCount: 18,
  },
  {
    id: "evt-5",
    name: "Saturday Farmers Market Brunch Club",
    description:
      "Group brunch at the market — explore vendors together, then sit for coffee and conversation. Bring a friend or come solo.",
    category: "Food & Drink",
    startsAt: daysFromNow(6, 10),
    location: "Texas Farmers Market",
    city: "Austin",
    state: "TX",
    coverImage: COVER.food,
    distanceMiles: 5.2,
    interestedCount: 29,
    goingCount: 14,
  },
  {
    id: "evt-6",
    name: "Lake Travis Kayak Social",
    description:
      "Guided kayak loop followed by lakeside hangout. All skill levels welcome; equipment provided. Limited spots.",
    category: "Sports",
    startsAt: daysFromNow(12, 9),
    location: "Jessica Hollis Park",
    city: "Austin",
    state: "TX",
    coverImage: COVER.sports,
    distanceMiles: 14.2,
    interestedCount: 52,
    goingCount: 28,
  },
  {
    id: "evt-7",
    name: "Live Soul & R&B Night",
    description:
      "Three-act soul night at a intimate venue. Early arrival recommended. Great for dancing and meeting people who love live music.",
    category: "Concert",
    startsAt: daysFromNow(14, 21),
    location: "Antone's Nightclub",
    city: "Austin",
    state: "TX",
    coverImage: COVER.concert,
    distanceMiles: 2.9,
    interestedCount: 74,
    goingCount: 39,
  },
  {
    id: "evt-8",
    name: "Creative Professionals Happy Hour",
    description:
      "Designers, writers, and marketers meet for drinks and portfolio swaps. Color-coded badges by discipline.",
    category: "Networking Event",
    startsAt: daysFromNow(2, 17),
    location: "Craft Pride",
    city: "Austin",
    state: "TX",
    coverImage: COVER.network,
    distanceMiles: 1.2,
    interestedCount: 63,
    goingCount: 31,
  },
];

const AVATARS = [
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80",
  "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&q=80",
  "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&q=80",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&q=80",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&q=80",
  "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=200&q=80",
];

const INTERESTS = [
  "Live music",
  "Travel",
  "Fitness",
  "Foodie",
  "Art",
  "Tech",
  "Outdoors",
  "Wine",
  "Photography",
  "Yoga",
];

const FIRST_NAMES = [
  "Sarah",
  "James",
  "Mia",
  "Ethan",
  "Olivia",
  "Noah",
  "Ava",
  "Liam",
  "Emma",
  "Lucas",
  "Sophia",
  "Mason",
  "Isabella",
  "Oliver",
];

function pick<T>(arr: T[], index: number): T {
  return arr[index % arr.length];
}

function buildAttendeesForEvent(eventId: string, count: number): EventAttendee[] {
  return Array.from({ length: count }, (_, i) => {
    const status: "interested" | "going" = i % 3 === 0 ? "interested" : "going";
    const mutual = [
      pick(INTERESTS, i),
      pick(INTERESTS, i + 3),
      pick(INTERESTS, i + 7),
    ].filter((v, idx, a) => a.indexOf(v) === idx);

    return {
      id: `${eventId}-att-${i + 1}`,
      eventId,
      firstName: pick(FIRST_NAMES, i),
      age: 24 + (i % 12),
      distanceMiles: Math.round((0.8 + i * 0.7) * 10) / 10,
      image: pick(AVATARS, i),
      status,
      mutualInterests: mutual.slice(0, 2 + (i % 2)),
      matchScore: 72 + (i % 25),
    };
  });
}

export const DUMMY_EVENT_ATTENDEES: EventAttendee[] = DUMMY_EVENTS.flatMap(
  (event) => buildAttendeesForEvent(event.id, 10),
);

export function getEventById(eventId: string): EverBondEvent | undefined {
  return DUMMY_EVENTS.find((e) => e.id === eventId);
}

export function getAttendeesForEvent(eventId: string): EventAttendee[] {
  return DUMMY_EVENT_ATTENDEES.filter((a) => a.eventId === eventId);
}
