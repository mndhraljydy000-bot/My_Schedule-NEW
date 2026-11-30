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
    title: `${SITE_NAME} | جدول قدرات وتحصيلي + خطة مذاكرة مجانية`,
    description: 'منظومة المذاكرة: أنشئ جدول قدرات وجدول تحصيلي مجاناً بخطة مذاكرة تتابعية ذكية، مع تقويم فعلي وتتبع يومي يحفزك على الالتزام حتى يوم الاختبار.',
    indexable: true,
  },
  qiyas: {
    title: `جدول القدرات | تنظيم مذاكرة القدرات - ${SITE_NAME}`,
    description: 'أنشئ جدول قدرات مخصصاً لك: خطة تتابعية من التأسيس إلى التدريب الكمي واللفظي، مع تقويم فعلي وتتبع يومي. مجاناً مع منظومة المذاكرة.',
    indexable: true,
  },
  tahsili: {
    title: `جدول التحصيلي | تنظيم مذاكرة التحصيلي - ${SITE_NAME}`,
    description: 'أنشئ جدول تحصيلي مجاناً: وزّع مذاكرة الرياضيات والفيزياء والكيمياء والأحياء على تقويم ذكي مع مراجعات وتتبع دقيق.',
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
