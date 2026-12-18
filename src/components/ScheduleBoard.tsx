import { CheckCircle2, Circle, Coffee, FileText, PlayCircle, RefreshCw, CalendarDays, Lock } from 'lucide-react';
import type { Schedule, ScheduleTask } from '../data/sources';
import { isFuture, isToday } from '../utils/scheduler';

interface Props {
  schedule: Schedule;
  onToggleTask: (dayIndex: number, taskId: string) => void;
  onConfirmDay: (dayIndex: number) => void;
}

const TASK_META = {
  video: { Icon: PlayCircle, label: 'شرح', color: 'text-sky-300' },
  test: { Icon: FileText, label: 'اختبار', color: 'text-gold-300' },
  review: { Icon: RefreshCw, label: 'مراجعة', color: 'text-emerald-300' },
} as const;

function TaskRow({
  task,
  disabled,
  onToggle,
}: {
  task: ScheduleTask;
  disabled: boolean;
  onToggle: () => void;
}) {
  const meta = TASK_META[task.type];
  const Icon = meta.Icon;

  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-pressed={task.done}
      className={`group flex w-full items-start gap-2.5 rounded-xl border px-3 py-2.5 text-right transition-all ${
        task.done
          ? 'border-emerald-400/25 bg-emerald-400/[0.07]'
          : 'border-ink-700/80 bg-ink-950/35 hover:border-gold-400/30 hover:bg-ink-800/70'
      } ${disabled && !task.done ? 'cursor-not-allowed opacity-55' : 'cursor-pointer'}`}
    >
      <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center">
        {task.done ? (
          <CheckCircle2 className="h-5 w-5 text-emerald-400" />
        ) : disabled ? (
          <Lock className="h-4 w-4 text-ink-500" />
        ) : (
          <Circle className="h-5 w-5 text-ink-500 transition-colors group-hover:text-gold-300" />
        )}
      </span>
      <Icon className={`mt-0.5 h-4 w-4 flex-shrink-0 ${meta.color}`} />
      <span className={`min-w-0 flex-1 text-xs leading-6 sm:text-sm ${task.done ? 'text-ink-400 line-through' : 'text-ink-100'}`}>
        {task.label}
      </span>
      <span className="mt-1 flex-shrink-0 text-[10px] text-ink-500">{meta.label}</span>
    </button>
  );
}

export default function ScheduleBoard({ schedule, onToggleTask, onConfirmDay }: Props) {
  return (
    <section aria-label="لوحة جدول المذاكرة" className="space-y-5" data-schedule-board>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-bold text-white">لوحة جدولك</h2>
          <p className="mt-1 text-xs text-ink-400">اضغط على المهمة لتسجيل إنجازها وتحديث تقدمك.</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-ink-700 bg-ink-850 px-3 py-1.5 text-xs text-ink-300">
          <CalendarDays className="h-3.5 w-3.5 text-gold-300" />
          {schedule.days.length} يومًا
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {schedule.days.map((day) => {
          const completed = day.tasks.filter((task) => task.done).length;
          const count = day.tasks.length;
          const percentage = count ? Math.round((completed / count) * 100) : 0;
          const future = isFuture(day.date);
          const today = isToday(day.date);
          const locked = day.done || future;

          return (
            <article
              key={day.dayIndex + '-' + day.date}
              className={`relative overflow-hidden rounded-2xl border p-3.5 sm:p-4 ${
                day.done
                  ? 'border-emerald-400/35 bg-gradient-to-br from-emerald-400/[0.08] to-ink-900'
                  : day.isReviewDay
                    ? 'border-emerald-400/20 bg-gradient-to-br from-emerald-400/[0.045] to-ink-900'
                    : 'border-ink-700 bg-gradient-to-br from-ink-800/90 to-ink-900'
              }`}
            >
              <div className="mb-3 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-xl border border-gold-400/25 bg-gold-400/10 font-display text-sm font-extrabold text-gold-300">
                      {day.dayIndex + 1}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-white">اليوم {day.dayIndex + 1}</h3>
                      <p className="mt-0.5 text-[11px] text-ink-400">
                        {new Date(day.date + 'T12:00:00').toLocaleDateString('ar-SA', { weekday: 'long', day: 'numeric', month: 'long' })}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex flex-shrink-0 flex-col items-end gap-1">
                  {today && <span className="rounded-full border border-gold-400/30 bg-gold-400/10 px-2 py-1 text-[10px] font-bold text-gold-300">اليوم</span>}
                  {day.done ? (
                    <span className="flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-1 text-[10px] font-bold text-emerald-300"><CheckCircle2 className="h-3 w-3" />مكتمل</span>
                  ) : day.isReviewDay ? (
                    <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2 py-1 text-[10px] font-bold text-emerald-300">مراجعة</span>
                  ) : day.isRestDay ? (
                    <span className="rounded-full border border-sky-400/25 bg-sky-400/10 px-2 py-1 text-[10px] font-bold text-sky-300">راحة</span>
                  ) : null}
                </div>
              </div>

              {count > 0 ? (
                <div className="space-y-1.5">
                  {day.tasks.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      disabled={locked}
                      onToggle={() => onToggleTask(day.dayIndex, task.id)}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-ink-700 bg-ink-950/25 px-3 py-4 text-center">
                  <Coffee className={`h-5 w-5 ${day.isRestDay ? 'text-sky-300' : 'text-ink-500'}`} />
                  <span className="text-xs text-ink-400">{day.isRestDay ? 'استمتع بيوم الراحة' : day.phase || 'لا توجد مهام لهذا اليوم'}</span>
                </div>
              )}

              {count > 0 && (
                <div className="mt-3">
                  <div className="mb-1.5 flex items-center justify-between text-[10px] text-ink-400">
                    <span>إنجاز المهام</span>
                    <span className="font-bold tabular-nums text-ink-200">{completed}/{count}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-ink-950/80">
                    <div className={`h-full rounded-full transition-all duration-300 ${day.done ? 'bg-emerald-400' : 'bg-gradient-to-l from-gold-300 to-gold-500'}`} style={{ width: percentage + '%' }} />
                  </div>
                </div>
              )}

              {today && !day.done && count > 0 && day.tasks.every((task) => task.done) && (
                <button
                  type="button"
                  onClick={() => onConfirmDay(day.dayIndex)}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-gold-300 to-gold-500 py-2.5 text-xs font-extrabold text-ink-950 shadow-glow-gold transition-all hover:brightness-105"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  تأكيد إنجاز اليوم
                </button>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
