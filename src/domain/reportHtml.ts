import type { Lang } from './types';

/**
 * The doctor report as one printable page.
 *
 * The app has no PDF engine of its own: the system's own HTML-to-PDF path is
 * what turns this into a file, and it renders Arabic the way the platform's
 * text engine does - joined letters, right to left - rather than as a picture
 * of text. The markup stays plain for that reason: one column, real text, no
 * absolutely positioned boxes, nothing that a print engine has to guess at.
 *
 * No web fonts: a report must render the same with the phone offline, so it
 * asks for the Arabic faces the platform already ships.
 */

export type ReportHtmlInput = {
  lang: Lang;
  appName: string;
  title: string;
  /** Who the report is about, and the period, on one line. */
  subject: string;
  /** The report itself, exactly as the app shows it. */
  body: string;
  footer: string;
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * A run of Latin letters, digits, times, percentages and units.
 *
 * Arabic is the paragraph direction here, and inside it a run like "26%" or
 * "08:00" is not kept in its own order by the print engine on its own: the
 * percent sign jumps to the front of the number. Each such run is therefore
 * isolated, which pins its own left-to-right order while the line around it
 * stays right to left. This was checked in the produced PDF, not assumed.
 */
const LATIN_RUN = /[A-Za-z0-9][A-Za-z0-9:%./+\-]*/g;

function escapeAndIsolate(text: string): string {
  let out = '';
  let last = 0;
  for (const match of text.matchAll(LATIN_RUN)) {
    const at = match.index ?? 0;
    out += escapeHtml(text.slice(last, at));
    out += `<span dir="ltr" style="unicode-bidi:isolate">${escapeHtml(match[0])}</span>`;
    last = at + match[0].length;
  }
  return out + escapeHtml(text.slice(last));
}

export function buildReportHtml(input: ReportHtmlInput): string {
  const dir = input.lang === 'ar' ? 'rtl' : 'ltr';
  const align = input.lang === 'ar' ? 'right' : 'left';
  return `<!doctype html>
<html lang="${input.lang}" dir="${dir}">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(input.title)}</title>
<style>
  @page { size: A4; margin: 16mm 14mm; }
  html, body { margin: 0; padding: 0; background: #ffffff; color: #14202a; }
  body {
    font-family: -apple-system, "Segoe UI", Roboto, "Noto Naskh Arabic", "Noto Sans Arabic",
      "Geeza Pro", "Droid Arabic Naskh", "Arabic Typesetting", sans-serif;
    font-size: 11.5pt;
    line-height: 1.75;
    direction: ${dir};
    text-align: ${align};
  }
  .head { border-bottom: 2px solid #0f766e; padding-bottom: 10px; margin-bottom: 14px; }
  .app { font-size: 9pt; letter-spacing: 0.08em; color: #0f766e; }
  h1 { font-size: 17pt; margin: 6px 0 2px; }
  .subject { font-size: 11pt; color: #4b5563; }
  pre {
    white-space: pre-wrap;
    word-wrap: break-word;
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
    margin: 0;
    direction: ${dir};
    text-align: ${align};
  }
  .foot {
    margin-top: 18px;
    border-top: 1px solid #e5e7eb;
    padding-top: 8px;
    font-size: 9pt;
    color: #6b7280;
  }
</style>
</head>
<body>
  <div class="head">
    <div class="app">${escapeHtml(input.appName)}</div>
    <h1>${escapeHtml(input.title)}</h1>
    <div class="subject">${escapeHtml(input.subject)}</div>
  </div>
  <pre>${input.lang === 'ar' ? escapeAndIsolate(input.body) : escapeHtml(input.body)}</pre>
  <div class="foot">${escapeHtml(input.footer)}</div>
</body>
</html>`;
}
