import type { MapFrame } from './battleMap';
import { mapDetails } from './mapCatalog';

export async function exportBattleMap(
  frame: MapFrame,
  title: string,
  date: string,
  tp: number,
  opponent: string,
) {
  const map = mapDetails(frame.map);
  let image: HTMLImageElement | undefined;
  if (map) {
    image = new Image();
    image.src = `${import.meta.env.BASE_URL}images/maps/${map.boardImage}`;
    await image.decode();
  }
  const width = 1600;
  const margin = 60;
  const boardWidth = width - margin * 2;
  const boardHeight = image
    ? (boardWidth * image.naturalHeight) / image.naturalWidth
    : (boardWidth * 22) / 30;
  const top = 205;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = top + boardHeight + 390;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('이미지를 만들 수 없습니다.');

  const text = (
    value: string,
    x: number,
    y: number,
    size: number,
    color = '#f1f3f5',
  ) => {
    ctx.font = `600 ${size}px sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  };
  const fit = (value: string, maxWidth: number) => {
    let result = value;
    while (result.length && ctx.measureText(result).width > maxWidth)
      result = result.slice(0, -1);
    return result === value ? result : `${result.slice(0, -1)}…`;
  };
  ctx.fillStyle = '#101922';
  ctx.fillRect(0, 0, width, canvas.height);
  text('KILL TEAM / BATTLE ARCHIVE', margin, 58, 24, '#d9b483');
  text(title, margin, 108, 34);
  ctx.font = '600 22px sans-serif';
  text(
    fit(
      `${date}  |  ${tp === 0 ? '배치' : `TP ${tp}`}  |  ${map?.name || frame.map || '자유 배치'}`,
      boardWidth,
    ),
    margin,
    153,
    22,
    '#b8c1cc',
  );
  const coordinate = (unit: { x: number; y: number }) => ({
    x: margin + (unit.x / 100) * boardWidth,
    y: top + (unit.y / 100) * boardHeight,
  });
  ctx.fillStyle = '#253744';
  ctx.fillRect(margin, top, boardWidth, boardHeight);
  if (image) ctx.drawImage(image, margin, top, boardWidth, boardHeight);
  ctx.strokeStyle = '#d6dde4';
  ctx.lineWidth = 3;
  ctx.strokeRect(margin, top, boardWidth, boardHeight);
  for (const arrow of frame.arrows) {
    const from = frame.units.find((unit) => unit.id === arrow.from);
    const to = frame.units.find((unit) => unit.id === arrow.to);
    if (!from || !to) continue;
    const a = coordinate(from),
      b = coordinate(to);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = '#1b222b';
    ctx.lineWidth = 10;
    ctx.setLineDash([]);
    ctx.stroke();
    ctx.strokeStyle = '#ffd47d';
    ctx.lineWidth = 5;
    ctx.setLineDash([16, 9]);
    ctx.stroke();
    ctx.setLineDash([]);
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(
      b.x - 24 * Math.cos(angle - 0.45),
      b.y - 24 * Math.sin(angle - 0.45),
    );
    ctx.lineTo(
      b.x - 24 * Math.cos(angle + 0.45),
      b.y - 24 * Math.sin(angle + 0.45),
    );
    ctx.closePath();
    ctx.fillStyle = '#ffd47d';
    ctx.fill();
  }
  for (const unit of frame.units) {
    const { x, y } = coordinate(unit);
    const color = unit.side === 'blue' ? '#64bbef' : '#f18c9b';
    const left = unit.x > 60;
    ctx.font = '600 24px sans-serif';
    const label = fit(unit.label, 310);
    const labelWidth = ctx.measureText(label).width + 26;
    const labelX = Math.max(
      margin + 4,
      Math.min(
        margin + boardWidth - labelWidth - 4,
        left ? x - 44 - labelWidth : x + 44,
      ),
    );
    const labelY = Math.max(top + 4, Math.min(top + boardHeight - 49, y - 24));
    ctx.fillStyle = '#101922';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(labelX, labelY, labelWidth, 48, 8);
    ctx.fill();
    ctx.stroke();
    text(label, labelX + 13, labelY + 32, 24);
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, Math.PI * 2);
    ctx.fillStyle = unit.incapacitated
      ? '#464951'
      : unit.side === 'blue'
        ? '#185c82'
        : '#923342';
    ctx.fill();
    ctx.strokeStyle = '#101922';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.textAlign = 'center';
    text(String(unit.number), x, y + 11, 30);
    ctx.textAlign = 'left';
    if (unit.incapacitated) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x - 22, y - 22);
      ctx.lineTo(x + 22, y + 22);
      ctx.moveTo(x + 22, y - 22);
      ctx.lineTo(x - 22, y + 22);
      ctx.stroke();
    }
  }
  const bottom = top + boardHeight;
  text(
    `BLUE  ${frame.vp[0]} VP · ${frame.cp[0]} CP`,
    margin,
    bottom + 65,
    29,
    '#64bbef',
  );
  text(
    `RED  ${frame.vp[1]} VP · ${frame.cp[1]} CP`,
    650,
    bottom + 65,
    29,
    '#f18c9b',
  );
  text(`상대  ${opponent || '미입력'}`, margin, bottom + 108, 22, '#b8c1cc');
  ctx.font = '500 23px sans-serif';
  let line = '',
    y = bottom + 153;
  for (const character of frame.notes.slice(0, 2000)) {
    if (
      character === '\n' ||
      ctx.measureText(line + character).width > boardWidth
    ) {
      text(line, margin, y, 23);
      line = '';
      y += 31;
      if (y > bottom + 275) {
        line = '…';
        break;
      }
      if (character === '\n') continue;
    }
    line += character;
  }
  text(line, margin, y, 23);
  text(
    map?.kind === 'wtc'
      ? 'Map credit · WTC Kill Team 2026 v1.4 · wtc-belgium.com'
      : map?.kind === 'community'
        ? 'Map credit · Squad-Games · CC BY 4.0 · squad-games.net'
        : 'Map source · Approved Ops 2025 · Warhammer Community / Wahapedia',
    margin,
    bottom + 322,
    17,
    '#a4afb9',
  );
  text(
    'Unofficial battle report · Warhammer is a trademark of Games Workshop',
    margin,
    bottom + 355,
    17,
    '#a4afb9',
  );
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (value) =>
        value ? resolve(value) : reject(new Error('이미지 저장 실패')),
      'image/png',
    ),
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `killteam-${date}-${tp === 0 ? 'deployment' : `tp${tp}`}.png`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
