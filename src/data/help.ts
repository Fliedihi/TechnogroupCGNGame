import {
  BOTTLE_COUNT, BOTTLE_PAY, CLOAKROOM, DELIVERY, DRINK, HITS_PER_LEVEL, SCORE_PER_CLUB, SCORE_PER_PERSON, SHIFT, SOLD_PILL, STREET_PILL,
} from '../config';
import type { Item } from '../rules/items';
import { CLUBS } from './clubs';
import { MOVES } from './moves';

/** The instructions. Numbers come from the rules, so they cannot drift apart. */
export const HELP: { title: string; lines: string[] }[] = [
  {
    title: 'Goal',
    lines: [
      'One night out in Cologne, from 22:00 to 08:00 (about 10 real minutes). Collect as many points as you can.',
      'The night ends at 08:00, or earlier if your energy runs out.',
    ],
  },
  {
    title: 'How to play',
    lines: [
      'Walk by dragging your thumb on the joystick side of the screen (or use WASD / arrow keys).',
      `There are ${CLUBS.length} clubs. The + at the top right lists them and shows you the way.`,
      'At a club door, press Enter. Inside you can dance, drink, learn moves and take jobs.',
      'Dancing: tap in time, when the moving ring meets the fixed one.',
      'At a tram stop, press Tram to ride across town.',
    ],
  },
  {
    title: 'Earning money',
    lines: [
      'Pick up deposit bottles (Pfand) in the streets.',
      `Carry a DJ's record case to another club: +${DELIVERY.pay} €.`,
      `Work a cloakroom shift: up to +${SHIFT.payPerCoat * CLOAKROOM.guests} €, once per club.`,
      `The dance teacher sells new moves: ${MOVES.filter((m) => m.price).map((m) => `${m.name} ${m.price} €`).join(', ')}.`,
    ],
  },
  {
    title: 'Energy',
    lines: [
      'Dancing, drinking, walking, the tram and jobs all cost energy.',
      'Made-up "Funkelpillen" give energy back.',
      `Glitzer-Gerd near Friesenplatz sells one: ${SOLD_PILL.price} € for +${SOLD_PILL.energy} energy.`,
    ],
  },
  {
    title: 'Score',
    lines: [
      'Dance points: better timing and harder moves score more.',
      `Every ${HITS_PER_LEVEL} hits your dance skill levels up.`,
      `+${SCORE_PER_CLUB} for each club you visit, +${SCORE_PER_PERSON} for each person you meet (buy a drink, ${DRINK.price} €).`,
      '+1 for every euro left at the end.',
    ],
  },
];

export const STREET_FINDS: { kind: Item['kind']; name: string; line: string }[] = [
  { kind: 'pill', name: 'Funkelpille (glowing star)', line: `${STREET_PILL.count} in the streets, +${STREET_PILL.energy} energy each.` },
  { kind: 'bottles', name: 'Pfand bottles', line: `${BOTTLE_COUNT} in the streets, +${BOTTLE_PAY} € each.` },
];
