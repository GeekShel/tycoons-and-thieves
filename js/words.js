// What happened, in plain words. One event in, one short sentence out (or null when another event says it already).
import { card } from './rules.js'; const num = n => Number(n).toLocaleString('en-GB');
const own = n => n + (/s$/i.test(n) ? '’' : '’s');
export function words(T, s, e) {
  const N = i => i < 0 ? 'the bank' : s.players[i]?.name || '', S = i => T.spaces[i]?.name || '', C = k => card(T, k)?.name, both = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L.at(-1), them = L => both(L.map(N));
  switch (e.e) {
    case 'turn': return own(N(e.who)) + ' turn';
    case 'dice': return `${N(e.who)} rolled ${e.d[0]} + ${e.d[1]}` + (e.d[0] === e.d[1] ? ', a double' : '');
    case 'cash': switch (e.why) {
      case 'start': return e.two ? `${N(e.to)} landed on Start and collected double: ${num(e.n)}` : `${N(e.to)} passed Start and collected ${num(e.n)}`; case 'rent': return `${N(e.from)} paid ${N(e.to)} ${num(e.n)} rent for ${S(e.pos)}`; case 'scam': return `The rent of ${num(e.n)} went to ${N(e.to)} instead`;
      case 'bail': return `${N(e.from)} paid ${num(e.n)} to leave jail`; case 'insurance': return `The bank paid ${N(e.to)} ${num(e.n)} insurance`; case 'back': return `${N(e.to)} got ${num(e.n)} back`; case 'trade': return `${N(e.from)} paid ${N(e.to)} ${num(e.n)}`;
      case 'pickpocket': case 'hack': return `${N(e.to)} took ${num(e.n)} from ${N(e.from)}`; case 'buy': case 'won': case 'build': case 'lift': return null; case 'broke': return e.to < 0 ? null : `${N(e.to)} got the last ${num(e.n)}`; case 'sold': return `${N(e.to)} got ${num(e.n)} for it`; case 'mortgage': return null;
      default: return e.to < 0 ? `${N(e.from)} paid ${num(e.n)}` : e.from < 0 ? `${N(e.to)} collected ${num(e.n)}` : `${N(e.from)} gave ${N(e.to)} ${num(e.n)}`;
    }
    case 'own': return { buy: `${N(e.o)} bought ${S(e.pos)}`, auction: `${N(e.o)} won ${S(e.pos)} for ${num(e.n || 0)}`, grab: `${N(e.o)} grabbed ${S(e.pos)} from ${N(e.from)}`, back: `${S(e.pos)} went back to ${N(e.o)}`, quick: `${N(e.o)} starts with ${S(e.pos)}`, broke: e.o < 0 ? null : `${S(e.pos)} went to ${N(e.o)}`, trade: `${S(e.pos)} went to ${N(e.o)}`, quit: null }[e.why];
    case 'city': return `${N(e.who)} owns all of ${T.cities[e.c].name}. Rent doubles`;
    case 'house': { const w = e.h === 5 ? 'a hotel' : 'a house'; return { built: `${N(e.who)} built ${w} on ${S(e.pos)}`, sold: `${N(e.who)} sold a house on ${S(e.pos)}`, moved: `${own(N(e.who))} stolen house moved to ${S(e.pos)}`, back: `The house on ${S(e.pos)} is back` }[e.why] }
    case 'mortgage': return e.m ? `${N(e.who)} mortgaged ${S(e.pos)}` : `${N(e.who)} lifted the mortgage on ${S(e.pos)}`;
    case 'waitsold': return `${N(e.who)} sold a waiting house`;
    case 'home': return `${N(e.who)} owns ${S(e.pos)}`; case 'norent': return `${S(e.pos)} is mortgaged, so no rent`;
    case 'rest': return { start: s.cfg.double ? null : `${N(e.who)} is on Start`, jail: `${N(e.who)} is just visiting the jail`, safe: `${N(e.who)} is in the Safe House. Nobody can rob them there` }[T.spaces[e.pos].type] || null;
    case 'lap': return `${N(e.who)} has gone round once, and can be robbed from now on`;
    case 'jail': return { busted: `Busted! ${N(e.who)} goes to jail`, doubles: `Three doubles in a row. ${N(e.who)} goes to jail`, caught: `${N(e.who)} goes to jail`, detective: `${N(e.who)} goes to jail`, frame: `${N(e.who)} was framed and goes to jail` }[e.why] || `${N(e.who)} goes to jail`;
    case 'free': return { double: `A double! ${N(e.who)} leaves jail`, third: `Third miss. ${N(e.who)} must pay and leave jail`, lawyer: `${N(e.who)} used a Good lawyer and leaves jail`, detective: `${N(e.who)} goes free`, paid: null }[e.why];
    case 'stay': return `No double. ${N(e.who)} stays in jail`;
    case 'decline': return `${N(e.who)} didn’t buy ${S(e.pos)}`; case 'auction': return `${S(e.pos)} goes to auction`; case 'bid': return `${N(e.who)} bids ${num(e.n)}`; case 'pass': return e.auto ? `${N(e.who)} can’t go higher` : `${N(e.who)} passes`; case 'unsold': return `Nobody bought ${S(e.pos)}`;
    case 'secret': return `${N(e.who)} drew a secret card`; case 'card': return `${N(e.who)} drew ${C(e.k)}`; case 'nocard': return 'The deck is empty'; case 'shuffle': return 'The used cards were shuffled into a new deck';
    case 'crime': return `${N(e.by)} plays ${C(e.k)} on ${e.vs.length > 2 ? 'everyone' : them(e.vs)}`;
    case 'blocked': return `${own(N(e.who))} Guard dog stopped it`; case 'stop': return e.ok ? `${N(e.who)} rolled ${e.d[0]} + ${e.d[1]}. No double` : `${N(e.who)} rolled double ${e.d[0]}. The crime fails!`;
    case 'foiled': return `${own(N(e.by))} crime was stopped`; case 'success': return `${C(e.k)} worked`;
    case 'stolen': return `${N(e.by)} stole a house from ${e.wait ? N(e.who) : S(e.pos)}`; case 'burnt': return e.wait ? `${own(N(e.who))} waiting house burnt down` : `A house on ${S(e.pos)} burnt down`;
    case 'scam': return `${N(e.by)} will take the next rent that ${N(e.who)} earns`; case 'scamhit': return e.by === e.who ? `Rent scam: ${N(e.who)} doesn’t have to pay ${N(e.victim)}` : `Rent scam on ${N(e.victim)}`;
    case 'took': return `${N(e.by)} took a secret card from ${N(e.who)}`; case 'cardback': return `${N(e.who)} got the card back`; case 'scamoff': return `The rent scam on ${N(e.who)} is off`; case 'waitback': return `${N(e.who)} got the waiting house back`;
    case 'insured': return `${N(e.who)} used Insurance` + (e.k === 'scam' ? '. The bank will pay when the rent is taken' : ''); case 'solved': return `${own(N(e.who))} Detective caught ${N(e.by)}`;
    case 'offer': return `${N(e.by)} made ${N(e.to)} an offer`; case 'deal': return `${N(e.by)} and ${N(e.to)} made a deal`; case 'nodeal': return `${N(e.to)} said no`;
    case 'broke': return `${N(e.who)} can’t pay ${num(e.n)} and is out of the game`; case 'quit': return e.how === 'cpu' ? `${N(e.who)} left. The computer plays on for them` : `${N(e.who)} left. Everything goes back to the bank`;
    case 'lastround': return 'Time is up. This is the last round'; case 'timeup': return { skip: `Time ran out. ${N(e.by)} skipped the turn`, pause: `Time ran out. ${N(e.by)} paused the game`, cpu: `Time ran out. The computer plays this turn for ${N(e.who)}` }[e.how]; case 'resume': return `${N(e.who)} is back`;
    case 'over': return e.win.length > 1 ? `${them(e.win)} share the win` : `${N(e.win[0])} wins!`;
  } return null;
}
// what a crime is about to do, said to the victim
export function threat(T, s, k, by) { const n = s.players[by].name, a = card(T, k).do[1], c = s.crime, at = c?.city !== undefined ? `one of your houses in ${T.cities[c.city].name}` : 'your waiting house'; return { pickpocket: `${n} wants to steal ${a} from you.`, hack: `${n} is hacking the bank to take ${a} from you.`, heist: `${n} wants to steal ${at}.`, grab: `${n} wants to take ${s.crime?.pos !== undefined ? T.spaces[s.crime.pos].name : 'one of your properties'}.`, scam: `${n} wants to take the next rent you earn.`, arson: `${n} wants to burn down ${at}.`, thief: `${n} wants to take one of your secret cards.`, frame: `${n} wants to send you to jail.` }[k] }
export const possessive = own;
