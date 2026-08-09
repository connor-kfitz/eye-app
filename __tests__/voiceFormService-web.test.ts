import { WebVoiceFormService } from '../voice/VoiceFormService.web';

// Provide a minimal fake SpeechRecognition for the Jest environment
(globalThis as any).SpeechRecognition = (globalThis as any).SpeechRecognition || class {
  continuous = false;
  interimResults = false;
  lang = 'en-US';
  onresult: any = null;
  onspeechstart: any = null;
  onspeechend: any = null;
  onerror: any = null;
  onstart: any = null;
  start() { this.onstart && this.onstart(); }
  stop() { this.onspeechend && this.onspeechend(); }
};

describe('WebVoiceFormService', () => {
  it('emits field updates when a transcript is received', async () => {
    const updates: Record<string, string>[] = [];
    const transcripts: string[] = [];

    const service = new WebVoiceFormService({
      onFieldsChange: (u) => updates.push(u),
      onTranscript: (t) => transcripts.push(t),
      onStatusChange: () => {},
      onVadChange: () => {},
      onError: () => {},
    });

    await service.start(['Name', 'Address']);

    // Simulate recognition producing a transcript
    (service as any)._emitTranscriptForTest('name Jane Smith');

    expect(transcripts[0]).toBe('name Jane Smith');
    expect(updates[0]).toEqual({ Name: 'Jane Smith' });

    await service.stop();
  });
});
