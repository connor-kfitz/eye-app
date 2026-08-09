import { ExamFormValues } from './schema';

interface InlineRule {
  pattern: RegExp;
  mapMatch: (match: RegExpMatchArray) => Partial<ExamFormValues>;
}

interface SectionTrigger {
  fieldId: string;
  triggers: RegExp[];
}

// Rules run in order; later rules win when they set the same field, so more
// specific/combined patterns are listed after their single-value fallbacks.
const INLINE_RULES: InlineRule[] = [
  {
    // "right eye is 20/40" / "OD 20/40"
    pattern: /(?:right eye|OD)\s+(?:is\s+)?(\d{1,3}\/\d{1,3})/gi,
    mapMatch: (m) => ({ vaOD: m[1] }),
  },
  {
    // "left eye is 20/30" / "OS 20/30"
    pattern: /(?:left eye|OS)\s+(?:is\s+)?(\d{1,3}\/\d{1,3})/gi,
    mapMatch: (m) => ({ vaOS: m[1] }),
  },
  {
    // "both eyes 20/25" / "OU 20/25"
    pattern: /(?:both eyes|OU)\s+(?:is\s+)?(\d{1,3}\/\d{1,3})/gi,
    mapMatch: (m) => ({ vaOU: m[1] }),
  },
  {
    // "visual acuity right eye 20/40, left eye 20/30" — combined, takes precedence over singles above
    pattern:
      /visual acuity[^.]*?(?:right eye|OD)\s+(?:is\s+)?(\d{1,3}\/\d{1,3})[^.]*?(?:left eye|OS)\s+(?:is\s+)?(\d{1,3}\/\d{1,3})/gi,
    mapMatch: (m) => ({ vaOD: m[1], vaOS: m[2] }),
  },
  {
    // "IOP is 15 over 14" / "intraocular pressure 15/14"
    pattern: /(?:intraocular pressure|IOP)\s+(?:is\s+)?(\d{1,3})\s*(?:over|\/|,)\s*(\d{1,3})/gi,
    mapMatch: (m) => ({ iopOD: m[1], iopOS: m[2] }),
  },
  {
    // "OD sphere -2.25, cylinder -0.50, axis 180"
    pattern:
      /(?:OD|right eye)[^.]*?sphere\s+(-?\d+(?:\.\d+)?|plano)[^.]*?cylinder\s+(-?\d+(?:\.\d+)?)[^.]*?axis\s+(\d{1,3})/gi,
    mapMatch: (m) => ({ sphereOD: m[1], cylinderOD: m[2], axisOD: m[3] }),
  },
  {
    // "OS sphere -1.00, cylinder -0.25, axis 90"
    pattern:
      /(?:OS|left eye)[^.]*?sphere\s+(-?\d+(?:\.\d+)?|plano)[^.]*?cylinder\s+(-?\d+(?:\.\d+)?)[^.]*?axis\s+(\d{1,3})/gi,
    mapMatch: (m) => ({ sphereOS: m[1], cylinderOS: m[2], axisOS: m[3] }),
  },
];

// Free-text fields: capture everything between a trigger phrase and the next
// recognized trigger phrase (of any field) in the transcript.
const SECTION_TRIGGERS: SectionTrigger[] = [
  { fieldId: 'reasonForVisit', triggers: [/reason for visit(?:\s+is)?/i, /chief complaint(?:\s+is)?/i, /patient (?:reports|complains of|presents with)/i] },
  { fieldId: 'symptomDuration', triggers: [/symptom duration(?:\s+is)?/i, /duration(?:\s+is)?/i] },
  { fieldId: 'pupils', triggers: [/pupils?(?:\s+(?:are|is))?/i] },
  { fieldId: 'externalExam', triggers: [/external exam(?:ination)?(?:\s+(?:shows|reveals|is))?/i, /slit lamp(?:\s+exam(?:ination)?)?(?:\s+(?:shows|reveals|is))?/i] },
  { fieldId: 'fundusExam', triggers: [/fundus(?:\s+exam(?:ination)?)?(?:\s+(?:shows|reveals|is))?/i] },
  { fieldId: 'assessment', triggers: [/assessment(?:\s+is)?/i, /diagnosis(?:\s+is)?/i, /impression(?:\s+is)?/i] },
  { fieldId: 'plan', triggers: [/plan(?:\s+is)?/i, /treatment(?:\s+is)?/i, /follow[- ]up(?:\s+is)?/i] },
];

function withGlobalFlag(pattern: RegExp): RegExp {
  return pattern.global ? pattern : new RegExp(pattern.source, pattern.flags + 'g');
}

/**
 * Re-derives field values from scratch on every call. The transcript is the
 * source of truth (it only grows during a session), so this stays simple and
 * self-correcting rather than trying to patch state incrementally.
 */
export function extractFields(transcript: string): Partial<ExamFormValues> {
  const result: Partial<ExamFormValues> = {};

  for (const rule of INLINE_RULES) {
    const matches = [...transcript.matchAll(withGlobalFlag(rule.pattern))];
    const last = matches[matches.length - 1];
    if (last) Object.assign(result, rule.mapMatch(last));
  }

  const triggerHits: { fieldId: string; start: number; end: number }[] = [];
  for (const section of SECTION_TRIGGERS) {
    for (const trigger of section.triggers) {
      for (const m of transcript.matchAll(withGlobalFlag(trigger))) {
        const start = m.index ?? 0;
        triggerHits.push({ fieldId: section.fieldId, start, end: start + m[0].length });
      }
    }
  }
  triggerHits.sort((a, b) => a.start - b.start);

  for (let i = 0; i < triggerHits.length; i++) {
    const current = triggerHits[i];
    const next = triggerHits[i + 1];
    const sliceEnd = next ? next.start : transcript.length;
    const raw = transcript
      .slice(current.end, sliceEnd)
      .trim()
      .replace(/^[,.:;\s]+/, '')
      .replace(/[.\s]+$/, '');
    if (raw) result[current.fieldId] = raw;
  }

  return result;
}
