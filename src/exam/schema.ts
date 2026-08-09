export type FieldSection =
  | 'Chief Complaint'
  | 'Visual Acuity'
  | 'Intraocular Pressure'
  | 'Refraction'
  | 'Pupils'
  | 'External / Slit Lamp'
  | 'Fundus'
  | 'Assessment'
  | 'Plan';

export interface FieldDefinition {
  id: string;
  label: string;
  section: FieldSection;
}

// Placeholder schema based on generic optometry exam sections.
// Replace with the real EHR form's field list before this app is used on real patients.
export const EXAM_FIELDS: FieldDefinition[] = [
  { id: 'reasonForVisit', label: 'Reason for visit', section: 'Chief Complaint' },
  { id: 'symptomDuration', label: 'Symptom duration', section: 'Chief Complaint' },

  { id: 'vaOD', label: 'VA — OD (right eye)', section: 'Visual Acuity' },
  { id: 'vaOS', label: 'VA — OS (left eye)', section: 'Visual Acuity' },
  { id: 'vaOU', label: 'VA — OU (both eyes)', section: 'Visual Acuity' },

  { id: 'iopOD', label: 'IOP — OD (right eye)', section: 'Intraocular Pressure' },
  { id: 'iopOS', label: 'IOP — OS (left eye)', section: 'Intraocular Pressure' },

  { id: 'sphereOD', label: 'Sphere — OD', section: 'Refraction' },
  { id: 'cylinderOD', label: 'Cylinder — OD', section: 'Refraction' },
  { id: 'axisOD', label: 'Axis — OD', section: 'Refraction' },
  { id: 'sphereOS', label: 'Sphere — OS', section: 'Refraction' },
  { id: 'cylinderOS', label: 'Cylinder — OS', section: 'Refraction' },
  { id: 'axisOS', label: 'Axis — OS', section: 'Refraction' },

  { id: 'pupils', label: 'Pupils', section: 'Pupils' },

  { id: 'externalExam', label: 'External / slit lamp findings', section: 'External / Slit Lamp' },
  { id: 'fundusExam', label: 'Fundus findings', section: 'Fundus' },
  { id: 'assessment', label: 'Assessment / diagnosis', section: 'Assessment' },
  { id: 'plan', label: 'Plan', section: 'Plan' },
];

export type ExamFormValues = Record<string, string>;

export const EMPTY_FORM_VALUES: ExamFormValues = Object.fromEntries(
  EXAM_FIELDS.map((field) => [field.id, ''])
);

// Domain vocabulary fed to expo-speech-recognition's contextualStrings to bias
// on-device recognition toward correct transcription of optometry-specific terms.
export const CONTEXTUAL_STRINGS = [
  'phoropter',
  'keratometry',
  'PERRLA',
  'OD',
  'OS',
  'OU',
  'intraocular pressure',
  'slit lamp',
  'fundus',
  'cup to disc ratio',
  'sphere',
  'cylinder',
  'axis',
  'visual acuity',
  'tonometry',
  'diopter',
  'astigmatism',
  'conjunctiva',
  'cornea',
  'anterior chamber',
];
