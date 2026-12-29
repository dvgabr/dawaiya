import type { DoseLogEntry, Lang, Medication, Person, Visit, VisitStatus } from './types';
import { buildAnalytics } from './analytics';
import { addDaysToKey, dateKeyOf } from './time';
import {
  daysCountLabel,
  dosesStockLabel,
  foodTimingLabel,
  formatDateKeyLabel,
  formatTimeLabel,
  formLabel,
  t,
} from '../i18n/strings';

/** The periods the doctor report can cover. */
export const REPORT_PERIODS = [7, 30, 90] as const;
export type ReportPeriod = (typeof REPORT_PERIODS)[number];

const PERIOD_KEYS: Record<number, 'last7' | 'last30' | 'last90'> = {
  7: 'last7',
  30: 'last30',
  90: 'last90',
};

const STATUS_KEYS: Record<
  VisitStatus,
  'visitPlanned' | 'visitConfirmed' | 'visitDone' | 'visitCancelled'
> = {
  planned: 'visitPlanned',
  confirmed: 'visitConfirmed',
  done: 'visitDone',
  cancelled: 'visitCancelled',
};

export interface DoctorReportInput {
  lang: Lang;
  days: number;
  now: Date;
  people: readonly Person[];
  meds: readonly Medication[];
  log: readonly DoseLogEntry[];
  visits: readonly Visit[];
  graceMinutes: number;
}

function bullet(parts: (string | null | undefined)[], separator: string): string {
  return `• ${parts.filter((part): part is string => Boolean(part && part.trim())).join(separator)}`;
}

/**
 * A plain-text report a doctor can read in a message: the adherence numbers,
 * the medicines with their doses, and the visits inside the period. Built from
 * the same analytics the screens show, so the numbers cannot disagree.
 */
export function buildDoctorReport(input: DoctorReportInput): string {
  const { lang, now } = input;
  const days = Math.max(1, input.days);
  const todayKey = dateKeyOf(now);
  const fromKey = addDaysToKey(todayKey, -(days - 1));
  const separator = ' · ';
  const listSeparator = lang === 'ar' ? '، ' : ', ';
  const lines: string[] = [];

  lines.push(t(lang, 'reportTitle'));
  const range = t(lang, 'reportRange', {
    from: formatDateKeyLabel(fromKey, lang),
    to: formatDateKeyLabel(todayKey, lang),
  });
  const periodLabel = PERIOD_KEYS[days] ? t(lang, PERIOD_KEYS[days]) : range;
  lines.push(`${t(lang, 'reportPeriod')}: ${periodLabel} · ${range}`);

  for (const person of input.people) {
    const personMeds = input.meds.filter((med) => med.personId === person.id);
    const personVisits = input.visits
      .filter(
        (visit) =>
          visit.personId === person.id && visit.dateKey >= fromKey && visit.dateKey <= todayKey,
      )
      .sort((a, b) =>
        a.dateKey === b.dateKey
          ? (a.timeKey ?? '').localeCompare(b.timeKey ?? '')
          : a.dateKey.localeCompare(b.dateKey),
      );
    const report = buildAnalytics({
      people: [person],
      meds: input.meds,
      log: input.log,
      now,
      graceMinutes: input.graceMinutes,
      days,
    });
    const stats = report.people[0];
    const counts = stats?.counts;
    const adherence = `${Math.round((stats?.adherence ?? 0) * 100)}%`;

    lines.push('');
    lines.push(person.name);
    lines.push(`${t(lang, 'reportAdherence')}: ${adherence}`);
    lines.push(
      [
        `${t(lang, 'reportTaken')}: ${counts?.taken ?? 0}`,
        `${t(lang, 'reportMissed')}: ${counts?.missed ?? 0}`,
        `${t(lang, 'reportSkipped')}: ${counts?.skipped ?? 0}`,
      ].join(separator),
    );

    lines.push('');
    lines.push(t(lang, 'reportMeds'));
    if (personMeds.length === 0) {
      lines.push(bullet([t(lang, 'reportNoMeds')], separator));
    }
    for (const med of personMeds) {
      // Two lines: the name and dose can be in either script, and mixing them
      // with the times on one line makes the times jump around in the reader.
      lines.push(bullet([med.name, med.dose.trim() || formLabel(lang, med.form)], separator));
      const details = [
        med.times.map((time) => formatTimeLabel(time, lang)).join(listSeparator),
        med.durationDays === null ? t(lang, 'ongoing') : daysCountLabel(lang, med.durationDays),
        foodTimingLabel(lang, med.foodTiming),
        med.dosesLeft !== null ? dosesStockLabel(lang, med.dosesLeft) : null,
      ].filter((part): part is string => Boolean(part && part.trim()));
      if (details.length > 0) lines.push(`  ${details.join(separator)}`);
    }

    lines.push('');
    lines.push(t(lang, 'reportVisits'));
    if (personVisits.length === 0) {
      lines.push(bullet([t(lang, 'reportNoVisits')], separator));
    }
    for (const visit of personVisits) {
      lines.push(
        bullet(
          [
            formatDateKeyLabel(visit.dateKey, lang),
            visit.timeKey ? formatTimeLabel(visit.timeKey, lang) : null,
            visit.doctor,
            visit.specialty,
            t(lang, STATUS_KEYS[visit.status]),
            visit.notes,
          ],
          separator,
        ),
      );
    }
  }

  lines.push('');
  lines.push(t(lang, 'reportFooter'));
  return lines.join('\n');
}
