import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  type AppStateStatus,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { createVoiceFormService } from './voice/VoiceFormService';
import type { VoiceFormService, VoiceFormStatus } from './voice/types';
import { styles } from './App.styles';

const FORM_FIELDS = ['Name', 'Address', 'Phone Number', 'Email Address'] as const;

type FormValues = Record<(typeof FORM_FIELDS)[number], string>;

const emptyForm = (): FormValues => ({
  Name: '',
  Address: '',
  'Phone Number': '',
  'Email Address': '',
});

const statusLabel: Record<VoiceFormStatus, string> = {
  idle: 'Ready to listen',
  starting: 'Preparing offline speech recognition…',
  listening: 'Listening continuously',
  stopping: 'Stopping microphone…',
  error: 'Voice filling needs attention',
};

export default function App() {
  const [formValues, setFormValues] = useState<FormValues>(emptyForm);
  const [status, setStatus] = useState<VoiceFormStatus>('idle');
  const [transcript, setTranscript] = useState('');
  const [isSpeechActive, setIsSpeechActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const serviceRef = useRef<VoiceFormService | null>(null);

  useEffect(() => {
    serviceRef.current = createVoiceFormService({
      onStatusChange: setStatus,
      onTranscript: setTranscript,
      onVadChange: setIsSpeechActive,
      onFieldsChange: (updates) => {
        setFormValues((current) => ({ ...current, ...updates }));
      },
      onError: setError,
    });

    const stopWhenInactive = (nextState: AppStateStatus) => {
      if (nextState !== 'active') {
        serviceRef.current?.stop().catch((stopError: unknown) => {
          setError(stopError instanceof Error ? stopError.message : 'Unable to stop the microphone.');
        });
      }
    };
    const subscription = AppState.addEventListener('change', stopWhenInactive);

    return () => {
      subscription.remove();
      serviceRef.current?.stop().catch(() => undefined);
      serviceRef.current = null;
    };
  }, []);

  const updateField = useCallback((field: keyof FormValues, value: string) => {
    setFormValues((current) => ({ ...current, [field]: value }));
  }, []);

  const toggleListening = useCallback(async () => {
    const service = serviceRef.current;
    if (!service) return;

    setError(null);
    try {
      if (service.isListening()) {
        await service.stop();
      } else {
        await service.start(FORM_FIELDS);
      }
    } catch (voiceError) {
      setError(voiceError instanceof Error ? voiceError.message : 'Unable to start offline voice filling.');
    }
  }, []);

  const mobileBuild = Platform.OS !== 'web';
  const listening = status === 'listening' || status === 'starting';

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.eyebrow}>OFFLINE VOICE FORM</Text>
        <Text style={styles.title}>Fill a form as you speak.</Text>
        <Text style={styles.description}>
          Say a field name followed by its value. For example: “name Jane Smith, address 10 Oak Street.”
        </Text>

        <View style={[styles.statusCard, listening && styles.statusCardListening]}>
          <View style={[styles.statusDot, isSpeechActive && styles.statusDotActive]} />
          <View style={styles.statusText}>
            <Text style={styles.statusTitle}>{statusLabel[status]}</Text>
            <Text style={styles.statusDetail}>
              {isSpeechActive ? 'Speech detected' : 'Audio stays on this device'}
            </Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={listening ? 'Stop voice form filling' : 'Start voice form filling'}
          disabled={!mobileBuild || status === 'stopping'}
          onPress={toggleListening}
          style={({ pressed }) => [
            styles.listenButton,
            listening && styles.stopButton,
            (!mobileBuild || status === 'stopping') && styles.disabledButton,
            pressed && styles.pressedButton,
          ]}
        >
          <Text style={styles.listenButtonText}>
            {mobileBuild ? (listening ? 'Stop listening' : 'Start listening') : 'Available in the mobile app'}
          </Text>
        </Pressable>

        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}

        <View style={styles.transcriptCard}>
          <Text style={styles.cardLabel}>LATEST TRANSCRIPT</Text>
          <Text style={styles.transcript}>{transcript || 'Your latest recognized speech will appear here.'}</Text>
        </View>

        <View style={styles.form}>
          {FORM_FIELDS.map((field) => (
            <View key={field} style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>{field}</Text>
              <TextInput
                accessibilityLabel={field}
                autoCapitalize={field === 'Email Address' ? 'none' : 'words'}
                keyboardType={field === 'Phone Number' ? 'phone-pad' : field === 'Email Address' ? 'email-address' : 'default'}
                onChangeText={(value) => updateField(field, value)}
                placeholder={`Enter ${field.toLocaleLowerCase()}`}
                placeholderTextColor="#73809C"
                style={styles.input}
                value={formValues[field]}
              />
            </View>
          ))}
        </View>

        <Text style={styles.privacy}>Your microphone audio and transcription are processed locally and never uploaded.</Text>
      </ScrollView>
    </View>
  );
}
