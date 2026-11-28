/**
 * Daily Duo challenges (pure data).
 * Row: type, text. IDs are generated from row position — append at the end only.
 */
export const CHALLENGE_TYPES = {
  share: { label: "Share", icon: "message-circle" },
  ask: { label: "Ask", icon: "circle-help" },
  photo: { label: "Photo", icon: "camera" },
  music: { label: "Music", icon: "music" },
  play: { label: "Play", icon: "sparkles" },
};

const ROWS = [
  ["music", "Send a song that describes your current mood."],
  ["share", "Share one thing that made you smile today."],
  ["ask", "Ask each other an unexpected question."],
  ["photo", "Take a picture of something interesting around you."],
  ["share", "Share a childhood memory."],
  ["share", "Describe your perfect weekend in three sentences."],
  ["photo", "Send a picture of something beautiful."],
  ["music", "Share a song you have been listening to on repeat."],
  ["share", "Reveal a harmless secret talent."],
  ["share", "Swap your three go-to comfort foods."],
  ["share", "Tell the other person about the last thing that made you laugh out loud."],
  ["play", "Describe your day using only emojis and make them guess."],
  ["play", "Send a voice note instead of a text."],
  ["share", "Name one small goal for this week."],
  ["share", "Share your favourite place from your hometown."],
  ["share", "Tell a story about a mistake that taught you something."],
  ["photo", "Send a photo of the view from where you are right now."],
  ["play", "Pick a movie quote that sums up your week."],
  ["ask", "Ask: who would be on your dream dinner party guest list?"],
  ["share", "Share something you are proud of that few people know about."],
  ["ask", "Ask: what would you do with a completely free day?"],
  ["share", "Teach the other person a word from your language."],
  ["share", "Share a skill you would love to learn."],
  ["share", "Recommend a show, podcast or book."],
  ["share", "Describe your favourite smell and why it matters to you."],
  ["photo", "Send a screenshot of your most-used app and explain why."],
  ["share", "Share three things you are grateful for today."],
  ["share", "Describe the best meal you have ever eaten."],
  ["play", "Plan a ten-minute mini-adventure each and do it today."],
  ["play", "Write a two-line poem about your day."],
  ["share", "Share a harmless unpopular opinion."],
  ["share", "Compliment something specific about the other person's day."],
  ["share", "Share your best campus or school memory so far."],
  ["ask", "Ask what their go-to street snack is, and why."],
  ["photo", "Send a photo of your study spot or favourite corner of campus."],
  ["music", "Send the song that gets you through exam season."],
  ["share", "Describe your dream weekend on a tight budget."],
  ["play", "Teach each other one new Sheng or Swahili phrase."],
  ["ask", "Ask what they would do with a free day off from classes."],
  ["share", "Tell the story of your funniest lecture or school-assembly moment."],
  ["share", "Tell the story of the best class-imebounce (cancelled class) moment you have ever had."],
  ["share", "Who is the tegemeo wa class in your year — and are they okay?"],
  ["play", "Impersonate your most legendary lecturer for 30 seconds. No warnings."],
  ["ask", "Ask: what would you do with the free hour if tomorrow's first unit bounces?"],
  ["share", "Describe your go-to breaklunch order and where you get it."],
  ["share", "Share your most chaotic CAT or exam week memory."],
  ["play", "Name all the WhatsApp group archetypes in your class. Act out the worst one."],
  ["share", "Describe the best chapo combo you have ever eaten and where."],
  ["ask", "Ask: what street food near campus would you rate a 10/10, and why has the other person not tried it yet?"],
  ["photo", "Take a photo of somewhere on or near campus that means something to you."],
  ["share", "Tell the most lec-mrazi story from your semester — no names needed."],
];

export const CHALLENGES = ROWS.map(([type, text], i) => ({
  id: `ch-${String(i + 1).padStart(2, "0")}`,
  type, text,
}));

const BY_ID = new Map(CHALLENGES.map((c) => [c.id, c]));

/** @returns {object|null} */
export function getChallengeById(id) {
  return BY_ID.get(id) ?? null;
}
