import { communityMaps } from './communityMaps';
import { wtcMaps } from './wtcMaps';

export const mapSource =
  'https://assets.warhammer-community.com/eng_kt_approved_ops_2025_tournament_companion-vzhkxcroju-703pddn5jk.pdf';

export function mapDetails(value: string) {
  const wtc = wtcMaps.find((map) => map.value === value);
  if (wtc) return { ...wtc, kind: 'wtc' as const };
  const community = communityMaps.find((map) => map.value === value);
  if (community)
    return {
      ...community,
      boardImage: community.image,
      kind: 'community' as const,
    };
  const match =
    /^(Octarius|Volkus|Tomb World|Gallowdark|Bheta-Decima|Non-specific) · 맵 ([1-6])$/.exec(
      value,
    );
  if (!match) return null;
  const zones: Record<string, [string, string]> = {
    Octarius: ['octarius', '옥타리우스'],
    Volkus: ['volkus', '볼쿠스'],
    'Tomb World': ['tomb-world', '툼 월드'],
    Gallowdark: ['gallowdark', '갈로우다크'],
    'Bheta-Decima': ['bheta-decima', '베타 데시마'],
    'Non-specific': ['non-specific', '일반 전장'],
  };
  const [slug, label] = zones[match[1]];
  const official = match[1] === 'Octarius';
  const image = `${slug}-${match[2]}.${official ? 'jpg' : 'png'}`;
  return {
    value,
    name: `${label} 맵 ${match[2]}`,
    image,
    boardImage: image,
    kind: official ? ('official' as const) : ('reference' as const),
    source: official
      ? `${mapSource}#page=${9 + Math.floor((Number(match[2]) - 1) / 2)}`
      : 'https://wahapedia.ru/kill-team3/the-rules/approved-ops-2025/',
  };
}
