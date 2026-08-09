import { PermissionsAndroid, Platform } from 'react-native';
// whisper.rn's published realtime export is currently incomplete; its documented
// fallback is to import the source subpaths until the package exports are fixed.
import { initWhisper, initWhisperVad, type WhisperContext, type WhisperVadContext } from 'whisper.rn/src';
import { RealtimeTranscriber, RingBufferVad } from 'whisper.rn/src/realtime-transcription';
import { AudioPcmStreamAdapter } from 'whisper.rn/src/realtime-transcription/adapters/AudioPcmStreamAdapter';

import { VoiceFieldParser } from './fieldParser';
import type { VoiceFormService, VoiceFormServiceCallbacks, VoiceFormStatus, VoiceFormUpdate } from './types';

const whisperModel = require('../assets/models/ggml-base.en-q5_1.bin');
const vadModel = require('../assets/models/ggml-silero-v6.2.0.bin');

const emitUpdates = (callbacks: VoiceFormServiceCallbacks, updates: VoiceFormUpdate) => {
  if (Object.keys(updates).length > 0) callbacks.onFieldsChange?.(updates);
};

export class NativeVoiceFormService implements VoiceFormService {
  private transcriber: RealtimeTranscriber | null = null;

  private whisperContext: WhisperContext | null = null;

  private vadContext: WhisperVadContext | null = null;

  private parser: VoiceFieldParser | null = null;

  private status: VoiceFormStatus = 'idle';

  constructor(private readonly callbacks: VoiceFormServiceCallbacks = {}) {}

  isListening() {
    return this.status === 'listening';
  }

  async start(fields: readonly string[]) {
    if (this.status === 'starting' || this.status === 'listening') return;
    if (fields.length === 0) throw new Error('At least one form field is required for voice filling.');

    this.setStatus('starting');

    try {
      await this.requestMicrophonePermission();
      this.parser = new VoiceFieldParser(fields);

      this.whisperContext = await initWhisper({
        filePath: whisperModel,
        useGpu: true,
        useCoreMLIos: true,
      });
      this.vadContext = await initWhisperVad({
        filePath: vadModel,
        useGpu: true,
        nThreads: 2,
      });

      const realtimeVad = new RingBufferVad(this.vadContext, {
        vadOptions: {
          threshold: 0.5,
          minSpeechDurationMs: 800,
          minSilenceDurationMs: 900,
          maxSpeechDurationS: 30,
          speechPadMs: 30,
          samplesOverlap: 0.1,
        },
        preRecordingBufferMs: 1000,
        inferenceIntervalMs: 500,
      });

      this.transcriber = new RealtimeTranscriber(
        {
          whisperContext: this.whisperContext,
          vadContext: realtimeVad,
          audioStream: new AudioPcmStreamAdapter(),
        },
        {
          audioSliceSec: 30,
          audioMinSec: 0.8,
          transcribeOptions: {
            language: 'en',
            beamSize: 1,
          },
        },
        {
          onTranscribe: (event) => {
            const transcript = event.data?.result.trim();
            if (!transcript || !this.parser) return;
            this.callbacks.onTranscript?.(transcript);
            emitUpdates(this.callbacks, this.parser.consume(transcript));
          },
          onVad: (event) => this.callbacks.onVadChange?.(event.type !== 'silence'),
          onError: (message) => this.reportError(message),
          onStatusChange: (active) => {
            if (active) this.setStatus('listening');
          },
        },
      );

      await this.transcriber.start();
      this.setStatus('listening');
    } catch (error) {
      await this.releaseResources();
      this.reportError(error instanceof Error ? error.message : 'Unable to start offline voice filling.');
      throw error;
    }
  }

  async stop() {
    if (this.status === 'idle') return;
    this.setStatus('stopping');

    try {
      await this.transcriber?.stop();
      emitUpdates(this.callbacks, this.parser?.flush() ?? {});
    } finally {
      await this.releaseResources();
      this.callbacks.onVadChange?.(false);
      this.setStatus('idle');
    }
  }

  private async requestMicrophonePermission() {
    if (Platform.OS !== 'android') return;

    const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO, {
      title: 'Microphone access',
      message: 'Eye App uses the microphone to fill this form with offline speech recognition.',
      buttonPositive: 'Allow',
      buttonNegative: 'Not now',
    });

    if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
      throw new Error('Microphone permission is required to start voice filling.');
    }
  }

  private async releaseResources() {
    const transcriber = this.transcriber;
    const whisperContext = this.whisperContext;
    const vadContext = this.vadContext;

    this.transcriber = null;
    this.whisperContext = null;
    this.vadContext = null;
    this.parser = null;

    await Promise.allSettled([
      transcriber?.release() ?? Promise.resolve(),
      whisperContext?.release() ?? Promise.resolve(),
      vadContext?.release() ?? Promise.resolve(),
    ]);
  }

  private reportError(message: string) {
    this.setStatus('error');
    this.callbacks.onError?.(message);
  }

  private setStatus(status: VoiceFormStatus) {
    if (this.status === status) return;
    this.status = status;
    this.callbacks.onStatusChange?.(status);
  }
}

export const createVoiceFormService = (callbacks?: VoiceFormServiceCallbacks) =>
  new NativeVoiceFormService(callbacks);
