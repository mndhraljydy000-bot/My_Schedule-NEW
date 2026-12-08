import type { Page } from '../data/sources';

export const SITE_NAME = 'منظومة المذاكرة';
export const SITE_URL = 'https://my-schedule-black.vercel.app';

export interface PageSeo {
  title: string;
  description: string;
  indexable: boolean;
}

export const PAGE_SEO: Record<Page, PageSeo> = {
  home: {
    title: `${SITE_NAME} | جدول قدرات وتحصيلي لطلاب السعودية`,
    description: 'منصة مجانية لطلاب وطالبات الثانوية في المملكة العربية السعودية لتنظيم مذاكرة اختبار القدرات العامة والتحصيلي، مع جدول مخصص وتقويم ومتابعة يومية.',
    indexable: true,
  },
  qiyas: {
    title: `جدول مذاكرة القدرات في السعودية | ${SITE_NAME}`,
    description: 'أنشئ جدول مذاكرة مخصصاً لاختبار القدرات العامة في السعودية. اختر مصادر التأسيس والتدريب الكمي واللفظي، ووزّع الدروس والاختبارات على تقويمك.',
    indexable: true,
  },
  tahsili: {
    title: `جدول مذاكرة التحصيلي العلمي في السعودية | ${SITE_NAME}`,
    description: 'أنشئ جدول مذاكرة للتحصيلي العلمي في السعودية. اختر مصدرك ومواد الرياضيات والفيزياء والكيمياء والأحياء، ثم وزّع الدروس والاختبارات على تقويمك.',
    indexable: true,
  },
  schedule: {
    title: `جدولي | متابعة جدول المذاكرة - ${SITE_NAME}`,
    description: 'تابع جدول مذاكرتك اليومي للقدرات والتحصيلي، وأكد إنجاز مهامك، وحافظ على شعلة الاستمرارية.',
    indexable: false,
  },
  notes: {
    title: `المذكرة | ملاحظات المذاكرة - ${SITE_NAME}`,
    description: 'اكتب ملاحظاتك ومهامك وتواريخك المهمة للقدرات والتحصيلي في مذكرة محفوظة تلقائياً.',
    indexable: false,
  },
};

export const LOGIN_SEO: PageSeo = {
  title: `تسجيل الدخول | ${SITE_NAME}`,
  description: 'صفحة تسجيل الدخول إلى منظومة المذاكرة.',
  indexable: false,
};
