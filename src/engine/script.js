// The script: everything Milo knows. Pure data, no logic.
//
// Pattern syntax (every element is a numbered part, starting at 1):
//   *       zero or more words
//   +       one or more words
//   @group  any word from GROUPS
//   word    that exact word
// Templates insert a part, after pronoun reflection, with {n}.
//
// Patterns are tried top to bottom, so specific ones go first.
// Templates are used in rotation, never at random.

export const GROUPS = {
  family: ['mother', 'mom', 'mum', 'father', 'dad', 'sister', 'brother', 'wife', 'husband', 'son', 'daughter', 'parents', 'children', 'grandmother', 'grandfather', 'family'],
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
    key: 'name', rank: 15, words: ['name', 'names'],
    rules: [{ pattern: '*', templates: ['I am not interested in names.', 'Names do not matter here. Please continue.'] }],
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
    key: 'distress', rank: 6, words: GROUPS.low,
    rules: [
      { pattern: '* i am not * @low *', templates: ['Why do you tell me you are not {6}?', 'Were you {6} before?'] },
      { pattern: '* i am * @fear of +', templates: ['What is it about {7} that frightens you?', 'When did {7} first frighten you?'] },
      { pattern: '* i am * @low *', templates: ['I am sorry to hear that you are {5}.', 'How long have you been {5}?', 'Do you think that coming here will help you not to be {5}?'] },
      { pattern: '* i feel * @low *', templates: ['How often do you feel {5}?', 'When did you last feel {5}?'] },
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
    rules: [{ pattern: '*', templates: ['Who would you be without your work?', 'Do you bring it home with you?', 'Is that what you wanted to do with your days?'] }],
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
    key: 'if', rank: 3, words: ['if'],
    rules: [{ pattern: '* if +', templates: ['Do you think it is likely that {3}?', 'What do you think will happen if {3}?'] }],
  },
  {
    key: 'my', rank: 2, words: ['my'],
    rules: [{ pattern: '* my +', templates: ['Your {3}?', 'When you say “your {3}”, what comes to mind?', 'Why do you say “your {3}”?'] }],
  },
  {
    key: 'everyone', rank: 2, words: ['everyone', 'everybody', 'nobody', 'people'],
    rules: [{ pattern: '*', templates: ['Can you think of anyone in particular?', 'Who, for example?', 'You have a particular person in mind, do you not?'] }],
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
    rules: [{ pattern: '*', templates: ['Is that the real reason?', 'What other reasons come to mind?', 'Does that reason explain anything else?'] }],
  },
  {
    key: 'you', rank: 1, words: ['you', 'your', 'yourself'],
    rules: [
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
      { pattern: '* i do not +', templates: ['Do you really not {5}?', 'Why do you not {5}?'] },
      { pattern: '* i think +', templates: ['Do you really think {4}?', 'What makes you think {4}?'] },
    ],
  },
  {
    key: 'perhaps', rank: 0, words: ['perhaps', 'maybe'],
    rules: [{ pattern: '*', templates: ['You do not seem quite certain.', 'Why the uncertain tone?', 'Can you not be more positive?'] }],
  },
  {
    key: 'question', rank: 0, words: ['what', 'why', 'how', 'who', 'when', 'where'],
    rules: [{ pattern: '*', templates: ['Why do you ask?', 'Does that question interest you?', 'What is it you really want to know?', 'What answer would please you most?'] }],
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
    rules: [{ pattern: '@yes *', templates: ['You seem quite sure.', 'I see.', 'I understand.'] }],
  },
  {
    key: 'no', rank: 0, words: GROUPS.no,
    rules: [{ pattern: '@no *', templates: ['Are you saying no just to be negative?', 'Why not?', 'You are being a little negative.'] }],
  },
]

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

// Checked before everything else. Milo drops the act: no reflection, no memory,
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
