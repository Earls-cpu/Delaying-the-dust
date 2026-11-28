/**
 * Static activity dataset — pure data, no logic and no state.
 *
 * Rows are compact arrays so the list stays easy to scan and extend.
 * Column order: title, description, category, mode, budget, energy,
 *               duration, stage, icon (Lucide name), twist (bonus challenge)
 *
 * IDs are generated from the row position (act-01, act-02 …), so ONLY ADD
 * NEW ROWS AT THE END — reordering would change IDs saved in localStorage.
 */

export const MODE_LABELS = { virtual: "Virtual", "in-person": "In-person" };
export const BUDGET_LABELS = { free: "Free", budget: "Budget-friendly", moderate: "Moderate", splurge: "Splurge" };
export const ENERGY_LABELS = { chill: "Chill", moderate: "Moderate", adventurous: "Adventurous" };
export const STAGE_LABELS = { icebreaker: "Icebreaker", deeper: "Getting deeper", meaningful: "Meaningful connection" };

/** Category → visual tone (CSS class tone-*) used for gradients. */
export const CATEGORY_META = {
  "Games": { tone: "lavender" },
  "Food": { tone: "peach" },
  "Outdoors": { tone: "sage" },
  "Creative": { tone: "peach" },
  "Music & Movies": { tone: "sky" },
  "Talk": { tone: "lavender" },
  "Adventure": { tone: "sage" },
  "Culture": { tone: "sky" },
  "Wellness": { tone: "sage" },
};

const ROWS = [
  // ───────────── VIRTUAL ─────────────
  ["Virtual movie night", "Pick one film, press play on the same count of three, and keep a live chat of reactions going.", "Music & Movies", "virtual", "free", "chill", "2–3 hrs", "icebreaker", "film", "Text one prediction each before the halfway mark."],
  ["Playlist exchange", "Build a five-song playlist for each other and listen through them together.", "Music & Movies", "virtual", "free", "chill", "30 min", "icebreaker", "music", "Explain every pick in one sentence — no genre excuses."],
  ["Two truths and a lie", "Take turns sharing three stories about yourselves; the other person hunts for the fib.", "Games", "virtual", "free", "chill", "20 min", "icebreaker", "drama", "Make at least one truth sound completely unbelievable."],
  ["Online gaming tournament", "Pick a quick co-op or head-to-head game and play a best-of-five.", "Games", "virtual", "free", "moderate", "1 hr", "icebreaker", "gamepad-2", "The loser picks the next activity — and a forfeit."],
  ["Cook the same meal on video call", "Choose one recipe, cook side by side on camera, and rate each other's plating.", "Food", "virtual", "budget", "moderate", "90 min", "deeper", "cooking-pot", "Swap one secret ingredient and guess what it was."],
  ["Online drawing challenge", "Draw each other from memory, or race through prompts, then reveal on camera.", "Creative", "virtual", "free", "chill", "45 min", "icebreaker", "brush", "Give each drawing a ridiculous title."],
  ["Virtual museum tour", "Wander through an online gallery and pick the piece you'd each hang at home.", "Culture", "virtual", "free", "chill", "1 hr", "deeper", "landmark", "Invent a backstory for the strangest piece."],
  ["Guess the song", "Play ten-second clips from your own libraries and see who names them first.", "Music & Movies", "virtual", "free", "moderate", "30 min", "icebreaker", "headphones", "Include one guilty-pleasure track you swear is ironic."],
  ["Trivia night for two", "Run a quiz where each of you writes five questions about the other.", "Games", "virtual", "free", "moderate", "45 min", "deeper", "brain", "The winner asks one question the loser must answer honestly."],
  ["Photo scavenger hunt", "Send each other a list of ten things to photograph nearby, then race.", "Creative", "virtual", "free", "moderate", "40 min", "icebreaker", "camera", "Add one item only the other person would understand."],
  ["The 36 questions", "Work through a classic set of escalating questions that build closeness.", "Talk", "virtual", "free", "chill", "1 hr", "meaningful", "message-circle", "Pause after each answer and ask one follow-up."],
  ["Stargazing on a call", "Step outside at the same time and compare what you can see in each sky.", "Outdoors", "virtual", "free", "chill", "45 min", "deeper", "telescope", "Each name a star you'd dedicate to the other."],
  ["Online escape room", "Team up to solve a browser-based escape room before the timer runs out.", "Games", "virtual", "budget", "moderate", "1 hr", "deeper", "key-round", "Choose your team name before you start."],
  ["Co-write a short story", "Trade one sentence at a time until you have a story with an ending.", "Creative", "virtual", "free", "chill", "40 min", "deeper", "pen-line", "Cast each other as the hero of the worst possible genre."],
  ["Virtual dessert bake-off", "Bake or assemble a dessert on camera and judge each other like TV critics.", "Food", "virtual", "budget", "moderate", "90 min", "deeper", "cookie", "Give your dessert a dramatic name."],
  ["Learn a dance together", "Follow the same tutorial on video call and perform it at the end.", "Creative", "virtual", "free", "adventurous", "30 min", "icebreaker", "sparkles", "Record the finale and agree never to share it."],
  ["Language swap lesson", "Teach each other ten words or phrases from your first languages.", "Culture", "virtual", "free", "chill", "30 min", "deeper", "globe", "Use each new word in a sentence about your day."],
  ["Same-hour sunset call", "Watch the sky change on a call, even if you're in different time zones.", "Outdoors", "virtual", "free", "chill", "30 min", "deeper", "sunset", "Share one thing you're looking forward to this month."],
  ["Vision board night", "Collect images for the year ahead, then share your boards over a call.", "Creative", "virtual", "free", "chill", "1 hr", "meaningful", "star", "Add one thing you'd like to do together."],
  ["Letters to future us", "Write short notes to open in three months and read parts out loud.", "Talk", "virtual", "free", "chill", "40 min", "meaningful", "mail", "Include one prediction about where you'll both be."],
  ["Documentary and debate", "Watch a short documentary, then argue both sides over a call.", "Music & Movies", "virtual", "free", "chill", "2 hrs", "deeper", "clapperboard", "Switch sides for the last five minutes."],
  ["Virtual karaoke", "Share a karaoke track list and take turns performing with full commitment.", "Music & Movies", "virtual", "free", "adventurous", "45 min", "icebreaker", "mic", "Duet a song neither of you knows well."],
  ["Shared bucket list", "Fill a shared note with things you'd each love to try in your lifetime.", "Talk", "virtual", "free", "chill", "30 min", "deeper", "scroll-text", "Star the three that overlap."],
  ["Online board game night", "Play a digital board or card game and keep score in a shared note.", "Games", "virtual", "free", "moderate", "1 hr", "icebreaker", "dices", "Set a ridiculous prize before the first round."],
  ["Surprise delivery unboxing", "Order a small treat to each other's door and open them together on camera.", "Food", "virtual", "splurge", "chill", "1 hr", "meaningful", "gift", "Include a handwritten note and read it aloud."],
  ["Virtual tasting night", "Pick a drink or snack theme, taste on camera, and rank your favourites.", "Food", "virtual", "moderate", "chill", "90 min", "deeper", "wine", "Guess each other's rankings before revealing."],

  // ───────────── IN-PERSON ─────────────
  ["Coffee and evening walk", "Grab a drink and wander somewhere with a good view — no destination required.", "Outdoors", "in-person", "budget", "chill", "90 min", "icebreaker", "coffee", "Ask each other three questions you haven't asked yet."],
  ["Bowling", "Rent shoes, pick ridiculous nicknames and see who really has a hook shot.", "Games", "in-person", "moderate", "moderate", "90 min", "icebreaker", "trophy", "Loser buys the snacks."],
  ["Street food crawl", "Sample three stalls, one dish each, and share everything.", "Food", "in-person", "budget", "moderate", "2 hrs", "icebreaker", "pizza", "Rate every stop out of ten, then compare scores."],
  ["Arcade visit", "Trade tokens, chase high scores and win something silly.", "Games", "in-person", "moderate", "moderate", "2 hrs", "icebreaker", "gamepad-2", "Gift your best prize to the other person."],
  ["Sunset picnic", "Pack simple snacks, find a spot with open sky and stay until the colours fade.", "Outdoors", "in-person", "budget", "chill", "2 hrs", "deeper", "sunset", "Each bring one snack the other has never tried."],
  ["Cooking challenge", "Pick a mystery ingredient, cook separate dishes, then taste-test.", "Food", "in-person", "moderate", "moderate", "2 hrs", "deeper", "utensils", "Swap dishes halfway and finish each other's."],
  ["Explore somewhere new", "Pick a neighbourhood or trail neither of you knows and wander.", "Adventure", "in-person", "free", "moderate", "3 hrs", "icebreaker", "compass", "Photograph the most unexpected thing you find."],
  ["Market wander", "Browse stalls, taste samples and buy one small thing for each other.", "Food", "in-person", "budget", "chill", "90 min", "icebreaker", "shopping-bag", "Agree a spending limit before you split up."],
  ["Mini golf", "Play a round on a silly course with trick-shot rules.", "Games", "in-person", "moderate", "moderate", "90 min", "icebreaker", "flag", "Invent a bonus rule for every hole."],
  ["Hike to a viewpoint", "Pick a trail with a payoff view and bring water and snacks.", "Adventure", "in-person", "free", "adventurous", "3 hrs", "deeper", "mountain", "Keep phones in pockets until you reach the top."],
  ["Bike ride", "Cycle a scenic route and stop wherever looks interesting.", "Adventure", "in-person", "budget", "adventurous", "2 hrs", "deeper", "bike", "Each pick one stop without explaining why."],
  ["Pottery class", "Shape something imperfect together and fire it as a keepsake.", "Creative", "in-person", "splurge", "chill", "2 hrs", "deeper", "palette", "Make each other a mug and reveal it at the end."],
  ["Live music night", "Find a small venue, pick a spot near the front and stay for the encore.", "Music & Movies", "in-person", "moderate", "moderate", "3 hrs", "deeper", "music", "Guess the next song before it starts."],
  ["Open-air cinema", "Bring blankets and snacks to an outdoor screening.", "Music & Movies", "in-person", "moderate", "chill", "3 hrs", "deeper", "popcorn", "Rate the film out of ten before the credits end."],
  ["Museum or gallery visit", "Stroll through an exhibition and pick a favourite piece each.", "Culture", "in-person", "budget", "chill", "2 hrs", "deeper", "landmark", "Explain what your pick says about you."],
  ["Ice cream taste test", "Try three flavours each and crown a winner.", "Food", "in-person", "budget", "chill", "1 hr", "icebreaker", "ice-cream-cone", "Order the flavour you think the other will love."],
  ["Thrift-shop challenge", "Each find an outfit for the other under a tiny budget.", "Creative", "in-person", "budget", "moderate", "2 hrs", "icebreaker", "shopping-bag", "Wear it for the rest of the day."],
  ["Beach or lakeside day", "Swim, walk the shore and collect one souvenir each.", "Outdoors", "in-person", "budget", "moderate", "4 hrs", "deeper", "waves", "Build something ridiculous from what you find."],
  ["Night-sky stargazing", "Drive somewhere dark, bring blankets and a hot drink, and look up.", "Outdoors", "in-person", "free", "chill", "2 hrs", "meaningful", "telescope", "Take turns naming a hope for the year ahead."],
  ["Day trip", "Pick a town neither of you has visited and plan nothing except the route.", "Adventure", "in-person", "splurge", "adventurous", "8 hrs", "meaningful", "map", "Flip a coin to decide every turning."],
  ["Overnight camping", "Pitch a tent, cook outdoors and talk until the fire is out.", "Adventure", "in-person", "splurge", "adventurous", "24 hrs", "meaningful", "tent", "Each share one story you rarely tell."],
  ["Try a new cuisine", "Pick a cuisine neither of you has tried and order without overthinking.", "Food", "in-person", "moderate", "chill", "2 hrs", "icebreaker", "salad", "Let the other person order for you."],
  ["Karaoke bar", "Sign up for two songs each and cheer shamelessly.", "Music & Movies", "in-person", "moderate", "adventurous", "2 hrs", "icebreaker", "mic", "Pick each other's second song."],
  ["Photo walk", "Wander with your phones and capture the details nobody else notices.", "Creative", "in-person", "free", "chill", "2 hrs", "icebreaker", "camera", "Choose your three favourite photos of each other's and say why."],
  ["Board game cafe", "Choose from a wall of games and learn something new together.", "Games", "in-person", "budget", "chill", "2 hrs", "icebreaker", "dices", "Pick a game neither of you has played."],
  ["Volunteer together", "Spend a morning helping out at a community project.", "Culture", "in-person", "free", "moderate", "3 hrs", "meaningful", "hand-heart", "Talk about why this cause matters to you."],
  ["Bookstore date", "Browse the shelves and each pick a book for the other.", "Culture", "in-person", "budget", "chill", "90 min", "deeper", "book-open", "Write a one-line inscription inside."],
  ["Sunrise breakfast", "Meet early, catch the sunrise and eat somewhere cosy afterwards.", "Food", "in-person", "budget", "chill", "2 hrs", "deeper", "sunrise", "Describe what a perfect morning looks like to you."],
  ["Go-kart racing", "Strap in and race for bragging rights.", "Adventure", "in-person", "moderate", "adventurous", "90 min", "icebreaker", "flame", "The winner picks dessert."],
  ["Fancy dinner", "Dress up, book somewhere special and take your time over the menu.", "Food", "in-person", "splurge", "chill", "2 hrs", "meaningful", "utensils", "No phones on the table — only conversation."],
  ["Paint night", "Follow a guided painting class and compare your masterpieces.", "Creative", "in-person", "moderate", "chill", "2 hrs", "deeper", "palette", "Title each other's painting."],
  ["Spa afternoon", "Book a calm session together — sauna, steam or a simple soak.", "Wellness", "in-person", "splurge", "chill", "3 hrs", "deeper", "flower-2", "Share one thing you're letting go of this month."],
  ["Dance class", "Learn salsa, swing or anything else with a patient teacher.", "Creative", "in-person", "moderate", "adventurous", "90 min", "deeper", "sparkles", "Teach the first step to a friend afterwards."],

  // ───────────── CAMPUS & KENYAN STREET FOOD (added in the Pamoja update) ─────────────
  // Street-food rows: only the four foods the project owner named. More foods
  // are proposed in the README and wait for approval before being added.
  ["Smocha date", "Grab a smocha — chapati wrapped around a smoked sausage and kachumbari — from your favourite street vendor and eat it on the go.", "Food", "in-person", "budget", "chill", "30 min", "icebreaker", "sandwich", "Each rate it out of 10, then defend your score."],
  ["Mutura run", "Try mutura (also written mtura), the grilled street sausage sold at roadside stalls. Not for you? A smokie works just as well.", "Food", "in-person", "budget", "chill", "30 min", "icebreaker", "flame", "Guess what the other will say before they take the first bite."],
  ["Rolex roll-up", "Order a rolex — a fried egg rolled up in a hot chapati — and share one between you.", "Food", "in-person", "budget", "chill", "30 min", "icebreaker", "utensils", "Name your own secret add-on: what would make your perfect rolex?"],
  ["Mayai boilo break", "Pick up some mayai boilo (boiled eggs) with a pinch of salt and a little kachumbari, and snack while you walk.", "Food", "in-person", "free", "chill", "20 min", "icebreaker", "egg", "Race to peel yours first, loser asks the next question."],
  ["Street-food showdown", "Taste a smocha, mutura, a rolex and mayai boilo in one outing, then crown a champion together.", "Food", "in-person", "budget", "moderate", "90 min", "deeper", "trophy", "Make a final ranking and compare: how close were you?"],
  ["Library study date", "Pick a quiet corner of the campus or school library, work in silence, then compare notes over a short break.", "Culture", "in-person", "free", "chill", "2 hrs", "icebreaker", "library", "Swap one useful study tip you each swear by."],
  ["Golden-hour campus walk", "Wander the campus or school grounds at sunset and show each other your favourite hidden spot.", "Outdoors", "in-person", "free", "chill", "45 min", "icebreaker", "footprints", "Take one photo of the view and keep it as your first shared memory."],
  ["Matatu mystery route", "Hop on a matatu route neither of you has taken and get off somewhere new. Go in daylight and tell a friend your plan.", "Adventure", "in-person", "budget", "adventurous", "3 hrs", "deeper", "bus", "Let the conductor pick your stop — then find the best snack nearby."],
  ["Clubs fair crawl", "Visit two club or society stalls neither of you has joined and sign up for the most surprising one.", "Culture", "in-person", "free", "moderate", "1 hr", "icebreaker", "users", "Each pick a club for the other and explain why it suits them."],
  ["Open-mic night", "Catch a campus open-mic, poetry or talent night and cheer loudest for the bravest act.", "Music & Movies", "in-person", "free", "chill", "2 hrs", "deeper", "mic", "Whisper your honest mini-review of each act."],
  ["Pitch-side kickabout", "Watch a campus match or start a relaxed kickabout or basketball shootout with friends.", "Games", "in-person", "free", "moderate", "90 min", "icebreaker", "trophy", "Loser of the first round picks the next activity."],
  ["Mitumba style swap", "Set a small budget and each pick an outfit for the other from a second-hand (mitumba) stall.", "Creative", "in-person", "budget", "moderate", "90 min", "icebreaker", "shirt", "Wear the pick for a photo, and keep the best find."],
  ["Shillings-only date plan", "Agree on a tiny budget, then plan the best possible date inside it. Creativity beats cash.", "Talk", "in-person", "free", "chill", "1 hr", "icebreaker", "wallet", "Present your plans like a pitch and vote on the winner."],
  ["Sunrise jog or walk", "Start the day early with an easy loop around campus or your estate, then stretch and chat.", "Wellness", "in-person", "free", "moderate", "45 min", "deeper", "sun-medium", "No phones until you reach the end of the loop."],
  ["Karura Forest day", "Spend a morning on the trails at Karura Forest, or any green park near you, with water and a light snack.", "Outdoors", "in-person", "budget", "moderate", "3 hrs", "deeper", "trees", "Find the quietest spot and share one thing you are looking forward to."],
  ["Ngong Hills sunrise hike", "Take a group hike up Ngong Hills for the view. Go with friends, bring water and set out early.", "Adventure", "in-person", "budget", "adventurous", "4 hrs", "meaningful", "mountain-snow", "At the top, each say one goal for the semester."],
  ["Coast weekend with friends", "Plan a group weekend at the coast: the beach, Fort Jesus and an evening walk by the sea.", "Adventure", "in-person", "splurge", "adventurous", "2 days", "meaningful", "waves", "Each plan one surprise stop and keep it secret."],
  ["Study-with-me call", "Revise together on a video call: 25 focused minutes, 5 minutes of chat, repeat.", "Culture", "virtual", "free", "chill", "2 hrs", "icebreaker", "timer", "Use every break for one non-school question."],
  ["Voice-note night", "Swap voice notes instead of texts for an evening and talk about your day in your own words.", "Talk", "virtual", "free", "chill", "1 hr", "deeper", "headphones", "End with a goodnight voice note and a one-word summary of the day."],
  ["High-school memories swap", "Trade your funniest school stories: prefects, assembly, boarding life, KCSE-season survival tips.", "Talk", "virtual", "free", "chill", "45 min", "icebreaker", "graduation-cap", "Rate each other's story as detention, fine or legendary."],
  ["Campus trivia face-off", "Quiz each other on campus and school lore: lecturers, hostel legends, slang and local news.", "Games", "virtual", "free", "moderate", "45 min", "icebreaker", "brain-circuit", "Write one trick question for the other."],
  ["Sheng vs. Swahili vs. English", "Teach each other your favourite slang and see who can use it most naturally in a short chat.", "Culture", "virtual", "free", "chill", "30 min", "icebreaker", "message-circle", "Invent a brand-new word and use it for the rest of the week."],
  ["Commute playlist swap", "Send each other a playlist made for your next bus or matatu ride and listen at the same time.", "Music & Movies", "virtual", "free", "chill", "1 hr", "icebreaker", "music", "Guess why the other picked each track."],
  ["Shared laptop movie night", "Stream the same film on separate devices, call in and pause to react to the best scenes.", "Music & Movies", "virtual", "free", "chill", "2 hrs", "deeper", "laptop", "Pick the film by each nominating one, then flip a coin."],
  ["Cinema at the mall", "Catch a new movie on the big screen, one of the pricier options but worth it now and then.", "Music & Movies", "in-person", "moderate", "chill", "3 hrs", "deeper", "ticket", "Say your honest rating before you look it up."],

  // ───────────── KENYAN STREET FOOD ─────────────
  ["Chipo run", "Grab a bag of chipo (fries) from your favourite stall — the ones fried fresh, served with kachumbari and chilli sauce.", "Food", "in-person", "free", "chill", "30 min", "icebreaker", "french-fries", "Rate: soggy or crispy? Whose stall wins?"],
  ["Bhajia stop", "Find a bhajia stall and snack on the deep-fried potato slices while you catch up — best when still hot and salted.", "Food", "in-person", "free", "chill", "20 min", "icebreaker", "leaf", "Who can eat the most without complaining about the oil?"],
  ["Samochapo feast", "Order a samochapo — samosa folded inside a chapati — and judge whether the samosa-to-chapati ratio is right.", "Food", "in-person", "budget", "chill", "30 min", "icebreaker", "sandwich", "Invent your own samochapo rating system (filling, fold, chilli level)."],
  ["Smocha vs samochapo debate", "Taste a smocha (smoked sausage + chapati) and a samochapo (samosa + chapati) side by side and settle the debate.", "Food", "in-person", "budget", "moderate", "45 min", "icebreaker", "trophy", "Make a bracket — winner gets to pick the next street food."],
  ["Maembe ya chilli date", "Buy maembe ya chilli (ripe mango slices dusted with chilli and salt) from a street vendor and eat while walking.", "Food", "in-person", "free", "chill", "20 min", "icebreaker", "citrus", "Who copes better with the heat — honest answers only."],
  ["Nanasi ya chilli stop", "Grab nanasi ya chilli (pineapple with chilli and salt) — tangy, sweet, spicy and impossible to eat just one piece.", "Food", "in-person", "free", "chill", "15 min", "icebreaker", "citrus", "Score it out of ten on sweetness, heat and freshness."],
  ["Chapo beans sit-down", "Find a mama mboga joint and share a plate of chapo beans — chapati with thick beans stew, the definitive campus lunch.", "Food", "in-person", "budget", "chill", "45 min", "deeper", "utensils", "Agree: best chapo beans on or near campus. Where?"],
  ["Chapo ndengu lunch", "Order chapo ndengu (chapati + green grams) — a filling, budget-friendly combo that keeps you going through afternoon units.", "Food", "in-person", "budget", "chill", "45 min", "icebreaker", "leaf", "Have you ever swapped ndengu for another stew? What worked?"],
  ["Chapo waru stew bowl", "Try chapo waru — chapati with potato stew (waru = potato in Kikuyu) — a Kenyan comfort classic most campuses have nearby.", "Food", "in-person", "budget", "chill", "45 min", "icebreaker", "bowl", "Rank it: chapo beans vs chapo ndengu vs chapo waru. Final answer."],
  ["Breaklunch run", "You skipped breakfast (again), so now it's breaklunch — a combined breakfast-lunch eaten at noon. Find the most epic plate.", "Food", "in-person", "budget", "moderate", "1 hr", "icebreaker", "sun", "What would your ultimate breaklunch plate look like? Design it."],
  ["Lunchsupper combo", "Classes ran late, it's 5 pm and you haven't eaten properly since morning. Find somewhere that does a full lunchsupper (or superlunch).", "Food", "in-person", "budget", "moderate", "1 hr", "deeper", "moon", "What is the longest you have gone without eating due to campus chaos?"],
  ["Bike ride together", "Hire bikes or use a bike-share and ride a relaxed route — through a park, along the river, or just wherever the road goes.", "Adventure", "in-person", "budget", "adventurous", "2 hrs", "deeper", "bike", "Each pick one stop without explaining why until you get there."],
  ["Boda boda tour", "Hire a boda boda each (or ride pillion) and ask the rider to take you to their favourite quiet spot in the neighbourhood.", "Adventure", "in-person", "budget", "adventurous", "1 hr", "deeper", "bike", "No phones. Just take in what you see and talk about it after."],

  // ───────────── CAMPUS LIFE ─────────────
  ["Class imebounce celebration", "Your lecture got cancelled last-minute — class imebounce! Use the freed hour for something spontaneous instead of doomscrolling.", "Culture", "in-person", "free", "chill", "1 hr", "icebreaker", "party-popper", "What is the best thing you have done with a surprise free period?"],
  ["CAT survival debrief", "After a Continuous Assessment Test, find somewhere quiet and debrief honestly — what killed you, what surprised you, what you are not repeating.", "Talk", "in-person", "free", "chill", "45 min", "deeper", "file-text", "Who is the tegemeo wa class (the one the class is counting on) — and do they know it?"],
  ["Formation prep session", "Before an exam, run a 'formation' — a tactical session where you agree who covers which topic and can help who, no judgment.", "Talk", "in-person", "free", "moderate", "1 hr", "deeper", "users", "What is the most creative formation strategy your class has ever pulled off?"],
  ["Lec mrazi survival story swap", "Every campus has a lec mrazi — the lecturer who lives to scare the class. Swap your best (worst) stories and decide who has it hardest.", "Talk", "in-person", "free", "chill", "30 min", "icebreaker", "zap", "What is the most legendary scare tactic you have personally witnessed?"],
  ["Rapping lec appreciation moment", "If your campus has a lecturer who drops bars, raps through the notes or freestyles definitions — this is for them. Recreate your favourite moment.", "Culture", "in-person", "free", "chill", "20 min", "icebreaker", "mic", "Which lecturer would actually survive a rap battle — and who would they destroy?"],
  ["Doomscroll lec bingo", "Some lecturers scroll the PDF and call it teaching. Play silent bingo: spot the patterns — same slide twice, skipped section, 'as I was saying'.", "Games", "in-person", "free", "chill", "1 hr", "icebreaker", "scroll", "What is the longest you have sat in a lecture and genuinely learned nothing?"],
  ["Class group chat roast", "Every class WhatsApp group has the same archetypes. Roast each other by acting them out: the one who never talks, the one who sends memes, the class rep with the ambush lessons message.", "Games", "in-person", "free", "moderate", "30 min", "icebreaker", "message-square", "Which type are you — honest self-assessment, no excuses."],
  ["Tegemeo wa class moment", "Be the tegemeo (the class's hope) — help someone understand a unit you are strong in, then swap. No showing off, just genuine teaching.", "Culture", "in-person", "free", "chill", "1 hr", "meaningful", "graduation-cap", "What subject would you confidently teach to the whole class right now?"],
  ["Free period hangout", "You finally have a gap between units with no task due. No plans, no studying — just exist somewhere on campus and talk.", "Culture", "in-person", "free", "chill", "1 hr", "icebreaker", "coffee", "What would your ideal free hour on campus include if money was no object?"],
];

export const ACTIVITIES = ROWS.map((row, index) => {
  const [title, description, category, mode, budget, energy, duration, stage, icon, twist] = row;
  return {
    id: `act-${String(index + 1).padStart(2, "0")}`,
    title, description, category, mode, budget, energy, duration, stage, icon, twist,
  };
});

const BY_ID = new Map(ACTIVITIES.map((activity) => [activity.id, activity]));

/** @returns {object|null} the activity with that id, or null if unknown. */
export function getActivityById(id) {
  return BY_ID.get(id) ?? null;
}
