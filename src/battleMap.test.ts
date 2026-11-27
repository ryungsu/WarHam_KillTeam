import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  newFrame,
  rosterUnits,
  moveMapUnit,
  removeMapUnit,
  validArchive,
} from './battleMap.ts';
import { wtcMaps, wtcIndoorMaps, wtcOutdoorMaps } from './wtcMaps.ts';
import type { Roster, Team } from './types.ts';

test('WTC indoor and outdoor layouts retain their editions, original pages and bundled assets', () => {
  assert.equal(wtcMaps.length, 12);
  assert.equal(wtcIndoorMaps.length, 6);
  assert.equal(wtcOutdoorMaps.length, 6);
  assert.equal(new Set(wtcMaps.map((map) => map.value)).size, 12);
  for (const [index, map] of wtcMaps.entries()) {
    assert.equal(map.page, index < 6 ? index + 12 : index - 6 + 5);
    assert.ok(
      existsSync(
        new URL(`../public/images/maps/${map.localPdf}`, import.meta.url),
      ),
    );
    assert.ok(map.source.startsWith('https://wtc-belgium.com/'));
    for (const asset of [map.image, map.boardImage]) {
      assert.ok(
        existsSync(new URL(`../public/images/maps/${asset}`, import.meta.url)),
      );
    }
  }
});

test('reimporting a roster preserves placed units and adds new members only once', () => {
  const teams: Team[] = JSON.parse(
    readFileSync(new URL('../public/data/teams.json', import.meta.url), 'utf8'),
  );
  const team = teams[0];
  const roster: Roster = {
    id: 'r',
    name: 'r',
    team: team.killteamId,
    updated: '',
    equipment: [],
    tactics: [],
    members: [0, 1].map((index) => ({
      id: `member-${index}`,
      type: team.opTypes[0].opTypeId,
      loadout: [],
    })),
  };
  const frame = newFrame(wtcMaps[0].value, [2, 3], [1, 0]);
  frame.units = rosterUnits(frame, roster, team, (value) => value);
  assert.equal(frame.units.length, 2);
  const moved = moveMapUnit(frame, frame.units[0].id, 33, 42);
  assert.deepEqual(
    rosterUnits(moved, roster, team, (value) => value),
    moved.units,
  );
  assert.notEqual(frame.units[0].x, 33);
  assert.equal(moved.units[0].x, 33);
});

test('positions remain on the board and removed units leave no dangling attack arrows', () => {
  const frame = newFrame('', [0, 0], [0, 0]);
  frame.units = [0, 1].map((index) => ({
    id: String(index),
    label: 'unit',
    side: 'red',
    number: index + 1,
    x: 50,
    y: 50,
    incapacitated: false,
  }));
  frame.arrows = [{ id: 'arrow', from: '0', to: '1' }];
  assert.equal(moveMapUnit(frame, '0', -10, 200).units[0].x, 3);
  assert.equal(moveMapUnit(frame, '0', -10, 200).units[0].y, 97);
  assert.equal(moveMapUnit(frame, '0', NaN, 20), frame);
  assert.equal(removeMapUnit(frame, '1').arrows.length, 0);
});

test('TP snapshots retain map, positions and score after JSON round trip and copying', () => {
  const frame = newFrame(wtcMaps[0].value, [4, 2], [1, 2]);
  const archive = {
    version: 1 as const,
    frames: { '0': frame, '1': structuredClone(frame) },
  };
  archive.frames['1'].notes = 'TP 1';
  archive.frames['1'].vp[0] = 6;
  const restored = JSON.parse(JSON.stringify(archive));
  assert.ok(validArchive(restored));
  assert.equal(restored.frames['0'].notes, '');
  assert.equal(restored.frames['0'].vp[0], 4);
  assert.equal(restored.frames['1'].vp[0], 6);
  assert.equal(validArchive({ version: 2, frames: {} }), false);
  assert.equal(validArchive({ version: 1, frames: { '5': frame } }), false);
});
