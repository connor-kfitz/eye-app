import { Platform } from 'react-native';
import type { VoiceFormServiceCallbacks, VoiceFormService } from './types';
import { createVoiceFormService as createNative } from './VoiceFormService.native';
import { createVoiceFormService as createWeb } from './VoiceFormService.web';

export const createVoiceFormService = (callbacks?: VoiceFormServiceCallbacks): VoiceFormService =>
  Platform.OS === 'web' ? createWeb(callbacks) : createNative(callbacks);

export default createVoiceFormService;
