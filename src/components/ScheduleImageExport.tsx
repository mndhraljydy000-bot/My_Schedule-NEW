import { useState } from 'react';
import { Download, Image as ImageIcon, X, Loader2, Share2, Palette } from 'lucide-react';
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

type DesignKey = 'ice' | 'midnight' | 'paper';

const DESIGNS: { id: DesignKey; label: string; description: string }[] = [
  { id: 'ice', label: 'الأزرق', description: 'هوية هادئة' },
  { id: 'midnight', label: 'الليلي', description: 'داكن وأنيق' },
  { id: 'paper', label: 'الورقي', description: 'مناسب للطباعة' },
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
}> = {
  ice: {
    background: '#eaf1f6', card: '#ffffff', cardHeader: '#edf3f7',
    title: '#163b4b', muted: '#607783', body: '#273e4a',
    completed: '#39845d', pending: '#b9c7ce', review: '#e7f5ed',
    rest: '#e7f3fa', progressCard: '#ffffff', progressTrack: '#dce6ec',
    footer: '#ffffff', divider: '#d5e1e7',
  },
  midnight: {
    background: '#101c2a', card: '#17283a', cardHeader: '#22384d',
    title: '#f2f7fb', muted: '#a9bfce', body: '#edf4f8',
    completed: '#70d5a0', pending: '#617a8c', review: '#1d3d37',
    rest: '#1c3b50', progressCard: '#17283a', progressTrack: '#344b5d',
    footer: '#17283a', divider: '#344b5d',
  },
  paper: {
    background: '#f4ecdf', card: '#fffdf8', cardHeader: '#eee3d1',
    title: '#45382b', muted: '#837363', body: '#493d32',
    completed: '#3e8b63', pending: '#c4b7a5', review: '#e8efe4',
    rest: '#e6eef2', progressCard: '#fffdf8', progressTrack: '#e4d8c6',
    footer: '#fffdf8', divider: '#e5dac9',
  },
};

const CHANNEL_LINK = 'https://t.me/m57mm1';
const GROUP_LINK = 'https://t.me/gadrat_990';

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
  return lines;
}

function drawQrCode(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number) {
  const qr = qrcodegen.QrCode.encodeText(value, qrcodegen.QrCode.Ecc.QUARTILE);
  const quietZone = 4;
  const moduleCount = qr.size + quietZone * 2;
  const moduleSize = Math.max(1, Math.floor(size / moduleCount));
  const drawnSize = moduleCount * moduleSize;
  const offset = Math.floor((size - drawnSize) / 2);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = '#163b4b';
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
  schedule: Schedule,
  progress: number,
  completedTasks: number,
  totalTasks: number,
  design: DesignKey,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const palette = PALETTES[design];
    const days = schedule.days;
    const columns = 5;
    const margin = 68;
    const gap = 18;
    const cardWidth = 276;
    const maxTasks = Math.max(1, ...days.map((day) => day.tasks.length));
    const cardHeight = Math.max(190, 112 + maxTasks * 43);
    const rows = Math.ceil(days.length / columns);
    const headerHeight = 250;
    const footerHeight = 220;
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = headerHeight + margin + rows * cardHeight + Math.max(0, rows - 1) * gap + footerHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return reject(new Error('تعذر تجهيز الصورة'));

    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const drawCards = () => {
      days.forEach((day, index) => {
        const col = index % columns;
        const row = Math.floor(index / columns);
        const x = 72 + (columns - 1 - col) * (cardWidth + gap);
        const y = headerHeight + margin + row * (cardHeight + gap);
        ctx.fillStyle = palette.card;
        roundedRect(ctx, x, y, cardWidth, cardHeight, 18);
        ctx.fill();

        ctx.fillStyle = day.isReviewDay ? palette.review : day.isRestDay ? palette.rest : palette.cardHeader;
        roundedRect(ctx, x + 10, y + 10, cardWidth - 20, 43, 12);
        ctx.fill();

        ctx.textAlign = 'right';
        ctx.direction = 'rtl';
        ctx.fillStyle = palette.title;
        ctx.font = '800 22px Tajawal, Arial, sans-serif';
        ctx.fillText('اليوم ' + (day.dayIndex + 1), x + cardWidth - 22, y + 39);

        ctx.textAlign = 'left';
        ctx.fillStyle = palette.muted;
        ctx.font = '600 15px Tajawal, Arial, sans-serif';
        const date = new Date(day.date + 'T12:00:00');
        ctx.fillText(ARABIC_DAYS[date.getDay()] + ' • ' + day.date, x + 20, y + 39);

        let taskY = y + 82;
        if (day.isRestDay) {
          ctx.textAlign = 'center';
          ctx.fillStyle = palette.muted;
          ctx.font = '800 22px Tajawal, Arial, sans-serif';
          ctx.fillText('يوم راحة', x + cardWidth / 2, taskY + 14);
        } else if (day.tasks.length === 0) {
          ctx.textAlign = 'center';
          ctx.fillStyle = palette.muted;
          ctx.font = '600 17px Tajawal, Arial, sans-serif';
          ctx.fillText(day.phase || 'لا توجد مهام', x + cardWidth / 2, taskY + 14);
        } else {
          day.tasks.forEach((task) => {
            ctx.textAlign = 'right';
            ctx.direction = 'rtl';
            ctx.font = '600 16px Tajawal, Arial, sans-serif';
            const label = task.label.length > 46 ? task.label.slice(0, 44) + '…' : task.label;
            const lines = wrapText(ctx, label, cardWidth - 58).slice(0, 2);
            ctx.beginPath();
            ctx.arc(x + cardWidth - 25, taskY + 1, 7, 0, Math.PI * 2);
            ctx.fillStyle = task.done ? palette.completed : palette.pending;
            ctx.fill();
            ctx.fillStyle = task.done ? palette.completed : palette.body;
            lines.forEach((line, lineIndex) => ctx.fillText(line, x + cardWidth - 42, taskY + 7 + lineIndex * 19));
            taskY += lines.length > 1 ? 39 : 29;
          });
        }

        if (day.isReviewDay || day.done) {
          ctx.textAlign = 'left';
          ctx.fillStyle = palette.completed;
          ctx.font = '700 14px Tajawal, Arial, sans-serif';
          ctx.fillText(day.done ? 'مكتمل ✓' : 'مراجعة', x + 20, y + cardHeight - 14);
        }
      });

      drawFooter();
    };

    const drawFooter = () => {
      const footerY = canvas.height - footerHeight;
      ctx.fillStyle = palette.footer;
      ctx.fillRect(0, footerY, canvas.width, footerHeight);
      ctx.fillStyle = palette.divider;
      ctx.fillRect(0, footerY, canvas.width, 2);

      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = palette.title;
      ctx.font = '900 29px Tajawal, Arial, sans-serif';
      ctx.fillText('منظومة المذاكرة', 1110, footerY + 58);
      ctx.fillStyle = palette.muted;
      ctx.font = '600 19px Tajawal, Arial, sans-serif';
      ctx.fillText('خطتك، تقدمك، وإنجازك في مكان واحد', 1110, footerY + 93);
      ctx.fillStyle = palette.title;
      ctx.font = '700 17px Tajawal, Arial, sans-serif';
      ctx.fillText(completedTasks + ' من ' + totalTasks + ' مهمة مكتملة  •  نسبة الإنجاز ' + progress + '%', 1110, footerY + 132);
      ctx.fillStyle = palette.muted;
      ctx.font = '600 16px Tajawal, Arial, sans-serif';
      ctx.fillText('my-schedule-black.vercel.app', 1110, footerY + 166);

      const qrSize = 128;
      const qrY = footerY + 14;
      try {
        drawQrCode(ctx, GROUP_LINK, 1210, qrY, qrSize);
        drawQrCode(ctx, CHANNEL_LINK, 1400, qrY, qrSize);
      } catch {
        ctx.direction = 'ltr';
        ctx.textAlign = 'center';
        ctx.fillStyle = palette.title;
        ctx.font = '700 15px Arial, sans-serif';
        ctx.fillText('t.me/gadrat_990', 1274, qrY + 70);
        ctx.fillText('t.me/m57mm1', 1464, qrY + 70);
      }

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.muted;
      ctx.font = '700 15px Tajawal, Arial, sans-serif';
      ctx.fillText('القروب', 1274, footerY + 164);
      ctx.fillText('القناة', 1464, footerY + 164);
      ctx.textAlign = 'right';
      ctx.fillStyle = palette.muted;
      ctx.font = '500 12px Tajawal, Arial, sans-serif';
      ctx.fillText('امسح الرمز للانضمام أو المتابعة', 1550, footerY + 197);
      try {
        resolve(canvas.toDataURL('image/png'));
      } catch {
        reject(new Error('تعذر إنشاء ملف الصورة'));
      }
    };

    const drawHeader = () => {
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = palette.title;
      ctx.font = '900 48px Tajawal, Arial, sans-serif';
      ctx.fillText('جدول المذاكرة الذكي', 1510, 82);
      ctx.fillStyle = palette.muted;
      ctx.font = '600 25px Tajawal, Arial, sans-serif';
      ctx.fillText(
        (schedule.testType === 'qiyas' ? 'اختبار القدرات العامة' : 'الاختبار التحصيلي') +
          '  •  ' + formatArabicDate(schedule.startDate) + ' — ' + formatArabicDate(schedule.endDate),
        1510,
        128,
      );

      ctx.fillStyle = palette.progressCard;
      roundedRect(ctx, 72, 158, 1456, 70, 22);
      ctx.fill();
      ctx.fillStyle = palette.title;
      ctx.font = '800 27px Tajawal, Arial, sans-serif';
      ctx.fillText('مستوى التقدم', 1480, 203);
      ctx.textAlign = 'left';
      ctx.fillStyle = palette.muted;
      ctx.font = '700 25px Tajawal, Arial, sans-serif';
      ctx.fillText(progress + '%', 105, 203);
      ctx.textAlign = 'right';
      ctx.fillStyle = palette.progressTrack;
      roundedRect(ctx, 190, 185, 1170, 14, 7);
      ctx.fill();
      ctx.fillStyle = '#c59b36';
      roundedRect(ctx, 190, 185, 1170 * Math.max(0, Math.min(100, progress)) / 100, 14, 7);
      ctx.fill();

      const logo = new Image();
      logo.onload = () => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(105, 78, 46, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(logo, 59, 32, 92, 92);
        ctx.restore();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#b48a2c';
        ctx.font = '800 19px Tajawal, Arial, sans-serif';
        ctx.fillText('منظومة المذاكرة', 105, 145);
        drawCards();
      };
      logo.onerror = () => {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#b48a2c';
        ctx.font = '900 38px Tajawal, Arial, sans-serif';
        ctx.fillText('م', 105, 90);
        ctx.font = '800 19px Tajawal, Arial, sans-serif';
        ctx.fillText('منظومة المذاكرة', 105, 145);
        drawCards();
      };
      logo.src = '/pwa-512x512.png';
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(drawHeader).catch(drawHeader);
    } else {
      drawHeader();
    }
  });
}

export default function ScheduleImageExport({ schedule, progress, completedTasks, totalTasks }: Props) {
  const [open, setOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [design, setDesign] = useState<DesignKey>('ice');
  const [error, setError] = useState('');

  const prepareImage = async () => {
    setBusy(true);
    setError('');
    try {
      const url = await drawSchedule(schedule, progress, completedTasks, totalTasks, design);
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
    link.download = 'جدول-منظومة-المذاكرة.png';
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
      const file = new File([blob], 'جدول-منظومة-المذاكرة.png', { type: 'image/png' });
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
      <button onClick={prepareImage} disabled={busy} className="btn-gold w-full sm:w-auto">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
        {busy ? 'جارٍ تجهيز الصورة...' : 'إنشاء صورة للجدول'}
      </button>
      {error && <p role="alert" className="w-full text-center text-xs text-red-400">{error}</p>}
      {open && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-ink-950/90 p-3 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-ink-600 bg-ink-900 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-ink-700 px-4 py-3">
              <div className="flex items-center gap-2 text-white"><ImageIcon className="h-4 w-4 text-gold-300" /><span className="font-bold">صمّم صورة جدولك</span></div>
              <button onClick={() => setOpen(false)} className="rounded-lg p-2 text-ink-300 hover:bg-ink-800" aria-label="إغلاق"><X className="h-5 w-5" /></button>
            </div>
            <div className="border-b border-ink-700 bg-ink-850/70 p-3">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold text-ink-200"><Palette className="h-4 w-4 text-gold-300" />اختر قالب الصورة</div>
              <div className="grid grid-cols-3 gap-2">
                {DESIGNS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDesign(item.id)}
                    aria-pressed={design === item.id}
                    className={`rounded-xl border px-2 py-2 text-center transition-all ${design === item.id ? 'border-gold-400/60 bg-gold-400/10 text-gold-200' : 'border-ink-700 bg-ink-900 text-ink-300 hover:border-ink-500'}`}
                  >
                    <span className="block text-xs font-bold">{item.label}</span>
                    <span className="mt-1 block text-[10px] opacity-70">{item.description}</span>
                  </button>
                ))}
              </div>
              <button onClick={prepareImage} disabled={busy} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-gold-400/30 bg-gold-400/10 py-2 text-xs font-bold text-gold-200 disabled:opacity-50">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
                تطبيق القالب وتحديث المعاينة
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto bg-ink-950 p-3">
              <img src={imageUrl} alt="معاينة جدول المذاكرة مع رموز QR للقناة والقروب" className="mx-auto h-auto w-full rounded-lg" />
            </div>
            <div className="border-t border-ink-700 px-4 py-3 text-center text-xs text-ink-400">
              الصورة المحفوظة ثابتة؛ حدّث مهامك من لوحة الجدول التفاعلية ثم أنشئ صورة جديدة عند الحاجة.
            </div>
            <div className="flex flex-col gap-2 border-t border-ink-700 p-4 sm:flex-row">
              <button onClick={shareImage} disabled={sharing} className="btn-gold flex-1">
                {sharing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />}
                {sharing ? 'جارٍ فتح المشاركة...' : 'مشاركة الصورة'}
              </button>
              <button onClick={downloadImage} className="btn-ghost flex-1"><Download className="h-4 w-4" />حفظ الصورة</button>
              <button onClick={() => setOpen(false)} className="btn-ghost flex-1">إغلاق</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
