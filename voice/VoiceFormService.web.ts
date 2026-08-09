import { VoiceFieldParser } from './fieldParser';
import type { VoiceFormService, VoiceFormServiceCallbacks, VoiceFormStatus } from './types';

const emitUpdates = (callbacks: VoiceFormServiceCallbacks, updates: Record<string, string>) => {
  if (Object.keys(updates).length > 0) callbacks.onFieldsChange?.(updates);
};

export class WebVoiceFormService implements VoiceFormService {
  private recognition: any = null;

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
      this.parser = new VoiceFieldParser(fields);

      const SpeechRecognition = (globalThis as any).SpeechRecognition || (globalThis as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        throw new Error('SpeechRecognition API is not available in this browser.');
      }

      this.recognition = new SpeechRecognition();
      this.recognition.continuous = true;
      this.recognition.interimResults = false;
      this.recognition.lang = 'en-US';

      this.recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((r: any) => r[0]?.transcript || '')
          .join(' ')
          .trim();
        if (!transcript || !this.parser) return;
        this.callbacks.onTranscript?.(transcript);
        emitUpdates(this.callbacks, this.parser.consume(transcript));
      };

      this.recognition.onspeechstart = () => this.callbacks.onVadChange?.(true);
      this.recognition.onspeechend = () => this.callbacks.onVadChange?.(false);
      this.recognition.onerror = (e: any) => this.reportError(e?.message ?? 'Speech recognition error');
      this.recognition.onstart = () => this.setStatus('listening');

      this.recognition.start();
      this.setStatus('listening');
    } catch (error) {
      this.reportError(error instanceof Error ? error.message : 'Unable to start web speech recognition.');
      throw error;
    }
  }

  async stop() {
    if (this.status === 'idle') return;
    this.setStatus('stopping');

    try {
      this.recognition?.stop();
      emitUpdates(this.callbacks, this.parser?.flush() ?? {});
    } finally {
      this.recognition = null;
      this.callbacks.onVadChange?.(false);
      this.setStatus('idle');
    }
  }

  // Test helper: simulate receiving a transcript (used in unit tests)
  _emitTranscriptForTest(transcript: string) {
    if (!this.parser) return;
    this.callbacks.onTranscript?.(transcript);
    emitUpdates(this.callbacks, this.parser.consume(transcript));
  }

  private reportError(message: string) {
    this.setStatus('error');
    this.callbacks.onError?.(message);
  }

  private setStatus(status: VoiceFormServiceCallbacks extends any ? VoiceFormStatus : VoiceFormStatus) {
    if (this.status === status) return;
    this.status = status as VoiceFormStatus;
    this.callbacks.onStatusChange?.(this.status);
  }
}

export const createVoiceFormService = (callbacks?: VoiceFormServiceCallbacks) =>
  new WebVoiceFormService(callbacks);

export default createVoiceFormService;
