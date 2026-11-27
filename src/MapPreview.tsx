import { useRef, useState } from 'react';
import { mapDetails } from './mapCatalog';
export { mapSource } from './mapCatalog';

export function MapPreview({ value }: { value: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [large, setLarge] = useState('');
  const map = mapDetails(value);
  const base = import.meta.env.BASE_URL;
  const enlarge = (file: string) => {
    setLarge(file);
    dialog.current?.showModal();
  };
  if (!value) return null;
  const credit =
    map?.kind === 'wtc'
      ? 'WTC 2026 · v1.4 · 2026-07-26'
      : map?.kind === 'community'
        ? '커뮤니티 추천 · Squad Games'
        : map?.kind === 'official'
          ? '공식 PDF · Approved Ops 2025'
          : '커뮤니티 전재 · Approved Ops 2025';

  return (
    <section className="map-preview" aria-label="선택한 맵 배치도">
      {map ? (
        <>
          <div className="map-preview-heading">
            <strong>선택한 맵 배치도 · {map.name}</strong>
            <small>{credit}</small>
          </div>
          <button
            type="button"
            className="map-image-button"
            aria-label={`${map.name} 배치도 확대`}
            onClick={() => enlarge(map.image)}
          >
            <img
              src={`${base}images/maps/${map.image}`}
              alt={`${map.name} 배치도`}
            />
            <span>터치하여 확대</span>
          </button>
          {map.kind === 'official' && (
            <div className="map-key-buttons">
              <button
                type="button"
                onClick={() => enlarge('universal-map-key.jpg')}
              >
                색상·목표 범례
              </button>
              <button
                type="button"
                onClick={() => enlarge('octarius-terrain-key.jpg')}
              >
                지형 A~I 범례
              </button>
            </div>
          )}
          <a href={map.source} target="_blank" rel="noreferrer">
            {map.kind === 'wtc'
              ? 'WTC 원본 PDF'
              : map.kind === 'community'
                ? 'Squad Games 원본 PDF'
                : map.kind === 'official'
                  ? '공식 원본 PDF'
                  : '이미지 출처 · Wahapedia'}
          </a>
          {map.kind === 'wtc' && (
            <div className="community-map-credit">
              <p>{map.note}</p>
              <p>{map.credit} · 원본 PDF 페이지를 이미지로 변환</p>
              <a
                href={`${base}images/maps/wtc-2026-v1.4.pdf#page=${map.page}`}
                target="_blank"
                rel="noreferrer"
              >
                오프라인용 PDF · 범례 포함
              </a>
            </div>
          )}
          {map.kind === 'community' && (
            <div className="community-map-credit">
              <p>{map.note}</p>
              <p>추천 목록이며 개별 맵 인기 순위가 아닙니다.</p>
              <a
                href="https://www.squad-games.net"
                target="_blank"
                rel="noreferrer"
              >
                {map.credit}
              </a>
              <p>
                <a
                  href="https://creativecommons.org/licenses/by/4.0/"
                  target="_blank"
                  rel="noreferrer"
                >
                  CC BY 4.0
                </a>{' '}
                · 원본 PDF 페이지를 이미지로 변환 · 내용 변경 없음
              </p>
            </div>
          )}
          {value.startsWith('Non-specific') && (
            <p className="hint">
              일반 전장 배치도는 강하 구역·목표 위치를 표시하며, 지형 배치는
              별도로 정합니다.
            </p>
          )}
        </>
      ) : (
        <p className="hint">
          {value} · 직접 입력한 맵입니다. 연결된 배치도 이미지가 없습니다.
        </p>
      )}
      <dialog
        ref={dialog}
        className="map-zoom-dialog"
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close();
        }}
      >
        <div className="map-zoom-toolbar">
          <strong>배치도 확대</strong>
          <button
            type="button"
            aria-label="배치도 확대 닫기"
            onClick={() => dialog.current?.close()}
          >
            닫기
          </button>
        </div>
        <p className="hint">이미지를 좌우·위아래로 스크롤하여 확인하세요.</p>
        <div className="map-zoom-scroll">
          {large && (
            <img
              src={`${base}images/maps/${large}`}
              alt="선택한 맵 배치도 또는 범례 확대"
            />
          )}
        </div>
        {map && (
          <p className="hint">
            {credit} ·{' '}
            <a href={map.source} target="_blank" rel="noreferrer">
              원본과 지형 범례
            </a>
          </p>
        )}
      </dialog>
    </section>
  );
}
