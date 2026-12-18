import { useState } from 'react';
import { Download, Image as ImageIcon, X, Loader2, Share2, Palette, CalendarDays } from 'lucide-react';
import type { Schedule } from '../data/sources';
import { ARABIC_DAYS } from '../data/sources';
import { formatArabicDate } from '../utils/scheduler';
import { qrcodegen } from '../utils/qrcodegen';

interface Props {
  schedule: Schedule;
  progress: number;
  completedTasks: number;
  totalTasks: number;
}

type DesignKey = 'rose' | 'fire' | 'midnight' | 'ice' | 'paper';

const DAYS_PER_IMAGE = 15;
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

function drawQrCard(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  title: string,
  urlLabel: string,
  palette: typeof PALETTES[DesignKey],
) {
  const cardWidth = 210;
  const cardHeight = 222;
  ctx.fillStyle = palette.card;
  roundedRect(ctx, x, y, cardWidth, cardHeight, 18);
  ctx.fill();
  ctx.strokeStyle = palette.divider;
  ctx.lineWidth = 2;
  roundedRect(ctx, x, y, cardWidth, cardHeight, 18);
  ctx.stroke();

  const qrSize = 142;
  try {
    drawQrCode(ctx, value, x + (cardWidth - qrSize) / 2, y + 10, qrSize);
  } catch {
    ctx.fillStyle = palette.title;
    ctx.font = '700 15px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('QR', x + cardWidth / 2, y + 88);
  }

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.title;
  ctx.font = '800 18px Tajawal, Arial, sans-serif';
  ctx.fillText(title, x + cardWidth / 2, y + 177);
  ctx.fillStyle = palette.muted;
  ctx.font = '600 12px Tajawal, Arial, sans-serif';
  ctx.fillText(urlLabel, x + cardWidth / 2, y + 202);
}

function drawSchedule(
  schedule: Schedule,
  days: Schedule['days'],
  progress: number,
  completedTasks: number,
  totalTasks: number,
  design: DesignKey,
  pageNumber: number,
  pageCount: number,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const palette = PALETTES[design];
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return reject(new Error('تعذر تجهيز الصورة'));

    const width = 1800;
    const margin = 66;
    const gapX = 22;
    const gapY = 22;
    const columns = 3;
    const cardWidth = (width - margin * 2 - gapX * 2) / columns;
    const headerHeight = 300;
    const footerHeight = 260;
    const top = 26;
    const taskFont = 20;
    const taskLine = 28;
    const innerWidth = cardWidth - 112;

    ctx.font = '600 ' + taskFont + 'px Tajawal, Arial, sans-serif';
    const measured = days.map((day) => {
      const taskLines = day.tasks.map((task) => wrapText(ctx, task.label, innerWidth));
      const contentHeight = day.isRestDay || !day.tasks.length
        ? 76
        : taskLines.reduce((sum, lines) => sum + lines.length * taskLine + 12, 0);
      return { taskLines, height: Math.max(220, 205 + contentHeight) };
    });
    const rowHeights = Array.from({ length: Math.ceil(days.length / columns) }, (_, row) =>
      Math.max(220, ...measured.slice(row * columns, row * columns + columns).map((item) => item.height))
    );
    const cardsHeight = rowHeights.reduce((sum, h) => sum + h, 0) + gapY * Math.max(0, rowHeights.length - 1);
    canvas.width = width;
    canvas.height = headerHeight + top + cardsHeight + footerHeight;

    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, width, canvas.height);
    const bg = ctx.createLinearGradient(0, 0, width, canvas.height);
    bg.addColorStop(0, palette.background);
    bg.addColorStop(1, palette.accentSoft);
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, canvas.height);
    ctx.globalAlpha = 1;
    drawThemeDecorations(ctx, design, palette);

    const drawCard = (day: Schedule['days'][number], index: number, x: number, y: number, h: number) => {
      ctx.save();
      ctx.shadowColor = 'rgba(45,35,55,0.13)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 7;
      ctx.fillStyle = palette.card;
      roundedRect(ctx, x, y, cardWidth, h, 24);
      ctx.fill();
      ctx.restore();

      // Double frame and a slim accent rail make each day read as a designed card.
      ctx.strokeStyle = palette.divider;
      ctx.lineWidth = 2;
      roundedRect(ctx, x, y, cardWidth, h, 24);
      ctx.stroke();
      if (design === 'rose') {
        ctx.strokeStyle = palette.accent;
        ctx.globalAlpha = 0.32;
        ctx.lineWidth = 3;
        roundedRect(ctx, x + 7, y + 7, cardWidth - 14, h - 14, 19);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = palette.accent;
        roundedRect(ctx, x + 18, y + 94, 5, Math.max(42, h - 132), 3);
        ctx.fill();
      }

      const head = ctx.createLinearGradient(x, y, x + cardWidth, y + 76);
      head.addColorStop(0, palette.cardHeader);
      head.addColorStop(1, palette.accentSoft);
      ctx.fillStyle = head;
      roundedRect(ctx, x + 12, y + 12, cardWidth - 24, 70, 18);
      ctx.fill();

      // Day number medallion
      ctx.beginPath();
      ctx.arc(x + cardWidth - 48, y + 47, 25, 0, Math.PI * 2);
      ctx.fillStyle = palette.accent;
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 20px Tajawal, Arial, sans-serif';
      ctx.fillText(String(day.dayIndex + 1), x + cardWidth - 48, y + 54);

      const date = new Date(day.date + 'T12:00:00');
      ctx.textAlign = 'right';
      ctx.fillStyle = palette.title;
      ctx.font = '800 21px Tajawal, Arial, sans-serif';
      ctx.fillText(ARABIC_DAYS[date.getDay()], x + cardWidth - 88, y + 43);
      ctx.textAlign = 'left';
      ctx.fillStyle = palette.muted;
      ctx.font = '600 16px Tajawal, Arial, sans-serif';
      ctx.fillText(day.date, x + 30, y + 53);

      const count = day.tasks.length;
      const done = day.tasks.filter((task) => task.done).length;
      // Keep the daily completion summary prominent in every card.
      ctx.textAlign = 'left';
      ctx.fillStyle = palette.accentSoft;
      roundedRect(ctx, x + 24, y + 98, 112, 29, 14);
      ctx.fill();
      ctx.fillStyle = palette.title;
      ctx.font = '700 14px Tajawal, Arial, sans-serif';
      ctx.fillText(day.isRestDay ? 'استراحة' : day.isReviewDay ? 'مراجعة' : count + ' مهام', x + 80, y + 118);

      let taskY = y + 154;
      if (day.isRestDay) {
        ctx.textAlign = 'center';
        ctx.fillStyle = palette.muted;
        ctx.font = '800 26px Tajawal, Arial, sans-serif';
        ctx.fillText('يوم راحة واستعادة نشاط', x + cardWidth / 2, taskY + 30);
      } else if (!count) {
        ctx.textAlign = 'center';
        ctx.fillStyle = palette.muted;
        ctx.font = '700 20px Tajawal, Arial, sans-serif';
        ctx.fillText(day.phase || 'لا توجد مهام', x + cardWidth / 2, taskY + 28);
      } else {
        const linesForDay = measured[index].taskLines;
        day.tasks.forEach((task, taskIndex) => {
          const lines = linesForDay[taskIndex];
          const itemHeight = lines.length * taskLine + 12;
          ctx.fillStyle = task.done ? palette.completed : palette.pending;
          roundedRect(ctx, x + cardWidth - 54, taskY - 3, 24, 24, 7);
          ctx.fill();
          if (task.done) {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(x + cardWidth - 49, taskY + 8);
            ctx.lineTo(x + cardWidth - 43, taskY + 14);
            ctx.lineTo(x + cardWidth - 34, taskY + 2);
            ctx.stroke();
          }
          ctx.direction = 'rtl';
          ctx.textAlign = 'right';
          ctx.fillStyle = task.done ? palette.completed : palette.body;
          ctx.font = (task.done ? '700 ' : '600 ') + taskFont + 'px Tajawal, Arial, sans-serif';
          lines.forEach((line, lineIndex) => {
            ctx.fillText(line, x + cardWidth - 68, taskY + 17 + lineIndex * taskLine);
          });
          taskY += itemHeight;
        });
      }

      // Bottom completion indicator
      if (count > 0) {
        const ratio = done / count;
        const barX = x + 26;
        const barY = y + h - 23;
        const barW = cardWidth - 52;
        ctx.fillStyle = palette.progressTrack;
        roundedRect(ctx, barX, barY, barW, 7, 4);
        ctx.fill();
        ctx.fillStyle = palette.completed;
        roundedRect(ctx, barX, barY, barW * ratio, 7, 4);
        ctx.fill();
        ctx.textAlign = 'right';
        ctx.fillStyle = palette.muted;
        ctx.font = '700 13px Tajawal, Arial, sans-serif';
        ctx.fillText(done + ' / ' + count + ' مكتملة', x + cardWidth - 27, barY - 8);
      } else if (day.done || day.isRestDay || day.isReviewDay) {
        ctx.textAlign = 'right';
        ctx.fillStyle = day.done ? palette.completed : palette.accent;
        ctx.font = '800 15px Tajawal, Arial, sans-serif';
        ctx.fillText(day.done ? 'اكتمل اليوم ✓' : day.isRestDay ? 'وقت للراحة' : 'يوم مراجعة', x + cardWidth - 28, y + h - 24);
      }
    };

    const drawAll = () => {
      // Header title and date range
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.title;
      ctx.font = '900 58px Tajawal, Arial, sans-serif';
      ctx.fillText('جدول المذاكرة الذكي', width / 2, 82);
      // Ornamental title divider and small floral marks frame the heading.
      ctx.strokeStyle = palette.accent;
      ctx.globalAlpha = design === 'rose' ? 0.65 : 0.35;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(width / 2 - 300, 105);
      ctx.lineTo(width / 2 - 205, 105);
      ctx.moveTo(width / 2 + 205, 105);
      ctx.lineTo(width / 2 + 300, 105);
      ctx.stroke();
      ctx.globalAlpha = 1;
      if (design === 'rose') {
        drawFlower(ctx, width / 2 - 320, 104, 12, palette.accent);
        drawFlower(ctx, width / 2 + 320, 104, 12, palette.accent);
      }
      ctx.fillStyle = palette.muted;
      ctx.font = '700 25px Tajawal, Arial, sans-serif';
      const firstDay = days[0];
      const lastDay = days[days.length - 1];
      ctx.fillText(
        (schedule.testType === 'qiyas' ? 'القدرات العامة' : 'الاختبار التحصيلي') +
          '  •  ' + formatArabicDate(firstDay.date) + ' — ' + formatArabicDate(lastDay.date),
        width / 2,
        126,
      );

      // Progress hero panel
      const panelX = margin;
      const panelY = 160;
      const panelW = width - margin * 2;
      ctx.fillStyle = palette.progressCard;
      roundedRect(ctx, panelX, panelY, panelW, 108, 24);
      ctx.fill();
      ctx.strokeStyle = palette.divider;
      ctx.lineWidth = 2;
      roundedRect(ctx, panelX, panelY, panelW, 108, 24);
      ctx.stroke();

      ctx.textAlign = 'right';
      ctx.fillStyle = palette.title;
      ctx.font = '800 23px Tajawal, Arial, sans-serif';
      ctx.fillText('إنجازك حتى الآن', width - margin - 28, panelY + 43);
      ctx.fillStyle = palette.muted;
      ctx.font = '600 17px Tajawal, Arial, sans-serif';
      ctx.fillText(completedTasks + ' من ' + totalTasks + ' مهمة مكتملة', width - margin - 28, panelY + 76);

      ctx.textAlign = 'left';
      ctx.fillStyle = palette.accent;
      ctx.font = '900 34px Tajawal, Arial, sans-serif';
      ctx.fillText(progress + '%', margin + 30, panelY + 64);
      const trackX = margin + 150;
      const trackW = panelW - 520;
      ctx.fillStyle = palette.progressTrack;
      roundedRect(ctx, trackX, panelY + 47, trackW, 18, 9);
      ctx.fill();
      ctx.fillStyle = palette.accent;
      roundedRect(ctx, trackX, panelY + 47, trackW * Math.max(0, Math.min(100, progress)) / 100, 18, 9);
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.fillStyle = palette.title;
      ctx.font = '800 19px Tajawal, Arial, sans-serif';
      ctx.fillText('الفترة ' + pageNumber + ' من ' + pageCount, width - margin - 150, panelY + 76);
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.muted;
      ctx.font = '600 14px Tajawal, Arial, sans-serif';
      ctx.fillText('كل يوم خطوة أقرب لهدفك', width / 2, panelY + 91);

      // Balanced three-column day cards
      let y = headerHeight + top;
      days.forEach((day, index) => {
        const row = Math.floor(index / columns);
        const col = index % columns;
        const x = margin + (columns - 1 - col) * (cardWidth + gapX);
        if (col === 0 && index > 0) {
          y += rowHeights[row - 1] + gapY;
        }
        drawCard(day, index, x, y, rowHeights[row]);
      });

      // Footer with real QR codes generated by the existing QR library
      const footerY = canvas.height - footerHeight;
      ctx.fillStyle = palette.footer;
      ctx.fillRect(0, footerY, width, footerHeight);
      ctx.fillStyle = palette.divider;
      ctx.fillRect(0, footerY, width, 3);
      drawQrCard(ctx, SITE_LINK, 680, footerY + 18, 'الموقع الإلكتروني', 'my-schedule-black.vercel.app', palette);
      drawQrCard(ctx, GROUP_LINK, 930, footerY + 18, 'قروب المناقشة', 't.me/gadrat_990', palette);

      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = palette.title;
      ctx.font = '900 37px Tajawal, Arial, sans-serif';
      ctx.fillText('منظومة المذاكرة', width - margin - 10, footerY + 76);
      ctx.fillStyle = palette.muted;
      ctx.font = '600 21px Tajawal, Arial, sans-serif';
      ctx.fillText('خطتك، تقدمك، وإنجازك في مكان واحد', width - margin - 10, footerY + 119);
      ctx.fillStyle = palette.accent;
      ctx.font = '800 19px Tajawal, Arial, sans-serif';
      ctx.fillText('ابدأ خطتك وشارك إنجازك', width - margin - 10, footerY + 164);

      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.fillStyle = palette.muted;
      ctx.font = '600 13px Arial, sans-serif';
      ctx.fillText('my-schedule-black.vercel.app', margin, footerY + footerHeight - 20);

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

export default function ScheduleImageExport({ schedule }: Props) {
  const [open, setOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [design, setDesign] = useState<DesignKey>('rose');
  const [pageIndex, setPageIndex] = useState(0);
  const [error, setError] = useState('');

  const pageCount = Math.max(1, Math.ceil(schedule.days.length / DAYS_PER_IMAGE));
  const pageStart = pageIndex * DAYS_PER_IMAGE;
  const pageDays = schedule.days.slice(pageStart, pageStart + DAYS_PER_IMAGE);

  const prepareImage = async (targetPageIndex: number = pageIndex) => {
    setBusy(true);
    setError('');
    const safePageIndex = Math.max(0, Math.min(pageCount - 1, targetPageIndex));
    const start = safePageIndex * DAYS_PER_IMAGE;
    const days = schedule.days.slice(start, start + DAYS_PER_IMAGE);
    const total = days.reduce((sum, day) => sum + day.tasks.length, 0);
    const completed = days.reduce((sum, day) => sum + day.tasks.filter((task) => task.done).length, 0);
    const dayCompleted = days.filter((day) => day.done).length;
    const pageProgress = total > 0 ? Math.round((completed / total) * 100) : Math.round((dayCompleted / Math.max(1, days.length)) * 100);
    try {
      const url = await drawSchedule(schedule, days, pageProgress, completed, total, design, safePageIndex + 1, pageCount);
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
    link.download = 'جدول-منظومة-المذاكرة-' + first + '-' + last + '.png';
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
      const file = new File([blob], 'جدول-منظومة-المذاكرة-' + first + '-' + last + '.png', { type: 'image/png' });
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
                <div className="mb-2 flex items-center gap-2 text-xs font-bold text-ink-200"><CalendarDays className="h-4 w-4 text-gold-300" />قسّم الجدول إلى فترات من 15 يومًا</div>
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: pageCount }, (_, index) => {
                    const first = index * DAYS_PER_IMAGE + 1;
                    const last = Math.min((index + 1) * DAYS_PER_IMAGE, schedule.days.length);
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
              {imageUrl ? <img src={imageUrl} alt={'معاينة جدول المذاكرة للفترة ' + (pageIndex + 1) + ' من ' + pageCount} className="mx-auto h-auto w-full rounded-lg" /> : null}
            </div>
            <div className="border-t border-ink-700 px-4 py-3 text-center text-xs leading-6 text-ink-400">
              كل صورة تحتوي على 15 يومًا كحد أقصى، مع رابط وQR للموقع ورابط وQR لقروب المناقشة فقط.
              الصورة المحفوظة ثابتة؛ التفاعل وتحديث الإنجاز يبقيان داخل الموقع.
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
