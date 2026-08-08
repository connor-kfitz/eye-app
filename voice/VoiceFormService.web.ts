import type { VoiceFormService, VoiceFormServiceCallbacks } from './types';

class UnsupportedVoiceFormService implements VoiceFormService {
  constructor(private readonly callbacks: VoiceFormServiceCallbacks = {}) {}

  isListening() {
    return false;
  }

  async start() {
    const message = 'Offline voice form filling is available in the Android and iOS app builds only.';
    this.callbacks.onError?.(message);
    throw new Error(message);
  }

  async stop() {}
}

export const createVoiceFormService = (callbacks?: VoiceFormServiceCallbacks) =>
  new UnsupportedVoiceFormService(callbacks);
