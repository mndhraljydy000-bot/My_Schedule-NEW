import { useState } from 'react';
import { Download, Image as ImageIcon, X, Loader2, Share2, Palette, CalendarDays } from 'lucide-react';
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
const PORTRAIT_DAYS_PER_IMAGE = 7;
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

    // TikTok-style portrait canvas: 1080 × 1920 (9:16).
    const width = 1080;
    const height = 1920;
    const margin = 40;
    const top = 242;
    const footerHeight = 370;
    const footerY = height - footerHeight;
    const columnGap = 16;
    const rowGap = 14;
    const cardWidth = (width - margin * 2 - columnGap) / 2;
    const gridRows = Math.ceil(days.length / 2);
    const cardHeight = (footerY - top - rowGap * Math.max(0, gridRows - 1) - 8) / Math.max(1, gridRows);
    const dayHeaderHeight = 48;
    const maxTasksInDay = Math.max(1, ...days.map((day) => day.tasks.length));
    const taskRowHeight = Math.max(19, Math.floor((cardHeight - dayHeaderHeight - 20) / maxTasksInDay));

    canvas.width = width;
    canvas.height = height;

    const rounded = (x: number, y: number, w: number, h: number, radius: number) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
    };
    const rtl = (value: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'center', maxWidth?: number) => {
      ctx.direction = 'rtl';
      ctx.textAlign = align;
      ctx.font = font;
      ctx.fillStyle = color;
      if (maxWidth) ctx.fillText(value, x, y, maxWidth);
      else ctx.fillText(value, x, y);
    };

    // Soft branded background with a decorative frame.
    ctx.fillStyle = p.background;
    ctx.fillRect(0, 0, width, height);
    const wash = ctx.createLinearGradient(0, 0, width, height);
    wash.addColorStop(0, p.background);
    wash.addColorStop(0.55, paletteColor(p.background, p.accentSoft, 0.18));
    wash.addColorStop(1, p.accentSoft);
    ctx.globalAlpha = 0.82;
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = p.divider;
    ctx.lineWidth = 4;
    rounded(14, 14, width - 28, height - 28, 30);
    ctx.stroke();

    if (design === 'rose') {
      ctx.globalAlpha = 0.65;
      drawFlower(ctx, 67, 70, 29, p.accent);
      drawFlower(ctx, width - 67, 70, 29, p.accent);
      drawFlower(ctx, 67, height - 66, 24, p.accent);
      drawFlower(ctx, width - 67, height - 66, 24, p.accent);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = p.accent;
      ctx.globalAlpha = 0.2;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(34, 170);
      ctx.quadraticCurveTo(92, 132, 142, 173);
      ctx.moveTo(width - 34, 170);
      ctx.quadraticCurveTo(width - 92, 132, width - 142, 173);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      drawThemeDecorations(ctx, design, p);
    }

    // Header card.
    ctx.save();
    ctx.shadowColor = 'rgba(40,30,45,0.10)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = p.card;
    rounded(38, 34, width - 76, 190, 28);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = p.divider;
    ctx.lineWidth = 2;
    rounded(38, 34, width - 76, 190, 28);
    ctx.stroke();

    rtl('جدول المذاكرة', width / 2, 91, '900 48px Tajawal, Arial, sans-serif', p.title);
    rtl('منظومة المذاكرة', width / 2, 130, '700 22px Tajawal, Arial, sans-serif', p.muted);

    // Progress ring and summary.
    ctx.beginPath();
    ctx.arc(160, 178, 32, 0, Math.PI * 2);
    ctx.strokeStyle = p.progressTrack;
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(160, 178, 32, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(100, progress)) / 100);
    ctx.strokeStyle = p.accent;
    ctx.lineCap = 'round';
    ctx.stroke();
    rtl(Math.round(progress) + '%', 160, 185, '900 18px Tajawal, Arial, sans-serif', p.title);
    rtl('نسبة الإنجاز', 278, 166, '800 21px Tajawal, Arial, sans-serif', p.title, 'right');
    rtl(completedTasks + ' من ' + totalTasks + ' مهمة مكتملة', 278, 196, '600 16px Tajawal, Arial, sans-serif', p.muted, 'right');

    const first = (days[0]?.dayIndex ?? 0) + 1;
    const last = (days[days.length - 1]?.dayIndex ?? 0) + 1;
    rtl('خطة 7 أيام', width - 105, 166, '900 20px Tajawal, Arial, sans-serif', p.accent);
    rtl(first + ' – ' + last, width - 105, 197, '700 17px Tajawal, Arial, sans-serif', p.muted);

    const ordinals = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر', 'الثالث عشر', 'الرابع عشر', 'الخامس عشر'];

    days.forEach((day, index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      // Arabic reading order: day 1 appears in the right column.
      const x = column === 0 ? width - margin - cardWidth : margin;
      const y = top + row * (cardHeight + rowGap);
      const count = day.tasks.length;
      const done = day.tasks.filter((task) => task.done).length;
      const date = new Date(day.date + 'T12:00:00');

      ctx.save();
      ctx.shadowColor = 'rgba(45,30,55,0.12)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = p.card;
      rounded(x, y, cardWidth, cardHeight, 20);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = p.divider;
      ctx.lineWidth = 2;
      rounded(x, y, cardWidth, cardHeight, 20);
      ctx.stroke();

      // Colored day-heading ribbon.
      ctx.fillStyle = p.cardHeader;
      rounded(x + 8, y + 8, cardWidth - 16, dayHeaderHeight, 13);
      ctx.fill();
      ctx.fillStyle = p.accent;
      rounded(x + 8, y + 8, 7, dayHeaderHeight, 4);
      ctx.fill();

      const dayLabel = 'اليوم ' + (ordinals[day.dayIndex + 1] || (day.dayIndex + 1));
      rtl(dayLabel, x + cardWidth - 24, y + 37, '900 18px Tajawal, Arial, sans-serif', p.title, 'right');
      rtl(ARABIC_DAYS[date.getDay()] + '  •  ' + day.date.replace(/-/g, '/'),
        x + 24, y + 36, '700 13px Tajawal, Arial, sans-serif', p.muted, 'left');

      // Per-task checkbox rows inside each day card.
      if (count > 0) {
        day.tasks.forEach((task, taskIndex) => {
          const rowY = y + dayHeaderHeight + 15 + taskIndex * taskRowHeight;
          if (taskIndex > 0) {
            ctx.strokeStyle = p.divider;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x + 17, rowY);
            ctx.lineTo(x + cardWidth - 17, rowY);
            ctx.stroke();
          }

          const boxSize = Math.max(15, Math.min(22, taskRowHeight - 5));
          const boxX = x + cardWidth - 18 - boxSize;
          const boxY = rowY + (taskRowHeight - boxSize) / 2;
          ctx.fillStyle = task.done ? p.accentSoft : '#ffffff';
          rounded(boxX, boxY, boxSize, boxSize, 4);
          ctx.fill();
          ctx.strokeStyle = p.accent;
          ctx.lineWidth = 2;
          rounded(boxX, boxY, boxSize, boxSize, 4);
          ctx.stroke();

          if (task.done) {
            ctx.strokeStyle = p.accent;
            ctx.lineWidth = 2.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(boxX + 4, boxY + boxSize * 0.52);
            ctx.lineTo(boxX + boxSize * 0.43, boxY + boxSize - 5);
            ctx.lineTo(boxX + boxSize - 4, boxY + 5);
            ctx.stroke();
          }

          const label = formatTaskSummary([task]);
          const fontSize = taskRowHeight < 23 ? 11 : taskRowHeight < 27 ? 12 : 14;
          rtl(label, boxX - 10, rowY + taskRowHeight / 2 + fontSize * 0.34,
            '700 ' + fontSize + 'px Tajawal, Arial, sans-serif', task.done ? p.muted : p.body,
            'right', Math.max(40, boxX - x - 25));
        });
      } else {
        const emptyLabel = day.isRestDay ? 'يوم راحة واستعادة نشاط' : day.isReviewDay ? '📖 مراجعة' : 'لا توجد مهام';
        rtl(emptyLabel, x + cardWidth / 2, y + dayHeaderHeight + 53,
          '700 16px Tajawal, Arial, sans-serif', p.muted);
      }

      // Small completion marker in the lower corner of the card.
      if (count > 0 && done === count) {
        ctx.fillStyle = p.accentSoft;
        ctx.beginPath();
        ctx.arc(x + 22, y + cardHeight - 20, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Strong primary call-to-action for the website, with a large readable URL and QR.
    ctx.fillStyle = p.footer;
    ctx.fillRect(0, footerY, width, footerHeight);
    ctx.fillStyle = p.divider;
    ctx.fillRect(0, footerY, width, 3);

    const siteX = 48;
    const siteY = footerY + 18;
    const siteW = width - 96;
    const siteH = 154;
    ctx.save();
    ctx.shadowColor = 'rgba(35,25,45,0.16)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = p.card;
    rounded(siteX, siteY, siteW, siteH, 22);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 3;
    rounded(siteX, siteY, siteW, siteH, 22);
    ctx.stroke();

    const siteQrSize = 120;
    const siteQrX = siteX + siteW - siteQrSize - 18;
    const siteQrY = siteY + 17;
    try {
      drawQrCode(ctx, SITE_LINK, siteQrX, siteQrY, siteQrSize);
    } catch {
      ctx.fillStyle = '#ffffff';
      rounded(siteQrX, siteQrY, siteQrSize, siteQrSize, 9);
      ctx.fill();
      ctx.strokeStyle = p.divider;
      ctx.lineWidth = 1;
      rounded(siteQrX, siteQrY, siteQrSize, siteQrSize, 9);
      ctx.stroke();
    }

    rtl('ابدأ مذاكرتك من هنا', siteX + siteW - siteQrSize - 42, siteY + 43,
      '900 26px Tajawal, Arial, sans-serif', p.title, 'right', siteW - siteQrSize - 60);
    rtl('موقع منظومة المذاكرة', siteX + siteW - siteQrSize - 42, siteY + 76,
      '700 17px Tajawal, Arial, sans-serif', p.muted, 'right', siteW - siteQrSize - 60);

    const urlPillX = siteX + 20;
    const urlPillY = siteY + 94;
    const urlPillW = siteW - siteQrSize - 75;
    ctx.fillStyle = p.accentSoft;
    rounded(urlPillX, urlPillY, urlPillW, 43, 12);
    ctx.fill();
    ctx.strokeStyle = p.divider;
    ctx.lineWidth = 1;
    rounded(urlPillX, urlPillY, urlPillW, 43, 12);
    ctx.stroke();
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.font = '800 17px Arial, sans-serif';
    ctx.fillStyle = p.title;
    ctx.fillText('my-schedule-black.vercel.app', urlPillX + urlPillW / 2, urlPillY + 28, urlPillW - 14);

    // Secondary community link. The site remains the most prominent action.
    const groupW = 500;
    const groupH = 105;
    const groupX = (width - groupW) / 2;
    const groupY = siteY + siteH + 12;
    ctx.fillStyle = p.card;
    rounded(groupX, groupY, groupW, groupH, 18);
    ctx.fill();
    ctx.strokeStyle = p.divider;
    ctx.lineWidth = 2;
    rounded(groupX, groupY, groupW, groupH, 18);
    ctx.stroke();
    try {
      drawQrCode(ctx, GROUP_LINK, groupX + groupW - 88, groupY + 12, 80);
    } catch {
      // Community link remains visible even if QR rendering fails.
    }
    rtl('قروب المناقشة', groupX + groupW - 108, groupY + 44,
      '900 18px Tajawal, Arial, sans-serif', p.title, 'right');
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.font = '700 15px Arial, sans-serif';
    ctx.fillStyle = p.muted;
    ctx.fillText('t.me/gadrat_990', groupX + 20, groupY + 68);

    rtl('ضع علامة ✓ أمام كل مهمة بعد إنجازها', width / 2, height - 17,
      '700 14px Tajawal, Arial, sans-serif', p.title);

    try {
      resolve(canvas.toDataURL('image/png'));
    } catch {
      reject(new Error('تعذر إنشاء ملف الصورة'));
    }
  });
}

// Mix two hex colors for a subtle background wash.
function paletteColor(a: string, b: string, amount: number): string {
  const parse = (v: string) => [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16));
  const ca = parse(a);
  const cb = parse(b);
  return '#' + ca.map((v, i) => Math.round(v * (1 - amount) + cb[i] * amount).toString(16).padStart(2, '0')).join('');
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

  const daysPerImage = layout === 'portrait' ? PORTRAIT_DAYS_PER_IMAGE : DAYS_PER_IMAGE;
  const pageCount = Math.max(1, Math.ceil(schedule.days.length / daysPerImage));
  const pageStart = pageIndex * daysPerImage;
  const pageDays = schedule.days.slice(pageStart, pageStart + daysPerImage);

  const prepareImage = async (targetPageIndex: number = pageIndex) => {
    setBusy(true);
    setError('');
    const currentDaysPerImage = layout === 'portrait' ? PORTRAIT_DAYS_PER_IMAGE : DAYS_PER_IMAGE;
    const currentPageCount = Math.max(1, Math.ceil(schedule.days.length / currentDaysPerImage));
    const safePageIndex = Math.max(0, Math.min(currentPageCount - 1, targetPageIndex));
    const start = safePageIndex * currentDaysPerImage;
    const days = schedule.days.slice(start, start + currentDaysPerImage);
    const total = days.reduce((sum, day) => sum + day.tasks.length, 0);
    const completed = days.reduce((sum, day) => sum + day.tasks.filter((task) => task.done).length, 0);
    const dayCompleted = days.filter((day) => day.done).length;
    const pageProgress = total > 0 ? Math.round((completed / total) * 100) : Math.round((dayCompleted / Math.max(1, days.length)) * 100);
    try {
      const url = layout === 'portrait' ? await drawSchedulePortrait(days, pageProgress, completed, total, design) : await drawSchedule(days, pageProgress, completed, total, design);
      setPageIndex(safePageIndex);
      setImageUrl(url);
      setOpen(true);
    } catch (err) {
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
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-ink-950/90 p-3 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-ink-600 bg-ink-900 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-ink-700 px-4 py-3">
              <div className="flex items-center gap-2 text-white"><ImageIcon className="h-4 w-4 text-gold-300" /><span className="font-bold">صمّم صور جدولك</span></div>
              <button onClick={() => setOpen(false)} className="rounded-lg p-2 text-ink-300 hover:bg-ink-800" aria-label="إغلاق"><X className="h-5 w-5" /></button>
            </div>

            <div className="space-y-4 border-b border-ink-700 bg-ink-850/70 p-3">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-bold text-ink-200"><ImageIcon className="h-4 w-4 text-gold-300" />اتجاه الصورة</div>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => { setLayout('landscape'); setPageIndex(0); setImageUrl(''); }} aria-pressed={layout === 'landscape'} className={'rounded-xl border px-3 py-3 text-sm font-bold transition-all ' + (layout === 'landscape' ? 'border-gold-400/60 bg-gold-400/10 text-gold-200' : 'border-ink-700 bg-ink-900 text-ink-300 hover:border-ink-500')}>عرضي</button>
                  <button type="button" onClick={() => { setLayout('portrait'); setPageIndex(0); setImageUrl(''); }} aria-pressed={layout === 'portrait'} className={'rounded-xl border px-3 py-3 text-sm font-bold transition-all ' + (layout === 'portrait' ? 'border-gold-400/60 bg-gold-400/10 text-gold-200' : 'border-ink-700 bg-ink-900 text-ink-300 hover:border-ink-500')}>طولي 9:16</button>
                </div>
              </div>
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-bold text-ink-200"><CalendarDays className="h-4 w-4 text-gold-300" />{layout === 'portrait' ? 'قسّم الجدول إلى أسابيع من 7 أيام' : 'قسّم الجدول إلى فترات من 15 يومًا'}</div>
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: pageCount }, (_, index) => {
                    const first = index * daysPerImage + 1;
                    const last = Math.min((index + 1) * daysPerImage, schedule.days.length);
                    return (
                      <button
                        key={index}
                        type="button"
                        onClick={() => prepareImage(index)}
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
              <button onClick={() => prepareImage(pageIndex)} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-lg border border-gold-400/30 bg-gold-400/10 py-2.5 text-xs font-bold text-gold-200 disabled:opacity-50">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
                {busy ? 'جارٍ تجهيز المعاينة...' : 'تطبيق التصميم على هذه الفترة'}
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-auto bg-ink-950 p-3">
              {imageUrl ? <img src={imageUrl} alt={'معاينة جدول المذاكرة للفترة ' + (pageIndex + 1) + ' من ' + pageCount} className={'mx-auto h-auto rounded-lg ' + (layout === 'portrait' ? 'w-auto max-w-full max-h-[70vh]' : 'w-full')} /> : null}
            </div>
            <div className="border-t border-ink-700 px-4 py-3 text-center text-xs leading-6 text-ink-400">
              {layout === 'portrait' ? 'كل صورة طولية تعرض 7 أيام، وكل مهمة بجوارها مربع تأشير مستقل. المربعات المعلّمة تعكس إنجازك الحالي، ويمكن إضافة العلامات يدويًا بعد حفظ الصورة.' : 'كل صورة عرضية تحتوي على 15 يومًا كحد أقصى، مع QR للموقع وQR لقروب المناقشة.'}
              الصورة المحفوظة ثابتة؛ تحديث الإنجاز يبقى داخل الموقع.
            </div>
            <div className="flex flex-col gap-2 border-t border-ink-700 p-4 sm:flex-row">
              <button onClick={shareImage} disabled={sharing || !imageUrl} className="btn-gold flex-1">
                {sharing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />}
                {sharing ? 'جارٍ فتح المشاركة...' : 'مشاركة هذه الصورة'}
              </button>
              <button onClick={downloadImage} disabled={!imageUrl} className="btn-ghost flex-1"><Download className="h-4 w-4" />حفظ هذه الصورة</button>
              <button onClick={() => setOpen(false)} className="btn-ghost flex-1">إغلاق</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
