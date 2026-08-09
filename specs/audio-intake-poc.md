# Audio-to-Form Intake — POC Spec

## 1. Overview

During a patient exam, filling out the standard EHR form by hand or keyboard breaks eye contact and workflow. This POC explores whether the optometrist's spoken exam narration — recorded and processed entirely on-device — can drive live population of the standard exam form fields, so the form is mostly filled by the time the exam ends and only needs review.

## 2. Goals

- Capture speech during an appointment and transcribe it on-device, in real time.
- Extract structured values from the live transcript into a set of standard exam form fields.
- Let the optometrist review and correct extracted values before anything is saved.

## 3. Non-goals (out of scope for this POC)

- **No cross-language translation.** Input and output are the same language; "translate" here means unstructured speech → structured data, not language conversion.
- **No cloud processing.** Neither the audio nor the transcript is sent to any network service — recognition and extraction both run on-device.
- **No real EHR write-back.** The app renders its own form UI matching the shape of the standard EHR form; actually pushing data into the EHR system is a future integration, not part of this POC.
- **No multi-patient/session management** beyond a single exam session.

## 4. User Flow

1. Optometrist starts a session at the beginning of the exam.
2. Live transcript appears on screen as they talk; form fields populate as matching content is recognized.
3. Optometrist can see, at a glance, which fields were auto-filled vs. still empty.
4. At any point (and especially at the end), the optometrist reviews and corrects any field before confirming.
5. Optometrist confirms/saves the completed form locally.

Voice extraction must never silently commit a value without the option to review it — this is a clinical form, not a casual note.

## 5. Technical Architecture

```
Microphone
   -> expo-speech-recognition (on-device STT, continuous + interimResults)
   -> live transcript stream
   -> local rule-based extraction engine (pattern/trigger-phrase matching per field)
   -> form field state (React state, editable)
   -> local persistence (on save)
```

- **STT**: [`expo-speech-recognition`](https://github.com/jamsch/expo-speech-recognition), SDK-57-aligned version.
  - `requiresOnDeviceRecognition: true` — forces on-device recognition, refuses to fall back to network transcription.
  - `continuous: true`, `interimResults: true` — live partial transcripts while speaking, not just a final result after stopping.
  - `contextualStrings` — seeded with optometry vocabulary (see §7) to improve recognition of domain terms a general-purpose model won't know.
- **Extraction**: local rule/trigger-phrase parser. No LLM API calls — the transcript never leaves the device. See §7 for approach.
- **Persistence**: local only (e.g. on-device storage) for this POC. No network calls anywhere in the pipeline.

## 6. Device / Build Requirements

- **iOS 17+** and **Android 13+ (API 33)** are required for genuine on-device recognition. On older OS versions, the underlying platform APIs fall back to network-based recognition, which would violate the "fully on-device" requirement — the app should detect this and clearly warn rather than silently sending audio over the network.
- `expo-speech-recognition` is a native module and **does not run in Expo Go**. Development requires a custom dev build (`npx expo run:ios` / `npx expo run:android`, or an EAS dev client).

## 7. Draft Form Field Schema (placeholder)

This is a starting list based on standard optometry exam sections — **not yet validated against your actual EHR form**. Needs to be checked against a real field export/screenshot of your EHR's intake form before implementation.

| Section | Fields |
|---|---|
| Chief complaint | Reason for visit, symptom duration |
| Visual acuity | OD / OS / OU, with and without correction |
| Intraocular pressure (IOP) | OD, OS |
| Refraction | Sphere, cylinder, axis — OD / OS |
| Pupils | PERRLA, size, reactivity |
| External / slit lamp exam | Lids, lashes, conjunctiva, cornea, anterior chamber, iris, lens |
| Fundus exam | Optic disc, cup-to-disc ratio, macula, vessels, periphery |
| Assessment | Diagnosis / impression |
| Plan | Treatment, follow-up interval |

## 8. Extraction Approach

For each field, define expected dictation trigger patterns, e.g.:

- "IOP is 15 over 14" → IOP OD = 15, IOP OS = 14
- "Visual acuity right eye 20/40, left eye 20/30" → VA OD = 20/40, VA OS = 20/30
- "Pupils equal, round, reactive to light and accommodation" → Pupils = PERRLA (normal)

`contextualStrings` should be primed with the field-relevant vocabulary (e.g. "phoropter," "keratometry," "PERRLA," common diagnosis terms) to bias recognition toward correct transcription of these terms in the first place — extraction accuracy depends on transcription accuracy.

Fields with no confident match stay empty and are left for manual entry.

## 9. Risks & Open Questions

- **Recognition accuracy** on medical terminology, accents, and fast clinical speech — the biggest unknown, and hard to validate without real recorded exam audio.
- **OS version coverage**: how many of your actual devices meet the iOS 17+ / Android 13+ bar for on-device mode?
- **Ambiguous or non-standard phrasing**: dictation habits vary appointment to appointment; the trigger-phrase approach is brittle to phrasing you didn't anticipate.
- **Room noise / other speakers** (patient, assistant) — no speaker separation is planned for the POC; all speech is treated as the optometrist's.
- **What's the actual EHR form's field list?** §7 is a placeholder and needs to be replaced with your real form's fields before this is useful.

## 10. Success Criteria

The POC is successful if, during a natural dictation pass through a typical exam, a majority of the most common fields are correctly auto-filled, and reviewing/correcting the result is meaningfully faster than typing the form from scratch.

## 11. Out of Scope / Future Work

- Cloud LLM-based extraction as an accuracy upgrade path (would require sending transcript text off-device — a deliberate tradeoff to revisit later, not now).
- On-device LLM extraction (e.g. whisper.cpp/llama.rn-style local inference) as a more flexible alternative to rule-based matching.
- Multi-language support.
- Real EHR system integration (write-back via the EHR's API/HL7/FHIR, etc.).
- Multi-patient and multi-session management.
- Security/compliance hardening beyond what a local-only POC needs.
