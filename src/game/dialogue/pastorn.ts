// What Pastorn says outside the church tower's door (#719), from the writer agent's tree: a mild, sleepy village priest
// who calls you "mitt barn", sees exactly what you are and blesses you anyway, and starts quoting scripture only to lose
// the thread ("Som dä står skrivet…"), since she has misplaced her Bible: the hook for her errand in #4. Each line's
// English is beside it, for those who read the code without the Swedish. Plain data: conversation.ts plays it.
import { type Condition, type Conversation, Fact } from './conversation';

/** The flags her answers set, each read by a condition below. */
const Flag = {
  /** you have asked about her Bible, so she doesn't tell the whole story again */
  ASKED_BIBLE: 'asked-bible',
} as const;

const WANTED: Condition = { fact: Fact.STARS };
const NIGHT: Condition = { fact: Fact.NIGHT };
/** her Bible's line ends the conversation: at night she is too tired, and once told she has nothing new to say */
const BIBLE_ENDS: Condition = { any: [NIGHT, { flag: Flag.ASKED_BIBLE }] };

const LOST_SOMETHING = { id: 'pastorn.answer.lost-something', sv: 'Har pastorn tappat nåt?' }; // Has the pastor lost something?
const HELP_LOOK = { id: 'pastorn.answer.help-look', sv: 'Ska ja leta åt pastorn?' }; // Shall I look for it, pastor?
const WANTED_ANSWERS = [
  { line: { id: 'pastorn.answer.did-nothing', sv: 'Ja har inte gjort nåt!' }, to: 'wanted.innocent' }, // I haven't done anything!
  { line: { id: 'pastorn.answer.hide-me', sv: 'Göm mej, pastorn!' }, to: 'wanted.hide' }, // Hide me, pastor!
  { line: { id: 'pastorn.answer.behave', sv: 'Förlåt. Ja ska sköta mej.' }, to: 'bye.wanted' }, // Sorry. I'll behave.
];

export const PASTORN_TALK: Conversation = {
  id: 'pastorn',
  flags: [Flag.ASKED_BIBLE],
  opens: [
    { when: { all: [WANTED, NIGHT] }, to: 'greet.wanted-night' },
    { when: WANTED, to: 'greet.wanted' },
    { when: NIGHT, to: 'greet.night' },
    { when: { not: { fact: Fact.MET } }, to: 'greet.first' },
    { to: 'greet.again' },
  ],
  nodes: {
    'greet.first': {
      // Well, a new face! As it is written: welcome, stranger. Something like that.
      says: [
        {
          line: {
            id: 'pastorn.greet.first',
            sv: 'Nämen, ett nytt ansikte! Som dä står skrivet: välkommen, främling. Ungefär så.',
          },
        },
      ],
      answers: [
        { line: { id: 'pastorn.answer.nice-church', sv: 'Tjena prästen! Fin kyrka.' }, to: 'church' }, // Hey priest. Nice church.
        { line: LOST_SOMETHING, to: 'bible' },
        { line: { id: 'pastorn.answer.nice-to-meet', sv: 'Hej! Trevligt att träffas.' }, to: 'coffee' }, // Hi! Nice to meet you.
      ],
    },
    'greet.again': {
      says: [
        {
          line: [
            // There you are again. The church is still standing, as you can see.
            { id: 'pastorn.greet.again.still-standing', sv: 'Där ä du ju igen. Kyrkan står kvar, som du ser.' },
            // Hello again, my child. You haven't got any better, have you? No, didn't think so.
            {
              id: 'pastorn.greet.again.not-better',
              sv: 'Hej igen, mitt barn. Du har inte blivit bättre, va? Nä, trodde inte dä.',
            },
            // Welcome back. The coffee's run out, but grace goes round.
            { id: 'pastorn.greet.again.grace', sv: 'Välkommen tebaks. Kaffet ä slut, men nåden räcker.' },
          ],
        },
      ],
      answers: [
        { line: { id: 'pastorn.answer.nice-church', sv: 'Tjena prästen! Fin kyrka.' }, to: 'church' },
        { line: LOST_SOMETHING, to: 'bible' },
        { line: { id: 'pastorn.answer.hello-again', sv: 'Hej igen, pastorn.' }, to: 'coffee' }, // Hello again, pastor.
      ],
    },
    'greet.night': {
      says: [
        {
          line: [
            // It's late, my child. I was just standing there with my toothbrush.
            { id: 'pastorn.greet.night.toothbrush', sv: 'Klockan ä mycke, mitt barn. Ja stod just mä tandborsten.' },
            // The parsonage is closed for the night. But tell me, what is it?
            { id: 'pastorn.greet.night.closed', sv: 'Prästgården ä stängd för natta. Men säg, va ä dä?' },
          ],
        },
      ],
      answers: [
        { line: { id: 'pastorn.answer.sleep-in-church', sv: 'Kan ja sova i kyrkan?' }, to: 'night.sleep' }, // Can I sleep in the church?
        { line: LOST_SOMETHING, to: 'bible' },
        { line: { id: 'pastorn.answer.sorry-going', sv: 'Förlåt, ja ska gå.' }, to: 'bye.night' }, // Sorry, I'll go.
      ],
    },
    'greet.wanted': {
      says: [
        {
          line: [
            // I hear sirens. The church gives sanctuary, but not parking.
            { id: 'pastorn.greet.wanted.sanctuary', sv: 'Ja hör sirener. Kyrkan ger fristad, men inte parkering.' },
            // The police are driving round like a headless hen. It's not on your account, surely?
            {
              id: 'pastorn.greet.wanted.headless-hen',
              sv: 'Länsman kör runt som en yr höna. Dä ä väl inte för din skull?',
            },
          ],
        },
      ],
      answers: WANTED_ANSWERS,
    },
    'greet.wanted-night': {
      // Sirens in the middle of the night. I won't ask. I'll just say a prayer.
      says: [
        { line: { id: 'pastorn.greet.wanted-night', sv: 'Sirener mitt i natta. Ja frågar inte. Ja ber en bön bara.' } },
      ],
      answers: WANTED_ANSWERS,
    },
    church: {
      // Thanks. The tower is older than anyone in the village. Almost older than the coffee in the parsonage.
      says: [
        {
          line: {
            id: 'pastorn.church',
            sv: 'Tackar. Tornet ä äldre än nån i byn. Nästan äldre än kaffet i prästgården.',
          },
        },
      ],
      answers: [
        { line: { id: 'pastorn.answer.unlocked-car', sv: 'Står nån bil olåst här?' }, to: 'unlocked' }, // Any unlocked cars round here?
        { line: LOST_SOMETHING, to: 'bible' },
        { line: { id: 'pastorn.answer.take-care', sv: 'Ha dä gött, pastorn.' }, to: 'bye' }, // Take care, pastor.
      ],
    },
    unlocked: {
      // As it is written: thou shalt not… hm. It says so somewhere. I can't think where.
      says: [
        {
          line: {
            id: 'pastorn.unlocked',
            sv: 'Som dä står skrivet: du skall icke… hm. Dä står nånstans. Ja kommer inte på var.',
          },
        },
      ],
      answers: [
        { line: { id: 'pastorn.answer.in-the-bible', sv: 'Står dä i bibeln, då?' }, to: 'bible' }, // Is it in the Bible, then?
        { line: { id: 'pastorn.answer.joking', sv: 'Ja skojar bara, förlåt.' }, to: 'bye' }, // Just joking, sorry.
      ],
    },
    bible: {
      says: [
        {
          when: NIGHT,
          // In the middle of the night? …Well, yes. My Bible. I've looked all evening. Ask me tomorrow.
          line: {
            id: 'pastorn.bible.night',
            sv: 'Mitt i natta? …Jo. Min bibel. Ja har letat hela kvällen. Fråga mej i morrn.',
          },
        },
        {
          when: { flag: Flag.ASKED_BIBLE },
          // The Bible? No, not yet. It's somewhere I haven't looked.
          line: {
            id: 'pastorn.bible.still-lost',
            sv: 'Bibeln? Nä, inte än. Den ligger nånstans där ja inte har letat.',
          },
        },
        // My Bible? I've misplaced it. Not lost, misplaced. There's a difference. I think.
        {
          line: {
            id: 'pastorn.bible.misplaced',
            sv: 'Bibeln? Ja har förlagt den. Inte tappat, förlagt. Dä ä skillnad. Tror ja.',
          },
        },
      ],
      answers: [
        { line: HELP_LOOK, when: { not: BIBLE_ENDS }, sets: [Flag.ASKED_BIBLE], to: 'bible.later' },
        {
          line: { id: 'pastorn.answer.priest-no-bible', sv: 'En präst utan bibel, alltså?' }, // A priest without a Bible, then?
          when: { not: BIBLE_ENDS },
          sets: [Flag.ASKED_BIBLE],
          to: 'bible.shame',
        },
      ],
    },
    'bible.shame': {
      // Like an EPA tractor without the bass. It works, but it doesn't feel right.
      says: [{ line: { id: 'pastorn.bible.shame', sv: 'Som en EPA utan dunk. Dä går, men dä känns inte rätt.' } }],
      answers: [
        { line: HELP_LOOK, to: 'bible.later' },
        { line: { id: 'pastorn.answer.good-luck', sv: 'Lycka te mä dä.' }, to: 'bye' }, // Good luck with that.
      ],
    },
    // where #4 starts her errand instead
    'bible.later': {
      says: [
        {
          line: [
            // Kind of you. But not today. I'll look in the parsonage first. Again.
            {
              id: 'pastorn.bible.later.parsonage',
              sv: 'Snällt av dej. Men inte i dag. Ja letar i prästgården först. Igen.',
            },
            // You're kinder than you look. But I'll look myself one more day.
            { id: 'pastorn.bible.later.kinder', sv: 'Du ä snällare än du ser ut. Men ja letar själv en dag te.' },
            // Not today, my child. Ask me another time and we'll see.
            {
              id: 'pastorn.bible.later.another-time',
              sv: 'Inte i dag, mitt barn. Fråga mej en annan gång, så får vi se.',
            },
          ],
        },
      ],
      answers: [],
    },
    coffee: {
      // Likewise. Come for church coffee some Sunday. The coffee's better than the sermon.
      says: [
        { line: { id: 'pastorn.coffee', sv: 'Detsamma. Kom på kyrkkaffet nån söndag. Kaffet ä bättre än predikan.' } },
      ],
      answers: [
        { line: { id: 'pastorn.answer.buns', sv: 'Bara om dä finns bullar.' }, to: 'coffee.buns' }, // Only if there are buns.
        { line: LOST_SOMETHING, to: 'bible' },
        { line: { id: 'pastorn.answer.maybe', sv: 'Kanske dä. Tack, pastorn.' }, to: 'bye' }, // Maybe. Thanks, pastor.
      ],
    },
    'coffee.buns': {
      // There are always buns. They're almost a sacrament.
      says: [{ line: { id: 'pastorn.coffee.buns', sv: 'Dä finns alltid bullar. Dä ä nästan ett sakrament.' } }],
      answers: [],
    },
    'night.sleep': {
      // The church is locked and the parsonage is full. Mostly of paper. Go home, my child.
      says: [
        {
          line: {
            id: 'pastorn.night.sleep',
            sv: 'Kyrkan ä låst, å prästgården ä full. Mest mä papper. Gå hem, mitt barn.',
          },
        },
      ],
      answers: [],
    },
    'wanted.innocent': {
      // No, no. They all say that. The Lord sees everything. The police see a bit less.
      says: [
        {
          line: {
            id: 'pastorn.wanted.innocent',
            sv: 'Nä nä. Dä säger dom alla. Herren ser allt. Länsman ser lite mindre.',
          },
        },
      ],
      answers: [],
    },
    'wanted.hide': {
      // I haven't seen you. If anyone asks. And now I haven't talked to you either. (Flavour: no hiding mechanic.)
      says: [
        {
          line: {
            id: 'pastorn.wanted.hide',
            sv: 'Ja har inte sett dej. Om nån frågar. Å nu har ja inte pratat mä dej heller.',
          },
        },
      ],
      answers: [],
    },
    bye: {
      says: [
        {
          line: [
            // Go in peace. And drive carefully, there are children about.
            { id: 'pastorn.bye.in-peace', sv: 'Gå i frid. Å kör försiktigt, dä ä barn ute.' },
            // The Lord be with you. And with the car you're driving, whoever's it is.
            { id: 'pastorn.bye.whoever', sv: 'Herren vare mä dej. Å mä bilen du kör, vems den nu ä.' },
            // Take care. And don't park in the churchyard this time.
            { id: 'pastorn.bye.graveyard', sv: 'Ha dä gott. Å parkera inte på kyrkogården den här gången.' },
          ],
        },
      ],
      answers: [],
    },
    'bye.night': {
      says: [
        {
          line: [
            // Good night. Now I'm going to bed. For real.
            { id: 'pastorn.bye.night.for-real', sv: 'God natt. Nu går ja å lägger mej. På riktigt.' },
            // Sleep well, my child. I'll try to.
            { id: 'pastorn.bye.night.try', sv: 'Sov gott, mitt barn. Ja ska försöka.' },
          ],
        },
      ],
      answers: [],
    },
    'bye.wanted': {
      says: [
        {
          line: [
            // Go in peace. Quickly, preferably.
            { id: 'pastorn.bye.wanted.quickly', sv: 'Gå i frid. Fort, helst.' },
            // I'll pray for you. And for the police, they need it.
            { id: 'pastorn.bye.wanted.pray-for-police', sv: 'Ja ber för dej. Å för länsman, han behöver dä.' },
          ],
        },
      ],
      answers: [],
    },
  },
};
