/**
 * The cover for a space that has no photo of its own: a soft gradient in its
 * town's colours with the space's initials, so the card still has a face
 * without pretending to show the building.
 */

const PALETTES: Record<string, [string, string]> = {
  Harare: ['#FBE3D2', '#F6BE97'],
  Bulawayo: ['#DCEFEA', '#9FD0C6'],
  Mutare: ['#E7F0D8', '#BCD99A'],
};
const FALLBACK: [string, string] = ['#EFECE8', '#D6D0CA'];

const INK: Record<string, string> = {
  Harare: '#9E3D02',
  Bulawayo: '#0E5A53',
  Mutare: '#3A600C',
};

function initials(name: string): string {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(w => w && !/^(the|and|of)$/i.test(w));
  return ((words[0]?.[0] ?? '') + (words[1]?.[0] ?? '')).toUpperCase();
}

export default function SpaceCover({ id, name, town }: { id: string; name: string; town: string }) {
  const [light, deep] = PALETTES[town] ?? FALLBACK;
  const gradId = `g-${id}`;

  return (
    <svg viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" role="presentation" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
      </defs>
      <rect width="400" height="160" fill={`url(#${gradId})`} />
      <text
        x="200"
        y="80"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize="56"
        fontWeight="700"
        letterSpacing="2"
        fill={INK[town] ?? '#57524C'}
        opacity="0.35"
        style={{ fontFamily: 'var(--font-sans)' }}
      >
        {initials(name)}
      </text>
    </svg>
  );
}
