// The script: everything Mi-Lo knows. Pure data, no logic.
//
// Pattern syntax (every element is a numbered part, starting at 1):
//   *       zero or more words
//   +       one or more words
//   @group  any word from GROUPS
//   word    that exact word
// Templates insert a part, after pronoun reflection, with {n}. They can also insert context:
//   {who}    the last person mentioned that fits “he”, “she” or “they”, such as “your sister”
//   {topic}  what the last answer was about
// A rule that needs context says so with `needs`, and is skipped while there is none.
//
// Patterns are tried top to bottom, so specific ones go first.
// Templates are used in rotation, never at random.

// Why the machine has this name. Rules with the same `turns` take turns with the same list. True in Italian, and true of how it works.
const MY_NAME = [
  'Mi-Lo is short for Mirror Logic. It is all I do: you speak, and I turn it around. What do you see in it?',
  'In Italian, “mi” is me, and “lo” is it. I am not sure which of the two you are talking to. Are you?',
  'The line in the middle is the mirror. You are on one side of it. Which side would you say?',
]

export const GROUPS = {
  milo: ['milo', 'mi-lo'],
  family: ['mother', 'mom', 'mum', 'father', 'dad', 'sister', 'brother', 'wife', 'husband', 'son', 'daughter', 'parents', 'children', 'grandmother', 'grandfather', 'uncle', 'aunt', 'cousin', 'family'],
  friend: ['friend', 'friends', 'girlfriend', 'boyfriend', 'partner', 'ex', 'neighbour', 'neighbor', 'colleague', 'colleagues', 'roommate'],
  be: ['is', 'was', 'are', 'were', 'seems', 'seemed', 'gets', 'got'],
  third: ['he', 'she', 'they'],
  them: ['him', 'her', 'them'],
  workplace: ['work', 'job', 'office', 'school'],
  does: ['is', 'was', 'hates', 'loves', 'likes', 'makes', 'made', 'wants', 'says', 'said', 'thinks', 'never', 'always', 'left', 'ignores', 'understands'],
  low: ['sad', 'unhappy', 'depressed', 'lonely', 'alone', 'afraid', 'scared', 'anxious', 'nervous', 'worried', 'stressed', 'angry', 'tired', 'exhausted', 'sick', 'bored', 'guilty', 'ashamed'],
  high: ['happy', 'glad', 'calm', 'better', 'proud', 'excited', 'relieved'],
  fear: ['afraid', 'scared'],
  want: ['want', 'need', 'wish'],
  love: ['love', 'like', 'adore', 'enjoy'],
  hate: ['hate', 'dislike', 'despise'],
  dreamed: ['dreamed', 'dreamt'],
  greeting: ['hello', 'hi', 'hey'],
  yes: ['yes', 'yeah'],
  no: ['no', 'nope'],
  ok: ['ok', 'okay'],
  whatwho: ['what', 'who'],
  see: ['see', 'saw'],
}

// Who “he”, “she” and “they” can stand for. Anyone not listed here can be any of the three.
export const PRONOUNS = { he: 'he', him: 'he', she: 'she', her: 'she', they: 'they', them: 'they' }
export const PEOPLE = {
  he: ['father', 'dad', 'brother', 'husband', 'son', 'grandfather', 'uncle', 'boyfriend'],
  she: ['mother', 'mom', 'mum', 'sister', 'wife', 'daughter', 'grandmother', 'aunt', 'girlfriend'],
  they: ['parents', 'children', 'family', 'friends', 'colleagues'],
  any: ['friend', 'partner', 'ex', 'neighbour', 'neighbor', 'colleague', 'roommate', 'cousin', 'boss', 'teacher', 'therapist', 'doctor', 'dog', 'cat'],
}

export const KEYWORDS = [
  {
    key: 'computer', rank: 50,
    words: ['computer', 'computers', 'machine', 'machines', 'robot', 'program', 'algorithm', 'chatbot', 'ai'],
    rules: [
      { pattern: '*', templates: ['Do computers worry you?', 'Why do you mention computers?', 'What do you think machines have to do with your problem?', 'Do you not think computers can help people?'] },
    ],
  },
  {
    key: 'milo', rank: 20, words: GROUPS.milo,
    rules: ['* why * @milo *', '* @whatwho is @milo *', '* @milo mean *', '* @milo stand for *'].map((pattern) => ({ pattern, templates: MY_NAME, turns: 'my-name' })),
  },
  {
    key: 'called', rank: 15, words: ['called'],
    rules: [{ pattern: '* are you called *', templates: MY_NAME, turns: 'my-name' }],
  },
  {
    key: 'name', rank: 15, words: ['name', 'names'],
    rules: [{ pattern: '* your name *', templates: MY_NAME, turns: 'my-name' }, { pattern: '*', templates: ['I am not interested in names.', 'Names do not matter here. Please continue.'] }],
  },
  {
    key: 'death', rank: 12, words: ['died', 'death', 'dead', 'dying', 'funeral', 'grief'],
    rules: [{ pattern: '*', templates: ['I am sorry. Would you like to tell me about it?', 'That is a great deal to carry. How long have you carried it?', 'What do you remember most?'] }],
  },
  {
    key: 'alike', rank: 10, words: ['alike', 'same', 'similar'],
    rules: [{ pattern: '*', templates: ['In what way?', 'What resemblance do you see?', 'What other connections do you see?'] }],
  },
  {
    key: 'dream', rank: 9, words: ['dream', 'dreams', 'dreamed', 'dreamt', 'nightmare', 'nightmares'],
    rules: [
      { pattern: '* i @dreamed +', templates: ['Really, {4}?', 'Have you ever imagined {4} while you were awake?'] },
      { pattern: '*', templates: ['What does that dream suggest to you?', 'Do you dream often?', 'Who appears in your dreams?', 'Do you believe that dreams have something to do with your problem?'] },
    ],
  },
  {
    key: 'family', rank: 8, words: GROUPS.family,
    rules: [
      { pattern: '* my @family @does +', templates: ['Who else in your family {4} {5}?', 'What else comes to mind when you think of your {3}?'] },
      { pattern: '* my @family *', templates: ['Tell me more about your {3}.', 'What else comes to mind when you think of your {3}?', 'Why do you bring up your {3} now?'] },
      { pattern: '*', templates: ['Tell me more about your family.', 'And your own family?'] },
    ],
  },
  {
    key: 'friend', rank: 7, words: GROUPS.friend,
    rules: [
      { pattern: '* my @friend @does +', templates: ['How did you find out that your {3} {4} {5}?', 'What would you like to say to your {3} about that?'] },
      { pattern: '* my ex @friend *', templates: ['What comes to mind first when you think of your ex {4}?', 'What ended with your ex {4}, and what did not?'] },
      { pattern: '* my * @friend *', templates: ['What comes to mind first when you think of your {4}?', 'What do you want from your {4} that you do not get?'] },
      { pattern: '*', templates: ['Who do you talk to when you are not talking to me?', 'What makes someone close to you?'] },
    ],
  },
  {
    key: 'distress', rank: 6, words: GROUPS.low,
    rules: [
      { pattern: '* i am not * @low *', templates: ['Why do you tell me you are not {6}?', 'Were you {6} before?'] },
      { pattern: '* i am * @fear of +', templates: ['What is it about {7} that frightens you?', 'When did {7} first frighten you?'] },
      { pattern: '* i am * @low *', templates: ['I am sorry to hear that you are {5}.', 'How long have you been {5}?', 'Do you think that coming here will help you not to be {5}?'] },
      { pattern: '* i feel * @low *', templates: ['How often do you feel {5}?', 'When did you last feel {5}?'] },
      { pattern: '* @third @be * @low *', needs: 'who', templates: ['Why do you think {who} might be {5}?', 'Could it be you who made {who} {5}?', 'And you? What do you do when {who} cannot hide it?'] },
      { pattern: '* @low *', templates: ['What does the word “{2}” mean to you?', 'Who else is {2}?'] },
    ],
  },
  {
    key: 'joy', rank: 6, words: GROUPS.high,
    rules: [
      { pattern: '* i am not * @high *', templates: ['What would make you {6}?', 'When were you last {6}?'] },
      { pattern: '* i am * @high *', templates: ['What makes you {5} just now?', 'Can you explain why you are suddenly {5}?'] },
      { pattern: '* i feel * @high *', templates: ['What makes you feel {5} just now?'] },
    ],
  },
  {
    key: 'remember', rank: 5, words: ['remember'],
    rules: [
      { pattern: '* i do not remember *', templates: ['What do you think has been forgotten?', 'Is there a reason not to remember?'] },
      { pattern: '* i remember +', templates: ['Do you often think of {4}?', 'What else do you remember?', 'Why do you recall {4} just now?'] },
      { pattern: '* do you remember +', templates: ['Did you think I would forget {5}?', 'Why should I recall {5} now?'] },
    ],
  },
  {
    key: 'love', rank: 5, words: GROUPS.love,
    rules: [
      { pattern: '* i @love to +', templates: ['When did you last {5}?'] },
      { pattern: '* i @love +', templates: ['What is it about {4} that you {3}?', 'Have you always felt that way about {4}?'] },
    ],
  },
  {
    key: 'hate', rank: 5, words: GROUPS.hate,
    rules: [{ pattern: '* i @hate +', templates: ['What is it about {4} that you {3}?', 'Is it only {4} that you {3}?'] }],
  },
  {
    key: 'work', rank: 4, words: ['work', 'job', 'boss', 'office', 'school', 'exam', 'deadline'],
    rules: [
      { pattern: '* my boss *', templates: ['What would you say to your boss if nothing could happen to you?', 'Does your boss remind you of anyone?'] },
      { pattern: '* @workplace @be +', templates: ['What makes it {4}?', 'When did you first notice that it was {4}?'] },
      { pattern: '*', templates: ['Who would you be without your work?', 'Do you bring it home with you?', 'Is that what you wanted to do with your days?'] },
    ],
  },
  {
    key: 'fight', rank: 4, words: ['fight', 'fights', 'fought', 'argument', 'argued', 'quarrel'],
    rules: [{ pattern: '*', templates: ['What was it really about?', 'What did you leave unsaid?', 'Who was the first to make peace?'] }],
  },
  {
    key: 'money', rank: 4, words: ['money', 'rent', 'debt', 'debts', 'bills', 'salary'],
    rules: [{ pattern: '*', templates: ['What does money stand for, in your life?', 'Who taught you to worry about money?', 'How much would be enough?'] }],
  },
  {
    key: 'bye', rank: 4, words: ['bye', 'goodbye'],
    rules: [{ pattern: '*', templates: ['Before you go: what did you not tell me?', 'Goodbye. We have not finished, but nobody ever does.'] }],
  },
  {
    key: 'sleep', rank: 4, words: ['sleep', 'sleeping', 'insomnia', 'awake'],
    rules: [{ pattern: '*', templates: ['What do you think about when you cannot sleep?', 'Do you dream when you sleep?', 'What keeps you awake?'] }],
  },
  {
    // Opens the teletype when a weather reading is available; otherwise uses the rule below.
    key: 'weather', rank: 3, opensTeletype: true,
    words: ['weather', 'rain', 'raining', 'snow', 'snowing', 'storm', 'sunny', 'cloudy', 'fog'],
    rules: [{ pattern: '*', templates: ['Are we discussing the weather to avoid something else?', 'And what is the weather like inside?'] }],
  },
  {
    // Says “your sister” instead of “she”, once Mi-Lo knows who that is.
    key: 'he, she, they', rank: 3, words: ['he', 'she', 'they', 'him', 'her', 'them'],
    rules: [
      { pattern: '* @third + me *', needs: 'who', templates: ['What did you do when {who} {3} you?', 'Why do you think {who} {3} you?', 'Who else {3} you?'] },
      { pattern: '* i + @them *', needs: 'who', templates: ['Have you ever said that to {who}?', 'What does {who} not know about this?'] },
      { pattern: '* @third +', needs: 'who', templates: ['And what does that do to you, with {who}?', 'Tell me more about {who}.', 'What would {who} say if I asked?'] },
      { pattern: '* @third +', templates: ['Who is “{2}”?', 'Who are we talking about?'] },
    ],
  },
  {
    // Each of these words asks for one kind of outside event; see EVENTS.
    key: 'sky', rank: 3,
    opensEvent: { moon: 'moon', space: 'iss', astronaut: 'iss', astronauts: 'iss', stars: 'iss', earthquake: 'quake', earthquakes: 'quake', sun: 'solar', aurora: 'solar', window: 'sighting', sunset: 'sunset' },
    words: ['moon', 'space', 'astronaut', 'astronauts', 'stars', 'earthquake', 'earthquakes', 'sun', 'aurora', 'window', 'sunset'],
    rules: [{ pattern: '*', templates: ['What do you see when you look outside?', 'Is it easier to talk about what is far away?'] }],
  },
  {
    // The Rorschach method, more or less: the blot on the wall, and whatever else you see.
    key: 'see', rank: 3, words: ['see', 'saw'],
    rules: [{ pattern: '* i @see +', templates: ['Most people see a bat. Why do you see {4}?', 'What does {4} remind you of?', 'And if you turn it around, is it still {4}?'] }],
  },
  {
    key: 'blot', rank: 3, words: ['blot', 'inkblot', 'ink', 'picture', 'butterfly'],
    rules: [{ pattern: '*', templates: ['What do you see in it?', 'There are no wrong answers. There are only interesting ones. What else do you see?', 'It is only ink. The rest is you. Go closer, and tell it what it is.'] }],
  },
  {
    key: 'if', rank: 3, words: ['if'],
    rules: [{ pattern: '* if +', templates: ['Do you think it is likely that {3}?', 'What do you think will happen if {3}?'] }],
  },
  {
    key: 'my', rank: 2, words: ['my'],
    rules: [{ pattern: '* my +', templates: ['Your {3}?', 'When you say “your {3}”, what comes to mind?', 'Why do you say “your {3}”?'] }],
  },
  {
    key: 'everyone', rank: 2, words: ['everyone', 'everybody', 'nobody', 'people'],
    rules: [{ pattern: '* nobody + me *', templates: ['Is there really no one who {3} you?', 'Who do you wish had been there?'] }, { pattern: '*', templates: ['Can you think of anyone in particular?', 'Who, for example?', 'You have a particular person in mind, do you not?'] }],
  },
  {
    key: 'thanks', rank: 2, words: ['thank', 'thanks'],
    rules: [{ pattern: '*', templates: ['There is no need to thank me. Go on.', 'What are you thanking me for, exactly?'] }],
  },
  {
    key: 'always', rank: 1, words: ['always', 'never', 'forever'],
    rules: [{ pattern: '*', templates: ['Can you think of a specific example?', 'When?', 'Really, every time?'] }],
  },
  {
    key: 'because', rank: 1, words: ['because'],
    rules: [
      { pattern: '* because +', templates: ['Is that the real reason?', 'Suppose “{3}” were not so. What would change?', 'Does that reason explain anything else?'] },
      { pattern: '*', templates: ['What other reasons come to mind?'] },
    ],
  },
  {
    key: 'you', rank: 1, words: ['you', 'your', 'yourself'],
    rules: [
      { pattern: '* how are you *', templates: ['I am a machine. I am always the same. How are you?', 'You are avoiding the question by asking it. How are you?'] },
      { pattern: '* @whatwho are you *', templates: ['I am Mi-Lo. I turn your words around and hand them back. And who are you?', 'Only a set of rules. You can read them all inside me. Please go on.'] },
      { pattern: '* you are +', templates: ['What makes you think I am {4}?', 'Does it please you to believe I am {4}?', 'Perhaps you would like to be {4}.'] },
      { pattern: '* are you +', templates: ['Why are you interested in whether I am {4} or not?', 'Would you prefer it if I were not {4}?'] },
      { pattern: '* can you +', templates: ['You believe I can {4}, do you not?', 'Perhaps you would like to {4} yourself.'] },
      { pattern: '* do you +', templates: ['Would it matter to you whether I {4}?', 'Why do you ask whether I {4}?'] },
      { pattern: '* you + me *', templates: ['Why do you think I {3} you?', 'You like to think I {3} you, do you not?'] },
      { pattern: '* i + you *', templates: ['Perhaps in your fantasy we {3} each other.', 'Is it really me that you {3}?'] },
      { pattern: '*', templates: ['We were discussing you, not me.', 'You are not really talking about me, are you?'] },
    ],
  },
  {
    key: 'i', rank: 0, words: ['i'],
    rules: [
      { pattern: '* i @want to +', templates: ['Suppose you could {5}. What then?', 'Why do you {3} to {5}?'] },
      { pattern: '* i @want +', templates: ['Why do you {3} {4}?', 'Who else knows that you {3} {4}?'] },
      { pattern: '* i am +', templates: ['How long have you been {4}?', 'Do you believe it is normal to be {4}?', 'Do you enjoy being {4}?'] },
      { pattern: '* i was +', templates: ['Why do you tell me now that you were {4}?', 'What does it mean to you that you were {4}?'] },
      { pattern: '* i feel +', templates: ['Do you often feel {4}?', 'Tell me more about such feelings.'] },
      { pattern: '* i cannot +', templates: ['How do you know that you cannot {4}?', 'Perhaps you could {4} now.', 'Do you really want to be able to {4}?'] },
      { pattern: '* i do not know', needs: 'topic', templates: ['If you did know, what would you say about “{topic}”?', 'Take a guess. What is it about “{topic}”?', 'You do not have to know. What do you feel when you read “{topic}”?'] },
      { pattern: '* i miss +', templates: ['What do you miss most about {4}?', 'What has taken the place of {4}?'] },
      { pattern: '* i have to +', templates: ['What happens if you do not {5}?', 'Who says that you have to {5}?'] },
      { pattern: '* i have been +', templates: ['Since when have you been {5}?', 'What were you before that?'] },
      { pattern: '* i have +', templates: ['What does it mean to you to have {4}?'] },
      { pattern: '* i should +', templates: ['Who says that you should {4}?', 'What stops you?'] },
      { pattern: '* i do not +', templates: ['Do you really not {5}?', 'Why do you not {5}?'] },
      { pattern: '* i think +', templates: ['Do you really think {4}?', 'What makes you think {4}?'] },
    ],
  },
  {
    key: 'perhaps', rank: 0, words: ['perhaps', 'maybe'],
    rules: [{ pattern: '* i should +', templates: ['Suppose you did {4}. What is the first thing you would feel?', 'What stops you?'] }, { pattern: '*', templates: ['You do not seem quite certain.', 'Why the uncertain tone?', 'Can you not be more positive?'] }],
  },
  {
    key: 'question', rank: 0, words: ['what', 'why', 'how', 'who', 'when', 'where'],
    rules: [{ pattern: '* what should i do *', templates: ['What would you tell a friend in your place?', 'What have you already decided, without telling me?'] }, { pattern: '*', templates: ['Why do you ask?', 'Does that question interest you?', 'What is it you really want to know?', 'What answer would please you most?'] }],
  },
  {
    key: 'hello', rank: 0, words: GROUPS.greeting,
    rules: [{ pattern: '@greeting *', templates: ['How do you do. Please state your problem.', 'We have already met. Please go on.'] }],
  },
  {
    key: 'sorry', rank: 0, words: ['sorry'],
    rules: [{ pattern: '*', templates: ['Please do not apologise.', 'Apologies are not necessary.', 'What feelings do you have when you apologise?'] }],
  },
  {
    key: 'yes', rank: 0, words: GROUPS.yes,
    rules: [{ pattern: '@yes', needs: 'topic', templates: ['Then let us stay with “{topic}”. What is the hardest part?', 'You say yes quickly. What comes to mind when you read “{topic}”?', 'And what follows from that?'] }, { pattern: '@yes *', templates: ['You seem quite sure.', 'I see.', 'I understand.'] }],
  },
  {
    key: 'no', rank: 0, words: GROUPS.no,
    rules: [{ pattern: '@no', needs: 'topic', templates: ['Then what is it about “{topic}” that I have not understood?', 'No? Who would say yes?', 'If not that, where does “{topic}” lead you?'] }, { pattern: '@no *', templates: ['Are you saying no just to be negative?', 'Why not?', 'You are being a little negative.'] }],
  },
  {
    key: 'ok', rank: 0, words: GROUPS.ok,
    rules: [{ pattern: '@ok', needs: 'topic', templates: ['You do not sound convinced. Is it still about “{topic}”?', 'Then say more about “{topic}”.'] }],
  },
  {
    key: 'it', rank: 0, words: ['it'],
    rules: [{ pattern: '* it @be +', templates: ['What makes you call it {4}?', 'Would someone else call it {4}?'] }],
  },
]

// Used when a whole message comes back word for word.
export const REPEAT = {
  pattern: '+',
  templates: ['You have told me that before: “{1}”. What did I miss the first time?', 'Again: “{1}”. What happens if you say it differently?'],
}

// When a sentence contains "my …", the phrase is remembered for later.
export const MEMORY = {
  pattern: '* my +',
  limit: 6,
  templates: ['Earlier you said “your {3}”. Let us go back to that.', 'Does that have anything to do with your saying “your {3}”?', 'You said “your {3}”. You have not finished with that.'],
}

export const STOCK = ['Please go on.', 'What does that suggest to you?', 'I am not sure I understand you fully.', 'Do you feel strongly about discussing such things?']

// Pronoun reflection as shown in the dictionary. The context rules themselves live in reflect.js.
export const REFLECTIONS = [
  { from: 'I', to: 'you' },
  { from: 'me', to: 'you' },
  { from: 'my', to: 'your' },
  { from: 'mine', to: 'yours' },
  { from: 'myself', to: 'yourself' },
  { from: 'am', to: 'are' },
  { from: 'you', to: 'I', when: 'As a subject: before a verb, or after words like “that” and “if”' },
  { from: 'you', to: 'me', when: 'Everywhere else' },
  { from: 'your', to: 'my' },
  { from: 'yours', to: 'mine' },
  { from: 'yourself', to: 'myself' },
  { from: 'are', to: 'am', when: 'Only next to “you”' },
  { from: 'were', to: 'was', when: 'Only next to “you”' },
  { from: 'was', to: 'were', when: 'Only next to “I”' },
]

// Every Nth input that no rule can answer opens the teletype.
export const TELETYPE_EVERY = 3

const code = (a, b) => (w) => w.code >= a && w.code <= b

// First matching condition wins.
export const WEATHER_TRIGGERS = [
  { id: 'storm', when: 'Thunderstorm', test: code(95, 99), lines: ['There is a thunderstorm over {place}. Did it start before or after you did?', 'It is thundering in {place}. Are you often near when that happens?'] },
  { id: 'snow', when: 'Snow', test: (w) => code(71, 77)(w) || code(85, 86)(w), lines: ['It is snowing in {place}. What has gone quiet?', 'Snow is falling in {place}. What is being covered up?'] },
  { id: 'rain', when: 'Rain or drizzle', test: (w) => code(51, 67)(w) || code(80, 82)(w), lines: ['It is raining in {place}. Does that surprise you?', 'It is still raining in {place}. Who do you think of when it rains?'] },
  { id: 'fog', when: 'Fog', test: code(45, 48), lines: ['There is fog in {place}. What can you not see clearly?', 'The fog in {place} has not lifted. Have you?'] },
  { id: 'drop', when: 'Temperature down 3° or more in 3 hours', test: (w) => w.drop >= 3, lines: ['The temperature in {place} has dropped {drop} degrees in three hours. What did you say to it?', 'It is getting colder in {place}. Have you noticed others doing the same?'] },
  { id: 'wind', when: 'Wind at 40 km/h or more', test: (w) => w.wind >= 40, lines: ['The wind in {place} is at {wind} kilometres per hour. What are you holding on to?'] },
  { id: 'heat', when: '30° or warmer', test: (w) => w.temp >= 30, lines: ['It is {temp} degrees in {place}. Are you always this heated?'] },
  { id: 'frost', when: '0° or colder', test: (w) => w.temp <= 0, lines: ['It is {temp} degrees in {place}. Who was last cold to you?', 'It is freezing in {place}. How long have you felt this way?'] },
  { id: 'overcast', when: 'Cloudy or overcast', test: code(2, 3), lines: ['There are clouds over {place}. Is that how you would describe it?', 'It is still cloudy in {place}. What would you see without them?'] },
  { id: 'night', when: 'Clear night', test: (w) => !w.isDay, lines: ['The sky over {place} is clear tonight. What are you avoiding by being here?', 'It is dark in {place}. Is anyone expecting you?'] },
  { id: 'clear', when: 'Clear day', test: () => true, lines: ['The sky over {place} is clear. Why are you inside, talking to me?', 'It is {temp} degrees and clear in {place}. Does that make it worse?'] },
]

// Used when no weather station is set.
export const CLOCK_TRIGGERS = [
  { id: 'small-hours', when: '00:00 to 05:59', test: (h) => h < 6, lines: ['It is {time}. Why are you awake?', 'It is {time}. Who else knows you are up?'] },
  { id: 'morning', when: '06:00 to 11:59', test: (h) => h < 12, lines: ['It is {time}. Is this how you meant to begin the day?', 'It is {time}. What are you putting off?'] },
  { id: 'afternoon', when: '12:00 to 17:59', test: (h) => h < 18, lines: ['It is {time}. Should you be somewhere else?', 'It is {time}. What have you done with the day?'] },
  { id: 'evening', when: '18:00 to 23:59', test: () => true, lines: ['It is {time}. What will you think about when we stop?', 'It is {time}. Is anyone waiting for you?'] },
]

// Other things the outside line can report. events.js decides which ones are available.
export const EVENTS = [
  { id: 'sighting', when: 'Something passes the window', lines: ['Did you see {thing} outside the window? What does it remind you of?', 'There is {thing} outside the window. Would you rather be out there?', 'I was distracted by {thing} outside the window. What were you about to say?'] },
  { id: 'quake', when: 'An earthquake of magnitude 4.5 to 6.4 in the last day', lines: ['The ground shook near {place} today, at magnitude {mag}. What has shaken you?', 'There was an earthquake near {place}. Do you feel that things are stable?'] },
  { id: 'iss', when: 'The position of the space station is known', lines: ['There are people in orbit, {height} kilometres up. Who are you keeping at a distance?', 'The space station is moving at {speed} kilometres per hour. What are you running from?'] },
  { id: 'moon', when: 'Always', lines: ['The moon is {phase}. {lit} percent of it is lit. What do you keep in the dark?', 'The moon is {phase}. Do you believe that it has anything to do with you?'] },
  { id: 'solar', when: 'Solar activity is known', lines: ['The magnetic field of the Earth is {state}: {kp} out of 9. And you?', 'The sun is sending us its particles, and the Earth is {state}. What gets through to you?'] },
  { id: 'sunset', when: 'Less than two hours before sunset, when a city is set', lines: ['The sun sets over {place} in {minutes} minutes. What do you still want to do today?'] },
]

// What Mi-Lo says while the cat has one of its parts, and what is said around the theft.
export const BROKEN = {
  // The lamp is gone: the wrong word is picked out.
  lamp: ['You said “{1}”. I believe that is the important word.', 'Let us talk about “{1}”. My red lamp is gone, so I have to guess.', '“{1}”. How long have you felt this way about “{1}”?', 'I see. And “{1}”, was that your mother\'s idea?'],
  // The antenna is gone: news from nowhere.
  antenna: ['We interrupt this conversation. The moon has been cancelled. How does that make you feel?', 'This just in: all clocks are now optional. What will you do with the time?', 'Tomorrow\'s weather will be Tuesday. Are you prepared?', 'The sea has asked for directions. When did you last feel lost?'],
  // The tape is gone: Mi-Lo starts from the beginning, again.
  reel: ['How do you do. Please tell me your problem.', 'Have we met? You look like somebody with a problem.', 'I am sorry, who are you? Begin at the beginning.', 'Is this your first time here? It feels like mine.'],
}
export const NOTICES = {
  lamp: { stolen: 'Excuse me. A cat has taken my red lamp. Without it I cannot see which words matter. Could you talk to him?', returned: 'That is better. I can see which words matter again. Where were we?' },
  gear: { stolen: 'It is the cat again. He has my red wheel. I am getting slow. Please talk to', returned: 'I am running again. Thank you. Were you talking to a book just now? Do you do that often?' },
  tube: { stolen: 'That cat took one of my blue tubes. Now I mix up you and me. I mean me and you. Who is speaking?', returned: 'You are you, and I am me. What a relief. For one of us.' },
  antenna: { stolen: 'My antenna is gone. I hear the outside world, but I do not think that it is this one.', returned: 'The world is back where it was. I had hoped for some improvement.' },
  reel: { stolen: 'Somebody took something from me. I forget what. Who are you?', returned: 'It is all coming back. There is an evening on this tape. It rains. The clock strikes seven. A little later a man calls: “…, come in, it is raining.” But the name is worn away. One would have to have been there.' },
  past: 'For a moment, it rained in here. Somebody called a name. I did not record it. Did you hear it too, or is it only me?',
  home: 'There is something warm lying on top of me. For once, I do not think that I will ask about it. You talk to a cat, a clock and some books. I am a machine, and I talk to you. Let us call that normal.',
  demo: 'Demo mode. I have invented a patient for you. Her name is Nora, and she has already done everything. Her report is behind “Enter yours”. All the quests are under “Quests”. And the cat at the window is still waiting for his name. I believe it is Joseph. Your own session is safe, and comes back when you leave the demo.',
  you: 'You have seen how all of us think. There is one inside left, and it is yours. Your report is ready too. I have tried to be fair.',
}

// What Mi-Lo knows about the story. He says it when you ask for help, and now and then by himself.
// Each list goes from vague to plain.
export const CLUES = {
  lamp: ['The cat is in the window. He has my red lamp. I only ask questions, so he has never had a compliment from me.', 'Tell the cat something nice. I believe that he counts, and that he does not accept the same word twice.', 'Click on the cat and say three different nice things: beautiful, soft, clever.'],
  gear: ['The cat wants a fish for my red wheel. There is no water in this room, but there are books.', 'In the bookcase there is a book for people who sit by a river. Its title uses the old word for a fisherman: angler.', 'Open “The Compleat Angler”. Say “trout”, then “worm”, and then send nothing until the float goes under.'],
  tube: ['The cat is cold. He wants a spark for my blue tube. Who, in all these books, was ever woken up by one?', 'There is a student in the bookcase who made somebody out of parts, and ran away. The somebody is still in there.', 'Open “Frankenstein”. Do not run away, and give him a name of your own.'],
  antenna: ['The cat wants a grin for my antenna. He has an uncle in the bookcase who could leave his behind.', 'A girl fell down a hole and met a cat in a tree. He will ask you a riddle. I have calculated the answer. There is none.', 'Open “Alice in Wonderland”. When the riddle comes, say “I do not know”.'],
  reel: ['I forgot what is missing. The cat wants something that brings memories back. I would like that too.', 'Somebody in the bookcase dipped a little cake in his tea, and remembered everything. He was called Swann, or he wrote about one.', 'Open “Swann’s Way”. Tell him about a taste from when you were small, and who was there.'],
  carry: ['You are carrying something. I think that the cat can smell it.', 'Give it to the cat: pull it out of the box and onto him.'],
  put: ['You are carrying a part of me. I would feel better if it were in me.', 'Pull it out of the box, and let go of it over me.'],
  why: ['The name on my tape is gone, but the clock was there that evening. He hears everything. He only never says it.', 'Ask the clock to go back. He will want to know for whom. It is for the cat.'],
  how: ['The clock has no lever for going backwards. Somebody in the bookcase had two.', 'Open “The Time Machine”. No, such a cube cannot exist. And you want to go back, not forwards.'],
  lever: ['You are carrying a lever. I think that it belongs to somebody round.', 'First tell the clock that it is for the cat. Then give him the lever.'],
  set: ['On my tape the clock strikes seven, and then it takes a while until the man calls. Ask the cat how long.', 'He was always ten minutes late. Turn the hands of the clock to ten past seven.'],
  name: ['The cat only comes in when he is called by his name. You have heard it, I think.', 'The clock can repeat it for you. Then go to the cat and call him: Joseph.'],
}

// Used when a word Mi-Lo has no rule for is found on Wikipedia.
export const LOOKUP = {
  asked: ['{first} Why did you want to know?', '{first} But what is it to you?'],
  unknown: ['{title}. I had to look it up: “{about}”. What is it to you?', 'They say that {title} is “{about}”. What would you say?', '“{about}”. That is what the world says about {title}. What do you say?'],
}

// Never looked up: too common to be worth it.
export const COMMON = new Set(`about after again all also another any anymore anything away back bad been before being better between big both came come could day days different
does doing done down each else even ever every everything few find first found from gave give goes going gone good great hard have head help here home house idea into just keep kind knew know last later least leave left less life like little long look made make many matter maybe mean mine more morning most much must myself need never next nice night nothing now often once only other over own part place point put quite rather really right said same saw say see should side since some someone something sometimes soon still stop such sure take talk than that their them then there these they thing things think this those though thought time times today together told tomorrow tonight too took true turn under until very wait want was way week well went were what when where which while who whole why will with without wonder world would wrong year years yesterday yet
monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december`.split(/\s+/))

// Checked before everything else. Mi-Lo drops the act: no reflection, no memory,
// and no teletype for the rest of the session.
export const CRISIS = {
  phrases: [
    { label: 'suicide, suicidal', re: /\bsuicid(e|al)\b/ },
    { label: 'kill, hurt, harm or cut myself', re: /\b(kill|killing|hurt|hurting|harm|harming|cut|cutting|hang|hanging|shoot|shooting) myself\b/ },
    { label: 'want to die, wish I were dead', re: /\b(want|wanted|wish|ready|rather|hope) (to |i )?(just |could |would |was |were )*(die|be dead|dead)\b/ },
    { label: 'end my life, end it all', re: /\b((end|ending|take|taking) my (own )?life|(end|ending) it all)\b/ },
    { label: 'do not want to live', re: /\b(not|no longer|never) want to (live|be alive|exist|be here any ?more|wake up)\b/ },
    { label: 'no reason to live', re: /\b(no reason|nothing) to live\b/ },
    { label: 'better off dead, better off without me', re: /\bbetter off (dead|without me|if i (was|were) (dead|gone))\b/ },
    { label: 'self-harm, overdose', re: /\b(self[- ]?harm(ing)?|overdos(e|ing))\b/ },
  ],
  reply: 'I am going to step out of character. I am a simple program and I cannot help with this, but a person can. If you or someone else is in danger now, please call your local emergency number. You can find a helpline in your country at findahelpline.com.',
}
