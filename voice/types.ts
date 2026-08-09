export type VoiceFormStatus = 'idle' | 'starting' | 'listening' | 'stopping' | 'error';

export type VoiceFormUpdate = Record<string, string>;

export interface VoiceFormServiceCallbacks {
  onStatusChange?: (status: VoiceFormStatus) => void;
  onTranscript?: (transcript: string) => void;
  onFieldsChange?: (updates: VoiceFormUpdate) => void;
  onVadChange?: (isSpeechActive: boolean) => void;
  onError?: (message: string) => void;
}

export interface VoiceFormService {
  start(fields: readonly string[]): Promise<void>;
  stop(): Promise<void>;
  isListening(): boolean;
}
