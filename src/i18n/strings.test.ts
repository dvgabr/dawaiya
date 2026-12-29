import {
  daysCountLabel,
  formatTimeParts,
  dosesStockLabel,
  formatTimeFromDate,
  formatTimeLabel,
  medsCountLabel,
  missedCountLabel,
  peopleCountLabel,
  progressLabel,
  t,
} from './strings';

describe('time labels', () => {
  it('uses a plain 24-hour clock in Arabic so bidi cannot move the marker', () => {
    expect(formatTimeLabel('08:00', 'ar')).toBe('08:00');
    expect(formatTimeLabel('20:00', 'ar')).toBe('20:00');
    expect(formatTimeLabel('00:05', 'ar')).toBe('00:05');
  });

  it('keeps a 12-hour clock with a marker in English', () => {
    expect(formatTimeLabel('08:00', 'en')).toBe('8:00 AM');
    expect(formatTimeLabel('20:00', 'en')).toBe('8:00 PM');
    expect(formatTimeLabel('00:05', 'en')).toBe('12:05 AM');
    expect(formatTimeLabel('12:00', 'en')).toBe('12:00 PM');
  });

  it('formats a Date the same way', () => {
    expect(formatTimeFromDate(new Date(2026, 11, 20, 20, 30), 'ar')).toBe('20:30');
    expect(formatTimeFromDate(new Date(2026, 11, 20, 8, 5), 'en')).toBe('8:05 AM');
  });

  it('falls back to the raw value when the time is unparseable', () => {
    expect(formatTimeLabel('nope', 'ar')).toBe('nope');
  });
});

describe('time parts', () => {
  it('splits the clock and its marker so bidi cannot reorder them', () => {
    expect(formatTimeParts('20:00', 'ar')).toEqual({ clock: '8:00', period: 'م' });
    expect(formatTimeParts('08:05', 'ar')).toEqual({ clock: '8:05', period: 'ص' });
    expect(formatTimeParts('00:00', 'ar')).toEqual({ clock: '12:00', period: 'ص' });
    expect(formatTimeParts('13:30', 'en')).toEqual({ clock: '1:30', period: 'PM' });
  });

  it('falls back to the raw value when unparseable', () => {
    expect(formatTimeParts('nope', 'ar')).toEqual({ clock: 'nope', period: '' });
  });
});

describe('Arabic counts', () => {
  it('uses the right form for each number of medicines', () => {
    expect(medsCountLabel('ar', 0)).toBe('مفيش أدوية');
    expect(medsCountLabel('ar', 1)).toBe('دواء واحد');
    expect(medsCountLabel('ar', 2)).toBe('دواءان');
    expect(medsCountLabel('ar', 3)).toBe('3 أدوية');
    expect(medsCountLabel('ar', 10)).toBe('10 أدوية');
    expect(medsCountLabel('ar', 11)).toBe('11 دواءً');
    expect(medsCountLabel('ar', 25)).toBe('25 دواءً');
  });

  it('uses the English singular at one', () => {
    expect(medsCountLabel('en', 0)).toBe('No medicines');
    expect(medsCountLabel('en', 1)).toBe('1 medicine');
    expect(medsCountLabel('en', 4)).toBe('4 medicines');
  });

  it('counts doses left and days', () => {
    expect(dosesStockLabel('ar', 1)).toBe('فاضلة جرعة واحدة');
    expect(dosesStockLabel('ar', 2)).toBe('فاضلتين');
    expect(dosesStockLabel('ar', 4)).toBe('فاضل 4 جرعات');
    expect(dosesStockLabel('ar', 18)).toBe('فاضل 18 جرعة');
    expect(dosesStockLabel('en', 1)).toBe('1 dose left');
    expect(daysCountLabel('ar', 1)).toBe('يوم واحد');
    expect(daysCountLabel('ar', 2)).toBe('يومين');
    expect(daysCountLabel('ar', 30)).toBe('30 يوم');
    expect(daysCountLabel('en', 30)).toBe('30 days');
  });

  it('counts people in the right form', () => {
    expect(peopleCountLabel('ar', 1)).toBe('شخص واحد');
    expect(peopleCountLabel('ar', 2)).toBe('شخصين');
    expect(peopleCountLabel('ar', 3)).toBe('3 أشخاص');
    expect(peopleCountLabel('ar', 14)).toBe('14 شخص');
    expect(peopleCountLabel('en', 3)).toBe('3 people');
  });

  it('describes missed doses in the right form', () => {
    expect(missedCountLabel('ar', 1)).toBe('جرعة فاتت');
    expect(missedCountLabel('ar', 2)).toBe('جرعتين فاتوا');
    expect(missedCountLabel('ar', 5)).toBe('5 جرعات فاتوا');
    expect(missedCountLabel('ar', 12)).toBe('12 جرعة فاتت');
    expect(missedCountLabel('en', 1)).toBe('1 missed');
  });

  it('reads progress as what is left of the day', () => {
    expect(progressLabel('ar', 0, 3)).toBe('فاضل 0 من 3');
    expect(progressLabel('ar', 2, 5)).toBe('فاضل 2 من 5');
    expect(progressLabel('en', 1, 3)).toBe('1 of 3 left');
  });

  it('keeps app-generated numbers in Latin digits', () => {
    for (const value of [medsCountLabel('ar', 3), progressLabel('ar', 2, 5), formatTimeLabel('20:00', 'ar')]) {
      expect(/[\u0660-\u0669]/.test(value)).toBe(false);
    }
  });
});

describe('interpolation', () => {
  it('fills placeholders and leaves unknown ones alone', () => {
    expect(t('ar', 'progressLeft', { n: 2, total: 5 })).toBe('فاضل 2 من 5');
    expect(t('ar', 'progressLeft', { n: 2 })).toBe('فاضل 2 من {total}');
  });
});
