import type { Roster, Team } from './types.ts';

export type MapUnit = {
  id: string;
  memberId?: string;
  label: string;
  side: 'blue' | 'red';
  number: number;
  x: number;
  y: number;
  incapacitated: boolean;
};
export type MapArrow = { id: string; from: string; to: string };
export type MapFrame = {
  map: string;
  units: MapUnit[];
  arrows: MapArrow[];
  notes: string;
  vp: number[];
  cp: number[];
  capturedAt?: string;
};
export type BattleMapArchive = { version: 1; frames: Record<string, MapFrame> };

export const emptyArchive = (): BattleMapArchive => ({
  version: 1,
  frames: {},
});
export const boundPosition = (value: number) =>
  Math.max(3, Math.min(97, value));

export function newFrame(map: string, vp: number[], cp: number[]): MapFrame {
  return { map, units: [], arrows: [], notes: '', vp: [...vp], cp: [...cp] };
}

export function rosterUnits(
  frame: MapFrame,
  roster: Roster,
  team: Team,
  name: (value: string) => string,
): MapUnit[] {
  const existing = new Set(
    frame.units
      .filter((unit) => unit.side === 'blue')
      .map((unit) => unit.memberId),
  );
  let number = Math.max(
    0,
    ...frame.units
      .filter((unit) => unit.side === 'blue')
      .map((unit) => unit.number),
  );
  const added: MapUnit[] = [];
  for (const member of roster.members) {
    const operative = team.opTypes.find(
      (operative) => operative.opTypeId === member.type,
    );
    if (!operative || existing.has(member.id)) continue;
    const index = number++;
    added.push({
      id: `roster-${member.id}`,
      memberId: member.id,
      label: name(operative.opTypeName),
      side: 'blue',
      number,
      x: 10 + (index % 5) * 18,
      y: 86 - Math.floor(index / 5) * 10,
      incapacitated: false,
    });
  }
  return [...frame.units, ...added];
}

export function moveMapUnit(
  frame: MapFrame,
  id: string,
  x: number,
  y: number,
): MapFrame {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return frame;
  return {
    ...frame,
    units: frame.units.map((unit) =>
      unit.id === id
        ? { ...unit, x: boundPosition(x), y: boundPosition(y) }
        : unit,
    ),
  };
}

export function removeMapUnit(frame: MapFrame, id: string): MapFrame {
  return {
    ...frame,
    units: frame.units.filter((unit) => unit.id !== id),
    arrows: frame.arrows.filter(
      (arrow) => arrow.from !== id && arrow.to !== id,
    ),
  };
}

export function validArchive(value: unknown): value is BattleMapArchive {
  if (!value || typeof value !== 'object') return false;
  const archive = value as BattleMapArchive;
  if (
    archive.version !== 1 ||
    !archive.frames ||
    typeof archive.frames !== 'object' ||
    Array.isArray(archive.frames)
  )
    return false;
  return Object.entries(archive.frames).every(
    ([tp, frame]) =>
      /^[0-4]$/.test(tp) &&
      frame &&
      typeof frame.map === 'string' &&
      typeof frame.notes === 'string' &&
      Array.isArray(frame.vp) &&
      frame.vp.length === 2 &&
      frame.vp.every((value) => Number.isFinite(value) && value >= 0) &&
      Array.isArray(frame.cp) &&
      frame.cp.length === 2 &&
      frame.cp.every((value) => Number.isFinite(value) && value >= 0) &&
      Array.isArray(frame.units) &&
      frame.units.length <= 60 &&
      frame.units.every(
        (unit) =>
          unit &&
          typeof unit.id === 'string' &&
          typeof unit.label === 'string' &&
          ['blue', 'red'].includes(unit.side) &&
          Number.isInteger(unit.number) &&
          unit.number > 0 &&
          Number.isFinite(unit.x) &&
          unit.x >= 0 &&
          unit.x <= 100 &&
          Number.isFinite(unit.y) &&
          unit.y >= 0 &&
          unit.y <= 100 &&
          typeof unit.incapacitated === 'boolean',
      ) &&
      new Set(frame.units.map((unit) => unit.id)).size === frame.units.length &&
      Array.isArray(frame.arrows) &&
      frame.arrows.every(
        (arrow) =>
          arrow &&
          typeof arrow.id === 'string' &&
          frame.units.some((unit) => unit.id === arrow.from) &&
          frame.units.some((unit) => unit.id === arrow.to),
      ),
  );
}
