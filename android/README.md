# Dusti for Android
A full-screen landscape app that shows the web game from its own files: no server, no network, no accounts, no data collection. Android 8 or newer with OpenGL ES 3 and an up-to-date Android System WebView.

## Build
Needs JDK 17+, Gradle 8.14, Node and an Android SDK with `platforms;android-35` and `build-tools;35.0.0`.
```sh
npm ci
ANDROID_HOME=<sdk> node scripts/android/build.mjs
```
The script builds the web game into `android/assets`, keeps the files listed in `files.txt`, adds licences and the loading picture, runs the unit tests and builds the APK. It is signed with the local debug key, so an APK from another machine installs only after the old one is removed.

## Parts
| File | Purpose |
|---|---|
| `app/.../MainActivity.java` | full screen, built-in file server for the WebView, pause and resume, restart after a WebView crash |
| `app/.../AssetReply.java` | file names, types and byte ranges; plain unit tests |
| `files.txt` | files the phone tier asks for, recorded over the whole map |
| `extra/loading.jpg`, launcher icon | real captures of the scene |

## Checks
`scripts/android/play_test.cjs` plays the files of the finished APK with touch events: start without a car, sound, walking, run lock, camera while running, reset, authors screen, no missing files.

## Controls
Joystick: move. Hold "Бег" to run, tap it to keep running. Drag on the right side: camera. "FPS" shows real frames per second and triangles.
