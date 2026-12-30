import { useState } from 'react';
import { Download, Image as ImageIcon, X, Loader2, Share2, Palette, CalendarDays, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import type { Schedule, ScheduleTask } from '../data/sources';
import { ARABIC_DAYS } from '../data/sources';
import { qrcodegen } from '../utils/qrcodegen';

interface Props {
  schedule: Schedule;
  progress: number;
  completedTasks: number;
  totalTasks: number;
}

type DesignKey = 'rose' | 'fire' | 'midnight' | 'ice' | 'paper';

const DAYS_PER_IMAGE = 15;
const PORTRAIT_DAYS_PER_IMAGE = 15;
const SITE_LINK = 'https://my-schedule-black.vercel.app';
const GROUP_LINK = 'https://t.me/gadrat_990';

const DESIGNS: { id: DesignKey; label: string; description: string; swatch: string }[] = [
  { id: 'rose', label: 'وردي مزهر', description: 'ورود وزخارف ناعمة', swatch: '#e66b9e' },
  { id: 'fire', label: 'ناري', description: 'وهج أحمر وبرتقالي', swatch: '#ff7138' },
  { id: 'midnight', label: 'ليلي', description: 'داكن وفخم', swatch: '#8d9cff' },
  { id: 'ice', label: 'أزرق هادئ', description: 'بارد ومنظم', swatch: '#55a9d0' },
  { id: 'paper', label: 'ورقي', description: 'هادئ ومناسب للطباعة', swatch: '#b68d5f' },
];

const PALETTES: Record<DesignKey, {
  background: string;
  card: string;
  cardHeader: string;
  title: string;
  muted: string;
  body: string;
  completed: string;
  pending: string;
  review: string;
  rest: string;
  progressCard: string;
  progressTrack: string;
  footer: string;
  divider: string;
  accent: string;
  accentSoft: string;
}> = {
  rose: {
    background: '#fff0f5', card: '#fffafd', cardHeader: '#fce4ed',
    title: '#79284f', muted: '#a45e7e', body: '#55354a',
    completed: '#318662', pending: '#d8a6bc', review: '#f8e3ed',
    rest: '#e8f2f6', progressCard: '#fffafd', progressTrack: '#f1d1df',
    footer: '#fffafd', divider: '#efc4d6', accent: '#d84f8e', accentSoft: '#f8d8e6',
  },
  fire: {
    background: '#241015', card: '#351b20', cardHeader: '#51262b',
    title: '#fff0df', muted: '#d8ad98', body: '#ffe9da',
    completed: '#79d5a1', pending: '#92645e', review: '#493027',
    rest: '#233a46', progressCard: '#351b20', progressTrack: '#68404a',
    footer: '#30171d', divider: '#75434a', accent: '#ff7138', accentSoft: '#633024',
  },
  midnight: {
    background: '#101827', card: '#19263a', cardHeader: '#263952',
    title: '#f2f6ff', muted: '#aabbd2', body: '#eaf0fb',
    completed: '#77d6a4', pending: '#667b99', review: '#203e3b',
    rest: '#1e3d51', progressCard: '#19263a', progressTrack: '#35465f',
    footer: '#19263a', divider: '#35465f', accent: '#929cff', accentSoft: '#30365c',
  },
  ice: {
    background: '#eaf3f8', card: '#ffffff', cardHeader: '#e6f1f7',
    title: '#173e52', muted: '#607d8c', body: '#294654',
    completed: '#39845d', pending: '#b9cbd4', review: '#e5f4ec',
    rest: '#e4f2fa', progressCard: '#ffffff', progressTrack: '#d7e5ed',
    footer: '#ffffff', divider: '#d4e2e9', accent: '#318cb8', accentSoft: '#d8edf7',
  },
  paper: {
    background: '#f4ecdf', card: '#fffdf8', cardHeader: '#eee3d1',
    title: '#45382b', muted: '#837363', body: '#493d32',
    completed: '#3e8b63', pending: '#c4b7a5', review: '#e8efe4',
    rest: '#e6eef2', progressCard: '#fffdf8', progressTrack: '#e4d8c6',
    footer: '#fffdf8', divider: '#e5dac9', accent: '#a87943', accentSoft: '#ead9c1',
  },
};

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? line + ' ' + word : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}


function formatTaskSummary(tasks: ScheduleTask[]): string {
  type TypeGroup = { type: 'video' | 'test'; numbers: number[] };
  type SourceGroup = { key: string; sourceName: string; types: TypeGroup[] };

  const sourceGroups: SourceGroup[] = [];
  let hasReview = false;

  for (const task of tasks) {
    if (task.type === 'review') {
      hasReview = true;
      continue;
    }

    const numberMatch = task.label.match(/(\d+)\s*$/);
    const number = numberMatch ? Number(numberMatch[1]) : null;
    let sourceName = task.label.replace(/\s*\d+\s*$/, '').trim();

    // Remove task-type words and the Qiyas phase label from the image only.
    sourceName = sourceName.replace(/^(?:فيديو|اختبار)\s+/, '');
    sourceName = sourceName.replace(/\s*[-–]\s*(?:فيديو|اختبار)\s*$/, '');
    sourceName = sourceName.replace(/^(?:التأسيس|التدريب|تأسيس|تدريب)\s+/, '').trim();

    const key = sourceName || task.sourceId;
    let sourceGroup = sourceGroups.find((group) => group.key === key);
    if (!sourceGroup) {
      sourceGroup = { key, sourceName, types: [] };
      sourceGroups.push(sourceGroup);
    }

    let typeGroup = sourceGroup.types.find((group) => group.type === task.type);
    if (!typeGroup) {
      typeGroup = { type: task.type, numbers: [] };
      sourceGroup.types.push(typeGroup);
    }
    if (number !== null && Number.isFinite(number) && !typeGroup.numbers.includes(number)) {
      typeGroup.numbers.push(number);
    }
  }

  const formatRanges = (values: number[]) => {
    const sorted = [...values].sort((a, b) => a - b);
    const ranges: string[] = [];
    for (let index = 0; index < sorted.length;) {
      const start = sorted[index];
      let end = start;
      while (index + 1 < sorted.length && sorted[index + 1] === end + 1) {
        index++;
        end = sorted[index];
      }
      ranges.push(start === end ? String(start) : start + '–' + end);
      index++;
    }
    return ranges.join('، ');
  };

  const summaries = sourceGroups.flatMap((sourceGroup) =>
    sourceGroup.types.map((typeGroup, index) => {
      const icon = typeGroup.type === 'video' ? '🎬' : '📝';
      const numberText = formatRanges(typeGroup.numbers);
      return [icon, index === 0 ? sourceGroup.sourceName : '', numberText].filter(Boolean).join(' ');
    })
  );

  if (hasReview) summaries.push('📖 مراجعة');
  return summaries.join(' | ') || (tasks.length ? '📖 مراجعة' : '');
}
function drawFlower(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((Math.PI * 2 * i) / 6);
    ctx.beginPath();
    ctx.ellipse(0, -radius * 0.58, radius * 0.25, radius * 0.53, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = '#f4c56b';
  ctx.fill();
  ctx.restore();
}

function drawFlame(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-42, -42, -14, -76, -8, -112);
  ctx.bezierCurveTo(24, -78, 48, -59, 36, -24);
  ctx.bezierCurveTo(67, -48, 73, -78, 76, -92);
  ctx.bezierCurveTo(112, -44, 106, 15, 54, 34);
  ctx.bezierCurveTo(8, 54, -42, 36, -50, 3);
  ctx.bezierCurveTo(-58, -28, -27, -49, 0, 0);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawThemeDecorations(ctx: CanvasRenderingContext2D, design: DesignKey, palette: typeof PALETTES[DesignKey]) {
  ctx.save();
  if (design === 'rose') {
    // Botanical frame: a visible floral identity, not just a pink color wash.
    ctx.globalAlpha = 0.24;
    const flowers = [
      [92, 78, 42], [176, 154, 24], [1708, 76, 38], [1625, 158, 25],
      [82, 420, 20], [1718, 430, 22],
    ];
    flowers.forEach(([x, y, r]) => drawFlower(ctx, x, y, r, palette.accent));
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(34, 205);
    ctx.bezierCurveTo(110, 145, 150, 245, 220, 190);
    ctx.moveTo(1765, 205);
    ctx.bezierCurveTo(1690, 145, 1650, 245, 1580, 190);
    ctx.moveTo(42, 470);
    ctx.quadraticCurveTo(115, 420, 175, 470);
    ctx.moveTo(1758, 470);
    ctx.quadraticCurveTo(1685, 420, 1625, 470);
    ctx.stroke();
    ctx.globalAlpha = 0.13;
    for (let i = 0; i < 34; i++) {
      const x = 35 + ((i * 149) % 1730);
      const y = 28 + ((i * 83) % 500);
      ctx.fillStyle = i % 2 ? '#e66b9e' : '#f1a9c5';
      ctx.beginPath();
      ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (design === 'fire') {
    const glow = ctx.createRadialGradient(180, 80, 5, 180, 80, 260);
    glow.addColorStop(0, 'rgba(255,113,56,0.28)');
    glow.addColorStop(1, 'rgba(255,113,56,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 520, 350);
    const glow2 = ctx.createRadialGradient(1450, 130, 5, 1450, 130, 300);
    glow2.addColorStop(0, 'rgba(255,71,48,0.22)');
    glow2.addColorStop(1, 'rgba(255,71,48,0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(1080, 0, 520, 380);
    ctx.globalAlpha = 0.32;
    drawFlame(ctx, 130, 190, 0.72, '#ff7138');
    drawFlame(ctx, 1460, 180, 0.58, '#ff4d38');
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 18; i++) {
      const px = 70 + ((i * 97) % 1450);
      const py = 35 + ((i * 53) % 165);
      ctx.fillStyle = i % 2 ? '#ffb05b' : '#ff6a42';
      ctx.beginPath();
      ctx.arc(px, py, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = palette.accent;
    for (let i = 0; i < 22; i++) {
      const px = 55 + ((i * 131) % 1490);
      const py = 30 + ((i * 67) % 185);
      ctx.beginPath();
      ctx.arc(px, py, 5 + (i % 4) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawQrCode(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number) {
  const qr = qrcodegen.QrCode.encodeText(value, qrcodegen.QrCode.Ecc.QUARTILE);
  const quietZone = 4;
  const moduleCount = qr.size + quietZone * 2;
  const moduleSize = Math.max(2, Math.floor(size / moduleCount));
  const drawnSize = moduleCount * moduleSize;
  const offset = Math.floor((size - drawnSize) / 2);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = '#17212b';
  for (let row = 0; row < qr.size; row++) {
    for (let col = 0; col < qr.size; col++) {
      if (qr.getModule(col, row)) {
        ctx.fillRect(
          x + offset + (col + quietZone) * moduleSize,
          y + offset + (row + quietZone) * moduleSize,
          moduleSize,
          moduleSize,
        );
      }
    }
  }
}

function drawSchedule(
  days: Schedule['days'],
  progress: number,
  completedTasks: number,
  totalTasks: number,
  design: DesignKey,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const palette = PALETTES[design];
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return reject(new Error('تعذر تجهيز الصورة'));

    // The reference composition is a landscape floral planner with two day columns.
    const width = 1800;
    const marginX = 48;
    const columnGap = 24;
    const columnWidth = (width - marginX * 2 - columnGap) / 2;
    const contentTop = 250;
    const rowGap = 9;
    const footerHeight = 250;
    const taskFont = 18;
    const taskLineHeight = 21;
    const rightDays = days.slice(0, 7);
    const leftDays = days.slice(7, 15);

    const makeEntry = (day: Schedule['days'][number]) => {
      const taskText = day.isRestDay
        ? 'يوم راحة واستعادة نشاط'
        : day.tasks.length
          ? formatTaskSummary(day.tasks)
          : (day.isReviewDay ? '📖 مراجعة' : 'لا توجد مهام');
      ctx.font = '600 ' + taskFont + 'px Tajawal, Arial, sans-serif';
      const lines = wrapText(ctx, taskText, 470);
      const visibleLines = Math.min(3, lines.length);
      return {
        day,
        lines: lines.slice(0, visibleLines),
        rowHeight: Math.max(66, 35 + visibleLines * taskLineHeight),
      };
    };

    const rightEntries = rightDays.map(makeEntry);
    const leftEntries = leftDays.map(makeEntry);
    const rowCount = Math.max(rightEntries.length, leftEntries.length);
    const rowHeights = Array.from({ length: rowCount }, (_, index) =>
      Math.max(66, rightEntries[index]?.rowHeight || 0, leftEntries[index]?.rowHeight || 0)
    );
    const rowsHeight = rowHeights.reduce((sum, value) => sum + value, 0) + Math.max(0, rowCount - 1) * rowGap;
    const cardsBottom = contentTop + rowsHeight;
    canvas.width = width;
    canvas.height = Math.max(1120, cardsBottom + footerHeight + 24);

    const drawBlossom = (x: number, y: number, radius: number) => {
      ctx.save();
      ctx.translate(x, y);
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((Math.PI * 2 * i) / 8);
        const petal = ctx.createRadialGradient(0, -radius * 0.55, 2, 0, -radius * 0.55, radius * 0.62);
        petal.addColorStop(0, '#fff8fc');
        petal.addColorStop(0.48, '#f7b9d0');
        petal.addColorStop(1, '#e875a5');
        ctx.fillStyle = petal;
        ctx.beginPath();
        ctx.ellipse(0, -radius * 0.56, radius * 0.29, radius * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = '#f4c56b';
      ctx.fill();
      ctx.strokeStyle = 'rgba(160,75,111,0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    };

    const drawLeaf = (x: number, y: number, angle: number, size: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(size * 0.55, -size * 0.8, size * 1.25, -size * 0.58, size * 1.35, 0);
      ctx.bezierCurveTo(size * 0.85, size * 0.58, size * 0.25, size * 0.45, 0, 0);
      ctx.fillStyle = '#83a87b';
      ctx.globalAlpha = 0.66;
      ctx.fill();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = '#567d63';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(size * 1.18, 0);
      ctx.stroke();
      ctx.restore();
    };

    const drawFloralCorners = () => {
      ctx.save();
      ctx.globalAlpha = design === 'rose' ? 0.92 : 0.16;
      ctx.strokeStyle = design === 'rose' ? '#c76b91' : palette.accent;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 128);
      ctx.bezierCurveTo(74, 42, 108, 188, 225, 120);
      ctx.moveTo(width, 130);
      ctx.bezierCurveTo(width - 75, 35, width - 120, 190, width - 230, 116);
      ctx.moveTo(0, canvas.height - 128);
      ctx.bezierCurveTo(85, canvas.height - 48, 124, canvas.height - 200, 230, canvas.height - 122);
      ctx.moveTo(width, canvas.height - 130);
      ctx.bezierCurveTo(width - 82, canvas.height - 46, width - 130, canvas.height - 198, width - 228, canvas.height - 120);
      ctx.stroke();
      drawLeaf(58, 78, -0.5, 35);
      drawLeaf(112, 104, 0.45, 28);
      drawLeaf(width - 178, 82, 0.7, 32);
      drawLeaf(width - 120, 112, 2.8, 28);
      drawLeaf(72, canvas.height - 92, -0.65, 30);
      drawLeaf(width - 166, canvas.height - 95, 0.8, 31);
      drawBlossom(28, 28, 39);
      drawBlossom(153, 72, 23);
      drawBlossom(width - 35, 30, 38);
      drawBlossom(width - 160, 72, 24);
      drawBlossom(34, canvas.height - 30, 34);
      drawBlossom(width - 36, canvas.height - 30, 36);
      ctx.restore();
    };

    const drawCap = (cx: number, cy: number) => {
      ctx.save();
      ctx.fillStyle = '#3e1742';
      ctx.beginPath();
      ctx.moveTo(cx - 47, cy);
      ctx.lineTo(cx, cy - 23);
      ctx.lineTo(cx + 47, cy);
      ctx.lineTo(cx, cy + 22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d59bb5';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#5b2454';
      roundedRect(ctx, cx - 27, cy + 10, 54, 16, 4);
      ctx.fill();
      ctx.strokeStyle = '#3e1742';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + 35, cy + 2);
      ctx.lineTo(cx + 37, cy + 36);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 37, cy + 40, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#d79ab5';
      ctx.fill();
      ctx.restore();
    };

    const drawProgressRing = (cx: number, cy: number, radius: number) => {
      ctx.save();
      ctx.lineWidth = 17;
      ctx.strokeStyle = palette.progressTrack;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = palette.accent;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(100, progress)) / 100);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.direction = 'ltr';
      ctx.fillStyle = palette.title;
      ctx.font = '900 38px Tajawal, Arial, sans-serif';
      ctx.fillText(Math.round(progress) + '%', cx, cy + 13);
      ctx.direction = 'rtl';
      ctx.fillStyle = palette.muted;
      ctx.font = '700 16px Tajawal, Arial, sans-serif';
      ctx.fillText('نسبة الإنجاز', cx, cy + radius + 36);
      ctx.restore();
    };

    const drawHeader = () => {
      ctx.save();
      // The pale pink canvas and the title plaque reproduce the original floral poster hierarchy.
      ctx.fillStyle = palette.background;
      ctx.fillRect(0, 0, width, canvas.height);
      const wash = ctx.createLinearGradient(0, 0, width, canvas.height);
      wash.addColorStop(0, design === 'rose' ? '#fff0f7' : palette.background);
      wash.addColorStop(0.55, palette.background);
      wash.addColorStop(1, palette.accentSoft);
      ctx.globalAlpha = 0.82;
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, width, canvas.height);
      ctx.globalAlpha = 1;
      if (design !== 'rose') drawThemeDecorations(ctx, design, palette);

      // Fine ornamental frame around the poster.
      ctx.strokeStyle = palette.divider;
      ctx.lineWidth = 3;
      roundedRect(ctx, 12, 12, width - 24, canvas.height - 24, 34);
      ctx.stroke();
      drawFloralCorners();

      // Left-side motivational quote.
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.title;
      ctx.font = '800 27px Tajawal, Arial, sans-serif';
      ctx.fillText('خطوة صغيرة اليوم...', 270, 83);
      ctx.fillText('تصنع فرقًا كبيرًا غدًا', 270, 124);
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(145, 151);
      ctx.quadraticCurveTo(250, 183, 355, 150);
      ctx.stroke();
      ctx.font = '700 44px Tajawal, Arial, sans-serif';
      ctx.fillStyle = palette.accent;
      ctx.fillText('♡', 270, 193);

      // Central raised title plaque.
      const plaqueX = 475;
      const plaqueY = 42;
      const plaqueW = 760;
      const plaqueH = 158;
      ctx.shadowColor = 'rgba(122,44,83,0.18)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;
      const plaque = ctx.createLinearGradient(plaqueX, plaqueY, plaqueX, plaqueY + plaqueH);
      plaque.addColorStop(0, '#fffafd');
      plaque.addColorStop(1, palette.accentSoft);
      ctx.fillStyle = plaque;
      roundedRect(ctx, plaqueX, plaqueY, plaqueW, plaqueH, 48);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 4;
      roundedRect(ctx, plaqueX + 5, plaqueY + 5, plaqueW - 10, plaqueH - 10, 44);
      ctx.stroke();
      ctx.strokeStyle = palette.divider;
      ctx.lineWidth = 2;
      roundedRect(ctx, plaqueX + 14, plaqueY + 14, plaqueW - 28, plaqueH - 28, 38);
      ctx.stroke();
      drawCap(width / 2, 30);
      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      ctx.fillStyle = palette.title;
      ctx.font = '900 57px Tajawal, Arial, sans-serif';
      ctx.fillText('منظومة المذاكرة', width / 2, 132);
      ctx.fillStyle = palette.body;
      ctx.font = '800 25px Tajawal, Arial, sans-serif';
      ctx.fillText('خطط • التزم • حقق هدفك', width / 2, 174);

      // Completion ring and current period badge at the upper-right.
      drawProgressRing(1385, 103, 61);
      ctx.fillStyle = palette.card;
      ctx.shadowColor = 'rgba(122,44,83,0.12)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 5;
      roundedRect(ctx, 1500, 43, 248, 119, 25);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = palette.divider;
      ctx.lineWidth = 2;
      roundedRect(ctx, 1500, 43, 248, 119, 25);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      ctx.fillStyle = palette.title;
      ctx.font = '800 19px Tajawal, Arial, sans-serif';
      ctx.fillText('الفترة الحالية', 1624, 78);
      ctx.font = '900 32px Tajawal, Arial, sans-serif';
      const firstDayNumber = (days[0]?.dayIndex ?? 0) + 1;
      const lastDayNumber = (days[days.length - 1]?.dayIndex ?? firstDayNumber - 1) + 1;
      ctx.fillText(firstDayNumber + ' - ' + lastDayNumber + ' يوم', 1624, 127);

      // Small divider and a compact, factual completion count below the title.
      ctx.fillStyle = palette.muted;
      ctx.font = '600 15px Tajawal, Arial, sans-serif';
      ctx.fillText(completedTasks + ' من ' + totalTasks + ' مهمة مكتملة', width / 2, 225);
      ctx.restore();
    };

    const drawDayRow = (
      entry: ReturnType<typeof makeEntry>,
      x: number,
      y: number,
      rowHeight: number,
    ) => {
      const day = entry.day;
      const count = day.tasks.length;
      const done = day.tasks.filter((task) => task.done).length;
      const isComplete = day.done || (count > 0 && done === count);
      const rowGradient = ctx.createLinearGradient(x, y, x + columnWidth, y + rowHeight);
      rowGradient.addColorStop(0, '#fffafd');
      rowGradient.addColorStop(1, palette.card);
      ctx.save();
      ctx.shadowColor = 'rgba(80,35,62,0.12)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = rowGradient;
      roundedRect(ctx, x, y, columnWidth, rowHeight, 19);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = palette.divider;
      ctx.lineWidth = 2;
      roundedRect(ctx, x, y, columnWidth, rowHeight, 19);
      ctx.stroke();

      // Day label on the far right, matching the bold pink day capsule in the reference.
      const labelX = x + columnWidth - 160;
      ctx.fillStyle = isComplete ? palette.accentSoft : palette.cardHeader;
      roundedRect(ctx, labelX, y + 6, 148, rowHeight - 12, 14);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      ctx.fillStyle = palette.title;
      ctx.font = '800 19px Tajawal, Arial, sans-serif';
      const ordinals = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر', 'الثالث عشر', 'الرابع عشر', 'الخامس عشر'];
      const dayNumber = day.dayIndex + 1;
      ctx.fillText('اليوم ' + (ordinals[dayNumber] || dayNumber), labelX + 74, y + rowHeight / 2 + 7);

      // Date and weekday are grouped at the left edge of the row.
      const date = new Date(day.date + 'T12:00:00');
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.title;
      ctx.font = '800 16px Tajawal, Arial, sans-serif';
      ctx.fillText(ARABIC_DAYS[date.getDay()], x + 86, y + rowHeight / 2 - 4);
      ctx.fillStyle = palette.muted;
      ctx.font = '600 13px Tajawal, Arial, sans-serif';
      ctx.direction = 'ltr';
      ctx.fillText(day.date.replace(/-/g, '/'), x + 86, y + rowHeight / 2 + 17);

      // A large check marker shows a fully completed day, as in the reference.
      const checkX = x + columnWidth - 192;
      const checkY = y + rowHeight / 2;
      ctx.beginPath();
      ctx.arc(checkX, checkY, 19, 0, Math.PI * 2);
      ctx.fillStyle = isComplete ? palette.accent : '#fffafd';
      ctx.fill();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      if (isComplete) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(checkX - 9, checkY);
        ctx.lineTo(checkX - 2, checkY + 7);
        ctx.lineTo(checkX + 10, checkY - 8);
        ctx.stroke();
      } else if (count > 0 && done > 0) {
        ctx.fillStyle = palette.accent;
        ctx.font = '700 10px Tajawal, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.direction = 'ltr';
        ctx.fillText(done + '/' + count, checkX, checkY + 4);
      }

      // Main task description occupies the wide center band.
      const taskX = x + 174;
      const taskWidth = columnWidth - 392;
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = day.isRestDay ? palette.muted : palette.body;
      ctx.font = '700 ' + taskFont + 'px Tajawal, Arial, sans-serif';
      const maxLines = Math.min(entry.lines.length, 3);
      const firstBaseline = y + rowHeight / 2 - ((maxLines - 1) * taskLineHeight) / 2 + 6;
      entry.lines.forEach((line, lineIndex) => {
        const shown = entry.lines.length >= 3 && lineIndex === 2 ? line : line;
        ctx.fillText(shown, taskX + taskWidth / 2, firstBaseline + lineIndex * taskLineHeight, taskWidth);
      });
      if (count > 1) {
        ctx.textAlign = 'right';
        ctx.fillStyle = palette.muted;
        ctx.font = '600 11px Tajawal, Arial, sans-serif';
        ctx.fillText(count + ' مهام', taskX + taskWidth - 4, y + rowHeight - 7);
      }
    };

    const drawFooter = (footerY: number) => {
      ctx.fillStyle = palette.footer;
      ctx.fillRect(0, footerY, width, footerHeight);
      ctx.fillStyle = palette.divider;
      ctx.fillRect(0, footerY, width, 3);

      const qrCard = (x: number, value: string, title: string, url: string, cta: string) => {
        const cardY = footerY + 12;
        const cardW = 520;
        const cardH = 174;
        ctx.fillStyle = palette.card;
        roundedRect(ctx, x, cardY, cardW, cardH, 24);
        ctx.fill();
        ctx.strokeStyle = palette.divider;
        ctx.lineWidth = 2;
        roundedRect(ctx, x, cardY, cardW, cardH, 24);
        ctx.stroke();
        try {
          drawQrCode(ctx, value, x + 17, cardY + 20, 132);
        } catch {
          ctx.fillStyle = palette.title;
          ctx.font = '700 18px Tajawal, Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('QR', x + 83, cardY + 92);
        }
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.fillStyle = palette.title;
        ctx.font = '900 24px Tajawal, Arial, sans-serif';
        ctx.fillText(title, x + 340, cardY + 49);
        ctx.fillStyle = palette.muted;
        ctx.font = '600 16px Tajawal, Arial, sans-serif';
        ctx.fillText(url, x + 340, cardY + 79);
        ctx.fillStyle = palette.accentSoft;
        roundedRect(ctx, x + 167, cardY + 104, 336, 47, 24);
        ctx.fill();
        ctx.strokeStyle = palette.accent;
        ctx.lineWidth = 1.5;
        roundedRect(ctx, x + 167, cardY + 104, 336, 47, 24);
        ctx.stroke();
        ctx.fillStyle = palette.title;
        ctx.font = '800 16px Tajawal, Arial, sans-serif';
        ctx.fillText(cta, x + 335, cardY + 134);
      };

      qrCard(48, SITE_LINK, 'موقع المنظومة', 'my-schedule-black.vercel.app', 'امسح الكود لزيارة الموقع');
      qrCard(width - 48 - 520, GROUP_LINK, 'قروب المناقشة', 't.me/gadrat_990', 'امسح الكود للانضمام للقروب');

      // Center illustration: clock, stacked books, blossoms and the encouragement line.
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.title;
      ctx.font = '800 26px Tajawal, Arial, sans-serif';
      ctx.fillText('أنت تقدر...', 840, footerY + 62);
      ctx.font = '700 24px Tajawal, Arial, sans-serif';
      ctx.fillText('ومع كل إنجاز،', 840, footerY + 98);
      ctx.fillText('أقرب لهدفك', 840, footerY + 132);
      ctx.fillStyle = palette.accent;
      ctx.font = '700 38px Tajawal, Arial, sans-serif';
      ctx.fillText('♡', 840, footerY + 174);

      const clockX = 1054;
      const clockY = footerY + 91;
      ctx.fillStyle = '#f6b3ca';
      roundedRect(ctx, clockX - 35, footerY + 139, 70, 17, 8);
      ctx.fill();
      ctx.fillStyle = '#e58aaa';
      roundedRect(ctx, clockX - 49, footerY + 158, 98, 15, 7);
      ctx.fill();
      ctx.fillStyle = '#c76f91';
      roundedRect(ctx, clockX - 58, footerY + 176, 116, 14, 7);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(clockX, clockY, 46, 0, Math.PI * 2);
      ctx.fillStyle = '#fff8fb';
      ctx.fill();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = '#59354b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(clockX, clockY);
      ctx.lineTo(clockX - 1, clockY - 24);
      ctx.moveTo(clockX, clockY);
      ctx.lineTo(clockX + 23, clockY + 8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(clockX, clockY, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#59354b';
      ctx.fill();
      drawBlossom(clockX + 66, footerY + 136, 15);

      // Slim finishing ribbon, echoing the bottom banner of the first image.
      const ribbonX = 246;
      const ribbonY = footerY + 210;
      const ribbonW = width - ribbonX * 2;
      ctx.fillStyle = palette.accentSoft;
      roundedRect(ctx, ribbonX, ribbonY, ribbonW, 34, 17);
      ctx.fill();
      ctx.strokeStyle = palette.divider;
      ctx.lineWidth = 1.5;
      roundedRect(ctx, ribbonX, ribbonY, ribbonW, 34, 17);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      ctx.fillStyle = palette.title;
      ctx.font = '800 16px Tajawal, Arial, sans-serif';
      ctx.fillText('🏆  معًا نحو التفوق     |     ⭐  كل يوم أفضل     |     منظومة المذاكرة', width / 2, ribbonY + 23);
    };

    const drawAll = () => {
      drawHeader();
      let y = contentTop;
      rowHeights.forEach((height, index) => {
        const left = leftEntries[index];
        const right = rightEntries[index];
        if (left) drawDayRow(left, marginX, y, height);
        if (right) drawDayRow(right, marginX + columnWidth + columnGap, y, height);
        y += height + rowGap;
      });
      drawFooter(canvas.height - footerHeight);

      try {
        resolve(canvas.toDataURL('image/png'));
      } catch {
        reject(new Error('تعذر إنشاء ملف الصورة'));
      }
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(drawAll).catch(drawAll);
    } else {
      drawAll();
    }
  });
}

function drawSchedulePortrait(days: Schedule['days'], progress: number, completedTasks: number, totalTasks: number, design: DesignKey): Promise<string> {
  return new Promise((resolve, reject) => {
    const p = PALETTES[design];
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return reject(new Error('تعذر تجهيز الصورة'));

    // Exact TikTok / full-screen vertical format: 1080 × 1920 (9:16).
    const width = 1080;
    const height = 1920;
    const margin = 34;
    const headerTop = 34;
    const headerHeight = 178;
    const gridTop = 232;
    const footerHeight = 330;
    const footerY = height - footerHeight;
    const columnGap = 13;
    const rowGap = 13;
    const columns = 3;
    const rows = Math.ceil(days.length / columns);
    const cardWidth = (width - margin * 2 - columnGap * (columns - 1)) / columns;
    const cardHeight = (footerY - gridTop - rowGap * Math.max(0, rows - 1) - 12) / Math.max(1, rows);
    const dayHeaderHeight = 43;
    const cardBodyPadding = 10;
    const maxTasksInDay = Math.max(1, ...days.map((day) => day.tasks.length));
    const taskRowHeight = Math.max(16, Math.floor((cardHeight - dayHeaderHeight - cardBodyPadding * 2 - 29) / maxTasksInDay));

    canvas.width = width;
    canvas.height = height;

    const rounded = (x: number, y: number, w: number, h: number, radius: number) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
    };
    const rtl = (value: string, x: number, y: number, font: string, color: string,
      align: CanvasTextAlign = 'center', maxWidth?: number) => {
      ctx.direction = 'rtl';
      ctx.textAlign = align;
      ctx.font = font;
      ctx.fillStyle = color;
      if (maxWidth) ctx.fillText(value, x, y, maxWidth);
      else ctx.fillText(value, x, y);
    };

    // Premium background with restrained decorative elements.
    ctx.fillStyle = p.background;
    ctx.fillRect(0, 0, width, height);
    const wash = ctx.createLinearGradient(0, 0, width, height);
    wash.addColorStop(0, p.background);
    wash.addColorStop(0.52, p.accentSoft);
    wash.addColorStop(1, p.accentSoft);
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = p.divider;
    ctx.lineWidth = 3;
    rounded(14, 14, width - 28, height - 28, 30);
    ctx.stroke();

    // Fine corner ornaments keep the page decorative without competing with the schedule.
    ctx.save();
    ctx.globalAlpha = design === 'rose' ? 0.42 : 0.22;
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(25, 250); ctx.quadraticCurveTo(62, 222, 91, 250);
    ctx.moveTo(width - 25, 250); ctx.quadraticCurveTo(width - 62, 222, width - 91, 250);
    ctx.moveTo(25, footerY - 8); ctx.quadraticCurveTo(64, footerY - 38, 96, footerY - 8);
    ctx.moveTo(width - 25, footerY - 8); ctx.quadraticCurveTo(width - 64, footerY - 38, width - 96, footerY - 8);
    ctx.stroke();
    ctx.restore();
    if (design === 'rose') {
      ctx.globalAlpha = 0.42;
      drawFlower(ctx, 55, 70, 23, p.accent);
      drawFlower(ctx, width - 55, 70, 23, p.accent);
      ctx.globalAlpha = 1;
    } else {
      drawThemeDecorations(ctx, design, p);
    }

    // Header plaque.
    ctx.save();
    ctx.shadowColor = 'rgba(30,25,40,0.12)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = p.card;
    rounded(36, headerTop, width - 72, headerHeight, 27);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = p.divider;
    ctx.lineWidth = 2;
    rounded(36, headerTop, width - 72, headerHeight, 27);
    ctx.stroke();

    rtl('خطة المذاكرة', width / 2, 88, '900 47px Tajawal, Arial, sans-serif', p.title);
    rtl('منظومة المذاكرة', width / 2, 124, '700 20px Tajawal, Arial, sans-serif', p.muted);

    const firstDay = (days[0]?.dayIndex ?? 0) + 1;
    const lastDay = (days[days.length - 1]?.dayIndex ?? firstDay - 1) + 1;
    const rangeX = width - 66;
    ctx.fillStyle = p.accentSoft;
    rounded(rangeX - 188, 143, 188, 48, 17);
    ctx.fill();
    rtl('الأيام ' + firstDay + ' – ' + lastDay, rangeX - 94, 174,
      '800 18px Tajawal, Arial, sans-serif', p.title);

    // Progress summary with a neat ring and a compact count.
    const ringX = 96;
    const ringY = 111;
    ctx.beginPath();
    ctx.arc(ringX, ringY, 30, 0, Math.PI * 2);
    ctx.strokeStyle = p.progressTrack;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ringX, ringY, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(100, progress)) / 100);
    ctx.strokeStyle = p.accent;
    ctx.lineCap = 'round';
    ctx.stroke();
    rtl(Math.round(progress) + '%', ringX, ringY + 6, '900 17px Tajawal, Arial, sans-serif', p.title);
    rtl(completedTasks + ' / ' + totalTasks + ' مهمة مكتملة', 150, 177,
      '700 14px Tajawal, Arial, sans-serif', p.muted, 'left');

    const ordinals = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر', 'الثالث عشر', 'الرابع عشر', 'الخامس عشر'];

    days.forEach((day, index) => {
      // Arabic reading order: day 1 at top-right, then across to the left.
      const column = index % columns;
      const row = Math.floor(index / columns);
      const x = width - margin - cardWidth - column * (cardWidth + columnGap);
      const y = gridTop + row * (cardHeight + rowGap);
      const count = day.tasks.length;
      const done = day.tasks.filter((task) => task.done).length;
      const date = new Date(day.date + 'T12:00:00');

      // Individual day card.
      ctx.save();
      ctx.shadowColor = 'rgba(40,28,48,0.10)';
      ctx.shadowBlur = 11;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = p.card;
      rounded(x, y, cardWidth, cardHeight, 17);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = p.divider;
      ctx.lineWidth = 1.7;
      rounded(x, y, cardWidth, cardHeight, 17);
      ctx.stroke();

      // Day-title strip and number medallion.
      ctx.fillStyle = p.cardHeader;
      rounded(x + 7, y + 7, cardWidth - 14, dayHeaderHeight, 11);
      ctx.fill();
      ctx.fillStyle = p.accent;
      rounded(x + 7, y + 7, 6, dayHeaderHeight, 3);
      ctx.fill();

      const dayNo = day.dayIndex + 1;
      ctx.beginPath();
      ctx.arc(x + 27, y + 28, 14, 0, Math.PI * 2);
      ctx.fillStyle = p.accent;
      ctx.fill();
      ctx.direction = 'ltr';
      ctx.textAlign = 'center';
      ctx.font = '800 13px Arial, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(String(dayNo), x + 27, y + 33);

      rtl('اليوم ' + (ordinals[dayNo] || dayNo), x + cardWidth - 18, y + 25,
        '900 16px Tajawal, Arial, sans-serif', p.title, 'right');
      rtl(ARABIC_DAYS[date.getDay()], x + cardWidth - 18, y + 42,
        '600 11px Tajawal, Arial, sans-serif', p.muted, 'right');

      if (count > 0) {
        day.tasks.forEach((task, taskIndex) => {
          const rowY = y + dayHeaderHeight + 14 + taskIndex * taskRowHeight;
          if (taskIndex > 0) {
            ctx.strokeStyle = p.divider;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x + 12, rowY - 2);
            ctx.lineTo(x + cardWidth - 12, rowY - 2);
            ctx.stroke();
          }

          const boxSize = Math.max(14, Math.min(20, taskRowHeight - 5));
          const boxX = x + cardWidth - 14 - boxSize;
          const boxY = rowY + (taskRowHeight - boxSize) / 2;
          ctx.fillStyle = task.done ? p.accentSoft : '#ffffff';
          rounded(boxX, boxY, boxSize, boxSize, 3);
          ctx.fill();
          ctx.strokeStyle = p.accent;
          ctx.lineWidth = 1.7;
          rounded(boxX, boxY, boxSize, boxSize, 3);
          ctx.stroke();

          if (task.done) {
            ctx.strokeStyle = p.accent;
            ctx.lineWidth = 2.1;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(boxX + 3, boxY + boxSize * 0.52);
            ctx.lineTo(boxX + boxSize * 0.42, boxY + boxSize - 4);
            ctx.lineTo(boxX + boxSize - 3, boxY + 4);
            ctx.stroke();
          }

          const label = formatTaskSummary([task]);
          const fontSize = taskRowHeight <= 18 ? 9 : taskRowHeight <= 22 ? 10 : taskRowHeight <= 26 ? 11 : 13;
          rtl(label, boxX - 8, rowY + taskRowHeight / 2 + fontSize * 0.34,
            '700 ' + fontSize + 'px Tajawal, Arial, sans-serif', task.done ? p.muted : p.body,
            'right', Math.max(34, boxX - x - 20));
        });
      } else {
        const empty = day.isRestDay ? 'يوم راحة' : day.isReviewDay ? 'مراجعة' : 'لا توجد مهام';
        rtl(empty, x + cardWidth / 2, y + dayHeaderHeight + 39,
          '700 14px Tajawal, Arial, sans-serif', p.muted);
      }

      // Compact completion count at the base of each card.
      ctx.fillStyle = p.accentSoft;
      rounded(x + 10, y + cardHeight - 24, cardWidth - 20, 17, 7);
      ctx.fill();
      rtl(count ? done + ' من ' + count + ' مهام' : (day.isRestDay ? 'استراحة' : 'يوم خفيف'),
        x + cardWidth / 2, y + cardHeight - 12,
        '700 10px Tajawal, Arial, sans-serif', p.title);
    });

    // Bottom action area: the website is deliberately the main and clearest CTA.
    ctx.fillStyle = p.footer;
    ctx.fillRect(0, footerY, width, footerHeight);
    ctx.fillStyle = p.divider;
    ctx.fillRect(0, footerY, width, 3);

    // Main website card with large scannable QR and a readable URL pill.
    const siteX = 38;
    const siteY = footerY + 16;
    const siteW = width - 76;
    const siteH = 180;
    ctx.save();
    ctx.shadowColor = 'rgba(35,25,45,0.16)';
    ctx.shadowBlur = 15;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = p.card;
    rounded(siteX, siteY, siteW, siteH, 23);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 3;
    rounded(siteX, siteY, siteW, siteH, 23);
    ctx.stroke();

    // Website QR card.
    const siteQrSize = 132;
    const siteQrX = siteX + siteW - siteQrSize - 17;
    const siteQrY = siteY + 24;
    ctx.fillStyle = '#ffffff';
    rounded(siteQrX - 4, siteQrY - 4, siteQrSize + 8, siteQrSize + 8, 10);
    ctx.fill();
    try {
      drawQrCode(ctx, SITE_LINK, siteQrX, siteQrY, siteQrSize);
    } catch {
      // The printed URL remains available if QR rendering fails.
    }

    rtl('ابدأ من موقع المنظومة', siteQrX - 22, siteY + 48,
      '900 26px Tajawal, Arial, sans-serif', p.title, 'right', siteW - siteQrSize - 65);
    rtl('أنشئ جدولك وتابع إنجازك', siteQrX - 22, siteY + 78,
      '700 17px Tajawal, Arial, sans-serif', p.muted, 'right', siteW - siteQrSize - 65);

    const urlX = siteX + 20;
    const urlY = siteY + 112;
    const urlW = siteW - siteQrSize - 75;
    ctx.fillStyle = p.accentSoft;
    rounded(urlX, urlY, urlW, 48, 13);
    ctx.fill();
    ctx.strokeStyle = p.divider;
    ctx.lineWidth = 1;
    rounded(urlX, urlY, urlW, 48, 13);
    ctx.stroke();
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.font = '800 16px Arial, sans-serif';
    ctx.fillStyle = p.title;
    ctx.fillText('my-schedule-black.vercel.app', urlX + urlW / 2, urlY + 30, urlW - 12);

    // Secondary community link: compact, visible, but visually subordinate.
    const groupY = siteY + siteH + 10;
    const groupH = 86;
    const groupX = 180;
    const groupW = width - 360;
    ctx.fillStyle = p.card;
    rounded(groupX, groupY, groupW, groupH, 16);
    ctx.fill();
    ctx.strokeStyle = p.divider;
    ctx.lineWidth = 1.5;
    rounded(groupX, groupY, groupW, groupH, 16);
    ctx.stroke();

    const groupQr = 68;
    try {
      drawQrCode(ctx, GROUP_LINK, groupX + groupW - groupQr - 9, groupY + 9, groupQr);
    } catch {
      // Text link remains visible.
    }
    rtl('قروب المناقشة', groupX + groupW - groupQr - 24, groupY + 37,
      '800 16px Tajawal, Arial, sans-serif', p.title, 'right', groupW - groupQr - 50);
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.font = '700 14px Arial, sans-serif';
    ctx.fillStyle = p.muted;
    ctx.fillText('t.me/gadrat_990', groupX + 18, groupY + 60);

    // Small footer note.
    rtl('كل إنجاز يبدأ بخطوة • ضع ✓ عند إتمام المهمة', width / 2, height - 17,
      '700 13px Tajawal, Arial, sans-serif', p.title);

    try {
      resolve(canvas.toDataURL('image/png'));
    } catch {
      reject(new Error('تعذر إنشاء ملف الصورة'));
    }
  });
}

export default function ScheduleImageExport({ schedule }: Props) {
  const [open, setOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [design, setDesign] = useState<DesignKey>('rose');
  const [layout, setLayout] = useState<'landscape' | 'portrait'>('landscape');
  const [pageIndex, setPageIndex] = useState(0);
  const [error, setError] = useState('');
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);

  const daysPerImage = layout === 'portrait' ? PORTRAIT_DAYS_PER_IMAGE : DAYS_PER_IMAGE;
  const pageCount = Math.max(1, Math.ceil(schedule.days.length / daysPerImage));
  const pageStart = pageIndex * daysPerImage;
  const pageDays = schedule.days.slice(pageStart, pageStart + daysPerImage);

  const prepareImage = async (
    targetPageIndex: number = pageIndex,
    targetLayout: 'landscape' | 'portrait' = layout,
  ) => {
    setBusy(true);
    setError('');
    setLayout(targetLayout);
    if (targetLayout !== layout || targetPageIndex !== pageIndex) setImageUrl('');
    const currentDaysPerImage = targetLayout === 'portrait' ? PORTRAIT_DAYS_PER_IMAGE : DAYS_PER_IMAGE;
    const currentPageCount = Math.max(1, Math.ceil(schedule.days.length / currentDaysPerImage));
    const safePageIndex = Math.max(0, Math.min(currentPageCount - 1, targetPageIndex));
    const start = safePageIndex * currentDaysPerImage;
    const days = schedule.days.slice(start, start + currentDaysPerImage);
    const total = days.reduce((sum, day) => sum + day.tasks.length, 0);
    const completed = days.reduce((sum, day) => sum + day.tasks.filter((task) => task.done).length, 0);
    const dayCompleted = days.filter((day) => day.done).length;
    const pageProgress = total > 0 ? Math.round((completed / total) * 100) : Math.round((dayCompleted / Math.max(1, days.length)) * 100);
    try {
      const url = targetLayout === 'portrait'
        ? await drawSchedulePortrait(days, pageProgress, completed, total, design)
        : await drawSchedule(days, pageProgress, completed, total, design);
      if (!url || !url.startsWith('data:image/png')) throw new Error('لم يتم إنشاء صورة صالحة؛ جرّب مرة أخرى.');
      setPageIndex(safePageIndex);
      setImageUrl(url);
      setZoomOpen(false);
      setZoomScale(1);
      setOpen(true);
    } catch (err) {
      setImageUrl('');
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء تجهيز الصورة');
    } finally {
      setBusy(false);
    }
  };

  const downloadImage = () => {
    if (!imageUrl) return;
    const link = document.createElement('a');
    link.href = imageUrl;
    const first = pageDays[0]?.dayIndex + 1 || 1;
    const last = pageDays[pageDays.length - 1]?.dayIndex + 1 || first;
    link.download = 'جدول-منظومة-المذاكرة-' + (layout === 'portrait' ? 'طولي-' : 'عرضي-') + first + '-' + last + '.png';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const shareImage = async () => {
    if (!imageUrl) return;
    setSharing(true);
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const first = pageDays[0]?.dayIndex + 1 || 1;
      const last = pageDays[pageDays.length - 1]?.dayIndex + 1 || first;
      const file = new File([blob], 'جدول-منظومة-المذاكرة-' + (layout === 'portrait' ? 'طولي-' : 'عرضي-') + first + '-' + last + '.png', { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'جدول المذاكرة',
          text: 'هذا جدولي من منظومة المذاكرة',
        });
      } else {
        downloadImage();
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setError('تعذرت المشاركة المباشرة؛ استخدم زر حفظ الصورة.');
    } finally {
      setSharing(false);
    }
  };

  return (
    <>
      <button onClick={() => prepareImage(0)} disabled={busy} className="btn-gold w-full sm:w-auto">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
        {busy ? 'جارٍ تجهيز الصورة...' : 'إنشاء صور للجدول'}
      </button>
      {error && <p role="alert" className="w-full text-center text-xs text-red-400">{error}</p>}
      {open && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-ink-950/95 p-2 backdrop-blur-sm sm:p-3" onClick={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <div className="flex h-[94dvh] max-h-[94vh] min-h-0 w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-ink-600 bg-ink-900 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-ink-700 px-4 py-3">
              <div className="flex items-center gap-2 text-white"><ImageIcon className="h-4 w-4 text-gold-300" /><span className="font-bold">صمّم صور جدولك</span></div>
              <button onClick={() => { setZoomOpen(false); setOpen(false); }} className="rounded-lg p-2 text-ink-300 hover:bg-ink-800" aria-label="إغلاق"><X className="h-5 w-5" /></button>
            </div>

            <div className="max-h-[34dvh] shrink-0 space-y-3 overflow-y-auto overscroll-contain border-b border-ink-700 bg-ink-850/70 p-3">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-bold text-ink-200"><ImageIcon className="h-4 w-4 text-gold-300" />اتجاه الصورة</div>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => { setPageIndex(0); void prepareImage(0, 'landscape'); }} disabled={busy} aria-pressed={layout === 'landscape'} className={'rounded-xl border px-3 py-3 text-sm font-bold transition-all ' + (layout === 'landscape' ? 'border-gold-400/60 bg-gold-400/10 text-gold-200' : 'border-ink-700 bg-ink-900 text-ink-300 hover:border-ink-500')}>عرضي</button>
                  <button type="button" onClick={() => { setPageIndex(0); void prepareImage(0, 'portrait'); }} disabled={busy} aria-pressed={layout === 'portrait'} className={'rounded-xl border px-3 py-3 text-sm font-bold transition-all ' + (layout === 'portrait' ? 'border-gold-400/60 bg-gold-400/10 text-gold-200' : 'border-ink-700 bg-ink-900 text-ink-300 hover:border-ink-500')}>طولي 9:16</button>
                </div>
              </div>
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-bold text-ink-200"><CalendarDays className="h-4 w-4 text-gold-300" />{layout === 'portrait' ? 'قسّم الجدول إلى فترات من 15 يومًا' : 'قسّم الجدول إلى فترات من 15 يومًا'}</div>
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: pageCount }, (_, index) => {
                    const first = index * daysPerImage + 1;
                    const last = Math.min((index + 1) * daysPerImage, schedule.days.length);
                    return (
                      <button
                        key={index}
                        type="button"
                        onClick={() => prepareImage(index, layout)}
                        disabled={busy}
                        aria-pressed={pageIndex === index}
                        className={'rounded-xl border px-3 py-2 text-xs font-bold transition-all ' + (pageIndex === index ? 'border-gold-400/60 bg-gold-400/10 text-gold-200' : 'border-ink-700 bg-ink-900 text-ink-300 hover:border-ink-500')}
                      >
                        الأيام {first}–{last}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-bold text-ink-200"><Palette className="h-4 w-4 text-gold-300" />اختر التصميم</div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {DESIGNS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setDesign(item.id)}
                      aria-pressed={design === item.id}
                      className={'rounded-xl border px-2 py-2 text-center transition-all ' + (design === item.id ? 'border-gold-400/60 bg-gold-400/10 text-gold-200' : 'border-ink-700 bg-ink-900 text-ink-300 hover:border-ink-500')}
                    >
                      <span className="mx-auto mb-1 block h-5 w-5 rounded-full border border-white/20" style={{ backgroundColor: item.swatch }} />
                      <span className="block text-xs font-bold">{item.label}</span>
                      <span className="mt-1 block text-[10px] opacity-70">{item.description}</span>
                    </button>
                  ))}
                </div>
              </div>
              <button onClick={() => prepareImage(pageIndex, layout)} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-lg border border-gold-400/30 bg-gold-400/10 py-2.5 text-xs font-bold text-gold-200 disabled:opacity-50">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
                {busy ? 'جارٍ تجهيز المعاينة...' : 'تطبيق التصميم على هذه الفترة'}
              </button>
            </div>

            <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-ink-950 p-2 sm:p-3">
              {busy ? (
                <div className="flex flex-col items-center gap-3 text-sm text-ink-300" role="status" aria-live="polite">
                  <Loader2 className="h-8 w-8 animate-spin text-gold-300" />
                  <span>جارٍ إنشاء صورة الجدول...</span>
                </div>
              ) : imageUrl ? (
                <button
                  type="button"
                  onClick={() => { setZoomScale(1); setZoomOpen(true); }}
                  className="group relative flex h-full min-h-0 max-h-full max-w-full items-center justify-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-300"
                  aria-label="فتح صورة الجدول بالحجم الكامل"
                  title="اضغط لعرض الصورة وتكبيرها"
                >
                  <img
                    src={imageUrl}
                    alt={'معاينة جدول المذاكرة للفترة ' + (pageIndex + 1) + ' من ' + pageCount}
                    className={'block max-h-full max-w-full rounded-lg object-contain ' + (layout === 'portrait' ? 'h-full w-auto' : 'h-auto w-full')}
                  />
                  <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full border border-white/20 bg-ink-950/85 px-3 py-1.5 text-[11px] font-bold text-white opacity-90 shadow-lg transition group-hover:opacity-100">
                    <Maximize2 className="h-3.5 w-3.5" />
                    اضغط للتكبير
                  </span>
                </button>
              ) : (
                <div className="px-4 text-center text-sm text-ink-400" role="status">
                  {error || 'اختر اتجاه الصورة لإنشاء المعاينة.'}
                </div>
              )}
            </div>
            <div className="border-t border-ink-700 px-4 py-3 text-center text-xs leading-6 text-ink-400">
              {layout === 'portrait' ? 'كل صورة طولية تعرض 15 يومًا في بطاقات شبكية، وكل مهمة بجوارها مربع تأشير مستقل.' : 'كل صورة عرضية تحتوي على 15 يومًا كحد أقصى، مع QR للموقع وQR لقروب المناقشة.'}
              الصورة المحفوظة ثابتة؛ تحديث الإنجاز يبقى داخل الموقع.
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-ink-700 p-3 sm:flex sm:p-4">
              <button onClick={shareImage} disabled={sharing || !imageUrl} className="btn-gold flex-1">
                {sharing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />}
                {sharing ? 'جارٍ فتح المشاركة...' : 'مشاركة هذه الصورة'}
              </button>
              <button onClick={downloadImage} disabled={!imageUrl} className="btn-ghost flex-1"><Download className="h-4 w-4" />حفظ هذه الصورة</button>
              <button onClick={() => { setZoomOpen(false); setOpen(false); }} className="btn-ghost col-span-2 flex-1 sm:col-span-1">إغلاق</button>
            </div>
          </div>
        {zoomOpen && imageUrl && (
          <div
            className="fixed inset-0 z-[150] flex flex-col bg-black/95 p-2 sm:p-4"
            onClick={() => setZoomOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="عرض صورة الجدول بالحجم الكامل"
          >
            <div className="flex shrink-0 items-center justify-between gap-3 pb-3 text-white" onClick={(event) => event.stopPropagation()}>
              <span className="text-sm font-bold">عرض صورة الجدول</span>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                className="rounded-xl border border-white/20 bg-white/10 p-2 text-white hover:bg-white/20"
                aria-label="إغلاق عرض الصورة"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div
              className="flex min-h-0 flex-1 items-center justify-center overflow-auto overscroll-contain"
              onClick={(event) => event.stopPropagation()}
            >
              <img
                src={imageUrl}
                alt={'صورة جدول المذاكرة المكبرة للفترة ' + (pageIndex + 1) + ' من ' + pageCount}
                draggable={false}
                className="h-auto max-h-none max-w-none select-none rounded-md shadow-2xl transition-transform duration-150"
                style={{
                  width: (layout === 'portrait' ? 'min(92vw, 55vh)' : 'min(92vw, 110vh)'),
                  transform: 'scale(' + zoomScale + ')',
                  transformOrigin: 'center center',
                }}
              />
            </div>
            <div className="flex shrink-0 items-center justify-center gap-3 pt-3" onClick={(event) => event.stopPropagation()}>
              <button
                type="button"
                onClick={() => setZoomScale((value) => Math.max(1, Number((value - 0.25).toFixed(2))))}
                disabled={zoomScale <= 1}
                className="inline-flex min-w-28 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-bold text-white disabled:opacity-35"
              >
                <ZoomOut className="h-4 w-4" />
                تصغير
              </button>
              <span className="min-w-14 text-center text-sm font-bold tabular-nums text-white">{Math.round(zoomScale * 100)}%</span>
              <button
                type="button"
                onClick={() => setZoomScale((value) => Math.min(3, Number((value + 0.25).toFixed(2))))}
                disabled={zoomScale >= 3}
                className="inline-flex min-w-28 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-bold text-white disabled:opacity-35"
              >
                <ZoomIn className="h-4 w-4" />
                تكبير
              </button>
            </div>
            <p className="shrink-0 pt-2 text-center text-[11px] text-white/60">يمكنك التكبير والتصغير بالأزرار، والضغط خارج الصورة للإغلاق.</p>
          </div>
        )}
        </div>
      )}
    </>
  );
}
