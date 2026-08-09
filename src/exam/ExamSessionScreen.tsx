import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';

import { CONTEXTUAL_STRINGS, EMPTY_FORM_VALUES, EXAM_FIELDS, ExamFormValues, FieldSection } from './schema';
import { extractFields } from './extraction';

const SECTIONS: FieldSection[] = [
  'Chief Complaint',
  'Visual Acuity',
  'Intraocular Pressure',
  'Refraction',
  'Pupils',
  'External / Slit Lamp',
  'Fundus',
  'Assessment',
  'Plan',
];

export default function ExamSessionScreen() {
  const [recognizing, setRecognizing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [values, setValues] = useState<ExamFormValues>(EMPTY_FORM_VALUES);
  const [overrides, setOverrides] = useState<Set<string>>(new Set());

  // Read via ref inside the recognition event handler so it always sees the
  // latest overrides without depending on how often the library re-subscribes.
  const overridesRef = useRef(overrides);
  useEffect(() => {
    overridesRef.current = overrides;
  }, [overrides]);

  useSpeechRecognitionEvent('start', () => setRecognizing(true));
  useSpeechRecognitionEvent('end', () => setRecognizing(false));
  useSpeechRecognitionEvent('result', (event) => {
    const latest = event.results[0]?.transcript ?? '';
    setTranscript(latest);
    const extracted = extractFields(latest);
    setValues((prev) => {
      const next = { ...prev };
      for (const [fieldId, value] of Object.entries(extracted)) {
        if (!overridesRef.current.has(fieldId)) next[fieldId] = value as string;
      }
      return next;
    });
  });
  useSpeechRecognitionEvent('error', (event) => {
    Alert.alert('Speech recognition error', String(event.error ?? 'Unknown error'));
  });

  const handleStart = useCallback(async () => {
    const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Permission required',
        'Microphone and speech recognition access are required to start a session.'
      );
      return;
    }
    ExpoSpeechRecognitionModule.start({
      lang: 'en-US',
      continuous: true,
      interimResults: true,
      // Hard requirement, not a toggle: audio must never leave the device.
      requiresOnDeviceRecognition: true,
      contextualStrings: CONTEXTUAL_STRINGS,
    });
  }, []);

  const handleStop = useCallback(() => {
    ExpoSpeechRecognitionModule.stop();
  }, []);

  const handleFieldChange = useCallback((fieldId: string, text: string) => {
    setOverrides((prev) => new Set(prev).add(fieldId));
    setValues((prev) => ({ ...prev, [fieldId]: text }));
  }, []);

  const handleReset = useCallback(() => {
    setTranscript('');
    setValues(EMPTY_FORM_VALUES);
    setOverrides(new Set());
  }, []);

  const filledCount = useMemo(
    () => Object.values(values).filter((v) => v.trim().length > 0).length,
    [values]
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Exam Session</Text>
        <Text style={styles.subtitle}>
          {filledCount}/{EXAM_FIELDS.length} fields filled · on-device only
        </Text>
      </View>

      <View style={styles.controls}>
        <Pressable
          style={[styles.button, recognizing ? styles.buttonStop : styles.buttonStart]}
          onPress={recognizing ? handleStop : handleStart}
        >
          <Text style={styles.buttonText}>{recognizing ? 'Stop' : 'Start'} Session</Text>
        </Pressable>
        <Pressable style={styles.resetButton} onPress={handleReset}>
          <Text style={styles.resetButtonText}>Reset</Text>
        </Pressable>
      </View>

      <View style={styles.transcriptBox}>
        <Text style={styles.transcriptLabel}>Live transcript</Text>
        <ScrollView style={styles.transcriptScroll}>
          <Text style={styles.transcriptText}>{transcript || '—'}</Text>
        </ScrollView>
      </View>

      <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
        {SECTIONS.map((section) => (
          <View key={section} style={styles.section}>
            <Text style={styles.sectionTitle}>{section}</Text>
            {EXAM_FIELDS.filter((f) => f.section === section).map((field) => (
              <View key={field.id} style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>{field.label}</Text>
                <TextInput
                  style={[styles.fieldInput, overrides.has(field.id) && styles.fieldInputEdited]}
                  value={values[field.id]}
                  onChangeText={(text) => handleFieldChange(field.id, text)}
                  placeholder="—"
                  multiline
                />
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingTop: 60, paddingHorizontal: 16 },
  header: { marginBottom: 12 },
  title: { fontSize: 22, fontWeight: '700' },
  subtitle: { fontSize: 13, color: '#666', marginTop: 2 },
  controls: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  button: { flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  buttonStart: { backgroundColor: '#1d6f42' },
  buttonStop: { backgroundColor: '#b3261e' },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  resetButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  resetButtonText: { color: '#333', fontWeight: '600' },
  transcriptBox: { backgroundColor: '#f5f5f5', borderRadius: 8, padding: 10, height: 90, marginBottom: 12 },
  transcriptLabel: { fontSize: 11, color: '#888', textTransform: 'uppercase', marginBottom: 4 },
  transcriptScroll: { flex: 1 },
  transcriptText: { fontSize: 14, color: '#222' },
  form: { flex: 1 },
  formContent: { paddingBottom: 40 },
  section: { marginBottom: 18 },
  sectionTitle: { fontSize: 15, fontWeight: '700', marginBottom: 8, color: '#1d6f42' },
  fieldRow: { marginBottom: 10 },
  fieldLabel: { fontSize: 12, color: '#555', marginBottom: 4 },
  fieldInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
  },
  fieldInputEdited: { borderColor: '#1d6f42', backgroundColor: '#f0f8f4' },
});
