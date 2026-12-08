import { BookOpen, CalendarDays, ChevronDown, Layers, RefreshCw, Sparkles } from 'lucide-react';

type StudyGuideProps = {
  type: 'qiyas' | 'tahsili';
};

export default function StudyGuide({ type }: StudyGuideProps) {
  const isQiyas = type === 'qiyas';

  return (
    <details
      className={`group mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-ink-850/95 via-ink-850/80 to-ink-900/90 shadow-soft transition-colors ${
        'border-sky-400/30 hover:border-sky-400/45'
      }`}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 transition-colors hover:bg-ink-800/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400/60 sm:p-5 [&::-webkit-details-marker]:hidden">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl border border-sky-400/35 bg-gradient-to-br from-sky-400/15 to-sky-600/5">
            <BookOpen className="h-5 w-5 text-sky-300" />
          </div>
          <div className="min-w-0 text-right">
            <div className="font-display text-sm font-bold text-white sm:text-base">
              {isQiyas ? 'دليل اختيار المصادر وإعداد خطة القدرات' : 'دليل اختيار المصادر وإعداد الخطة'}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-ink-300">
              {isQiyas
                ? 'تعرف على المرحلة المناسبة لك وكيف يوزّع النظام مهام القدرات'
                : 'تعرف على اختيار المواد وترتيبها والاستفادة من المراجعة'}
            </p>
          </div>
        </div>
        <div className="flex flex-shrink-0 items-center gap-2">
          <span className="hidden rounded-full border border-sky-400/25 bg-sky-400/10 px-2.5 py-1 text-[10px] font-bold text-sky-200 sm:inline-flex">شرح مبسط</span>
          <ChevronDown className="h-5 w-5 text-sky-300 transition-transform duration-200 group-open:rotate-180" />
        </div>
      </summary>

      <div className="space-y-4 border-t border-ink-700/70 px-4 pb-5 pt-4 text-right sm:px-5">
        {isQiyas ? (
          <>
            <div>
              <div className="mb-3 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-gold-300" />
                <h2 className="font-display text-base font-bold text-white">ابدأ من المرحلة التي تناسبك</h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-gold-400/20 bg-gold-400/[0.045] p-3.5">
                  <h3 className="mb-1.5 text-sm font-bold text-gold-200">إذا كنت تبدأ من الصفر:</h3>
                  <p className="text-xs leading-6 text-ink-200">
                    ننصحك باختيار مصدر للتأسيس، ومصدر للتدريب الكمي، ومصدر للتدريب اللفظي. بهذه الطريقة تبدأ ببناء أساسك أولًا، ثم تنتقل إلى التدريب على القسمين الكمي واللفظي.
                  </p>
                </div>
                <div className="rounded-xl border border-ink-700 bg-ink-800/35 p-3.5">
                  <h3 className="mb-1.5 text-sm font-bold text-white">أما إذا كنت قد أنهيت التأسيس:</h3>
                  <p className="text-xs leading-6 text-ink-200">
                    يمكنك تجاوز قسم التأسيس واختيار مصادر التدريب الكمي واللفظي مباشرة، أو اختيار مصدر تأسيس للعودة إلى الأساسيات ومراجعتها متى احتجت.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-ink-700 bg-ink-800/35 p-3.5">
              <div className="mb-2 flex items-center gap-2">
                <Layers className="h-4 w-4 text-sky-300" />
                <h3 className="text-sm font-bold text-white">كيف يوزّع النظام مهامك؟</h3>
              </div>
              <p className="text-xs leading-6 text-ink-200">
                عند اختيار مصدر للتأسيس ومصدري التدريب الكمي واللفظي، يرتب النظام خطتك تلقائيًا على مرحلتين:
              </p>
              <ol className="mt-2 list-decimal space-y-2 pr-5 text-xs leading-6 text-ink-200">
                <li><strong className="text-white">مرحلة التأسيس:</strong> تُرتب مهام التأسيس أولًا حتى تنتهي منها.</li>
                <li><strong className="text-white">مرحلة التدريب:</strong> بعد ذلك يبدأ توزيع مهام التدريب الكمي واللفظي بالتناوب، ليحافظ على توازن التقدم بين القسمين قدر الإمكان، وفق أعداد الفيديوهات والاختبارات التي أدخلتها.</li>
              </ol>
              <p className="mt-3 text-xs leading-6 text-ink-200">
                وبذلك لن تحتاج إلى تقسيم المهام يدويًا أو تحديد متى تنتقل من التأسيس إلى التدريب؛ فالمنظومة تتولى ترتيبها لك.
              </p>
            </div>

            <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.045] p-3.5">
              <div className="mb-2 flex items-center gap-2">
                <RefreshCw className="h-4 w-4 text-emerald-300" />
                <h3 className="text-sm font-bold text-emerald-200">لا تنسَ المراجعة</h3>
              </div>
              <p className="text-xs leading-6 text-ink-200">
                يمكنك تفعيل المراجعة المرحلية لتُضاف أيام مراجعة بعد انتهاء التأسيس وقبل الانتقال إلى التدريب، مع تحديد عدد الأيام التي تناسب خطتك.
              </p>
            </div>
          </>
        ) : (
          <>
            <div>
              <div className="mb-3 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-sky-300" />
                <h2 className="font-display text-base font-bold text-white">ابدأ باختيار مصدرك وموادك</h2>
              </div>
              <p className="text-xs leading-6 text-ink-200">
                اختر مصدرًا واحدًا للتحصيلي، ثم حدد المواد التي ترغب في مذاكرتها من الرياضيات والفيزياء والكيمياء والأحياء. أدخل عدد فيديوهات الشرح والاختبارات لكل مادة حتى يوزّع النظام مهامك وفق البيانات التي أدخلتها.
              </p>
            </div>

            <div className="rounded-xl border border-ink-700 bg-ink-800/35 p-3.5">
              <div className="mb-2 flex items-center gap-2">
                <Layers className="h-4 w-4 text-sky-300" />
                <h3 className="text-sm font-bold text-white">رتّب المواد حسب أولويتك</h3>
              </div>
              <p className="text-xs leading-6 text-ink-200">
                من إعدادات الجدول، يمكنك تغيير ترتيب المواد باستخدام أسهم التقديم والتأخير. وسيعتمد النظام هذا الترتيب عند توزيع مهام المواد في خطتك.
              </p>
            </div>

            <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.045] p-3.5">
              <div className="mb-2 flex items-center gap-2">
                <RefreshCw className="h-4 w-4 text-emerald-300" />
                <h3 className="text-sm font-bold text-emerald-200">لا تهمل المراجعة</h3>
              </div>
              <p className="mb-3 text-xs leading-6 text-ink-200">
                المراجعة تساعدك على استرجاع ما درسته وتثبيت المعلومات. ويمكنك اختيار الطريقة التي تناسبك من إعدادات الجدول:
              </p>
              <div className="space-y-2.5">
                <div>
                  <h4 className="text-xs font-bold text-white">المراجعة الأسبوعية</h4>
                  <p className="mt-0.5 text-xs leading-5 text-ink-300">حدد أيامًا معينة من الأسبوع لتكون مخصصة للمراجعة.</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">المراجعة بعد فترة محددة</h4>
                  <p className="mt-0.5 text-xs leading-5 text-ink-300">يضيف النظام يوم مراجعة بعد عدد من أيام المذاكرة المتتالية تحدده بنفسك.</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">المراجعة المرحلية</h4>
                  <p className="mt-0.5 text-xs leading-5 text-ink-300">يضيف النظام أيام مراجعة بعد إكمال المادة وقبل الانتقال إلى المادة التالية. مثلًا: تراجع الرياضيات قبل أن تبدأ الفيزياء، وتحدد بنفسك عدد أيام المراجعة.</p>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-sky-400/20 bg-sky-400/[0.045] p-3.5">
              <CalendarDays className="mt-0.5 h-4 w-4 flex-shrink-0 text-sky-300" />
              <p className="text-xs leading-6 text-ink-200">
                حدد تاريخ البداية والنهاية ويوم الإجازة الأسبوعية، ثم أنشئ خطتك واتبع مهامك يومًا بعد يوم.
              </p>
            </div>
          </>
        )}

        <div className="rounded-xl border border-sky-400/20 bg-sky-400/[0.045] p-3.5 text-right">
          <p className="text-xs leading-6 text-ink-200">
            {isQiyas
              ? 'هذه أداة مستقلة لطلاب وطالبات المملكة العربية السعودية لتنظيم الاستعداد لاختبار القدرات العامة الذي يقدمه مركز قياس التابع لهيئة تقويم التعليم والتدريب. لا توفر المنظومة التسجيل للاختبار أو إصدار نتائجه.'
              : 'هذه الصفحة مخصصة لطلاب وطالبات المملكة العربية السعودية الذين ينظمون مذاكرتهم لاختبار التحصيل الدراسي للتخصصات العلمية، وتشمل الرياضيات والفيزياء والكيمياء والأحياء. المنظومة أداة مستقلة ولا توفر التسجيل للاختبار أو إصدار نتائجه.'}
          </p>
          <a
            href="https://etec.gov.sa/ar/centers/qiy/p?id=4aea1743-5b9c-4833-bda8-5430b00dd2fa"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-xs font-bold text-sky-200 underline decoration-sky-400/40 underline-offset-4 hover:text-white"
          >
            معلومات الاختبارات لدى هيئة تقويم التعليم والتدريب
          </a>
        </div>

        <p className={`pt-1 text-center text-xs font-semibold ${isQiyas ? 'text-gold-200' : 'text-sky-200'}`}>
          {isQiyas
            ? 'اختر مصادرك بعناية، وأدخل بياناتك، ودع المنظومة ترتب لك طريق المذاكرة.'
            : 'ذاكر، وراجع، وانتقل من مادة إلى أخرى بخطة واضحة تناسب وقتك.'}
        </p>
      </div>
    </details>
  );
}
