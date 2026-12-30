import { buildReportHtml } from './reportHtml';

const base = {
  lang: 'ar' as const,
  appName: 'دوايا',
  title: 'تقرير للدكتور',
  subject: 'أحمد · آخر 30 يوم',
  body: 'الالتزام: 92%\nأدوية: كونكور 5 مجم',
  footer: 'اتولد من دوايا',
};

describe('buildReportHtml', () => {
  it('lays the page out right to left in Arabic and left to right in English', () => {
    expect(buildReportHtml(base)).toContain('<html lang="ar" dir="rtl">');
    expect(buildReportHtml({ ...base, lang: 'en' })).toContain('<html lang="en" dir="ltr">');
  });

  it('carries the subject, the body and the footer into the page', () => {
    const html = buildReportHtml(base);
    expect(html).toContain('أحمد · آخر 30 يوم');
    expect(html).toContain('الالتزام: ');
    expect(html).toContain('كونكور ');
    expect(html).toContain(' مجم');
    expect(html).toContain('اتولد من دوايا');
  });

  it('keeps the report text as text, so the print engine shapes the Arabic itself', () => {
    const html = buildReportHtml(base);
    expect(html).toContain('<pre>');
    expect(html).not.toContain('<img');
  });

  it('escapes anything in the report that would break the markup', () => {
    const html = buildReportHtml({ ...base, body: '5 < 6 & "نص"' });
    expect(html).toContain('&lt;');
    expect(html).toContain('&amp;');
    expect(html).toContain('&quot;نص&quot;');
    expect(html).not.toContain('< 6');
  });

  it('keeps a number, a time and a percentage in their own order inside Arabic', () => {
    const html = buildReportHtml({
      ...base,
      body: 'الالتزام: 26%\nالمواعيد: 08:00، 20:00\nفاضل 18 جرعة',
    });
    expect(html).toContain('unicode-bidi:isolate">26%</span>');
    expect(html).toContain('unicode-bidi:isolate">08:00</span>');
    expect(html).toContain('unicode-bidi:isolate">20:00</span>');
    expect(html).toContain('unicode-bidi:isolate">18</span>');
    // The Arabic around them is left as it is.
    expect(html).toContain('الالتزام: ');
    expect(html).toContain(' جرعة');
  });

  it('leaves an English report as plain text', () => {
    const html = buildReportHtml({ ...base, lang: 'en', body: 'Adherence: 26%' });
    expect(html).toContain('Adherence: 26%');
    expect(html).not.toContain('unicode-bidi:isolate');
  });

  it('asks for fonts the phone already has, never a downloaded one', () => {
    const html = buildReportHtml(base);
    expect(html).not.toContain('@font-face');
    expect(html).not.toContain('http://');
    expect(html).not.toContain('https://');
  });
});
