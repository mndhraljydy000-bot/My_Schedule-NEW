import { useEffect, useState } from 'react';
import { Download, Image as ImageIcon, X, CheckCircle2, LoaderCircle } from 'lucide-react';
import type { Schedule } from '../data/sources';
import { ARABIC_DAYS } from '../data/sources';
import { formatArabicDate } from '../utils/scheduler';

interface Props {
  schedule: Schedule;
  progress: number;
  completedTasks: number;
  totalTasks: number;
}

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

function drawSchedule(schedule: Schedule, progress: number, completedTasks: number, totalTasks: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const days = schedule.days;
    const columns = 5;
    const margin = 72;
    const gap = 18;
    const cardWidth = 276;
    const maxTasks = Math.max(1, ...days.map((day) => day.tasks.length));
    const cardHeight = Math.max(188, 142 + Math.min(maxTasks, 7) * 34);
    const rows = Math.ceil(days.length / columns);
    const headerHeight = 250;
    const footerHeight = 100;
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = headerHeight + margin + rows * cardHeight + Math.max(0, rows - 1) * gap + footerHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return reject(new Error('تعذر تجهيز الصورة'));

    ctx.fillStyle = '#eaf1f6';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const draw = () => {
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#163b4b';
      ctx.font = '900 48px Tajawal, Arial, sans-serif';
      ctx.fillText('جدول المذاكرة الذكي', 1510, 82);
      ctx.fillStyle = '#58717c';
      ctx.font = '600 25px Tajawal, Arial, sans-serif';
      ctx.fillText((schedule.testType === 'qiyas' ? 'اختبار القدرات العامة' : 'الاختبار التحصيلي') + '  •  ' + formatArabicDate(schedule.startDate) + ' — ' + formatArabicDate(schedule.endDate), 1510, 128);

      ctx.fillStyle = '#ffffff';
      roundedRect(ctx, 72, 158, 1456, 70, 22);
      ctx.fill();
      ctx.fillStyle = '#163b4b';
      ctx.font = '800 27px Tajawal, Arial, sans-serif';
      ctx.fillText('مستوى التقدم', 1480, 203);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#58717c';
      ctx.font = '700 25px Tajawal, Arial, sans-serif';
      ctx.fillText(progress + '%', 105, 203);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#dce6ec';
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

    const drawCards = () => {
      days.forEach((day, index) => {
        const col = index % columns;
        const row = Math.floor(index / columns);
        const x = 72 + (columns - 1 - col) * (cardWidth + gap);
        const y = headerHeight + margin + row * (cardHeight + gap);
        ctx.fillStyle = '#ffffff';
        roundedRect(ctx, x, y, cardWidth, cardHeight, 18);
        ctx.fill();
        ctx.fillStyle = day.isReviewDay ? '#e7f5ed' : day.isRestDay ? '#e7f3fa' : '#edf3f7';
        roundedRect(ctx, x + 10, y + 10, cardWidth - 20, 43, 12);
        ctx.fill();
        ctx.textAlign = 'right';
        ctx.direction = 'rtl';
        ctx.fillStyle = '#164354';
        ctx.font = '800 22px Tajawal, Arial, sans-serif';
        ctx.fillText('اليوم ' + (day.dayIndex + 1), x + cardWidth - 22, y + 39);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#607783';
        ctx.font = '600 16px Tajawal, Arial, sans-serif';
        const date = new Date(day.date + 'T12:00:00');
        ctx.fillText(ARABIC_DAYS[date.getDay()] + ' • ' + day.date, x + 20, y + 39);

        let taskY = y + 83;
        if (day.isRestDay) {
          ctx.textAlign = 'center';
          ctx.fillStyle = '#397a9a';
          ctx.font = '800 22px Tajawal, Arial, sans-serif';
          ctx.fillText('يوم راحة', x + cardWidth / 2, taskY + 14);
        } else if (day.tasks.length === 0) {
          ctx.textAlign = 'center';
          ctx.fillStyle = '#607783';
          ctx.font = '600 18px Tajawal, Arial, sans-serif';
          ctx.fillText(day.phase || 'لا توجد مهام', x + cardWidth / 2, taskY + 14);
        } else {
          day.tasks.slice(0, 7).forEach((task) => {
            ctx.textAlign = 'right';
            ctx.fillStyle = task.done ? '#39845d' : '#273e4a';
            ctx.font = '600 17px Tajawal, Arial, sans-serif';
            const label = task.label.length > 42 ? task.label.slice(0, 40) + '…' : task.label;
            const lines = wrapText(ctx, label, cardWidth - 56).slice(0, 2);
            ctx.beginPath();
            ctx.arc(x + cardWidth - 25, taskY + 1, 7, 0, Math.PI * 2);
            ctx.fillStyle = task.done ? '#3e9b69' : '#b9c7ce';
            ctx.fill();
            ctx.fillStyle = task.done ? '#39845d' : '#273e4a';
            lines.forEach((line, lineIndex) => ctx.fillText(line, x + cardWidth - 42, taskY + 7 + lineIndex * 20));
            taskY += lines.length > 1 ? 43 : 31;
          });
          if (day.tasks.length > 7) {
            ctx.textAlign = 'right';
            ctx.fillStyle = '#607783';
            ctx.font = '600 15px Tajawal, Arial, sans-serif';
            ctx.fillText('+' + (day.tasks.length - 7) + ' مهام أخرى', x + cardWidth - 22, y + cardHeight - 12);
          }
        }
        if (day.isReviewDay) {
          ctx.textAlign = 'left';
          ctx.fillStyle = '#39845d';
          ctx.font = '700 14px Tajawal, Arial, sans-serif';
          ctx.fillText('مراجعة', x + 20, y + cardHeight - 15);
        }
        if (day.done) {
          ctx.textAlign = 'left';
          ctx.fillStyle = '#39845d';
          ctx.font = '700 14px Tajawal, Arial, sans-serif';
          ctx.fillText('مكتمل ✓', x + 20, y + cardHeight - 15);
        }
      });

      const footerY = canvas.height - 48;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#58717c';
      ctx.font = '700 20px Tajawal, Arial, sans-serif';
      ctx.fillText('منظومة المذاكرة  •  my-schedule-black.vercel.app  •  ' + completedTasks + ' من ' + totalTasks + ' مهمة مكتملة', 800, footerY);
      try {
        resolve(canvas.toDataURL('image/png'));
      } catch {
        reject(new Error('تعذر إنشاء ملف الصورة'));
      }
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(draw).catch(draw);
    } else {
      draw();
    }
  });
}

export default function ScheduleImageExport({ schedule, progress, completedTasks, totalTasks }: Props) {
  const [open, setOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => () => {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
  }, [imageUrl]);

  const prepareImage = async () => {
    setBusy(true);
    setError('');
    try {
      const url = await drawSchedule(schedule, progress, completedTasks, totalTasks);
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

  return (
    <>
      <button onClick={prepareImage} disabled={busy} className="btn-gold w-full sm:w-auto">
        {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
        {busy ? 'جارٍ تجهيز الصورة...' : 'تنزيل الجدول كصورة'}
      </button>
      {error && <p role="alert" className="w-full text-center text-xs text-red-400">{error}</p>}
      {open && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-ink-950/90 p-3 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-ink-600 bg-ink-900 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-ink-700 px-4 py-3">
              <div className="flex items-center gap-2 text-white"><ImageIcon className="h-4 w-4 text-gold-300" /><span className="font-bold">معاينة صورة الجدول</span></div>
              <button onClick={() => setOpen(false)} className="rounded-lg p-2 text-ink-300 hover:bg-ink-800" aria-label="إغلاق"><X className="h-5 w-5" /></button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto bg-ink-950 p-3">
              <img src={imageUrl} alt="معاينة جدول المذاكرة" className="mx-auto h-auto w-full rounded-lg" />
            </div>
            <div className="flex flex-col gap-2 border-t border-ink-700 p-4 sm:flex-row">
              <button onClick={downloadImage} className="btn-gold flex-1"><Download className="h-4 w-4" />حفظ الصورة على الجهاز</button>
              <button onClick={() => setOpen(false)} className="btn-ghost flex-1">إغلاق</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
