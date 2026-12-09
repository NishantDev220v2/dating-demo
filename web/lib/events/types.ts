export type EventCategory =
  | "Concert"
  | "Party"
  | "Social Gathering"
  | "Show"
  | "Networking Event"
  | "Sports"
  | "Food & Drink";

export type EventParticipationStatus = "interested" | "going" | "not_interested";

export type EverBondEvent = {
  id: string;
  name: string;
  description: string;
  category: EventCategory;
  /** ISO datetime */
  startsAt: string;
  location: string;
  city: string;
  state: string;
  coverImage: string;
  /** External ticket / listing URL (e.g. Eventbrite) */
  eventLink?: string;
  distanceMiles: number;
  interestedCount: number;
  goingCount: number;
  myStatus?: EventParticipationStatus | null;
};

export type EventAttendee = {
  id: string;
  eventId: string;
  firstName: string;
  age: number;
  distanceMiles: number;
  image: string;
  status: "interested" | "going";
  mutualInterests: string[];
  matchScore: number;
  matchPercentage?: number;
  recommended?: boolean;
  connected?: boolean;
};

export type ProfileEventsResponse = {
  upcoming: EverBondEvent[];
  past: EverBondEvent[];
  hidden?: boolean;
};

export type EventDateFilter = "all" | "today" | "week" | "month";

export type EventDistanceFilter = "all" | "5" | "10" | "25";

export type EventPrivacySettings = {
  publicParticipation: boolean;
  showInEventMatch: boolean;
};
