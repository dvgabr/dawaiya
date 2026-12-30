import type { Lang } from '../domain/types';

/**
 * The words of the three static pages.
 *
 * They live here rather than in the dictionary because they are prose, not
 * labels: a page of sentences per language reads better as a document than as
 * forty keys. The Privacy page is written from what the code actually does -
 * no account, no network, the scanner on the device, notifications scheduled
 * locally, the backup file going only where the user puts it - so it stays true
 * as long as the app does.
 */

export type InfoPage = 'about' | 'privacy' | 'contact';

export type InfoSection = { title: string; body: string };

const ABOUT: Record<Lang, InfoSection[]> = {
  ar: [
    {
      title: 'إيه دوايا؟',
      body: 'تذكير بالأدوية ومتابعة الجرعات، ومعاه سجل للتحاليل والزيارات. لكل حد في البيت ملفه لوحده: أدويته ومواعيدها، وتحاليله وصورها، وزياراته.',
    },
    {
      title: 'بيشتغل من غير نت',
      body: 'التطبيق كله على تليفونك. مفيش حساب، ومفيش تسجيل دخول، ومفيش سيرفر.',
    },
    {
      title: 'هو بيفكّرك، مش بيقرر عنك',
      body: 'الجرعة اللي مش بتتسجل بتتحسب فايتة بعد المدة اللي انت ظابطها في الإعدادات، والباقي بيسيبه لك.',
    },
    {
      title: 'التحاليل',
      body: 'تقدر تصوّر ورقة التحليل فيقراها على الجهاز، وتشوف اللي اتقرا قبل ما يتحفظ. القيم بتتسجل زي ما هي مكتوبة، والمعدل الطبيعي اللي مش أرقام صريحة مبيتحسبش عليه حكم.',
    },
  ],
  en: [
    {
      title: 'What Dawaiya is',
      body: 'Medicine reminders and a dose log, with a record of lab tests and visits beside it. Every person in the house has their own file: their medicines and times, their tests and their sheets, their visits.',
    },
    {
      title: 'It works without a connection',
      body: 'The whole app lives on your phone. No account, no sign-in, no server.',
    },
    {
      title: 'It reminds you, it does not decide for you',
      body: 'A dose that is not recorded counts as missed after the window you set in Settings. The rest is left to you.',
    },
    {
      title: 'Lab tests',
      body: 'You can photograph a sheet and it is read on the device, and you see what was read before anything is saved. Values are kept as printed, and a reference range that is not plain numbers is never judged.',
    },
  ],
};

const PRIVACY: Record<Lang, InfoSection[]> = {
  ar: [
    {
      title: 'كل حاجة على تليفونك',
      body: 'بياناتك محفوظة في قاعدة بيانات جوه التطبيق، وصور التحاليل والزيارات في مجلد التطبيق نفسه. مفيش حساب ومفيش تسجيل دخول.',
    },
    {
      title: 'مفيش حاجة بتطلع من التليفون',
      body: 'التطبيق مابيبعتش بياناتك ولا صورك لأي سيرفر، ومابيتصلش بالنت أصلاً. مفيش تحليلات ولا تتبع ولا إعلانات.',
    },
    {
      title: 'قراءة ورقة التحليل',
      body: 'بتتم على الجهاز نفسه بموديل قراءة النص اللي في تليفونك. الصورة مش بتطلع من التليفون، ومفيش حاجة بتتبعت لموديل على النت.',
    },
    {
      title: 'التذكيرات',
      body: 'الإشعارات بتتجدول على التليفون نفسه. مفيش سيرفر بيبعتلك إشعارات، ومحدش بيعرف انت بتاخد إيه.',
    },
    {
      title: 'النسخة الاحتياطية',
      body: 'الملف بيتكتب في المجلد اللي انت تختاره. التطبيق مش بيبعته لحتة، والملف تحت إيدك انت.',
    },
    {
      title: 'الأذونات',
      body: 'الكاميرا والصور: لما تصوّر أو تختار صورة بس. الإشعارات: للتذكير بس. مفيش إذن تاني.',
    },
    {
      title: 'لو مسحت',
      body: 'مسح سجل بيمسحه من تليفونك. مسح التطبيق بيمسح كل حاجة معاه، ومفيش نسخة عند حد تاني غير اللي انت عملتها بنفسك.',
    },
  ],
  en: [
    {
      title: 'Everything stays on your phone',
      body: 'Your data is stored in a database inside the app, and the lab and visit photos in the app\u2019s own folder. There is no account and no sign-in.',
    },
    {
      title: 'Nothing leaves the device',
      body: 'The app does not send your data or your photos to any server, and it does not connect to the internet at all. No analytics, no tracking, no ads.',
    },
    {
      title: 'Reading a lab sheet',
      body: 'It happens on the device, using the text recognition built into your phone. The photo does not leave the phone and is not sent to a model online.',
    },
    {
      title: 'Reminders',
      body: 'Notifications are scheduled on the phone itself. No server sends them, and nobody learns what you take.',
    },
    {
      title: 'The backup file',
      body: 'It is written to the folder you choose. The app does not send it anywhere; the file is in your hands.',
    },
    {
      title: 'Permissions',
      body: 'Camera and photos: only when you take or pick a picture. Notifications: only for reminders. Nothing else is asked for.',
    },
    {
      title: 'If you delete something',
      body: 'Deleting a record deletes it from your phone. Deleting the app deletes everything with it, and no copy exists anywhere except the one you made yourself.',
    },
  ],
};

const CONTACT: Record<Lang, InfoSection[]> = {
  ar: [
    {
      title: 'لو حصلت مشكلة',
      body: 'قول إيه اللي كنت بتعمله لما حصلت، وابعت صورة للشاشة لو ينفع، واذكر إصدار التطبيق اللي تحت. التلاتة دول بيخلّوا المشكلة تتصلّح من أول مرة.',
    },
    {
      title: 'اقتراح أو طلب',
      body: 'لو في حاجة ناقصة أو مش واضحة، ابعتها زي ما هي. التطبيق بيتبني على الملاحظات دي.',
    },
  ],
  en: [
    {
      title: 'If something went wrong',
      body: 'Say what you were doing when it happened, send a screenshot if you can, and mention the app version below. Those three fix most problems on the first try.',
    },
    {
      title: 'A suggestion or a request',
      body: 'If something is missing or unclear, send it as it is. The app is built from that kind of note.',
    },
  ],
};

const PAGES: Record<InfoPage, Record<Lang, InfoSection[]>> = {
  about: ABOUT,
  privacy: PRIVACY,
  contact: CONTACT,
};

export function infoSections(page: InfoPage, lang: Lang): InfoSection[] {
  return PAGES[page][lang];
}

/**
 * How people reach him.
 *
 * These are the details he sent, used exactly as given: the WhatsApp link is a
 * username link (wa.me/@handle), not a phone number, so it is opened as it is
 * rather than converted. The mobile number is the one he wants published, which
 * is not the same line he happens to text from - nothing here is corrected
 * against anything else.
 */
export const WHATSAPP_URL = 'https://wa.me/@ahmdgbr';
export const WHATSAPP_DISPLAY = '@ahmdgbr';
export const CONTACT_PHONE = '+201120223494';
export const CONTACT_PHONE_DISPLAY = '+20 112 022 3494';
export const LINKEDIN_URL = 'https://www.linkedin.com/in/dvgabr/';
export const LINKEDIN_DISPLAY = 'linkedin.com/in/dvgabr';
export const CONTACT_EMAIL = 'ahmdgabrr@gmail.com';
