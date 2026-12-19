// The ideas for what to do together (the owner's decisions of 18 and 19 December): everyday outings
// anyone can do almost anywhere, written by us, not by the AI. Each has how many people it suits, about
// what it costs each person, how long it takes, the best time of day, what to bring, and the kind of
// place it needs. Nothing here is sent anywhere: the ideas are picked on the phone.
//
// Three ideas for each interest, in the order of src/features/account/interests.ts; an idea's id is its
// interest and its place in that interest's list, so never reorder them (a test checks the interests
// match). Tested in __tests__/features/ideas/ideas-test.ts.

/** The best time of day for an idea. */
export type BestTime = 'morning' | 'midday' | 'afternoon' | 'evening' | 'any';

export type IdeaDraft = {
  emoji: string;
  title: string;
  /** How the sentence for Metz AI starts, ending in a word a place can follow ("at ", "in "…). */
  start: string;
  /** How many people it suits, the organiser included. */
  people: readonly [min: number, max: number];
  /** About what it costs each person, in shekels (₪). [0, 0] is free. */
  cost: readonly [min: number, max: number];
  /** About how long it takes, in minutes (a multiple of 15). */
  minutes: number;
  best: BestTime;
  /** What to bring, in a few words. */
  bring: string;
  /** The kind of place it needs, in a few words. */
  place: string;
};

type Row = [
  emoji: string,
  title: string,
  start: string,
  people: [number, number],
  cost: [number, number],
  minutes: number,
  best: BestTime,
  bring: string,
  place: string,
];

// One idea a line, so the list reads like a table.
// prettier-ignore
const ROWS: Record<string, Row[]> = {
  food: [
    ['🍕', 'Pizza night', 'Pizza night at ', [2, 8], [40, 70], 120, 'evening', 'A way to split the bill', 'A pizza place'],
    ['🥙', 'Street food lunch', 'Street food lunch at ', [2, 6], [30, 55], 60, 'midday', 'An appetite', 'A falafel or street food stand'],
    ['🍦', 'Ice cream walk', 'Ice cream and a walk at ', [2, 6], [15, 30], 60, 'evening', 'Comfy shoes', 'An ice cream shop by a promenade'],
  ],
  coffee: [
    ['☕', 'Coffee catch-up', 'Coffee and a catch-up at ', [2, 4], [15, 30], 60, 'any', 'Just yourselves', 'A quiet café'],
    ['🥐', 'Weekend brunch', 'Weekend brunch at ', [2, 6], [60, 100], 90, 'morning', 'A way to split the bill', 'A brunch café'],
    ['🚶', 'Coffee walk', 'Takeaway coffee and a walk from ', [2, 4], [12, 25], 60, 'morning', 'Comfy shoes', 'A café next to a park'],
  ],
  cooking: [
    ['🍳', 'Cook together', 'Cooking dinner together at ', [2, 6], [30, 60], 150, 'evening', 'One ingredient each', "Someone's kitchen"],
    ['🥘', 'Potluck', 'Potluck dinner, everyone brings a dish, at ', [3, 10], [20, 50], 150, 'evening', 'A dish to share', "Someone's home"],
    ['🧁', 'Baking afternoon', 'Baking afternoon at ', [2, 4], [20, 40], 120, 'afternoon', 'Flour, eggs and an apron', "Someone's kitchen"],
  ],
  party: [
    ['🎂', 'Birthday', 'Birthday get-together at ', [4, 15], [30, 80], 180, 'evening', 'A small gift or a card', 'A restaurant or café with a big table'],
    ['🎈', 'Surprise party', 'Surprise get-together for a friend at ', [4, 12], [20, 50], 150, 'evening', 'Balloons and a cake', "Someone's home"],
    ['🍽️', 'Big dinner', 'Dinner with the whole group at ', [4, 10], [60, 120], 150, 'evening', 'A way to split the bill', 'A restaurant with a big table'],
  ],
  music: [
    ['🎤', 'Karaoke', 'Karaoke at ', [3, 10], [50, 90], 150, 'evening', 'Your best song', 'A karaoke room'],
    ['🎸', 'Jam session', 'Jam session at ', [2, 6], [0, 0], 120, 'afternoon', 'Your instrument', "Someone's home"],
    ['🎶', 'Live music', 'Live music at ', [2, 6], [0, 40], 120, 'evening', 'A little cash for a drink', 'A café with live music'],
  ],
  movies: [
    ['🎬', 'Movie night', 'Movie night at ', [2, 8], [0, 20], 150, 'evening', 'Snacks to share', "Someone's living room"],
    ['🍿', 'Cinema trip', 'Going to the cinema at ', [2, 8], [40, 70], 150, 'evening', 'Tickets bought ahead', 'A cinema'],
    ['📺', 'Series marathon', 'Series marathon at ', [2, 6], [0, 30], 240, 'any', 'Pillows and snacks', "Someone's living room"],
  ],
  gaming: [
    ['🎮', 'Gaming night', 'Gaming night at ', [2, 6], [0, 20], 180, 'evening', 'Your controller', "Someone's home"],
    ['🕹️', 'Arcade', 'Arcade afternoon at ', [2, 6], [40, 80], 120, 'afternoon', 'A card or some cash', 'An arcade or gaming centre'],
    ['🏆', 'Tournament', 'Video game tournament at ', [4, 12], [0, 30], 240, 'afternoon', 'Controllers and a bracket', "Someone's home"],
  ],
  'board-games': [
    ['🎲', 'Board games', 'Board game night at ', [3, 8], [0, 20], 180, 'evening', 'Your favourite game', "Someone's home"],
    ['♟️', 'Game café', 'Board game café at ', [2, 6], [30, 50], 150, 'evening', 'Nothing, the games are there', 'A board game café'],
    ['🃏', 'Cards in the park', 'Card games and snacks in ', [2, 6], [0, 20], 120, 'afternoon', 'A deck of cards', 'A park with benches'],
  ],
  sport: [
    ['⚽', 'Football', 'Football at ', [6, 14], [0, 0], 90, 'evening', 'A ball and water', 'A park or a free pitch'],
    ['🏀', 'Basketball', 'Basketball at ', [4, 10], [0, 0], 90, 'evening', 'A ball and water', 'A public court'],
    ['🏃', 'Morning run', 'Morning run together from ', [2, 6], [0, 0], 45, 'morning', 'Water and running shoes', 'A park or a promenade'],
  ],
  outdoors: [
    ['🥾', 'Short hike', 'A short hike at ', [2, 8], [0, 30], 180, 'morning', 'Water, a hat, good shoes', 'A nature trail'],
    ['🧺', 'Picnic', 'Picnic at ', [2, 10], [20, 40], 150, 'afternoon', 'A blanket and food to share', 'A park with shade'],
    ['🚲', 'Bike ride', 'Bike ride from ', [2, 6], [0, 60], 120, 'morning', 'A bike, or cash to rent one', 'A bike path or a promenade'],
  ],
  beach: [
    ['🏖️', 'Beach day', 'Beach day at ', [2, 10], [0, 30], 240, 'morning', 'Sunscreen, water, a towel', 'A beach with lifeguards'],
    ['🌅', 'Sunset', 'Watching the sunset at ', [2, 8], [0, 20], 60, 'evening', 'A blanket and a snack', 'A beach or a viewpoint'],
    ['🏐', 'Beach volleyball', 'Beach volleyball at ', [4, 10], [0, 0], 120, 'afternoon', 'A ball and water', 'A beach with a volleyball net'],
  ],
  trips: [
    ['🚌', 'Day trip', 'Day trip to ', [2, 6], [50, 150], 480, 'morning', 'Water, snacks, a charger', 'A town or nature spot nearby'],
    ['🗺️', 'New neighbourhood', 'Exploring a new neighbourhood in ', [2, 6], [20, 60], 180, 'afternoon', 'Comfy shoes and water', "A neighbourhood you don't know"],
    ['🌌', 'Stargazing', 'Stargazing at ', [2, 6], [0, 30], 120, 'evening', 'A blanket and a warm layer', 'A dark spot away from city lights'],
  ],
  study: [
    ['📚', 'Study session', 'Study session at ', [2, 5], [0, 25], 180, 'afternoon', 'Laptop, notes, a charger', 'A library or a quiet café'],
    ['📝', 'Exam prep', 'Exam prep together at ', [2, 4], [0, 25], 120, 'any', 'Past exams and notes', 'A library study room'],
    ['🧮', 'Homework help', 'Homework help at ', [2, 4], [0, 20], 90, 'afternoon', 'Your homework', 'A café or a library'],
  ],
  books: [
    ['📖', 'Book club', 'Book club at ', [3, 10], [0, 30], 120, 'evening', 'The book, read or not', 'A café with a quiet corner'],
    ['📕', 'Bookshop browse', 'Browsing a bookshop at ', [2, 4], [0, 80], 60, 'afternoon', 'A list of books you want', 'A bookshop'],
    ['🏛️', 'Library afternoon', 'Library afternoon at ', [2, 4], [0, 0], 120, 'afternoon', 'Your library card', 'A public library'],
  ],
  art: [
    ['🎨', 'Painting outside', 'Painting afternoon at ', [2, 6], [20, 50], 150, 'afternoon', 'Paper, paints and brushes', 'A park with a view'],
    ['✂️', 'Craft night', 'Craft night at ', [2, 6], [20, 40], 120, 'evening', 'Scissors, glue, old magazines', "Someone's home"],
    ['🖼️', 'Museum visit', 'Museum visit at ', [2, 6], [0, 60], 150, 'morning', 'A student card if you have one', 'A museum or a gallery'],
  ],
  photography: [
    ['📷', 'Photo walk', 'Photo walk from ', [2, 6], [0, 0], 120, 'afternoon', 'A charged phone or camera', 'An old street or a landmark'],
    ['🌇', 'Golden hour', 'Golden-hour photos at ', [2, 6], [0, 0], 60, 'evening', 'Your phone or camera', 'A viewpoint facing west'],
    ['📸', 'Photo shoot', 'Photo shoot with friends at ', [2, 5], [0, 0], 90, 'afternoon', 'Outfits to change into', 'A garden or a colourful wall'],
  ],
  tech: [
    ['💻', 'Hack night', 'Hack night at ', [2, 6], [0, 40], 180, 'evening', 'Laptops, chargers, an idea', 'A co-working space or a café'],
    ['🛠️', 'Build a project', 'Building a project together at ', [2, 4], [0, 30], 180, 'afternoon', 'A laptop and a charger', 'A café with power sockets'],
    ['🤖', 'Tech meetup', 'Going to a tech meetup at ', [2, 6], [0, 0], 120, 'evening', 'Questions to ask', 'A free meetup in your town'],
  ],
  hangouts: [
    ['🛋️', 'Chill evening', 'Chill evening at ', [2, 6], [0, 30], 180, 'evening', 'Snacks to share', "Someone's home"],
    ['🌳', 'Walk and talk', 'A walk and a talk in ', [2, 4], [0, 0], 60, 'evening', 'Comfy shoes', 'A park or a promenade'],
    ['🌄', 'Viewpoint hangout', 'Hanging out at ', [2, 8], [0, 20], 90, 'evening', 'Snacks and a blanket', 'A viewpoint over the town'],
  ],
};

/** Every idea's draft by interest, in the order written above. */
export const IDEA_DRAFTS: Readonly<Record<string, readonly IdeaDraft[]>> = Object.fromEntries(
  Object.entries(ROWS).map(([interest, rows]) => [
    interest,
    rows.map(([emoji, title, start, people, cost, minutes, best, bring, place]) => ({
      emoji,
      title,
      start,
      people,
      cost,
      minutes,
      best,
      bring,
      place,
    })),
  ]),
);

/** An idea's id: its interest and its place in that interest's list. */
export const ideaId = (interest: string, n: number) => `${interest}-${n}`;
