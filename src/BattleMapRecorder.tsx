import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { Roster, Team } from './types';
import type { Session } from './MissionDesk';
import {
  boundPosition,
  emptyArchive,
  moveMapUnit,
  newFrame,
  removeMapUnit,
  rosterUnits,
  validArchive,
} from './battleMap';
import type { BattleMapArchive, MapFrame, MapUnit } from './battleMap';
import { mapDetails } from './mapCatalog';
import { MapPreview } from './MapPreview';
import { exportBattleMap } from './exportBattleMap';
import './battleMap.css';

type Props = {
  archive?: BattleMapArchive;
  onChange: (value: BattleMapArchive) => void;
  map: string;
  date: string;
  opponent: string;
  session: Session;
  team?: Team;
  roster: Roster | null;
  name: (value: string) => string;
};

export function BattleMapRecorder(props: Props) {
  if (props.archive !== undefined && !validArchive(props.archive)) {
    return (
      <p role="alert">
        저장된 맵 기록을 읽지 못했습니다. 설정에서 전체 원본 백업을 내려받아
        보관하세요.
      </p>
    );
  }
  return <MapEditor {...props} archive={props.archive ?? emptyArchive()} />;
}

function MapEditor({
  archive,
  onChange,
  map,
  date,
  opponent,
  session,
  team,
  roster,
  name,
}: Props & { archive: BattleMapArchive }) {
  const [tp, setTp] = useState(0);
  const [selected, setSelected] = useState('');
  const [mode, setMode] = useState<'move' | 'attack'>('move');
  const [side, setSide] = useState<'blue' | 'red'>('red');
  const [label, setLabel] = useState('');
  const [labels, setLabels] = useState(true);
  const [zoom, setZoom] = useState(false);
  const [aspect, setAspect] = useState('30 / 22');
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [undo, setUndo] = useState<BattleMapArchive[]>([]);
  const [preview, setPreview] = useState<{
    id: string;
    x: number;
    y: number;
  } | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    id: string;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const skipClick = useRef(false);
  const frame =
    archive.frames[tp] ??
    newFrame(
      map,
      session.vp.reduce(
        (sum, row) => [sum[0] + row[0], sum[1] + row[1]],
        [0, 0],
      ),
      session.cp,
    );
  const background = mapDetails(frame.map);
  const units = frame.units.map((unit) =>
    unit.id === preview?.id ? { ...unit, x: preview.x, y: preview.y } : unit,
  );
  const unit = frame.units.find((unit) => unit.id === selected);
  const previous = archive.frames[tp - 1];
  const title = tp === 0 ? '배치' : `TP ${tp}`;

  function commit(next: MapFrame) {
    setUndo((history) => [...history.slice(-19), structuredClone(archive)]);
    onChange({ ...archive, frames: { ...archive.frames, [tp]: next } });
  }

  function patchUnit(patch: Partial<MapUnit>) {
    commit({
      ...frame,
      units: frame.units.map((item) =>
        item.id === selected ? { ...item, ...patch } : item,
      ),
    });
  }

  function point(clientX: number, clientY: number) {
    const rect = board.current!.getBoundingClientRect();
    return {
      x: boundPosition(((clientX - rect.left) / rect.width) * 100),
      y: boundPosition(((clientY - rect.top) / rect.height) * 100),
    };
  }

  function finishDrag(
    event: PointerEvent<HTMLButtonElement>,
    cancelled = false,
  ) {
    const current = drag.current;
    if (!current || !event.currentTarget.hasPointerCapture(event.pointerId))
      return;
    event.currentTarget.releasePointerCapture(event.pointerId);
    if (!cancelled && current.moved) {
      const position = point(event.clientX, event.clientY);
      commit(moveMapUnit(frame, current.id, position.x, position.y));
      skipClick.current = true;
    }
    drag.current = null;
    setPreview(null);
  }

  function selectUnit(id: string) {
    if (skipClick.current) {
      skipClick.current = false;
      return;
    }
    if (mode === 'attack' && selected && selected !== id) {
      if (
        !frame.arrows.some(
          (arrow) => arrow.from === selected && arrow.to === id,
        )
      ) {
        commit({
          ...frame,
          arrows: [
            ...frame.arrows,
            { id: crypto.randomUUID(), from: selected, to: id },
          ],
        });
      }
      setMode('move');
      return;
    }
    setSelected(id);
  }

  function addUnit() {
    if (!label.trim() || frame.units.length >= 60) return;
    const number =
      Math.max(
        0,
        ...frame.units
          .filter((unit) => unit.side === side)
          .map((unit) => unit.number),
      ) + 1;
    const id = crypto.randomUUID();
    commit({
      ...frame,
      units: [
        ...frame.units,
        {
          id,
          label: label.trim(),
          side,
          number,
          x: 50,
          y: side === 'red' ? 14 : 86,
          incapacitated: false,
        },
      ],
    });
    setLabel('');
    setSelected(id);
  }

  async function download() {
    setExporting(true);
    setError('');
    try {
      await exportBattleMap(
        frame,
        roster?.name ?? '전투 기록',
        date,
        tp,
        opponent,
      );
    } catch {
      setError(
        '이미지를 만들지 못했습니다. 맵 이미지 로딩을 확인한 뒤 다시 시도하세요.',
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="battle-map-recorder" aria-label="맵 전투 기록">
      <div className="archive-header">
        <p className="eyebrow">BATTLE ARCHIVE / KILL TEAM</p>
        <h2>맵으로 남기는 전투</h2>
        <p>
          {date} · {background?.name || frame.map || '자유 배치'} · {title}
        </p>
      </div>
      <nav className="archive-turns" aria-label="기록할 시점">
        {[0, 1, 2, 3, 4].map((value) => (
          <button
            type="button"
            key={value}
            className={tp === value ? 'selected' : ''}
            aria-pressed={tp === value}
            onClick={() => {
              setTp(value);
              setSelected('');
              setMode('move');
            }}
          >
            {value === 0 ? '배치' : `TP ${value}`}
            {archive.frames[value] && <span aria-label="기록 있음"> ●</span>}
          </button>
        ))}
      </nav>
      <div className="archive-actions">
        <button
          type="button"
          disabled={!roster || !team || frame.units.length >= 60}
          onClick={() => {
            if (roster && team) {
              const next = rosterUnits(frame, roster, team, name);
              if (next.length > 60) {
                setError('맵에는 요원을 최대 60기까지 표시할 수 있습니다.');
                return;
              }
              commit({ ...frame, units: next });
            }
          }}
        >
          내 로스터 불러오기
        </button>
        <button
          type="button"
          disabled={!previous}
          onClick={() => {
            if (
              previous &&
              (!frame.units.length ||
                confirm('이 시점의 배치·메모를 이전 TP 기록으로 교체할까요?'))
            ) {
              const copied = structuredClone(previous);
              delete copied.capturedAt;
              commit(copied);
              setSelected('');
            }
          }}
        >
          이전 시점 복사
        </button>
        <button
          type="button"
          disabled={!undo.length}
          onClick={() => {
            onChange(undo[undo.length - 1]);
            setUndo((history) => history.slice(0, -1));
          }}
        >
          맵 편집 되돌리기
        </button>
      </div>
      <div className="archive-modebar">
        <button
          type="button"
          className={mode === 'move' ? 'selected' : ''}
          aria-pressed={mode === 'move'}
          onClick={() => setMode('move')}
        >
          위치 이동
        </button>
        <button
          type="button"
          className={mode === 'attack' ? 'selected' : ''}
          disabled={!unit}
          aria-pressed={mode === 'attack'}
          onClick={() => setMode('attack')}
        >
          공격선 연결
        </button>
        <label>
          <input
            type="checkbox"
            checked={labels}
            onChange={(event) => setLabels(event.target.checked)}
          />
          이름 표시
        </label>
        <button type="button" onClick={() => setZoom(!zoom)}>
          {zoom ? '화면에 맞춤' : '맵 확대'}
        </button>
      </div>
      <p className="hint" role="status">
        {mode === 'attack'
          ? `${unit?.label ?? '요원'}의 공격 대상을 누르세요.`
          : '요원을 드래그하거나, 요원을 선택한 뒤 맵의 위치를 누르세요. 선택한 요원은 방향키로도 이동할 수 있습니다.'}
      </p>
      <div className={`archive-map-scroll ${zoom ? 'zoomed' : ''}`}>
        <div
          className={`archive-board ${labels ? 'show-labels' : ''}`}
          ref={board}
          style={{ aspectRatio: background ? aspect : '30 / 22' }}
          onClick={(event) => {
            if (unit && mode === 'move') {
              const position = point(event.clientX, event.clientY);
              commit(moveMapUnit(frame, unit.id, position.x, position.y));
            }
          }}
        >
          {background ? (
            <img
              className="archive-background"
              key={background.boardImage}
              src={`${import.meta.env.BASE_URL}images/maps/${background.boardImage}`}
              alt={`${background.name} 기록용 배치도`}
              draggable={false}
              onLoad={(event) =>
                setAspect(
                  `${event.currentTarget.naturalWidth} / ${event.currentTarget.naturalHeight}`,
                )
              }
              onError={() =>
                setError(
                  '맵 이미지를 불러오지 못했습니다. 맵 선택을 확인하세요.',
                )
              }
            />
          ) : (
            <div className="archive-blank">
              {frame.map || '맵 미선택 · 전투 정보에서 맵을 선택하세요'}
            </div>
          )}
          <svg
            className="archive-arrows"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <marker
                id="archive-arrowhead"
                markerWidth="5"
                markerHeight="5"
                refX="4"
                refY="2.5"
                orient="auto"
              >
                <path d="M0 0 L5 2.5 L0 5 Z" fill="#ffdc8c" />
              </marker>
            </defs>
            {frame.arrows.map((arrow) => {
              const from = units.find((unit) => unit.id === arrow.from),
                to = units.find((unit) => unit.id === arrow.to);
              return from && to ? (
                <line
                  key={arrow.id}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  markerEnd="url(#archive-arrowhead)"
                />
              ) : null;
            })}
          </svg>
          {units.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`archive-unit ${item.side} ${selected === item.id ? 'selected' : ''} ${item.incapacitated ? 'incapacitated' : ''} ${item.x > 60 ? 'label-left' : ''}`}
              style={{ left: `${item.x}%`, top: `${item.y}%` }}
              title={`${item.number} ${item.label}${item.incapacitated ? ' 전투불능' : ''}`}
              aria-label={`${item.side === 'blue' ? '아군' : '상대'} ${item.number} ${item.label}${item.incapacitated ? ' 전투불능' : ''}`}
              aria-pressed={selected === item.id}
              onClick={(event) => {
                event.stopPropagation();
                selectUnit(item.id);
              }}
              onPointerDown={(event) => {
                event.stopPropagation();
                if (mode !== 'move') return;
                setSelected(item.id);
                skipClick.current = false;
                drag.current = {
                  id: item.id,
                  startX: event.clientX,
                  startY: event.clientY,
                  moved: false,
                };
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                const current = drag.current;
                if (
                  !current ||
                  current.id !== item.id ||
                  !event.currentTarget.hasPointerCapture(event.pointerId)
                )
                  return;
                if (
                  Math.hypot(
                    event.clientX - current.startX,
                    event.clientY - current.startY,
                  ) > 4
                )
                  current.moved = true;
                if (current.moved)
                  setPreview({
                    id: item.id,
                    ...point(event.clientX, event.clientY),
                  });
              }}
              onPointerUp={(event) => finishDrag(event)}
              onPointerCancel={(event) => finishDrag(event, true)}
              onKeyDown={(event) => {
                const offsets: Record<string, [number, number]> = {
                  ArrowLeft: [-1, 0],
                  ArrowRight: [1, 0],
                  ArrowUp: [0, -1],
                  ArrowDown: [0, 1],
                };
                const offset = offsets[event.key];
                if (offset) {
                  event.preventDefault();
                  commit(
                    moveMapUnit(
                      frame,
                      item.id,
                      item.x + offset[0],
                      item.y + offset[1],
                    ),
                  );
                }
              }}
            >
              <span className="archive-unit-circle">
                {item.number}
                {item.incapacitated && (
                  <span className="archive-cross" aria-hidden="true">
                    ×
                  </span>
                )}
              </span>
              <span className="archive-unit-label">{item.label}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="archive-score">
        <strong className="blue">
          BLUE {frame.vp[0]} VP <small>{frame.cp[0]} CP</small>
        </strong>
        <strong className="red">
          RED {frame.vp[1]} VP <small>{frame.cp[1]} CP</small>
        </strong>
      </div>
      <div className="archive-savebar">
        <button
          type="button"
          className="primary"
          onClick={() =>
            commit({
              ...frame,
              capturedAt: new Date().toISOString(),
              vp: session.vp.reduce(
                (sum, row) => [sum[0] + row[0], sum[1] + row[1]],
                [0, 0],
              ),
              cp: [...session.cp],
            })
          }
        >
          {title} · 현재 점수로 기록
        </button>
        <button type="button" disabled={exporting} onClick={download}>
          {exporting ? '이미지 만드는 중…' : '전투 기록 PNG 저장'}
        </button>
      </div>
      <p className="hint">
        배치·메모는 자동 저장됩니다. 점수는 ‘현재 점수로 기록’을 누른 시점의
        전체 VP·CP입니다.
        {frame.capturedAt &&
          ` 마지막 기록 ${new Date(frame.capturedAt).toLocaleString('ko-KR')}`}
      </p>
      {frame.map !== map && (
        <button type="button" onClick={() => commit({ ...frame, map })}>
          전투 정보에서 선택한 맵 적용
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="archive-editor-grid">
        <section className="panel archive-unit-editor">
          <h3>
            {unit
              ? `${unit.side === 'blue' ? '아군' : '상대'} ${unit.number} · 선택한 요원`
              : '요원 편집'}
          </h3>
          {unit ? (
            <>
              <label>
                표시 이름
                <input
                  maxLength={80}
                  value={unit.label}
                  onChange={(event) => patchUnit({ label: event.target.value })}
                />
              </label>
              <div className="row">
                <button
                  type="button"
                  aria-pressed={unit.incapacitated}
                  onClick={() =>
                    patchUnit({ incapacitated: !unit.incapacitated })
                  }
                >
                  {unit.incapacitated ? '전투불능 해제' : '전투불능 표시'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    commit({
                      ...frame,
                      arrows: frame.arrows.filter(
                        (arrow) =>
                          arrow.from !== unit.id && arrow.to !== unit.id,
                      ),
                    })
                  }
                >
                  연결선 지우기
                </button>
                <button
                  type="button"
                  onClick={() => {
                    commit(removeMapUnit(frame, unit.id));
                    setSelected('');
                  }}
                >
                  마커 제거
                </button>
              </div>
              <div
                className="archive-nudge"
                role="group"
                aria-label="선택한 요원 위치 조정"
              >
                {[
                  ['왼쪽', -2, 0],
                  ['위', 0, -2],
                  ['아래', 0, 2],
                  ['오른쪽', 2, 0],
                ].map(([label, x, y]) => (
                  <button
                    type="button"
                    key={label}
                    onClick={() =>
                      commit(
                        moveMapUnit(
                          frame,
                          unit.id,
                          unit.x + Number(x),
                          unit.y + Number(y),
                        ),
                      )
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p className="hint">맵이나 아래 목록에서 요원을 선택하세요.</p>
          )}
          <form
            className="archive-add-unit"
            onSubmit={(event) => {
              event.preventDefault();
              addUnit();
            }}
          >
            <h3>요원 추가</h3>
            <label>
              진영
              <select
                value={side}
                onChange={(event) =>
                  setSide(event.target.value as 'blue' | 'red')
                }
              >
                <option value="red">상대 · RED</option>
                <option value="blue">아군 · BLUE</option>
              </select>
            </label>
            <label>
              이름
              <input
                maxLength={80}
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                placeholder="상대 요원 이름"
              />
            </label>
            <button
              type="submit"
              disabled={!label.trim() || frame.units.length >= 60}
            >
              마커 추가
            </button>
          </form>
        </section>
        <section className="panel">
          <label>
            이 시점의 전술 메모
            <textarea
              value={frame.notes}
              maxLength={2000}
              rows={4}
              onChange={(event) =>
                commit({ ...frame, notes: event.target.value })
              }
              placeholder="거점 통제, 공격 결과, 다음 TP 계획"
            />
          </label>
          <details>
            <summary>요원 목록 · {frame.units.length}기</summary>
            <div className="archive-unit-list">
              {frame.units.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={selected === item.id ? 'selected' : ''}
                  onClick={() => setSelected(item.id)}
                >
                  <span className={item.side}>{item.number}</span>
                  {item.label}
                  {item.incapacitated && ' · 전투불능'}
                </button>
              ))}
            </div>
          </details>
        </section>
      </div>
      <details className="panel">
        <summary>원본 배치도·범례</summary>
        <MapPreview value={frame.map} />
      </details>
    </section>
  );
}
