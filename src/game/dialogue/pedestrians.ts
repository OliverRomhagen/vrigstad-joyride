// What the village's pedestrians say (#718): small talk when you press E on one, a remark as you pass, and what they
// shout once you have knocked them over. Picked in the crowd's own line stream (pedestrians.ts).
import type { Line } from './lines';

/** Small talk: one line each time you ask someone, by day. */
export const CHAT_LINES: readonly Line[] = [
  { id: 'pedestrian.chat.windy', sv: 'Blåsigt i dag, dä. Hatten for halvvägs te Sävsjö.' },
  { id: 'pedestrian.chat.rain-soon', sv: 'Regnar dä inte nu så regnar dä snart. Så ä dä här.' },
  { id: 'pedestrian.chat.fine-weather', sv: 'Fint väder. Lär inte hålla, men fint ä dä.' },
  { id: 'pedestrian.chat.epa-window', sv: 'Dom där EPA-ungarna åker förbi mitt fönster i trettio hela natta.' },
  { id: 'pedestrian.chat.epa-walker', sv: 'Ja körde om en EPA i går. Mä rullatorn.' },
  { id: 'pedestrian.chat.bass', sv: 'Dunk, dunk, dunk. Hela kvällen. Man hör inte ens tv:n.' },
  { id: 'pedestrian.chat.pizzeria-friday', sv: 'Ska du mä på pizzerian sen? Fredag ä fredag.' },
  { id: 'pedestrian.chat.kebab-pizza', sv: 'Kebabpizza. Mer än så behöver man inte veta om livet.' },
  { id: 'pedestrian.chat.cold-lake', sv: 'Slättsjön ä kall än. Ja doppa tårna, dä fick räcka.' },
  { id: 'pedestrian.chat.torget', sv: 'Dä händer inte mycke på Torget. Men dä som händer, händer där.' },
  { id: 'pedestrian.chat.sausage-price', sv: 'Kiosken har höjt på korven igen. Snart får man ta lån.' },
  { id: 'pedestrian.chat.church-bells', sv: 'Kyrkklockorna ringer jämt precis när man somnat på soffan.' },
  { id: 'pedestrian.chat.market', sv: 'Snart ä dä marknad igen. Då blir dä mer folk än på hela året.' },
  { id: 'pedestrian.chat.vaxjo', sv: 'Växjö? Dit åker man inte i onödan. Dä ä ju en halv dagsresa.' },
  { id: 'pedestrian.chat.bus', sv: 'Bussen gick nyss. Nästa går om en evighet, ungefär.' },
  { id: 'pedestrian.chat.jonkoping', sv: 'Jönköpingsborna tror att dom bor i stan. Gulligt.' },
  { id: 'pedestrian.chat.elk', sv: 'Har du sett älgen vid Slättsjön? Inte ja heller. Men han finns.' },
  { id: 'pedestrian.chat.know-everyone', sv: 'Här känner man alla. Dej känner ja inte. Än.' },
  { id: 'pedestrian.chat.shopping', sv: 'Ja ska bara handla lite. Dä tar två timmar, man träffar ju folk.' },
  { id: 'pedestrian.chat.bun', sv: 'Kaffe och en kanelbulle, sen ä dagen räddad.' },
];

/** Small talk after dark, when they are on their way home. */
export const NIGHT_CHAT_LINES: readonly Line[] = [
  { id: 'pedestrian.night.dark-as-a-sack', sv: 'Nä nu ska ja hem. Dä ä mörkt som i en säck.' },
  { id: 'pedestrian.night.coffee-on', sv: 'Hinner inte prata, dä står kaffe på spisen hemma.' },
  { id: 'pedestrian.night.fox', sv: 'Bara EPA:erna och räven ä ute så här dags.' },
  { id: 'pedestrian.night.tomorrow', sv: 'Dä ä ju natt, människa. Prata i morrn.' },
];

/** Small talk at Slättsjöbadet (#2602), from someone in swimwear: wading in the shallows or out on the jetty. */
export const BATHER_WATER_LINES: readonly Line[] = [
  { id: 'pedestrian.bather.once-in', sv: 'Dä ä skönt när man väl ä i.' },
  { id: 'pedestrian.bather.used-to-it', sv: 'Kallt? Nä då. Man vänjer sej. Efter en halvtimme.' },
];

/** …lying on a towel in the sun. */
export const BATHER_TOWEL_LINES: readonly Line[] = [
  { id: 'pedestrian.bather.new-towel', sv: 'Kör inte över handduken, den ä ny.' },
  { id: 'pedestrian.bather.crayfish', sv: 'Äntligen sol. Ja ligger här tills ja ä röd som en kräfta.' },
];

/** …playing volleyball on the meadow. */
export const BATHER_COURT_LINES: readonly Line[] = [
  { id: 'pedestrian.bather.ball-in-lake', sv: 'Den som slår bollen i sjön får hämta den.' },
  { id: 'pedestrian.bather.sagging-net', sv: 'Nätet hänger lite. Vi säger att dä ä med flit.' },
];

/** The same person, asked again and again: polite first, curt last; the last is said from then on. */
export const TIRED_LINES: readonly Line[] = [
  { id: 'pedestrian.tired.must-go', sv: 'Ja, ja. Dä va trevligt. Nu måste ja vidare.' },
  { id: 'pedestrian.tired.chatty', sv: 'Du ä allt pratsam, du.' },
  { id: 'pedestrian.tired.said-it-all', sv: 'Nu har ja sagt allt ja vet. Två gånger.' },
  { id: 'pedestrian.tired.bus', sv: 'Ja har en buss att passa. Nä, ja har inte dä. Men ändå.' },
  { id: 'pedestrian.tired.nothing-to-do', sv: 'Har du inget eget att göra?' },
  { id: 'pedestrian.tired.go-home', sv: 'Gå hem, du.' },
];

/** Unasked, now and then, as you walk past someone on foot. */
export const PASSING_LINES: readonly Line[] = [
  { id: 'pedestrian.passing.hej-hej', sv: 'Hej hej.' },
  { id: 'pedestrian.passing.tjena', sv: 'Tjena.' },
  { id: 'pedestrian.passing.tjenare', sv: 'Tjenare, du!' },
  { id: 'pedestrian.passing.mm', sv: 'Mm.' },
  { id: 'pedestrian.passing.hej-pa-dej', sv: 'Hej på dej.' },
  { id: 'pedestrian.passing.fine-weather', sv: 'Fint väder, va?' },
  { id: 'pedestrian.passing.mind-the-epas', sv: 'Akta dej för EPA:erna.' },
  { id: 'pedestrian.passing.not-from-here', sv: 'Du ä inte härifrån, va?' },
  { id: 'pedestrian.passing.on-foot', sv: 'Te fots? Ä bilen trasig?' },
  { id: 'pedestrian.passing.dag', sv: 'Dag.' },
];

/** Shouted once someone you knocked over with your car is up again, and after you. */
export const MAD_LINES: readonly Line[] = [
  { id: 'pedestrian.mad.what-are-you-doing', sv: 'Aj! Va fan gör du?!' },
  { id: 'pedestrian.mad.running-people-down', sv: 'Hörru! Kör du på folk, din dåre?!' },
  { id: 'pedestrian.mad.come-here', sv: 'Kom hit, så ska du få se!' },
  { id: 'pedestrian.mad.get-you', sv: 'Ja ska ta dej, din fähund!' },
];

/** Said as an angry pedestrian shoves you. */
export const SHOVE_LINES: readonly Line[] = [
  { id: 'pedestrian.shove.take-that', sv: 'Ta dä, din bilbuse!' },
  { id: 'pedestrian.shove.there', sv: 'Där fick du!' },
  { id: 'pedestrian.shove.learn-to-drive', sv: 'Lär dej köra, för fan!' },
];

/** Grumbled now and then by someone lying on the ground who is kicked, hit or shot again (#2909): cross, never pleading. */
export const DOWN_HIT_LINES: readonly Line[] = [
  { id: 'pedestrian.down-hit.give-over', sv: 'Aj! Men lägg av!' },
  { id: 'pedestrian.down-hit.lying-already', sv: 'Ja ligger ju redan!' },
  { id: 'pedestrian.down-hit.give-up', sv: 'Ge dej nu, för sjutton!' },
  { id: 'pedestrian.down-hit.not-the-one-down', sv: 'Man sparkar inte på den som ligger, dä vet väl alla!' },
  { id: 'pedestrian.down-hit.enough', sv: 'Dä räcker nu, hörru!' },
  { id: 'pedestrian.down-hit.calling-lansman', sv: 'Ja ringer länsman, ska du veta!' },
];
