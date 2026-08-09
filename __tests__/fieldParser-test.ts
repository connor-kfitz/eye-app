import { fuzzyRatio, VoiceFieldParser } from '../voice/fieldParser';

describe('VoiceFieldParser', () => {
  const fields = ['Name', 'Address', 'Phone Number', 'Email Address'] as const;

  it('fills multi-word values until the next spoken field', () => {
    const parser = new VoiceFieldParser(fields);

    expect(parser.consume('name Jane Smith address 10 Oak Street')).toEqual({
      Name: 'Jane Smith',
      Address: '10 Oak Street',
    });
  });

  it('retains the current value across separate transcript slices', () => {
    const parser = new VoiceFieldParser(fields);

    expect(parser.consume('name Jane')).toEqual({ Name: 'Jane' });
    expect(parser.consume('Smith phone number 555 0100')).toEqual({
      Name: 'Jane Smith',
      'Phone Number': '555 0100',
    });
  });

  it('recognizes a close field-name transcription using the desktop threshold', () => {
    const parser = new VoiceFieldParser(fields);

    expect(fuzzyRatio('nme', 'name')).toBeGreaterThanOrEqual(85);
    expect(parser.consume('nme Jordan')).toEqual({ Name: 'Jordan' });
  });

  it('preserves useful value punctuation and ignores text before a field name', () => {
    const parser = new VoiceFieldParser(fields);

    expect(parser.consume('please update email address jane@example.com.')).toEqual({
      'Email Address': 'jane@example.com',
    });
  });

  it('does not emit empty fields when a transcript ends at a field name', () => {
    const parser = new VoiceFieldParser(fields);

    expect(parser.consume('address')).toEqual({});
    expect(parser.flush()).toEqual({});
  });
});
