import type { JSX } from 'react';
import type { HazardId, Zone } from '../../config/hazards';
import type { FactId } from '../../lib/engine/nutrition';
import type { IconId } from '../../lib/analyzer/icon-map';

/** Line drawings on a 24px grid, stroke 1.9 (see DESIGN.md). Each string is one or more paths. */
const DROP = 'M12 3c3.6 4.3 5.5 7.2 5.5 10.2a5.5 5.5 0 0 1-11 0C6.5 10.2 8.4 7.3 12 3z';
const BOLT = 'M13 2.5 5.5 13.5H11l-1 8 8-11.5h-5.5z';
const SHIELD = 'M12 3l7.5 2.8v5.4c0 4.5-3 7.9-7.5 9.8-4.5-1.9-7.5-5.3-7.5-9.8V5.8z';
const circle = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const BONE = 'M17 10c.7-.7 1.7 0 2.5 0a2.5 2.5 0 1 0 0-5c-.3 0-.5-.2-.5-.5a2.5 2.5 0 1 0-5 0c0 .8.7 1.8 0 2.5l-7 7c-.7.7-1.7 0-2.5 0a2.5 2.5 0 0 0 0 5c.3 0 .5.2.5.5a2.5 2.5 0 1 0 5 0c0-.8-.7-1.8 0-2.5z';
const HEART = 'M12 20.5S3.5 15.5 3.5 9.3A4.6 4.6 0 0 1 12 6.9a4.6 4.6 0 0 1 8.5 2.4c0 6.2-8.5 11.2-8.5 11.2z';
const FLASK = 'M9 3h6M10 3v6.5L4.6 18.4A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.4-2.6L14 9.5V3M7.5 15h9';
const WHEAT = 'M12 21V8M12 8c-2-1.3-2-3.7 0-5 2 1.3 2 3.7 0 5zM12 13.5c-3 0-4.7-1.5-4.7-4.2 3 0 4.7 1.5 4.7 4.2zM12 13.5c3 0 4.7-1.5 4.7-4.2-3 0-4.7 1.5-4.7 4.2zM12 18.5c-3 0-4.7-1.5-4.7-4.2 3 0 4.7 1.5 4.7 4.2zM12 18.5c3 0 4.7-1.5 4.7-4.2-3 0-4.7 1.5-4.7 4.2z';
const CUBE = 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9';
const SHAKER = 'M8 8.5h8l1.4 10.3a2 2 0 0 1-2 2.2H8.6a2 2 0 0 1-2-2.2zM8 8.5a4 4 0 0 1 8 0M11 6.5h.01M13 6.5h.01M10.5 13h3M10.5 16h3';
const DUMBBELL = 'M6.5 7.5v9M3.5 10v4M17.5 7.5v9M20.5 10v4M6.5 12h11';
const BAN = `${circle(12, 12, 8.5)}M6 6l12 12`;

const ICONS: Record<IconId, string> = {
  dye: `${DROP}M9.5 13.7a2.5 2.5 0 0 0 2.5 2.4`,
  sweetener: 'M7 3.5h10v17H7zM7 7.5h10M10 12h4M10 15h4',
  sugar: CUBE,
  preservative: 'M7.5 3.5h9V7h-9zM8 7c-1.2.8-2 1.8-2 3.2V18a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3v-7.8C18 8.8 17.2 7.8 16 7M6 12h12M6 17h12',
  emulsifier: `${circle(9, 12, 5.5)}${circle(15, 12, 5.5)}`,
  thickener: 'M3 11.5h18a9 9 0 0 1-18 0zM13 11.5 16.5 3.5M9 20.5h6',
  flavour: 'M8 3.5c-2 2.5 2 4 0 6.5M12 3.5c-2 2.5 2 4 0 6.5M16 3.5c-2 2.5 2 4 0 6.5M4 14h16a8 8 0 0 1-16 0z',
  antioxidant: `${SHIELD}M9 11.5l2.2 2.2L15.2 9.5`,
  acid: `${circle(12, 12, 9)}M12 12V5.5M12 12l5.7-3.2M12 12l5.7 3.2M12 12v6.5M12 12l-5.7 3.2M12 12 6.3 8.8`,
  oil: 'M10 3h4v4.5l2 3V19a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-8.5l2-3zM8 14h8',
  meat: `M4.5 14.5C2.5 9 7 4 13 4c5 0 8 3.5 7 7.5s-5 5-7.5 5.5S6 19.5 4.5 14.5z${circle(14, 10, 2)}`,
  fish: 'M3 12c3-5 9-6 13.5-1.8L21 7v10l-4.5-3.2C12 18 6 17 3 12zM7.5 11.3h.01',
  smoke: 'M6 21c0-3 4-3 4-6s-4-3-4-6 3-3.5 3-6M14 21c0-3 4-3 4-6s-4-3-4-6 3-3.5 3-6',
  alcohol: 'M7 3h10l-.4 5a4.6 4.6 0 0 1-9.2 0zM12 12.5V20.5M8.5 20.5h7',
  vitamin: 'M10.5 20.5a4.95 4.95 0 0 1-7-7l10-10a4.95 4.95 0 0 1 7 7zM8.5 8.5l7 7',
  protein: DUMBBELL, stimulant: BOLT, grain: WHEAT, salt: SHAKER, fibre: WHEAT,
  gas: `${circle(8.5, 15, 4.5)}${circle(16.5, 8.5, 3.5)}${circle(17.5, 17.5, 1.5)}`,
  plant: 'M5 19C4.5 10 10 5 19.5 5c0 9.5-5 15-14 14zM4 21c1.5-5 5-9 10-11',
  fruit: 'M12 7.5c-2-2-8-1.5-8 4.5 0 5 3 9 5.5 9 1 0 1.5-.5 2.5-.5s1.5.5 2.5.5c2.5 0 5.5-4 5.5-9 0-6-6-6.5-8-4.5zM12 7.5c0-2 1-4 3-4.5',
  dairy: 'M9 3h6v3.5l2 3.5v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9l2-3.5zM7 13h10',
  egg: 'M12 3c3.5 0 6.5 5.5 6.5 10.2a6.5 6.5 0 0 1-13 0C5.5 8.5 8.5 3 12 3z',
  nuts: 'M12 3c5 4 6.5 8 6.5 11.2a6.5 6.5 0 0 1-13 0C5.5 11 7 7 12 3zM12 8v9M9 10.5v4M15 10.5v4',
  wax: `${circle(12, 12, 8.5)}M7.5 10.5A5 5 0 0 1 12 7`,
  powder: 'M3 19.5h18L14 8a2.4 2.4 0 0 0-4 0zM10 15h.01M13 12.5h.01M14.5 16.5h.01',
  water: DROP, chocolate: 'M6 3h12v18H6zM12 3v18M6 9h12M6 15h12',
  prepared: 'M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 10h20M9 6.5c0-1.5 1.2-1.5 1.2-3M14 6.5c0-1.5 1.2-1.5 1.2-3',
  flask: FLASK,
};
const FACTS: Record<FactId, string> = {
  sugar: CUBE, energy: 'M12 2.5c1 4 5.5 6 5.5 11a5.5 5.5 0 0 1-11 0c0-2 .8-3.5 2-4.5.3 1.5 1.2 2.3 2.3 2.3C12.5 9 10.5 6 12 2.5z',
  satFat: 'M3 10.5 15 6l6 3v6.5L9 20l-6-3zM3 10.5 9 13.5V20M9 13.5 21 9', sodium: SHAKER, fiber: WHEAT, protein: DUMBBELL,
};
const RIBBON = 'M7.5 21 15.5 8.5a3.7 3.7 0 1 0-7 0L16.5 21';
const HAZ: Partial<Record<HazardId, string>> = {
  known: RIBBON, probable: RIBBON, possible: RIBBON, link: RIBBON,
  dna: 'M7 3c0 6 10 6 10 12 0 2.5-1 4.5-3 6M17 3c0 6-10 6-10 12 0 2.5 1 4.5 3 6M8 5.5h8M8 15h8',
  hormone: 'M12 3.5l5 2.9v5.7l-5 2.9-5-2.9V6.4zM12 15v5.5M7 12.1 3 14.5M17 12.1l4 2.4', hormone2: 'M12 3.5l5 2.9v5.7l-5 2.9-5-2.9V6.4zM12 15v5.5M7 12.1 3 14.5M17 12.1l4 2.4',
  heart: HEART, fat: HEART, gut: 'M9 3v5c0 2.5-4.5 3-4.5 8a5 5 0 0 0 5 5c6 0 10-4 10-9.5a4 4 0 0 0-7-2.5V3', liver: 'M3 10c3.5-4 12-5 18-2 0 5-5 5.5-7.5 8.5C10.5 20 3 18.5 3 10z',
  kidney: 'M10 4c-4 0-6 4-5 9s3.5 8 6 7 1.5-4 2-6 4-2.5 4-5.5S14 4 10 4z', gout: BONE, bones: BONE,
  brain: 'M12 5a3 3 0 0 0-5.5 1.2A3.6 3.6 0 0 0 4.5 12a3.6 3.6 0 0 0 2.5 5.5 3 3 0 0 0 5 .8zM12 5a3 3 0 0 1 5.5 1.2A3.6 3.6 0 0 1 19.5 12a3.6 3.6 0 0 1-2.5 5.5 3 3 0 0 1-5 .8zM12 5v13.3',
  nerves: BOLT, stim: BOLT, kids: `${circle(12, 12, 8.5)}M8.5 14a4 4 0 0 0 7 0M9.3 9.5h.01M14.7 9.5h.01`, repro: `${circle(12, 5, 2.2)}M9.8 21v-6C7.5 12 9 9 12 9s5.5 3 3 6h-1v6`,
  skin: 'M4 7c2.5-2.5 5 2.5 8 0s5.5 2.5 8 0M4 12h16M4 17.5h16M9 14.5v.01M15 14.5v.01M12 20.5v.01', planet: 'M3 9c3-3 6 3 9 0s6 3 9 0M3 14c3-3 6 3 9 0s6 3 9 0M3 19c3-3 6 3 9 0s6 3 9 0',
  immune: SHIELD, allergy: `${circle(12, 12, 2.3)}M12 9.7V4.5M12 14.3v5.2M9.7 12H4.5M14.3 12h5.2M10.4 10.4 7 7M13.6 13.6 17 17M13.6 10.4 17 7M10.4 13.6 7 17`,
  build: 'M12 3.5l8.5 4.5-8.5 4.5L3.5 8zM3.5 12l8.5 4.5 8.5-4.5M3.5 16l8.5 4.5 8.5-4.5', metals: `M6 9h12l2.5 11.5h-17z${circle(12, 6, 2.7)}`, choke: `${circle(12, 12, 8.5)}M12 7.5v5.5M12 16.5h.01`,
  sugar: CUBE, salt: SHAKER, refined: 'M3 21V10.5l5.5 3.5v-3.5L14 14V5h6v16zM7.5 17.5h.01M11.5 17.5h.01M15.5 17.5h.01', plastic: 'M10 3h4v3.5l2 3V19a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9.5l2-3zM8 13h8M8 17h8',
  mystery: 'M8.5 8.5a3.5 3.5 0 1 1 5.3 3c-1.2.7-1.8 1.5-1.8 3M12 18.5h.01', untested: FLASK, eu: BAN, us: BAN,
};

function Line({ d, size = 24, className }: { d: string; size?: number; className?: string }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
}
export const CatIcon = ({ id, size }: { id: IconId; size?: number }) => <Line d={ICONS[id]} size={size} />;
export const FactIcon = ({ id, size }: { id: FactId; size?: number }) => <Line d={FACTS[id]} size={size} />;
export const HazardIcon = ({ id, size = 16 }: { id: HazardId; size?: number }) => <Line d={HAZ[id] ?? BAN} size={size} />;
export const Chevron = () => <Line d="M6 9.5l6 6 6-6" size={20} className="az-chev" />;
export const CameraIcon = () => <Line d={`M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z${circle(12, 13.5, 3.5)}`} size={20} />;
export const SearchIcon = () => <Line d={`${circle(10.5, 10.5, 6.5)}M20.5 20.5l-5.3-5.3`} size={20} />;

/** The body figure: the parts an ingredient is flagged for are lit, everything else stays quiet. */
const ORGANS: Record<Exclude<Zone, 'all'>, JSX.Element> = {
  head: <path d="M40 8.5c-5.5 0-9 3.6-9 8 0 3.4 2.3 5.5 5 6h8c2.7-.5 5-2.6 5-6 0-4.4-3.5-8-9-8zM40 9v13" />,
  neck: <path d="M36.5 33c-3 1-3.5 5-1.5 7 1.8 1.5 4-.5 5-2.5 1 2 3.2 4 5 2.5 2-2 1.5-6-1.5-7-1.5 0-2.5 1.5-3.5 1.5S38 33 36.5 33z" />,
  chest: <path d="M42.5 66s-8.5-4.7-8.5-10.3a4.3 4.3 0 0 1 8.5-1.5 4.3 4.3 0 0 1 8.5 1.5C51 61.3 42.5 66 42.5 66z" />,
  liver: <path d="M27.5 71c5-3.5 14-3.5 21.5-1 0 4-5.5 4.5-9 7.5-4 3.5-12.5 2.5-12.5-6.5z" />,
  gut: <path d="M31 80c0-2 2-3 4-3h10c2 0 4 1 4 3s-2 3-4 3H35c-2 0-4 1-4 3s2 3 4 3h10c2 0 4 1 4 3s-2 3-4 3h-7" fill="none" strokeWidth="3.6" />,
  kidneys: <path d="M33 72c-3.5 0-5 3.5-4 7s3.5 5 5 4 .5-3 1-4.5.5-6.5-2-6.5zM47 72c3.5 0 5 3.5 4 7s-3.5 5-5 4-.5-3-1-4.5-.5-6.5 2-6.5z" />,
  hips: <path d="M29 90c3-2 7-1 11 1 4-2 8-3 11-1 1.5 5-1.5 11-6.5 11-2 0-3-2-4.5-2s-2.5 2-4.5 2c-5 0-8-6-6.5-11z" />,
};
const ZONE_NAME: Record<Zone, string> = { head: 'the head', neck: 'the thyroid, in the neck', chest: 'the heart and chest', liver: 'the liver', gut: 'the gut', kidneys: 'the kidneys', hips: 'the hips', all: 'the whole body' };
export function Body({ zones }: { zones: Zone[] }) {
  const all = zones.includes('all'); const parts = zones.filter((z): z is Exclude<Zone, 'all'> => z !== 'all');
  const label = `Body figure showing ${zones.map((z) => ZONE_NAME[z]).join(' and ')}`;
  return (
    <svg className={`az-body${all ? ' az-body--all' : ''}`} viewBox="0 0 80 160" role="img" aria-label={label}>
      <g className="az-body__shape">
        <circle cx="40" cy="17" r="12.5" />
        <path d="M35.5 27h9v8.5h-9z" />
        <path d="M27 37.5h26c5 0 8 3.5 8 8V98a5 5 0 0 1-5 5H24a5 5 0 0 1-5-5V45.5c0-4.5 3-8 8-8z" />
        <path d="M14.5 46v36M65.5 46v36M30.5 100v50M49.5 100v50" className="az-body__limb" />
      </g>
      {parts.map((z) => <g key={z} className="az-body__organ">{ORGANS[z]}</g>)}
    </svg>
  );
}
