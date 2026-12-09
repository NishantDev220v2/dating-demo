/**
 * The made-up members of the public demo (pure data). Every one is fictional, shown with an illustrated avatar
 * (DiceBear "Lorelei", CC0) generated into web/public/demo-avatars/<key>.png. They live in New York City.
 */

/** Rough New York City neighbourhood centres, [longitude, latitude]. */
const PLACES = {
  "Park Slope": [-73.9826, 40.6657],
  Williamsburg: [-73.9614, 40.7141],
  "West Village": [-74.0037, 40.7358],
  "Upper West Side": [-73.9754, 40.787],
  Astoria: [-73.9182, 40.7589],
  Harlem: [-73.9445, 40.8116],
  "Long Island City": [-73.9437, 40.7433],
  Chelsea: [-74.0014, 40.7465],
  "Lower East Side": [-73.9845, 40.715],
  "Crown Heights": [-73.9442, 40.6694],
  "Hell's Kitchen": [-73.9918, 40.7638],
  Greenpoint: [-73.9513, 40.7304],
};

/**
 * gender: "Female" | "Male". age at the time of seeding. intro: their first chat line when they match with you.
 * likesYou: they already liked every visitor, so liking them back is an instant match.
 */
const PERSONAS = [
  { key: "maya", first: "Maya", last: "Reyes", gender: "Female", age: 29, place: "Park Slope", likesYou: true, intro: "Hi! I saw you're into weekend hikes too. Favourite trail near the city?" },
  { key: "priya", first: "Priya", last: "Nair", gender: "Female", age: 31, place: "Astoria", likesYou: true, intro: "Hey there 👋 What's the best thing you ate this week?" },
  { key: "sofia", first: "Sofia", last: "Marino", gender: "Female", age: 27, place: "West Village", likesYou: false, intro: "Hi! Coffee person or tea person? This matters 😄" },
  { key: "chloe", first: "Chloe", last: "Bennett", gender: "Female", age: 33, place: "Upper West Side", likesYou: true, intro: "Hello! Any good book recommendations? I just finished my last one." },
  { key: "amara", first: "Amara", last: "Okafor", gender: "Female", age: 30, place: "Crown Heights", likesYou: false, intro: "Hi! I'm always looking for new live music spots. Seen anything good lately?" },
  { key: "lena", first: "Lena", last: "Fischer", gender: "Female", age: 28, place: "Greenpoint", likesYou: true, intro: "Hey! Your profile made me smile. How's your week going?" },
  { key: "hana", first: "Hana", last: "Kim", gender: "Female", age: 26, place: "Long Island City", likesYou: false, intro: "Hi! Rooftop sunsets or cozy bookstores?" },
  { key: "isabel", first: "Isabel", last: "Torres", gender: "Female", age: 34, place: "Harlem", likesYou: false, intro: "Hello 😊 What's something you're looking forward to this month?" },
  { key: "nora", first: "Nora", last: "Walsh", gender: "Female", age: 32, place: "Chelsea", likesYou: true, intro: "Hi! I'd love to hear your go-to spot for brunch." },
  { key: "zara", first: "Zara", last: "Hassan", gender: "Female", age: 25, place: "Lower East Side", likesYou: false, intro: "Hey! Dogs or cats? Choose wisely 🐶🐱" },
  { key: "emma", first: "Emma", last: "Lindqvist", gender: "Female", age: 35, place: "Hell's Kitchen", likesYou: false, intro: "Hi! Seen any good shows on Broadway lately?" },
  { key: "aisha", first: "Aisha", last: "Rahman", gender: "Female", age: 29, place: "Williamsburg", likesYou: false, intro: "Hello! What does a perfect Sunday look like for you?" },
  { key: "daniel", first: "Daniel", last: "Cho", gender: "Male", age: 30, place: "Williamsburg", likesYou: true, intro: "Hey! I noticed we both love cooking. What's your signature dish?" },
  { key: "marcus", first: "Marcus", last: "Hill", gender: "Male", age: 32, place: "Harlem", likesYou: true, intro: "Hi there! Best pizza slice in the city — go." },
  { key: "leo", first: "Leo", last: "Romano", gender: "Male", age: 28, place: "West Village", likesYou: false, intro: "Hey! Are you more of a beach or mountains person?" },
  { key: "arjun", first: "Arjun", last: "Mehta", gender: "Male", age: 31, place: "Astoria", likesYou: true, intro: "Hello! What's the last trip you took that you loved?" },
  { key: "samuel", first: "Samuel", last: "Adeyemi", gender: "Male", age: 34, place: "Crown Heights", likesYou: false, intro: "Hi! I'm trying a new running route this weekend. Do you run?" },
  { key: "noah", first: "Noah", last: "Becker", gender: "Male", age: 27, place: "Greenpoint", likesYou: true, intro: "Hey 👋 How are you spending your evenings these days?" },
  { key: "ethan", first: "Ethan", last: "Park", gender: "Male", age: 29, place: "Long Island City", likesYou: false, intro: "Hi! Board games or trivia nights?" },
  { key: "mateo", first: "Mateo", last: "Silva", gender: "Male", age: 33, place: "Park Slope", likesYou: false, intro: "Hello! What song is on repeat for you right now?" },
  { key: "omar", first: "Omar", last: "Farouk", gender: "Male", age: 30, place: "Upper West Side", likesYou: true, intro: "Hi! I'm always up for trying a new restaurant. Any favourites?" },
  { key: "jack", first: "Jack", last: "Sullivan", gender: "Male", age: 35, place: "Chelsea", likesYou: false, intro: "Hey! Museums or galleries — which do you pick on a rainy day?" },
  { key: "kenji", first: "Kenji", last: "Tanaka", gender: "Male", age: 26, place: "Lower East Side", likesYou: false, intro: "Hi! What's a skill you'd love to learn this year?" },
  { key: "theo", first: "Theo", last: "Grant", gender: "Male", age: 31, place: "Hell's Kitchen", likesYou: false, intro: "Hello! Sunrise runs or late-night talks?" },
];

/** Friendly canned replies a match sends back in the demo chat, picked by what the visitor wrote (first topic that fits). */
const REPLIES = [
  { test: /\b(date|meet|weekend|saturday|sunday|tonight|free)\b/i, lines: ["I'd like that! How about this weekend? 😊", "That sounds fun. I'm free on Saturday afternoon!", "Yes! Let's pick a place — somewhere cozy?"] },
  { test: /\b(coffee|tea|brunch|dinner|drink|food|eat|restaurant|pizza)\b/i, lines: ["Now you're speaking my language ☕ I know a great little place nearby.", "Ooh, I'm always up for good food. Any favourite spots?", "That sounds perfect. We should compare notes on the best places!"] },
  { test: /\b(hi|hey|hello|hiya)\b/i, lines: ["Hey! So nice to hear from you 😊", "Hi! How's your day going?", "Hello! I was hoping you'd message 🙂"] },
  { test: /\?\s*$/, lines: ["Good question! I'd say… a bit of both 😄 What about you?", "Hmm, let me think. Probably the first one! You?", "Honestly? It depends on the day. What's your take?"] },
  { test: /.*/, lines: ["Haha, I love that 😄", "That's really interesting, tell me more!", "Same here! We have more in common than I thought.", "You're easy to talk to 🙂"] },
];

function pickReply(text, seed = 0) {
  const group = REPLIES.find((r) => r.test.test(String(text || ""))) || REPLIES[REPLIES.length - 1];
  return group.lines[Math.abs(seed) % group.lines.length];
}

/** Made-up events in New York; days ahead of today, kept in the future by the demo (see ensureEvents). */
const EVENTS = [
  { name: "Rooftop Singles Mixer", category: "Social Gathering", days: 3, hour: 19, place: "Chelsea", location: "Rooftop terrace, W 26th St", description: "Meet new people over drinks and city views. Name tags and ice-breaker cards at the door." },
  { name: "Brooklyn Jazz Night", category: "Concert", days: 5, hour: 20, place: "Park Slope", location: "Fifth Ave music room", description: "A relaxed evening of live jazz. Come alone or with a friend; seats are shared." },
  { name: "Dumpling Making Class", category: "Food & Drink", days: 7, hour: 18, place: "Lower East Side", location: "Community kitchen, Orchard St", description: "Learn to fold dumplings in pairs, then eat what you make." },
  { name: "Sunday Run & Brunch", category: "Sports", days: 9, hour: 9, place: "Upper West Side", location: "Central Park West entrance", description: "An easy 5 km run around the park, then brunch together. All paces welcome." },
  { name: "Comedy Open Mic", category: "Show", days: 12, hour: 20, place: "Williamsburg", location: "Bedford Ave comedy cellar", description: "New comedians, cheap tickets and plenty to talk about afterwards." },
  { name: "Tech & Creatives Meetup", category: "Networking Event", days: 15, hour: 18, place: "Long Island City", location: "Waterfront studio, Center Blvd", description: "Short talks, then open conversation. Great for meeting people outside your circle." },
];

const avatarUrl = (key) => `/demo-avatars/${key}.png`;

/** A date of birth `age` years before `now`, mid-year, so the age shown is stable. */
const dobFor = (age, now = new Date()) => new Date(Date.UTC(now.getUTCFullYear() - age, 5, 15));

module.exports = { PERSONAS, PLACES, EVENTS, REPLIES, pickReply, avatarUrl, dobFor };
