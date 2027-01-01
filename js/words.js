// What happened, in plain words. One event in, one short sentence out (or null when another event says it already).
import { card } from './rules.js'; import { lang } from './lang.js';
const own = n => n + (/s$/i.test(n) ? '’' : '’s');
export function words(T, s, e) {
  const W = lang(T), N = i => i < 0 ? 'the bank' : s.players[i]?.name || '', S = i => T.spaces[i]?.name || '', C = k => card(T, k)?.name, both = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L.at(-1), them = L => both(L.map(N));
  switch (e.e) {
    case 'turn': return own(N(e.who)) + ' turn';
    case 'dice': return `${N(e.who)} rolled ${e.d[0]} + ${e.d[1]}` + (e.d[0] === e.d[1] ? ', a double' : '');
    case 'cash': switch (e.why) {
      case 'start': return e.two ? `${N(e.to)} landed on Start and collected double: ${W.m(e.n)}` : `${N(e.to)} passed Start and collected ${W.m(e.n)}`; case 'rent': return `${N(e.from)} paid ${N(e.to)} ${W.m(e.n)} rent for ${S(e.pos)}`; case 'scam': return `The rent of ${W.m(e.n)} went to ${N(e.to)} instead`;
      case 'bail': return `${N(e.from)} paid ${W.m(e.n)} to leave jail`; case 'insurance': return `The bank paid ${N(e.to)} ${W.m(e.n)} insurance`; case 'back': return `${N(e.to)} got ${W.m(e.n)} back`; case 'trade': return `${N(e.from)} paid ${N(e.to)} ${W.m(e.n)}`;
      case 'pickpocket': case 'hack': return `${N(e.to)} took ${W.m(e.n)} from ${N(e.from)}`; case 'buy': case 'won': case 'build': case 'lift': return null; case 'broke': return e.to < 0 ? null : `${N(e.to)} got the last ${W.m(e.n)}`; case 'sold': return `${N(e.to)} got ${W.m(e.n)} for it`; case 'mortgage': return null;
      default: return e.to < 0 ? `${N(e.from)} paid ${W.m(e.n)}` : e.from < 0 ? `${N(e.to)} collected ${W.m(e.n)}` : `${N(e.from)} gave ${N(e.to)} ${W.m(e.n)}`;
    }
    case 'own': return { buy: `${N(e.o)} bought ${S(e.pos)}`, auction: `${N(e.o)} won ${S(e.pos)} for ${W.m(e.n || 0)}`, grab: W.grabbed(N(e.o), S(e.pos), N(e.from)), back: `${S(e.pos)} went back to ${N(e.o)}`, quick: `${N(e.o)} starts with ${S(e.pos)}`, broke: e.o < 0 ? null : `${S(e.pos)} went to ${N(e.o)}`, trade: `${S(e.pos)} went to ${N(e.o)}`, quit: null }[e.why];
    case 'city': return `${N(e.who)} owns all of ${T.cities[e.c].name}. Rent doubles`;
    case 'house': return { built: W.built(N(e.who), S(e.pos), e.h === 5), sold: W.sold(N(e.who), S(e.pos)), moved: W.moved(own(N(e.who)), S(e.pos)), back: W.backH(S(e.pos)) }[e.why];
    case 'mortgage': return e.m ? W.closed(N(e.who), S(e.pos)) : W.opened(N(e.who), S(e.pos));
    case 'waitsold': return W.waitSold(N(e.who));
    case 'home': return `${N(e.who)} owns ${S(e.pos)}`; case 'norent': return W.noRent(S(e.pos));
    case 'rest': return { start: s.cfg.double ? null : `${N(e.who)} is on Start`, jail: `${N(e.who)} is just visiting the jail`, safe: W.inSafe(N(e.who)) }[T.spaces[e.pos].type] || null;
    case 'lap': return `${N(e.who)} has gone round once, and can be robbed from now on`;
    case 'jail': return { busted: `Busted! ${N(e.who)} goes to jail`, doubles: `Three doubles in a row. ${N(e.who)} goes to jail`, caught: `${N(e.who)} goes to jail`, detective: `${N(e.who)} goes to jail`, frame: `${N(e.who)} was framed and goes to jail` }[e.why] || `${N(e.who)} goes to jail`;
    case 'free': return { double: `A double! ${N(e.who)} leaves jail`, third: `Third miss. ${N(e.who)} must pay and leave jail`, lawyer: `${N(e.who)} used a Good lawyer and leaves jail`, detective: `${N(e.who)} goes free`, paid: null }[e.why];
    case 'stay': return `No double. ${N(e.who)} stays in jail`;
    case 'decline': return `${N(e.who)} didn’t buy ${S(e.pos)}`; case 'auction': return `${S(e.pos)} goes to auction`; case 'bid': return `${N(e.who)} bids ${W.m(e.n)}`; case 'pass': return e.auto ? `${N(e.who)} can’t go higher` : `${N(e.who)} passes`; case 'unsold': return `Nobody bought ${S(e.pos)}`;
    case 'secret': return `${N(e.who)} drew a secret card`; case 'card': return `${N(e.who)} drew ${C(e.k)}`; case 'nocard': return 'The deck is empty'; case 'shuffle': return 'The used cards were shuffled into a new deck';
    case 'crime': return `${N(e.by)} plays ${C(e.k)} on ${e.vs.length > 2 ? 'everyone' : them(e.vs)}`;
    case 'blocked': return `${own(N(e.who))} Guard dog stopped it`; case 'stop': return e.ok ? `${N(e.who)} rolled ${e.d[0]} + ${e.d[1]}. No double` : `${N(e.who)} rolled double ${e.d[0]}. The crime fails!`;
    case 'foiled': return `${own(N(e.by))} crime was stopped`; case 'success': return `${C(e.k)} worked`;
    case 'stolen': return W.stole(N(e.by), e.wait ? N(e.who) : S(e.pos)); case 'burnt': return e.wait ? W.burntWait(own(N(e.who))) : W.burnt(S(e.pos));
    case 'scam': return `${N(e.by)} will take the next rent that ${N(e.who)} earns`; case 'scamhit': return e.by === e.who ? `Rent scam: ${N(e.who)} doesn’t have to pay ${N(e.victim)}` : `Rent scam on ${N(e.victim)}`;
    case 'took': return `${N(e.by)} took a secret card from ${N(e.who)}`; case 'cardback': return `${N(e.who)} got the card back`; case 'scamoff': return `The rent scam on ${N(e.who)} is off`; case 'waitback': return W.waitBack(N(e.who));
    case 'insured': return `${N(e.who)} used Insurance` + (e.k === 'scam' ? '. The bank will pay when the rent is taken' : ''); case 'solved': return `${own(N(e.who))} Detective caught ${N(e.by)}`;
    case 'offer': return `${N(e.by)} made ${N(e.to)} an offer`; case 'deal': return `${N(e.by)} and ${N(e.to)} made a deal`; case 'nodeal': return `${N(e.to)} said no`;
    case 'broke': return `${N(e.who)} can’t pay ${W.m(e.n)} and is out of the game`; case 'quit': return e.how === 'cpu' ? `${N(e.who)} left. The computer plays on for them` : `${N(e.who)} left. Everything goes back to the bank`;
    case 'lastround': return 'Time is up. This is the last round'; case 'timeup': return { skip: `Time ran out. ${N(e.by)} skipped the turn`, pause: `Time ran out. ${N(e.by)} paused the game`, cpu: `Time ran out. The computer plays this turn for ${N(e.who)}` }[e.how]; case 'resume': return `${N(e.who)} is back`;
    case 'over': return e.win.length > 1 ? `${them(e.win)} share the win` : `${N(e.win[0])} wins!`;
  } return null;
}
// what a crime is about to do, said to the victim
export function threat(T, s, k, by) { const W = lang(T), t = W.threat, n = s.players[by].name, a = W.m(card(T, k).do[1]), c = s.crime, at = c?.city !== undefined ? t.at(T.cities[c.city].name) : t.wait; return { pickpocket: `${n} wants to steal ${a} from you.`, hack: `${n} is hacking the bank to take ${a} from you.`, heist: t.heist(n, at), grab: t.grab(n, s.crime?.pos !== undefined ? T.spaces[s.crime.pos].name : t.any), scam: `${n} wants to take the next rent you earn.`, arson: t.arson(n, at), thief: `${n} wants to take one of your secret cards.`, frame: `${n} wants to send you to jail.` }[k] }
export const possessive = own;
