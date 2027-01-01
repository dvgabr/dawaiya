import type { Lang, MedForm } from '../domain/types';
import { parseDateKey, parseTimeKey } from '../domain/time';

const ar = {
  appName: 'دوايا',
  tagline: 'تذكير ومتابعة الأدوية',
  today: 'النهاردة',
  people: 'الاشخاص',
  settings: 'الإعدادات',
  nextDose: 'الجاي',
  allDone: 'كل جرعات النهاردة خلصت',
  nothingToday: 'مفيش جرعات النهاردة',
  noPeopleTitle: 'لسه مفيش حد متسجل',
  noPeopleBody: 'ابدأ بضيف شخص، وبعدها ضيف أدويته ومواعيدها.',
  addFirstPerson: 'ضيف أول شخص',
  addPerson: 'ضيف شخص',
  editPerson: 'تعديل الشخص',
  name: 'الاسم',
  namePlaceholder: 'مثلاً: أحمد',
  color: 'اللون',
  save: 'احفظ',
  cancel: 'إلغاء',
  delete: 'امسح',
  keep: 'تراجع',
  deletePersonTitle: 'تمسح {name}؟',
  deletePersonBody: 'هيتم مسح كل أدويته وسجل جرعاته. مش هينفع نرجّعها.',
  deleteMedTitle: 'تمسح {name}؟',
  deleteMedBody: 'هيتم مسح الدواء وسجل جرعاته.',
  medications: 'الأدوية',
  noMeds: 'مفيش أدوية لسه',
  addMed: 'ضيف دواء',
  editMed: 'تعديل الدواء',
  medName: 'اسم الدواء',
  medNamePlaceholder: 'مثلاً: كونكور',
  dose: 'الجرعة',
  dosePlaceholder: 'مثلاً: قرص / 5 مل',
  form: 'الشكل',
  times: 'المواعيد',
  addTime: 'ضيف ميعاد',
  removeTime: 'امسح الميعاد',
  startDate: 'تاريخ البداية',
  duration: 'المدة',
  ongoing: 'مستمر',
  forDays: '{n} يوم',
  durationDays: 'عدد الأيام',
  dosesLeft: 'الباقي من الجرعات',
  dosesLeftHint: 'اختياري. بينقص لوحده كل مرة تسجل جرعة.',
  refillAt: 'نبّهني عند',
  refillAtHint: 'هنبعتلك تنبيه لما الكمية توصل للرقم ده.',
  refillTitle: 'وقت تجيب دوا تاني',
  refillBody: 'فاضل {n} من {med}، اطلب تاني.',
  stockEmptyTitle: 'خلص {med}',
  stockEmptyBody: 'مفيش جرعات فاضلة. اطلب تاني.',
  stockEmptyBadge: 'خلص',
  notes: 'ملاحظات',
  notesPlaceholder: 'مثلاً: بعد الأكل',
  taken: 'أخدت',
  skip: 'تخطيت',
  snooze: 'أجّل',
  undo: 'تراجع',
  missed: 'فاتت',
  due: 'دلوقتي',
  upcoming: 'جاي',
  snoozed: 'متأجل',
  statusTaken: 'اتاخد',
  statusSkipped: 'اتخطى',
  statusMissed: 'فاتت',
  statusDue: 'دلوقتي',
  statusUpcoming: 'جاي',
  statusSnoozed: 'متأجل لـ {time}',
  remaining: 'الباقي {n}',
  ofTotal: '{done} من {total}',
  personEmptyDay: 'مفيش جرعات',
  lowStock: 'فاضل {n} جرعة بس',
  general: 'عام',
  settingsLanguage: 'اللغة',
  arabic: 'عربي',
  english: 'English',
  settingsSnooze: 'مدة التأجيل',
  minutesShort: '{n} دقيقة',
  settingsGrace: 'بعد قد إيه نحسب الجرعة فاتت',
  settingsWindow: 'بنحضّر تذكيرات لقد إيه قدام',
  daysShort: '{n} أيام',
  notifications: 'الإشعارات',
  notificationsAllowed: 'الإشعارات شغالة',
  notificationsDenied: 'الإشعارات مقفولة — التذكيرات مش هتوصل',
  notificationsUndetermined: 'لسه مسمحتش بالإشعارات',
  enableNotifications: 'فعّل الإشعارات',
  sendTest: 'ابعت إشعار تجربة',
  testSent: 'اتبعت إشعار تجربة',
  refreshSchedule: 'حدّث التذكيرات',
  scheduleRefreshed: 'التذكيرات اتحدثت: {n}',
  about: 'عن التطبيق',
  aboutBody: 'كل حاجة متخزنة على الموبايل. مفيش حساب ولا سيرفر، والتطبيق شغال أوفلاين.',
  version: 'الإصدار {v}',
  actionHint: 'من الإشعار نفسه: أخدت / أجّل / تخطيت',
  permissionTitle: 'الإشعارات مقفولة',
  permissionBody: 'من غير إذن الإشعارات مش هنقدر نفكّرك. تقدر تفتحها من إعدادات الموبايل.',
  openSettings: 'افتح إعدادات الموبايل',
  nameRequired: 'اكتب الاسم الأول',
  medNameRequired: 'اكتب اسم الدواء',
  timesRequired: 'ضيف ميعاد واحد على الأقل',
  timePickerTitle: 'اختار الميعاد',
  hours: 'الساعة',
  minutes: 'الدقيقة',
  done: 'تم',
  selectPerson: 'لمين؟',
  noDosesScheduled: 'مفيش جرعات متسجلة',
  deletePersonAction: 'امسح الشخص',
  deleteMedAction: 'امسح الدواء',
  todayTitle: 'النهاردة',
  refresh: 'حدّث',
  notificationTitle: '{person} · {med}',
  notificationBody: '{dose} — {time}',
  notificationBodyNoDose: '{med} — {time}',
  snoozeNotificationTitle: 'تأجيل: {med}',
  testNotificationTitle: 'إشعار تجربة',
  testNotificationBody: 'لو شفت ده، يبقى الإشعارات شغالة.',
  doseAt: 'الساعة {time}',
  savedOk: 'اتحفظ',
  personAdded: 'اتضاف',
  requiredField: 'مطلوب',
  formTablet: 'قرص',
  formCapsule: 'كبسولة',
  formSyrup: 'شراب',
  formDrops: 'قطرة',
  formInjection: 'حقنة',
  formInhaler: 'بخاخ',
  formSachet: 'أكياس',
  formCream: 'كريم',
  formOther: 'تاني',
  stockCount: 'الباقي {n}',
  progressLeft: 'فاضل {n} من {total}',
  nextAt: 'الجاي {time}',
  nothingLeft: 'مفيش حاجة فاضلة النهاردة',
  moreActions: 'إجراءات تانية',
  futureDose: 'لسه معاده',
  coverageLabel: 'التذكيرات محضّرة لحد {date}',
  coverageNone: 'مفيش تذكيرات محضّرة',
  scheduledNow: 'المجدول دلوقتي: {n}',
  loading: 'بنجهز التطبيق…',
  visits: 'الكشوفات',
  labs: 'التحاليل',
  labsEntryHint: 'نتايج التحاليل وصورها في مكان واحد.',
  labsLatest: 'آخر التحاليل',
  addLab: 'ضيف تحليل',
  editLab: 'تعديل التحليل',
  labName: 'اسم التحليل',
  labNamePlaceholder: 'مثلاً: صورة دم كاملة',
  labDate: 'التاريخ',
  labPlace: 'مكان التحليل',
  labPlacePlaceholder: 'مثلاً: معمل النور',
  labResult: 'النتيجة',
  labValue: 'القيمة',
  labUnit: 'الوحدة',
  labReference: 'المعدل الطبيعي',
  labReferenceHint: 'اكتبه زي ما هو مكتوب في الورقة، مثلاً من 10 إلى 15. لو مش رقم عادي سيبنا من غير علامة.',
  labOutOfRange: 'برا المعدل',
  labNoPhotos: 'مفيش صور لسه.',
  labNameRequired: 'اكتب اسم التحليل.',
  deleteLabAction: 'امسح التحليل',
  deleteLabTitle: 'تمسح التحليل؟',
  deleteLabBody: 'هيتم مسح التحليل وصوره.',
  noLabs: 'مفيش تحاليل لسه',
  noLabsBody: 'سجل نتيجة تحليل وضيف صورة الورقة.',
  medicalRecord: 'السجل الطبي',
  visitsScreenHint: 'كل الكشوفات والمواعيد لكل الناس في مكان واحد.',
  visitsEntryHint: 'كل كشوفاته في شاشة واحدة، تقدر تضيف وتعدل من هناك.',
  visitsUpcoming: 'الجاية',
  visitsPast: 'اللي فاتت',
  filterAll: 'الكل',
  editVisitAction: 'تعديل',
  cancelVisitAction: 'ألغي',
  cancelVisitTitle: 'تلغي الكشف؟',
  cancelVisitBody: 'الكشف هيتسجل ملغي، وتقدر ترجعه من التعديل.',
  callPhone: 'اتصل',
  addVisit: 'ضيف كشف',
  editVisit: 'تعديل الكشف',
  visitDate: 'التاريخ',
  visitTime: 'الوقت (اختياري)',
  pickTime: 'اختار الوقت',
  pickDate: 'اختار التاريخ',
  previousMonth: 'الشهر اللي فات',
  nextMonth: 'الشهر اللي جاي',
  visitTimeEmpty: 'اختار الوقت',
  visitDoctor: 'الدكتور أو العيادة',
  visitSpecialty: 'التخصص',
  visitPhone: 'رقم العيادة أو الدكتور',
  visitPhoneHint: 'لمسة على الرقم في الكارت تفتح الاتصال',
  visitStatusLabel: 'الحالة',
  visitPlanned: 'لسه',
  visitConfirmed: 'متأكد',
  visitDone: 'خلص',
  visitCancelled: 'ملغي',
  photos: 'الصور',
  previewPhoto: 'معاينة الصورة',
  photoFailed: 'تعذر إضافة الصورة',
  close: 'إغلاق',
  previousPhoto: 'الصورة السابقة',
  nextPhoto: 'الصورة التالية',
  zoomIn: 'تكبير',
  zoomOut: 'تصغير',
  resetZoom: 'إعادة الحجم الأصلي',
  addPhoto: 'ضيف صورة',
  fromCamera: 'كاميرا',
  fromLibrary: 'من الصور',
  deleteVisitAction: 'امسح الكشف',
  deleteVisitTitle: 'تمسح الكشف؟',
  deleteVisitBody: 'هيتم مسح الكشف وصوره.',
  nextAppointmentLabel: 'أقرب ميعاد',
  noVisits: 'مفيش كشوفات لسه',
  noVisitsBody: 'سجل كشف أو روشتة وضيف صورها.',
  confirmVisit: 'أكد الميعاد',
  cancelVisit: 'الغي',
  markVisitDone: 'خلص',
  appointmentTitle: 'ميعاد كشف',
  appointmentTomorrow: 'بكرة',
  appointmentToday: 'النهاردة',
  appointmentBody: '{doctor} · {date} · {time}',
  appointmentBodyNoDoctor: '{date} · {time}',
  personAnalytics: 'تحليلات {name}',
  streak: 'أطول سلسلة',
  oneDay: 'يوم واحد',
  visitsCountLabel: 'كشوفات',
  photosCount: '{n} صور',
  viewAll: 'الكل',
  backToPerson: 'رجوع',

  foodTiming: 'الأكل',
  foodBefore: 'قبل الأكل',
  foodAfter: 'بعد الأكل',
  foodWith: 'مع الأكل',
  foodAny: 'مش مهم',
  analytics: 'التحليلات',
  last7: 'آخر 7 أيام',
  last30: 'آخر 30 يوم',
  adherence: 'الالتزام',
  last14: 'آخر 14 يوم',
  perPerson: 'لكل شخص',
  byTimeOfDay: 'الجرعات الفايتة على مدار اليوم',
  bucketMorning: 'الصبح',
  bucketAfternoon: 'بعد الضهر',
  bucketEvening: 'بالليل',
  bucketNight: 'بعد نص الليل',
  worstDay: 'أوحش يوم {date} · {n} فايتة',
  noWorstDay: 'مفيش جرعات فايتة',
  history: 'السجل',
  analyticsEmptyTitle: 'لسه مفيش سجل',
  analyticsEmptyBody: 'أول ما تسجل جرعة، هتلاقي هنا التزامك وأحسن وأوحش أيام.',
  quickAdd: 'ضيف دواء بسرعة',
  choosePerson: 'الدواء ده لمين؟',
  takenShort: 'اتاخد',
  missedShort: 'فاتت',
  skippedShort: 'اتخطى',
  noMissesYet: 'مفيش جرعات فايتة',
  doctorReport: 'تقرير للدكتور',
  reportTitle: 'تقرير دوائي',
  reportPeriod: 'الفترة',
  reportRange: 'من {from} لـ{to}',
  reportAdherence: 'الالتزام',
  reportTaken: 'اتاخد',
  reportMissed: 'فات',
  reportSkipped: 'اتخطى',
  reportMeds: 'الأدوية',
  reportVisits: 'الكشوفات والمواعيد',
  reportNoMeds: 'مفيش أدوية متسجلة.',
  reportNoVisits: 'مفيش كشوفات في الفترة دي.',
  reportFooter: 'من تطبيق دوايا',
  reportShare: 'شارك التقرير',
  last90: 'آخر 90 يوم',

  doseActions: 'إجراءات الجرعة',
  remainingToday: 'جرعة فاضلة النهاردة',
  takenToday: 'جرعات اتاخدت النهاردة',
  dosesTotal: 'من {n}',
  noStockTracking: 'مش متتبع',
  graceHint: 'لو الجرعة عدّت المدة دي من غير تسجيل، بنحسبها فاتت.',
  windowHint: 'التطبيق بيستخدم كل سعة الإشعارات المسموحة (64)، وبيجدّدها كل مرة يفتح أو تسجل جرعة.',
  followUpTitle: 'لسه ما اتخدتش · {person}',
  followUpBody: 'جرعة {med} الساعة {time} لسه ما اتخدتش. خد إجراء من الأزرار تحت.',

  labImport: 'استيراد تحاليل',
  labImportEntry: 'لصق نص تحليل',
  labImportHint:
    'صور ورقة التحليل، وانسخ النص من الصورة من تليفونك (Live Text في الآيفون أو Lens في الأندرويد)، والصقه هنا. هنقرا الأسماء والأرقام ونوريهم قبل ما نضيف أي حاجة.',
  labPasteLabel: 'نص التحليل',
  labPastePlaceholder: 'الصق النص هنا',
  labImportPerson: 'التحاليل دي لمين؟',
  labImportPickPerson: 'اختار الشخص الأول.',
  labParsedTitle: 'اللي اتقرأ',
  labParsedEmpty: 'مفيش سطور واضحة في النص ده. جرب تلصق جزء تاني من الورقة.',
  labImportAdd: 'أضف التحليل بالقيم المختارة',
  labImportFailed: 'مش قدرنا نضيف التحاليل. جرب تاني.',
  labScan: 'صوّر ورقة التحليل',
  labScanHint: 'هنقرا الأرقام والأسماء من الصورة، وتشوفهم تحت قبل ما نضيف أي حاجة.',
  labScanBusy: 'بنقرا الصورة…',
  labScanFailed: 'مش قدرنا نقرا الصورة. جرب صورة أوضح أو الصق النص.',
  labScanEmpty: 'مفيش نص واضح في الصورة دي. جرب صورة أقرب وأوضح.',
  labPasteHintScan: 'أو الصق نص التحليل لو نسخته من تليفونك.',
  back: 'رجوع',
  addPhotos: 'ضيف صور',
  multiPhotoHint: 'تقدر تختار أكتر من صورة مرة واحدة.',
  cameraHint: 'صورة واحدة كل مرة.',
  scanCameraHint: 'صوّر الورقة دلوقتي.',
  scanLibraryHint: 'اختار صورة الورقة من صورك.',
  labValueName: 'الاسم',
  labValueNamePlaceholder: 'مثلاً: Hemoglobin',
  labValueNumber: 'قيمة {n}',
  labAddValue: 'ضيف قيمة',
  labRemoveValue: 'امسح القيمة دي',
  labValuesLess: 'اعرض أقل',
  labImportNameHint: 'كل القيم اللي هتختارها هتتسجل تحت الاسم ده.',
  scanCameraCrop: 'كاميرا + قصّ',
  scanCameraFast: 'كاميرا على طول',
  scanLibraryCrop: 'صورة + قصّ',
  scanLibraryFast: 'صورة على طول',
  scanCropHint: 'تصوّر الورقة وتقصّها قبل القراءة.',
  scanNoCropHint: 'من غير قصّ، القراءة تبدأ على طول.',
  scanPickCropHint: 'تختار صورة من صورك وتقصّها قبل القراءة.',
  scanPickNoCropHint: 'تختار صورة من صورك زي ما هي.',
  labScanPhotoKept: 'الصورة اللي اتقرت هتتحفظ مع التحليل.',
  backup: 'النسخ الاحتياطي',
  backupHint: 'نسخة واحدة فيها كل حاجة: الناس والأدوية والجرعات والتحاليل بقيمها وصورها والزيارات. بتتحفظ في مجلد تختاره على تليفونك، ومفيش حاجة بتطلع على النت.',
  backupSave: 'احفظ نسخة',
  backupRestore: 'رجّع من نسخة',
  backupBusy: 'لحظة…',
  backupSaved: 'النسخة اتحفظت: {name}',
  backupRestored: 'النسخة رجعت: {summary}',
  backupFailed: 'مش قدرنا نكمّل. جرب تاني.',
  backupNoFolder: 'اختار مجلد عشان نحفظ فيه.',
  backupNotFound: 'مفيش نسخة من دوايا في المجلد اللي اخترته.',
  backupNotOurs: 'الملف ده مش نسخة من دوايا.',
  backupNewer: 'النسخة دي من إصدار أحدث من التطبيق. نزّل التحديث الأول ورجّعها بعدين.',
  backupEmpty: 'مفيش حاجة تتحفظ لسه.',
  backupRestoreTitle: 'ترجّع النسخة دي؟',
  backupRestoreBody: 'كل اللي عندك دلوقتي هيتمسح ويتحل محله اللي في النسخة: {summary}',
  backupRestoreConfirm: 'رجّع النسخة',
  backupNotAndroid: 'الحفظ في مجلد من عندك متاح على أندرويد. على الآيفون النسخة بتتحفظ جوه التطبيق نفسه.',
  privacy: 'الخصوصية',
  contactUs: 'تواصل معنا',
  appVersionLine: 'الإصدار',
  writeToUs: 'راسلنا',
  contactWhatsApp: 'واتساب',
  contactMobile: 'الموبايل',
  contactLinkedIn: 'لينكد إن',
  contactEmail: 'الإيميل',
  contactHeroTitle: 'خلّينا نساعدك',
  contactHeroBody: 'ابعتلنا لو حصلت مشكلة أو عندك اقتراح، وهنرد عليك في أقرب وقت.',
  aboutHeroTitle: 'تطبيق بسيط لمتابعة الدوا',
  aboutHeroBody: 'دوايا بيساعدك تفتكر جرعاتك وتتابع التحاليل والزيارات، وكل حاجة محفوظة على تليفونك.',
  privacyHeroTitle: 'بياناتك ملكك',
  privacyHeroBody: 'مفيش حساب ومفيش سيرفر، وكل حاجة بتفضل على تليفونك.',
  privacyChip: 'على الجهاز فقط',
  contactDirect: 'تواصل مباشر',
  contactSocial: 'السوشيال ميديا',
  contactBefore: 'قبل ما تراسلنا',
  contactEmailHint: 'للمشاكل والاقتراحات',
  contactMobileHint: 'متاح للاتصال',
  contactOpenFailed: 'مش قدرنا نفتح {name} على التليفون ده.',
  reportFor: 'التقرير لمين؟',
  reportEveryone: 'كل الأشخاص',
  reportEveryoneHint: 'تقرير واحد فيه كل اللي في التطبيق.',
  reportEveryoneWarning: 'التقرير ده فيه كل الأشخاص اللي في التطبيق، مش شخص واحد.',
  reportSharePdf: 'شارك PDF',
  reportCopy: 'انسخ النص',
  reportCopied: 'النص اتنسخ.',
  reportShareText: 'شارك كنص',
  reportPdfFailed: 'مش قدرنا نعمل الـ PDF. جرب تاني.',
  reportCopyFailed: 'مش قدرنا ننسخ. جرب تاني.',
} as const;

export type StringKey = keyof typeof ar;

const en: Record<StringKey, string> = {
  appName: 'Dawaiya',
  tagline: 'Medicine reminders',
  today: 'Today',
  people: 'People',
  settings: 'Settings',
  nextDose: 'Next',
  allDone: 'All doses done today',
  nothingToday: 'No doses today',
  noPeopleTitle: 'Nobody added yet',
  noPeopleBody: 'Start by adding a person, then add their medicines and times.',
  addFirstPerson: 'Add the first person',
  addPerson: 'Add person',
  editPerson: 'Edit person',
  name: 'Name',
  namePlaceholder: 'e.g. Ahmed',
  color: 'Colour',
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  keep: 'Keep',
  deletePersonTitle: 'Delete {name}?',
  deletePersonBody: 'All their medicines and dose history will be deleted. This cannot be undone.',
  deleteMedTitle: 'Delete {name}?',
  deleteMedBody: 'The medicine and its dose history will be deleted.',
  medications: 'Medicines',
  noMeds: 'No medicines yet',
  addMed: 'Add medicine',
  editMed: 'Edit medicine',
  medName: 'Medicine name',
  medNamePlaceholder: 'e.g. Concor',
  dose: 'Dose',
  dosePlaceholder: 'e.g. 1 tablet / 5 ml',
  form: 'Form',
  times: 'Times',
  addTime: 'Add time',
  removeTime: 'Remove time',
  startDate: 'Start date',
  duration: 'Duration',
  ongoing: 'Ongoing',
  forDays: '{n} days',
  durationDays: 'Number of days',
  dosesLeft: 'Doses left',
  dosesLeftHint: 'Optional. Goes down by one each time a dose is recorded.',
  refillAt: 'Warn me at',
  refillAtHint: 'We send a reminder when the stock reaches this number.',
  refillTitle: 'Time to refill',
  refillBody: '{n} left of {med}, order more.',
  stockEmptyTitle: '{med} is finished',
  stockEmptyBody: 'No doses left. Time to refill.',
  stockEmptyBadge: 'Finished',
  notes: 'Notes',
  notesPlaceholder: 'e.g. after food',
  taken: 'Taken',
  skip: 'Skip',
  snooze: 'Snooze',
  undo: 'Undo',
  missed: 'Missed',
  due: 'Due',
  upcoming: 'Later',
  snoozed: 'Snoozed',
  statusTaken: 'Taken',
  statusSkipped: 'Skipped',
  statusMissed: 'Missed',
  statusDue: 'Due now',
  statusUpcoming: 'Later',
  statusSnoozed: 'Snoozed to {time}',
  remaining: '{n} left',
  ofTotal: '{done} of {total}',
  personEmptyDay: 'No doses',
  lowStock: '{n} doses left',
  general: 'General',
  settingsLanguage: 'Language',
  arabic: 'عربي',
  english: 'English',
  settingsSnooze: 'Snooze length',
  minutesShort: '{n} min',
  settingsGrace: 'Mark a dose missed after',
  settingsWindow: 'Prepare reminders ahead',
  daysShort: '{n} days',
  notifications: 'Notifications',
  notificationsAllowed: 'Notifications are on',
  notificationsDenied: 'Notifications are off — reminders cannot arrive',
  notificationsUndetermined: 'Notification permission not granted yet',
  enableNotifications: 'Turn on notifications',
  sendTest: 'Send a test notification',
  testSent: 'Test notification sent',
  refreshSchedule: 'Refresh reminders',
  scheduleRefreshed: 'Reminders refreshed: {n}',
  about: 'About',
  aboutBody: 'Everything is stored on this phone. No account, no server, works offline.',
  version: 'Version {v}',
  actionHint: 'From the notification itself: Taken / Snooze / Skip',
  permissionTitle: 'Notifications are off',
  permissionBody: 'Without notification permission we cannot remind you. You can turn it on in your phone settings.',
  openSettings: 'Open phone settings',
  nameRequired: 'Enter a name',
  medNameRequired: 'Enter the medicine name',
  timesRequired: 'Add at least one time',
  timePickerTitle: 'Pick a time',
  hours: 'Hour',
  minutes: 'Minute',
  done: 'Done',
  selectPerson: 'For whom?',
  noDosesScheduled: 'No doses scheduled',
  deletePersonAction: 'Delete person',
  deleteMedAction: 'Delete medicine',
  todayTitle: 'Today',
  refresh: 'Refresh',
  notificationTitle: '{person} · {med}',
  notificationBody: '{dose} — {time}',
  notificationBodyNoDose: '{med} — {time}',
  snoozeNotificationTitle: 'Snoozed: {med}',
  testNotificationTitle: 'Test notification',
  testNotificationBody: 'If you can see this, notifications work.',
  doseAt: 'at {time}',
  savedOk: 'Saved',
  personAdded: 'Added',
  requiredField: 'Required',
  formTablet: 'Tablet',
  formCapsule: 'Capsule',
  formSyrup: 'Syrup',
  formDrops: 'Drops',
  formInjection: 'Injection',
  formInhaler: 'Inhaler',
  formSachet: 'Sachet',
  formCream: 'Cream',
  formOther: 'Other',
  stockCount: '{n} left',
  progressLeft: '{n} of {total} left',
  nextAt: 'Next {time}',
  nothingLeft: 'Nothing left today',
  moreActions: 'More actions',
  futureDose: 'Not yet',
  coverageLabel: 'Reminders prepared until {date}',
  coverageNone: 'No reminders prepared',
  scheduledNow: 'Scheduled now: {n}',
  loading: 'Setting things up…',
  visits: 'Visits',
  labs: 'Lab tests',
  labsEntryHint: 'Results and their sheets, in one place.',
  labsLatest: 'Latest tests',
  addLab: 'Add test',
  editLab: 'Edit test',
  labName: 'Test name',
  labNamePlaceholder: 'e.g. Complete blood count',
  labDate: 'Date',
  labPlace: 'Where it was done',
  labPlacePlaceholder: 'e.g. Al Noor lab',
  labResult: 'Result',
  labValue: 'Value',
  labUnit: 'Unit',
  labReference: 'Reference range',
  labReferenceHint: 'Copy it as printed, e.g. 10 - 15. A range that is not plain numbers is left unjudged.',
  labOutOfRange: 'Out of range',
  labNoPhotos: 'No photos yet.',
  labNameRequired: 'Give the test a name.',
  deleteLabAction: 'Delete test',
  deleteLabTitle: 'Delete this test?',
  deleteLabBody: 'The test and its photos will be deleted.',
  noLabs: 'No lab tests yet',
  noLabsBody: 'Record a result and add a photo of the sheet.',
  medicalRecord: 'Medical record',
  visitsScreenHint: 'Every visit and appointment for everyone, in one place.',
  visitsEntryHint: 'All of their visits in one screen, where you can add and edit.',
  visitsUpcoming: 'Upcoming',
  visitsPast: 'Past',
  filterAll: 'All',
  editVisitAction: 'Edit',
  cancelVisitAction: 'Cancel',
  cancelVisitTitle: 'Cancel this visit?',
  cancelVisitBody: 'It is marked cancelled. You can undo it by editing the visit.',
  callPhone: 'Call',
  addVisit: 'Add visit',
  editVisit: 'Edit visit',
  visitDate: 'Date',
  visitTime: 'Time (optional)',
  pickTime: 'Pick a time',
  pickDate: 'Pick a date',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  visitTimeEmpty: 'Pick a time',
  visitDoctor: 'Doctor or clinic',
  visitSpecialty: 'Specialty',
  visitPhone: 'Clinic or doctor phone',
  visitPhoneHint: 'Tap the number on the card to call',
  visitStatusLabel: 'Status',
  visitPlanned: 'Planned',
  visitConfirmed: 'Confirmed',
  visitDone: 'Done',
  visitCancelled: 'Cancelled',
  photos: 'Photos',
  previewPhoto: 'Preview photo',
  photoFailed: "Couldn't add the photo",
  close: 'Close',
  previousPhoto: 'Previous photo',
  nextPhoto: 'Next photo',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  resetZoom: 'Reset zoom',
  addPhoto: 'Add photo',
  fromCamera: 'Camera',
  fromLibrary: 'Photo library',
  deleteVisitAction: 'Delete visit',
  deleteVisitTitle: 'Delete this visit?',
  deleteVisitBody: 'The visit and its photos will be deleted.',
  nextAppointmentLabel: 'Next appointment',
  noVisits: 'No visits yet',
  noVisitsBody: 'Record a visit or a prescription and add its photos.',
  confirmVisit: 'Confirm',
  cancelVisit: 'Cancel',
  markVisitDone: 'Mark done',
  appointmentTitle: 'Appointment',
  appointmentTomorrow: 'Tomorrow',
  appointmentToday: 'Today',
  appointmentBody: '{doctor} · {date} · {time}',
  appointmentBodyNoDoctor: '{date} · {time}',
  personAnalytics: '{name} analytics',
  streak: 'Best streak',
  oneDay: '1 day',
  visitsCountLabel: 'visits',
  photosCount: '{n} photos',
  viewAll: 'All',
  backToPerson: 'Back',

  foodTiming: 'Food',
  foodBefore: 'Before food',
  foodAfter: 'After food',
  foodWith: 'With food',
  foodAny: 'No preference',
  analytics: 'Analytics',
  last7: 'Last 7 days',
  last30: 'Last 30 days',
  adherence: 'Adherence',
  last14: 'Last 14 days',
  perPerson: 'By person',
  byTimeOfDay: 'Missed doses by time of day',
  bucketMorning: 'Morning',
  bucketAfternoon: 'Afternoon',
  bucketEvening: 'Evening',
  bucketNight: 'Night',
  worstDay: 'Worst day {date} · {n} missed',
  noWorstDay: 'No missed doses',
  history: 'History',
  analyticsEmptyTitle: 'No history yet',
  analyticsEmptyBody: 'Record your first dose and your adherence shows up here.',
  quickAdd: 'Quick add',
  choosePerson: 'Who is this medicine for?',
  takenShort: 'Taken',
  missedShort: 'Missed',
  skippedShort: 'Skipped',
  noMissesYet: 'No missed doses',
  doctorReport: 'Report for the doctor',
  reportTitle: 'Medicine report',
  reportPeriod: 'Period',
  reportRange: '{from} to {to}',
  reportAdherence: 'Adherence',
  reportTaken: 'Taken',
  reportMissed: 'Missed',
  reportSkipped: 'Skipped',
  reportMeds: 'Medicines',
  reportVisits: 'Visits and appointments',
  reportNoMeds: 'No medicines recorded.',
  reportNoVisits: 'No visits in this period.',
  reportFooter: 'From the Dawaiya app',
  reportShare: 'Share the report',
  last90: 'Last 90 days',

  doseActions: 'Dose actions',
  remainingToday: 'doses left today',
  takenToday: 'doses taken today',
  dosesTotal: 'of {n}',
  noStockTracking: 'Not tracked',
  graceHint: 'A dose not recorded within this window counts as missed.',
  windowHint: 'The app fills the whole notification budget (64) and refreshes it on every open and every recorded dose.',
  followUpTitle: 'Still not taken · {person}',
  followUpBody: '{med} at {time} has not been recorded yet. Use the buttons below.',

  labImport: 'Import tests',
  labImportEntry: 'Paste test text',
  labImportHint:
    'Photograph the sheet, copy the text out of the photo on your phone (Live Text on iOS, Lens on Android), and paste it here. We read the names and numbers and show them to you before anything is saved.',
  labPasteLabel: 'Test sheet text',
  labPastePlaceholder: 'Paste the text here',
  labImportPerson: 'Whose tests are these?',
  labImportPickPerson: 'Pick a person first.',
  labParsedTitle: 'What we read',
  labParsedEmpty: 'No clear rows in this text yet. Try pasting another part of the sheet.',
  labImportAdd: 'Add the test with the selected values',
  labImportFailed: 'Could not add the tests. Try again.',
  labScan: 'Photograph the sheet',
  labScanHint: 'We read the numbers and names from the photo, and you see them below before anything is added.',
  labScanBusy: 'Reading the photo…',
  labScanFailed: 'Could not read the photo. Try a clearer shot, or paste the text.',
  labScanEmpty: 'No clear text in that photo. Try a closer, sharper shot.',
  labPasteHintScan: 'Or paste the text if you copied it from your phone.',
  back: 'Back',
  addPhotos: 'Add photos',
  multiPhotoHint: 'You can pick several photos at once.',
  cameraHint: 'One photo at a time.',
  scanCameraHint: 'Photograph the sheet now.',
  scanLibraryHint: 'Pick the sheet from your photos.',
  labValueName: 'Name',
  labValueNamePlaceholder: 'e.g. Hemoglobin',
  labValueNumber: 'Value {n}',
  labAddValue: 'Add a value',
  labRemoveValue: 'Remove this value',
  labValuesLess: 'Show fewer',
  labImportNameHint: 'Every value you select is saved under this name.',
  scanCameraCrop: 'Camera + crop',
  scanCameraFast: 'Camera, no crop',
  scanLibraryCrop: 'Photo + crop',
  scanLibraryFast: 'Photo, no crop',
  scanCropHint: 'Photograph the sheet and crop it before reading.',
  scanNoCropHint: 'No cropping, reading starts right away.',
  scanPickCropHint: 'Pick a photo and crop it before reading.',
  scanPickNoCropHint: 'Pick a photo as it is.',
  labScanPhotoKept: 'The photo that was read is saved with the test.',
  backup: 'Backup',
  backupHint: 'One file with everything: people, medicines, doses, lab tests with their values and photos, and visits. It is saved to a folder you pick on your phone, and nothing leaves the device.',
  backupSave: 'Save a copy',
  backupRestore: 'Restore from a copy',
  backupBusy: 'One moment…',
  backupSaved: 'Saved: {name}',
  backupRestored: 'Restored: {summary}',
  backupFailed: 'Could not finish. Try again.',
  backupNoFolder: 'Pick a folder to save into.',
  backupNotFound: 'No Dawaiya backup in the folder you picked.',
  backupNotOurs: 'That file is not a Dawaiya backup.',
  backupNewer: 'That backup was written by a newer version of the app. Update first, then restore it.',
  backupEmpty: 'There is nothing to back up yet.',
  backupRestoreTitle: 'Restore this copy?',
  backupRestoreBody: 'Everything on the phone now will be removed and replaced with what is in the copy: {summary}',
  backupRestoreConfirm: 'Restore',
  backupNotAndroid: 'Saving to a folder of your own is available on Android. On iPhone the copy is written inside the app.',
  privacy: 'Privacy',
  contactUs: 'Contact us',
  appVersionLine: 'Version',
  writeToUs: 'Write to us',
  contactWhatsApp: 'WhatsApp',
  contactMobile: 'Mobile',
  contactLinkedIn: 'LinkedIn',
  contactEmail: 'Email',
  contactHeroTitle: "We're here to help",
  contactHeroBody: "Tell us about a problem or share an idea, and we'll get back to you soon.",
  aboutHeroTitle: 'Simple medicine tracking',
  aboutHeroBody: 'Dawaiya helps you remember doses and keep track of lab tests and visits, with everything stored on your phone.',
  privacyHeroTitle: 'Your data is yours',
  privacyHeroBody: 'No account and no server. Everything stays on your phone.',
  privacyChip: 'On-device only',
  contactDirect: 'Direct contact',
  contactSocial: 'Social',
  contactBefore: 'Before you write',
  contactEmailHint: 'For problems and suggestions',
  contactMobileHint: 'Available for calls',
  contactOpenFailed: 'Could not open {name} on this phone.',
  reportFor: 'Whose report?',
  reportEveryone: 'Everyone',
  reportEveryoneHint: 'One report covering everyone in the app.',
  reportEveryoneWarning: 'This report covers everyone in the app, not one person.',
  reportSharePdf: 'Share PDF',
  reportCopy: 'Copy the text',
  reportCopied: 'The text is copied.',
  reportShareText: 'Share as text',
  reportPdfFailed: 'Could not make the PDF. Try again.',
  reportCopyFailed: 'Could not copy. Try again.',
};

const dictionaries: Record<Lang, Record<StringKey, string>> = { ar, en };

export function t(lang: Lang, key: StringKey, vars?: Record<string, string | number>): string {
  const template = dictionaries[lang][key] ?? ar[key] ?? String(key);
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match,
  );
}

export const formKeys: Record<MedForm, StringKey> = {
  tablet: 'formTablet',
  capsule: 'formCapsule',
  syrup: 'formSyrup',
  drops: 'formDrops',
  injection: 'formInjection',
  inhaler: 'formInhaler',
  sachet: 'formSachet',
  cream: 'formCream',
  other: 'formOther',
};

export function formLabel(lang: Lang, form: MedForm): string {
  return t(lang, formKeys[form] ?? 'formOther');
}

const WEEKDAYS: Record<Lang, string[]> = {
  ar: ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};

const MONTHS: Record<Lang, string[]> = {
  ar: [
    'يناير',
    'فبراير',
    'مارس',
    'أبريل',
    'مايو',
    'يونيو',
    'يوليو',
    'أغسطس',
    'سبتمبر',
    'أكتوبر',
    'نوفمبر',
    'ديسمبر',
  ],
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
};

/** 12-hour clock with an Arabic or English meridiem. */
export function formatTimeLabel(timeKey: string, lang: Lang): string {
  const parsed = parseTimeKey(timeKey);
  if (!parsed) return timeKey;
  return formatClock(parsed.hour, parsed.minute, lang);
}

/**
 * Arabic uses a plain 24-hour clock. A 12-hour clock needs the ص/م marker after
 * the number, and bidi reorders that marker to the wrong side inside an RTL
 * row, which is what made the times read backwards.
 */
export function formatClock(hour: number, minute: number, lang: Lang): string {
  const mm = minute < 10 ? `0${minute}` : String(minute);
  if (lang === 'ar') {
    const hh = hour < 10 ? `0${hour}` : String(hour);
    return `${hh}:${mm}`;
  }
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${mm} ${hour >= 12 ? 'PM' : 'AM'}`;
}

export function formatTimeFromDate(date: Date, lang: Lang): string {
  return formatClock(date.getHours(), date.getMinutes(), lang);
}

export function formatDateKeyLabel(dateKey: string, lang: Lang): string {
  const parsed = parseDateKey(dateKey);
  if (!parsed) return dateKey;
  const date = new Date(parsed.year, parsed.month - 1, parsed.day, 12, 0, 0, 0);
  const weekday = WEEKDAYS[lang][date.getDay()] ?? '';
  const month = MONTHS[lang][parsed.month - 1] ?? '';
  if (lang === 'ar') return `${weekday} ${parsed.day} ${month}`;
  return `${weekday}, ${parsed.day} ${month}`;
}

/** "ديسمبر 2026" / "December 2026" for the calendar header. */
export function monthYearLabel(year: number, month: number, lang: Lang): string {
  return `${MONTHS[lang][month - 1] ?? ''} ${year}`;
}

const WEEKDAY_INITIALS: Record<Lang, string[]> = {
  ar: ['حد', 'اتن', 'تلا', 'أرب', 'خمي', 'جمع', 'سبت'],
  en: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
};

/** Short weekday labels for a calendar header, Sunday first. */
export function weekdayInitials(lang: Lang): string[] {
  return WEEKDAY_INITIALS[lang];
}

export function formatMonthYear(dateKey: string, lang: Lang): string {
  const parsed = parseDateKey(dateKey);
  if (!parsed) return dateKey;
  return `${parsed.day} ${MONTHS[lang][parsed.month - 1] ?? ''} ${parsed.year}`;
}

/* ------------------------------------------------------- counts and plurals */

/**
 * Arabic counts need the right form, not just the number: دواء واحد، دواءان،
 * 3 أدوية، 11 دواءً. English needs the singular at one.
 */
export function medsCountLabel(lang: Lang, count: number): string {
  if (lang === 'en') {
    if (count === 0) return 'No medicines';
    return count === 1 ? '1 medicine' : `${count} medicines`;
  }
  if (count === 0) return 'مفيش أدوية';
  if (count === 1) return 'دواء واحد';
  if (count === 2) return 'دواءان';
  if (count <= 10) return `${count} أدوية`;
  return `${count} دواءً`;
}

export function labsCountLabel(lang: Lang, count: number): string {
  if (lang === 'en') return count === 1 ? '1 test' : `${count} tests`;
  if (count === 1) return 'تحليل واحد';
  if (count === 2) return 'تحليلين';
  if (count <= 10) return `${count} تحاليل`;
  return `${count} تحليل`;
}

/** The one-line picture of a backup, in the forms Arabic needs. */
export function backupCountsLabel(
  lang: Lang,
  counts: { people: number; medications: number; labTests: number; photos: number },
): string {
  return [
    peopleCountLabel(lang, counts.people),
    medsCountLabel(lang, counts.medications),
    labsCountLabel(lang, counts.labTests),
    photosCountLabel(lang, counts.photos),
  ].join(' · ');
}

export function missingPhotosLabel(lang: Lang, count: number): string {
  if (lang === 'en') {
    return count === 1 ? '1 photo was already missing' : `${count} photos were already missing`;
  }
  if (count === 1) return 'صورة واحدة كانت ناقصة';
  if (count === 2) return 'صورتين كانوا ناقصين';
  if (count <= 10) return `${count} صور كانوا ناقصين`;
  return `${count} صورة كانت ناقصة`;
}

export function photosCountLabel(lang: Lang, count: number): string {
  if (lang === 'en') return count === 1 ? '1 photo' : `${count} photos`;
  if (count === 0) return 'مفيش صور';
  if (count === 1) return 'صورة واحدة';
  if (count === 2) return 'صورتين';
  if (count <= 10) return `${count} صور`;
  return `${count} صورة`;
}

export function valuesCountLabel(lang: Lang, count: number): string {
  if (lang === 'en') return count === 1 ? '1 value' : `${count} values`;
  if (count === 1) return 'قيمة واحدة';
  if (count === 2) return 'قيمتين';
  if (count <= 10) return `${count} قيم`;
  return `${count} قيمة`;
}

/** The line under a short list: how many values are still folded away. */
export function moreValuesLabel(lang: Lang, count: number): string {
  if (lang === 'en') return count === 1 ? '1 more value' : `${count} more values`;
  if (count === 1) return 'قيمة كمان';
  if (count === 2) return 'قيمتين كمان';
  if (count <= 10) return `${count} قيم كمان`;
  return `${count} قيمة كمان`;
}

/** How many of a test's values sit outside their range, in the right form. */
export function outOfRangeCountLabel(lang: Lang, count: number): string {
  if (lang === 'en') {
    return count === 1 ? '1 value out of range' : `${count} values out of range`;
  }
  if (count === 1) return 'قيمة برا المعدل';
  if (count === 2) return 'قيمتين برا المعدل';
  if (count <= 10) return `${count} قيم برا المعدل`;
  return `${count} قيمة برا المعدل`;
}

export function peopleCountLabel(lang: Lang, count: number): string {
  if (lang === 'en') return count === 1 ? '1 person' : `${count} people`;
  if (count === 1) return 'شخص واحد';
  if (count === 2) return 'شخصين';
  if (count <= 10) return `${count} أشخاص`;
  return `${count} شخص`;
}

export function dosesStockLabel(lang: Lang, count: number): string {
  if (lang === 'en') {
    if (count === 0) return 'None left';
    return count === 1 ? '1 dose left' : `${count} doses left`;
  }
  if (count === 0) return 'مفيش جرعات فاضلة';
  if (count === 1) return 'فاضلة جرعة واحدة';
  if (count === 2) return 'فاضلتين';
  if (count <= 10) return `فاضل ${count} جرعات`;
  return `فاضل ${count} جرعة`;
}

export function missedCountLabel(lang: Lang, count: number): string {
  if (lang === 'en') {
    if (count === 0) return 'None missed';
    return count === 1 ? '1 missed' : `${count} missed`;
  }
  if (count === 0) return 'ولا جرعة فاتت';
  if (count === 1) return 'جرعة فاتت';
  if (count === 2) return 'جرعتين فاتوا';
  if (count <= 10) return `${count} جرعات فاتوا`;
  return `${count} جرعة فاتت`;
}

export function daysCountLabel(lang: Lang, count: number): string {
  if (lang === 'en') return count === 1 ? '1 day' : `${count} days`;
  if (count === 1) return 'يوم واحد';
  if (count === 2) return 'يومين';
  if (count <= 10) return `${count} أيام`;
  return `${count} يوم`;
}

export function progressLabel(lang: Lang, remaining: number, total: number): string {
  return t(lang, 'progressLeft', { n: remaining, total });
}

export interface TimeParts {
  clock: string;
  period: string;
}

/**
 * Time split into number and marker so the marker can be a separate text node.
 * Inside one RTL string bidi moves «م» to the wrong side; two nodes cannot.
 */
export function formatTimeParts(timeKey: string, lang: Lang): TimeParts {
  const parsed = parseTimeKey(timeKey);
  if (!parsed) return { clock: timeKey, period: '' };
  const mm = parsed.minute < 10 ? `0${parsed.minute}` : String(parsed.minute);
  const hour12 = parsed.hour % 12 === 0 ? 12 : parsed.hour % 12;
  const period =
    lang === 'ar' ? (parsed.hour >= 12 ? 'م' : 'ص') : parsed.hour >= 12 ? 'PM' : 'AM';
  return { clock: `${hour12}:${mm}`, period };
}

export const foodTimingKeys = {
  before: 'foodBefore',
  after: 'foodAfter',
  with: 'foodWith',
  any: 'foodAny',
} as const;

export function foodTimingLabel(lang: Lang, timing: string | null | undefined): string | null {
  if (!timing) return null;
  const key = foodTimingKeys[timing as keyof typeof foodTimingKeys];
  return key ? t(lang, key) : null;
}
