# Bundled offline speech models

- `ggml-base.en-q5_1.bin`: quantized English Whisper model, downloaded from
  `ggerganov/whisper.cpp` (SHA-256
  `4baf70dd0d7c4247ba2b81fafd9c01005ac77c2f9ef064e00dcf195d0e2fdd2f`).
- `ggml-silero-v6.2.0.bin`: Silero VAD model, downloaded from
  `ggml-org/whisper-vad` (SHA-256
  `2aa269b785eeb53a82983a20501ddf7c1d9c48e33ab63a41391ac6c9f7fb6987`).

Both files are bundled in Android/iOS application builds. Do not replace them
with remote URLs: the app deliberately performs all transcription offline.
