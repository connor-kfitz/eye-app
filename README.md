# Eye App

An Expo mobile app that fills form fields from continuous, fully offline speech
recognition. The English Whisper and voice-activity-detection models are bundled
under `assets/models`, so no transcription data or recordings are sent to a
server.

## Requirements

- Node.js 22.13 or newer (Expo SDK 57 requirement)
- Android Studio for Android builds and/or Xcode for iOS builds

The repository's current NVM installation uses Node 20.19.4. Switch to a Node
22 release before producing a native build.

## Run a native development build

The offline speech packages contain native Android/iOS code, so Expo Go cannot
run this feature.

```bash
npm install
npx expo prebuild
npx expo run:android
# or, on macOS:
npx expo run:ios
```

After the first native build, start Metro for that build with:

```bash
npm start -- --dev-client
```

The web target intentionally displays the offline voice feature as unavailable.

## Tests and checks

```bash
npm test
npx tsc --noEmit
npx expo-doctor
```

The bundled model checksums and source repositories are recorded in
[`assets/models/README.md`](assets/models/README.md).
