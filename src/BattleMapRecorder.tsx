import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ChangeEvent, PointerEvent } from 'react';
import type { Roster, Team } from './types';
import type { Session } from './MissionDesk';
import {
  boundPosition,
  copyUnitPositions,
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
import { countBattlePhotos, deleteBattlePhoto, listBattlePhotos, listBattlePhotosForBattle, saveBattlePhoto } from './battlePhotos';
import type { BattlePhoto } from './battlePhotos';
import { createBattlePhotosZip } from './photoZip';
import './battleMap.css';

type Props = {
  battleId: string;
  archive?: BattleMapArchive;
  onChange: (value: BattleMapArchive) => void;
  map: string;
  date: string;
  opponent: string;
  session: Session;
  team?: Team;
  roster: Roster | null;
  enemyRoster?: Roster | null;
  enemyTeam?: Team;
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
  battleId,
  archive,
  onChange,
  map,
  date,
  opponent,
  session,
  team,
  roster,
  enemyRoster,
  enemyTeam,
  name,
}: Props & { archive: BattleMapArchive }) {
  const [tp, setTp] = useState(0);
  const [selected, setSelected] = useState('');
  const [mode, setMode] = useState<'move' | 'attack' | 'route'>('move');
  const [side, setSide] = useState<'blue' | 'red'>('red');
  const [label, setLabel] = useState('');
  const [labels, setLabels] = useState(false);
  const [aspect, setAspect] = useState('30 / 22');
  const [zoom, setZoom] = useState(1);
  const [unitListOpen, setUnitListOpen] = useState(false);
  const [pendingAttack, setPendingAttack] = useState<{from:string;to:string}|null>(null);
  const [attackDamage, setAttackDamage] = useState(0);
  const [attackDestroyed, setAttackDestroyed] = useState(false);
  const [context, setContext] = useState<{id:string;x:number;y:number}|null>(null);
  const [contextPosition, setContextPosition] = useState<{left:number;top:number}|null>(null);
  const [photos, setPhotos] = useState<Array<BattlePhoto & { url: string }>>([]);
  const [photoPreview, setPhotoPreview] = useState<(BattlePhoto & { url: string }) | null>(null);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [photoCount, setPhotoCount] = useState(0);
  const [exportingPhotos, setExportingPhotos] = useState(false);
  const [routeStart, setRouteStart] = useState<{id:string;x:number;y:number}|null>(null);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [undo, setUndo] = useState<BattleMapArchive[]>([]);
  const [preview, setPreview] = useState<{
    id: string;
    x: number;
    y: number;
  } | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const contextMenu = useRef<HTMLDivElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const photoUrls = useRef(new Set<string>());
  const drag = useRef<{
    id: string;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const skipClick = useRef(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  const pinchStart = useRef<number | null>(null);
  const mapPan = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
    moved: boolean;
  } | null>(null);
  const skipPanClick = useRef(false);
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
  const units = frame.units.filter((unit) => !unit.reserve).map((unit) =>
    unit.id === preview?.id ? { ...unit, x: preview.x, y: preview.y } : unit,
  );
  const unit = frame.units.find((unit) => unit.id === selected);
  const contextUnit = frame.units.find((item) => item.id === context?.id);
  const previous = archive.frames[tp - 1];
  const title = tp === 0 ? '배치' : `TP ${tp}`;

  useEffect(() => {
    let active = true;
    setPhotos([]);
    setPhotoPreview(null);
    Promise.all([listBattlePhotos(battleId, tp), countBattlePhotos(battleId)]).then(([records, count]) => {
      if (!active) return;
      setPhotoCount(count);
      setPhotos(records.map((record) => {
        const url = URL.createObjectURL(record.blob);
        photoUrls.current.add(url);
        return { ...record, url };
      }));
    }).catch(() => {
      if (active) setError('이 시점의 사진을 불러오지 못했습니다.');
    });
    return () => {
      active = false;
      for (const url of photoUrls.current) URL.revokeObjectURL(url);
      photoUrls.current.clear();
    };
  }, [battleId, tp]);

  useLayoutEffect(() => {
    if (!context || !contextMenu.current) {
      setContextPosition(null);
      return;
    }
    const placeMenu = () => {
      const menu = contextMenu.current;
      if (!menu) return;
      const { width, height } = menu.getBoundingClientRect();
      const margin = 8;
      const maxLeft = Math.max(margin, window.innerWidth - width - margin);
      const maxTop = Math.max(margin, window.innerHeight - height - margin);
      const left = Math.max(margin, Math.min(context.x - width / 2, maxLeft));
      const preferredTop = context.y - height - 12;
      const top = Math.max(margin, Math.min(preferredTop >= margin ? preferredTop : context.y + 12, maxTop));
      setContextPosition({ left, top });
    };
    placeMenu();
    window.addEventListener('resize', placeMenu);
    return () => window.removeEventListener('resize', placeMenu);
  }, [context]);

  useEffect(() => {
    if (archive.frames[0] || !roster || !team) return;
    const initial = newFrame(
      map,
      session.vp.reduce(
        (sum, row) => [sum[0] + row[0], sum[1] + row[1]],
        [0, 0],
      ),
      session.cp,
    );
    onChange({
      ...archive,
      frames: { ...archive.frames, 0: { ...initial, units: rosterUnits(initial, roster, team, name) } },
    });
  }, [archive, roster, team, map, session, name, onChange]);

  useEffect(() => {
    if (!archive.frames[0] || !enemyRoster || !enemyTeam || archive.frames[0].units.some((item) => item.side === 'red')) return;
    const initial = archive.frames[0];
    onChange({ ...archive, frames: { ...archive.frames, 0: { ...initial, units: rosterUnits(initial, enemyRoster, enemyTeam, name, 'red') } } });
  }, [archive, enemyRoster, enemyTeam, name, onChange]);

  function loadRoster() {
    if (!roster || !team) return;
    const next = rosterUnits(frame, roster, team, name);
    if (next.length > 60) {
      setError('맵에는 요원을 최대 60기까지 표시할 수 있습니다.');
      return;
    }
    commit({ ...frame, units: next });
  }

  function loadEnemyRoster() {
    if (!enemyRoster || !enemyTeam) return;
    const next = rosterUnits(frame, enemyRoster, enemyTeam, name, 'red');
    if (next.length > 60) {
      setError('맵에는 요원을 최대 60기까지 표시할 수 있습니다.');
      return;
    }
    commit({ ...frame, units: next });
  }

  async function capturePhoto(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('이미지 파일을 선택하세요.');
      return;
    }
    setSavingPhoto(true);
    setError('');
    try {
      const record = await saveBattlePhoto(battleId, tp, file);
      const url = URL.createObjectURL(record.blob);
      photoUrls.current.add(url);
      setPhotos((current) => [...current, { ...record, url }]);
      setPhotoCount((count) => count + 1);
    } catch {
      setError('사진 저장에 실패했습니다. 브라우저 저장 공간을 확인하세요.');
    } finally {
      setSavingPhoto(false);
    }
  }

  async function removePhoto(photo: BattlePhoto & { url: string }) {
    try {
      await deleteBattlePhoto(photo.id);
      URL.revokeObjectURL(photo.url);
      photoUrls.current.delete(photo.url);
      setPhotos((current) => current.filter((item) => item.id !== photo.id));
      setPhotoCount((count) => Math.max(0, count - 1));
      if (photoPreview?.id === photo.id) setPhotoPreview(null);
    } catch {
      setError('사진을 삭제하지 못했습니다.');
    }
  }

  async function downloadAllPhotos() {
    setExportingPhotos(true);
    setError('');
    try {
      const records = await listBattlePhotosForBattle(battleId);
      if (!records.length) {
        setError('저장된 전투 사진이 없습니다.');
        return;
      }
      const zip = await createBattlePhotosZip(records);
      const url = URL.createObjectURL(zip);
      const anchor = document.createElement('a');
      const safeRosterName = (roster?.name || 'Kill Team').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 48);
      anchor.href = url;
      anchor.download = `${date}_${safeRosterName}_TP-사진.zip`;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      setError('사진 ZIP을 만들지 못했습니다. 저장 공간을 확인하고 다시 시도하세요.');
    } finally {
      setExportingPhotos(false);
    }
  }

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
    if (holdTimer.current) clearTimeout(holdTimer.current);
    if (held.current) {
      held.current = false;
      drag.current = null;
      setPreview(null);
      return;
    }
    if (!cancelled && current.moved) {
      const position = point(event.clientX, event.clientY);
      const next = moveMapUnit(frame, current.id, position.x, position.y);
      if (mode === 'route' && routeStart?.id === current.id) {
        commit({ ...next, arrows: [...next.arrows, { id: crypto.randomUUID(), from: current.id, to: current.id, kind: 'move', fromX: routeStart.x, fromY: routeStart.y }] });
        setMode('move');
        setRouteStart(null);
        setSelected('');
      } else {
        commit(next);
      }
      skipClick.current = true;
    }
    drag.current = null;
    setPreview(null);
  }

  function selectUnit(id: string) {
    if (held.current) { held.current = false; return; }
    if (skipClick.current) {
      skipClick.current = false;
      return;
    }
    if (mode === 'route') return;
    if (mode === 'attack' && selected && selected !== id) {
      setPendingAttack({from:selected,to:id});
      setAttackDamage(0);
      setAttackDestroyed(false);
      setContext(null);
      return;
    }
    setSelected(selected === id ? '' : id);
  }

  function finishAttack() {
    if (!pendingAttack) return;
    commit({
      ...frame,
      arrows: [...frame.arrows, {id:crypto.randomUUID(),...pendingAttack,damage:attackDamage,destroyed:attackDestroyed,kind:'attack'}],
      units: attackDestroyed ? frame.units.map(item => item.id===pendingAttack.to ? {...item,incapacitated:true,reserve:false} : item) : frame.units,
    });
    setPendingAttack(null); setSelected(''); setMode('move'); setRouteStart(null);
  }

  function markDead(id:string) {
    commit({...frame,units:frame.units.map(item=>item.id===id?{...item,incapacitated:true,reserve:false}:item)});
    setContext(null); setSelected(''); setMode('move'); setRouteStart(null);
  }

  function toggleRosterUnit(id: string) {
    const target = frame.units.find((item) => item.id === id);
    if (!target) return;
    if (target.reserve) {
      commit({ ...frame, units: frame.units.map((item) => item.id === id ? { ...item, reserve: false } : item) });
      setSelected(id);
      setMode('move');
      setRouteStart(null);
      return;
    }
    setSelected(selected === id ? '' : id);
  }

  function undoOnce() {
    if (!undo.length) return;
    onChange(undo[undo.length - 1]);
    setUndo((history) => history.slice(0, -1));
    setContext(null);
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z') return;
      if ((event.target as HTMLElement)?.closest('input,textarea,select,[contenteditable="true"]')) return;
      event.preventDefault(); undoOnce();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  function zoomAt(next: number) {
    setZoom(Math.min(3, Math.max(1, next)));
  }

  function startMapPan(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    const scroller = event.currentTarget.parentElement;
    if (!scroller) return;
    mapPan.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      scrollLeft: scroller.scrollLeft,
      scrollTop: scroller.scrollTop,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveMapPan(event: PointerEvent<HTMLDivElement>) {
    const pan = mapPan.current;
    if (!pan || pan.pointerId !== event.pointerId || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const deltaX = event.clientX - pan.startX;
    const deltaY = event.clientY - pan.startY;
    if (!pan.moved && Math.hypot(deltaX, deltaY) > 5) pan.moved = true;
    if (!pan.moved) return;
    const scroller = event.currentTarget.parentElement;
    if (!scroller) return;
    scroller.scrollLeft = pan.scrollLeft - deltaX;
    scroller.scrollTop = pan.scrollTop - deltaY;
  }

  function finishMapPan(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    const pan = mapPan.current;
    if (!pan || pan.pointerId !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (pan.moved && !cancelled) {
      skipPanClick.current = true;
      window.setTimeout(() => { skipPanClick.current = false; }, 0);
    }
    mapPan.current = null;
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
          onClick={loadRoster}
        >
          내 로스터 불러오기
        </button>
        <button type="button" disabled={!enemyRoster || !enemyTeam || frame.units.length >= 60} onClick={loadEnemyRoster}>
          {enemyRoster ? '상대 로스터 불러오기' : '상대 로스터 미선택'}
        </button>
        <button
          type="button"
          disabled={!previous}
          onClick={() => {
            if (
              previous &&
              (!frame.units.length ||
                confirm('이전 TP의 요원 배치 위치만 가져올까요? 현재 TP의 점수·공격선·메모는 그대로 유지됩니다.'))
            ) {
              commit(copyUnitPositions(frame, previous));
              setSelected('');
            }
          }}
        >
          이전 시점 복사
        </button>
        <input
          ref={photoInput}
          className="archive-photo-input"
          type="file"
          accept="image/*"
          capture="environment"
          aria-label={`${title} 사진 촬영`}
          aria-hidden="true"
          tabIndex={-1}
          onChange={capturePhoto}
        />
        <button type="button" className="archive-photo-capture" disabled={savingPhoto} onClick={() => photoInput.current?.click()}>
          {savingPhoto ? '사진 저장 중…' : `📷 ${title} 사진 찍기`}
        </button>
        <button type="button" className="archive-photo-download" disabled={!photoCount || exportingPhotos} onClick={() => void downloadAllPhotos()}>
          {exportingPhotos ? 'ZIP 만드는 중…' : `📥 전체 사진 저장 · ${photoCount}장`}
        </button>
        <button type="button" className="archive-undo-button" disabled={!undo.length} onClick={undoOnce} aria-label="맵 편집 되돌리기 (Ctrl+Z)" title="맵 편집 되돌리기 · Ctrl+Z">
          <span aria-hidden="true">↶</span><kbd>Ctrl+Z</kbd>
        </button>
      </div>
      <p className="archive-photo-hint">사진은 현재 전투의 {title} 기록에 묶어 이 기기에 저장됩니다.</p>
      {photos.length > 0 && <section className="archive-photo-gallery" aria-label={`${title} 사진 모음`}>
        <div className="archive-photo-gallery-heading"><strong>{title} 사진</strong><span>{photos.length}장 · 이 기기에 저장</span></div>
        <div className="archive-photo-strip">
          {photos.map((photo, index) => <article className="archive-photo-item" key={photo.id}>
            <button type="button" className="archive-photo-thumb" onClick={() => setPhotoPreview(photo)} aria-label={`${title} 사진 ${index + 1} 크게 보기`}>
              <img src={photo.url} alt={`${title} 전투 사진 ${index + 1}`} />
              <time>{new Date(photo.capturedAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}</time>
            </button>
            <button type="button" className="archive-photo-delete" aria-label={`${title} 사진 ${index + 1} 삭제`} onClick={() => void removePhoto(photo)}>×</button>
          </article>)}
        </div>
      </section>}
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
        <button type="button" className={mode === 'route' ? 'selected' : ''} disabled={!unit} onClick={() => { setMode('route'); setRouteStart({id:unit!.id,x:unit!.x,y:unit!.y}); setContext(null); }}>이동 동선</button>
        <label>
          <input
            type="checkbox"
            checked={labels}
            onChange={(event) => setLabels(event.target.checked)}
          />
          이름 표시
        </label>
      </div>
      <p className="hint" role="status">
        {mode === 'attack'
          ? `${unit?.label ?? '요원'}의 공격 대상을 선택하세요. 한 요원의 공격선을 여러 대상에게 연결할 수 있습니다.`
          : mode === 'route' ? `${unit?.label ?? '요원'} 말판을 드래그해 이동 위치에 놓으세요.` : '빈 공간을 드래그해 맵을 이동하고 핀치로 확대·축소하세요. 요원은 드래그해 배치하고 길게 눌러 행동을 선택합니다. 선택된 요원을 다시 누르면 이름표가 닫힙니다.'}
      </p>
      <div className="archive-playfield-layout">
      <div className="archive-map-scroll" onWheel={(event)=>{event.preventDefault();zoomAt(zoom * (event.deltaY < 0 ? 1.12 : 0.89));}} onTouchStart={(event)=>{if(event.touches.length===2){mapPan.current=null;pinchStart.current=Math.hypot(event.touches[0].clientX-event.touches[1].clientX,event.touches[0].clientY-event.touches[1].clientY);}}} onTouchMove={(event)=>{if(event.touches.length===2&&pinchStart.current){event.preventDefault();const distance=Math.hypot(event.touches[0].clientX-event.touches[1].clientX,event.touches[0].clientY-event.touches[1].clientY);zoomAt(zoom*distance/pinchStart.current);pinchStart.current=distance;}}} onTouchEnd={()=>{pinchStart.current=null;}}>
        <div
          className={`archive-board ${labels ? 'show-labels' : ''}`}
          ref={board}
          style={{ aspectRatio: background ? aspect : '30 / 22', width: `${zoom*100}%` }}
          onPointerDown={startMapPan}
          onPointerMove={moveMapPan}
          onPointerUp={(event) => finishMapPan(event)}
          onPointerCancel={(event) => finishMapPan(event, true)}
          onClick={(event) => {
            if (skipPanClick.current) { skipPanClick.current = false; return; }
            if (context) { setContext(null); return; }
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
                markerWidth="7"
                markerHeight="7"
                refX="6"
                refY="3.5"
                orient="auto"
              >
                <path d="M0 0 L7 3.5 L0 7 L1.8 3.5 Z" fill="#ff5364" stroke="#34121a" strokeWidth="0.6" />
              </marker>
              <marker id="archive-move-arrowhead" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0 0 L5 2.5 L0 5 Z" fill="#4ce28b" /></marker>
            </defs>
            {frame.arrows.map((arrow) => {
              const from = units.find((unit) => unit.id === arrow.from),
                to = units.find((unit) => unit.id === arrow.to);
              return from && to ? (
                <g key={arrow.id}>
                  <line x1={arrow.kind === 'move' ? arrow.fromX ?? from.x : from.x} y1={arrow.kind === 'move' ? arrow.fromY ?? from.y : from.y} x2={to.x} y2={to.y}
                    className={`${arrow.kind !== 'move' ? 'attack' : ''} ${arrow.destroyed ? 'destroyed' : ''} ${arrow.kind === 'move' ? 'movement' : ''}`} markerEnd={arrow.kind === 'move' ? 'url(#archive-move-arrowhead)' : 'url(#archive-arrowhead)'} />
                  {(arrow.destroyed || (arrow.damage ?? 0) > 0) && <text x={(from.x + to.x) / 2} y={(from.y + to.y) / 2 - 1} className="archive-arrow-label">{arrow.destroyed ? '파괴' : `-${arrow.damage}운드`}</text>}
                </g>
              ) : null;
            })}
          </svg>
          {units.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`archive-unit ${item.side} ${selected === item.id ? 'selected' : ''} ${item.incapacitated ? 'incapacitated' : ''} ${item.reserve ? 'reserve' : ''} ${item.x > 60 ? 'label-left' : ''}`}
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
                if (mode !== 'move' && !(mode === 'route' && routeStart?.id === item.id)) return;
                skipClick.current = false;
                drag.current = {
                  id: item.id,
                  startX: event.clientX,
                  startY: event.clientY,
                  moved: false,
                };
                event.currentTarget.setPointerCapture(event.pointerId);
                if (mode === 'move') {
                  const holdX=event.clientX, holdY=event.clientY;
                  holdTimer.current = setTimeout(() => { held.current = true; skipClick.current = true; setSelected(item.id); setContext({id:item.id,x:holdX,y:holdY}); }, 520);
                }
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
                ) {
                  current.moved = true;
                  setSelected(item.id);
                  if (holdTimer.current) clearTimeout(holdTimer.current);
                }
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
              <span className="archive-unit-circle" style={{ width: `clamp(24px, ${Number(item.baseSize ?? 32) * 0.9}px, 48px)`, height: `clamp(24px, ${Number(item.baseSize ?? 32) * 0.9}px, 48px)` }}>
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
      {context && <div ref={contextMenu} className="archive-unit-context" style={{left:`${contextPosition?.left ?? 8}px`,top:`${contextPosition?.top ?? 8}px`}} role="menu">
        <strong>{contextUnit?.label}</strong>
        <button type="button" onClick={()=>markDead(context.id)}>사망</button>
        <button type="button" disabled={contextUnit?.incapacitated} onClick={()=>{commit({...frame,units:frame.units.map(item=>item.id===context.id?{...item,reserve:true}:item)});setContext(null);setSelected('');setMode('move');setRouteStart(null);}}>예비대</button>
        <button type="button" onClick={()=>{setSelected(context.id);setMode('attack');setContext(null);}}>공격선 연결</button>
        <button type="button" onClick={()=>{const target=frame.units.find(item=>item.id===context.id);if(target){setSelected(target.id);setRouteStart({id:target.id,x:target.x,y:target.y});setMode('route');}setContext(null);}}>이동 동선</button>
        <button type="button" onClick={()=>setContext(null)}>닫기</button>
      </div>}
      {pendingAttack && <div className="archive-attack-toast" role="dialog" aria-label="공격 결과 기록">
        <strong>{frame.units.find(item=>item.id===pendingAttack.from)?.number}번 → {frame.units.find(item=>item.id===pendingAttack.to)?.number}번 공격 결과</strong>
        <label>피해 운드<input type="number" min="0" max="99" value={attackDamage} onChange={event=>setAttackDamage(Number(event.target.value))}/></label>
        <label className="archive-death-check"><input type="checkbox" checked={attackDestroyed} onChange={event=>setAttackDestroyed(event.target.checked)}/> 대상 사망 처리</label>
        <button type="button" className="primary" onClick={finishAttack}>기록하고 위치 이동으로</button>
        <button type="button" onClick={()=>{setPendingAttack(null);setMode('move');setSelected('');}}>취소</button>
      </div>}
      <aside className={`archive-roster-side ${unitListOpen?'open':''}`}>
        <button type="button" className="archive-edge-toggle right" aria-label={unitListOpen?'요원 목록 접기':'요원 목록 펼치기'} title={`요원 목록 · ${frame.units.length}기`} aria-expanded={unitListOpen} onClick={()=>setUnitListOpen(!unitListOpen)}><span className="archive-edge-icon" aria-hidden="true">♟</span><span>요원 목록</span><b aria-hidden="true">{unitListOpen?'›':'‹'}</b></button>
        {unitListOpen && <>
          <div className="archive-roster-content">
          <button type="button" onClick={loadRoster} disabled={!roster || !team}>내 로스터 불러오기</button>
          <button type="button" onClick={loadEnemyRoster} disabled={!enemyRoster || !enemyTeam}>{enemyRoster?'상대 로스터 불러오기':'상대 로스터 미선택'}</button>
          <div className="archive-roster-list">{frame.units.map(item=><button type="button" key={item.id} className={`${item.side} ${selected===item.id?'selected':''} ${item.reserve?'in-reserve':''}`} aria-label={`${item.number} ${item.label}${item.reserve?' · 예비대 · 눌러 맵에 다시 배치':item.incapacitated?' · 사망':''}`} onClick={()=>toggleRosterUnit(item.id)}><b>{item.number}</b> {item.label}{item.reserve?' · 예비대 · 눌러 배치':item.incapacitated?' · 사망':''}</button>)}</div>
          </div>
        </>}
      </aside>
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
      {photoPreview && <div className="archive-photo-viewer" role="dialog" aria-modal="true" aria-label={`${title} 전투 사진`} onClick={() => setPhotoPreview(null)}>
        <div className="archive-photo-viewer-heading"><span>{title} · {new Date(photoPreview.capturedAt).toLocaleString('ko-KR')}</span><button type="button" onClick={() => setPhotoPreview(null)}>닫기</button></div>
        <img src={photoPreview.url} alt={`${title} 전투 리뷰 사진`} onClick={(event) => event.stopPropagation()} />
      </div>}
      <div className="archive-editor-grid">
        <details className="panel archive-unit-editor" key={selected || 'none'} open={!!unit}>
          <summary>
            {unit
              ? `${unit.side === 'blue' ? '아군' : '상대'} ${unit.number} · 선택한 요원`
              : '요원 편집 · 추가'}
          </summary>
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
        </details>
        <details className="panel archive-arrow-editor" open={mode === 'attack'}>
          <summary>공격 기록 · {frame.arrows.length}개</summary>
          {frame.arrows.map((arrow, index) => {
            const source = frame.units.find(item => item.id === arrow.from);
            const target = frame.units.find(item => item.id === arrow.to);
            return <div className="archive-arrow-row" key={arrow.id}>
              <strong>{source?.number ?? '?'} {source?.label} → {target?.number ?? '?'} {target?.label}</strong>
              <label>피해 운드<input type="number" min="0" max="99" value={arrow.damage ?? 0} onChange={event => commit({...frame, arrows:frame.arrows.map((item,i)=>i===index?{...item,damage:Number(event.target.value)}:item)})}/></label>
              <label><input type="checkbox" checked={!!arrow.destroyed} onChange={event=>commit({...frame, arrows:frame.arrows.map((item,i)=>i===index?{...item,destroyed:event.target.checked}:item)})}/> 파괴</label>
            </div>;
          })}
        </details>
        <details className="panel archive-notes">
          <summary>전술 메모{frame.notes ? ' · 작성됨' : ''}</summary>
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
        </details>
      </div>
      <details className="panel">
        <summary>원본 배치도·범례</summary>
        <MapPreview value={frame.map} />
      </details>
    </section>
  );
}
