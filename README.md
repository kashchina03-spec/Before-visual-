# Shiva CutLab Contrast Checker · Creator

[Web app address once Pages is enabled](https://kashchina03-spec.github.io/Before-visual-/) · [Check the Android and web builds](https://github.com/kashchina03-spec/Before-visual-/actions) · [CircleCI](https://app.circleci.com/pipelines/github/kashchina03-spec/Before-visual-)

Plan the edit on a frame from your video. Use the examples in any editor. Your screenshot stays on your device. The sample doctor, names and data are for practice.

## Make a graphic in five steps

1. Tap **Upload screenshot** or drop a frame onto the page. **Creator** chooses a starting look using brightness, detail, frame colour and aspect ratio. Check the position yourself. The app cannot detect faces or understand the spoken words.
2. Choose **Auto** or a channel reference. Try any of the ten looks. The suggested one comes first. Open **How to make this** for sizes, placement, keyframes and hold times. Copy the steps into your notes.
3. Try ten choices each in **Fonts**, **Graphics**, **Captions**, **Motion** and **Texture**. Each look has its own example caption. Use the pencil to change the words. Your own caption stays when you try other looks. Tap a caption word to highlight it. Tap play to replay the entrance. Use the layer buttons to hide or show graphics.
4. In **Wheel**, choose Text, Card or Accent. Drag in the disc to change hue and colour strength. Adjust brightness and texture. **Colours** ranks 12 solid pairs. Manual mode checks a flat fill. Scroll to the frame palette to copy codes or save them by client.
5. Check **Safe zones**, wording and sources. Tap **Save PNG** for a still overlay on a transparent frame. Put it over the original video at full frame size. Apply motion in your editor. Recreate separate layers from the guide for individual timing.

## Practice references

The examples use original artwork. The app offers interpretations of one public video per channel. Exact font choices, timings and colours are design suggestions. Each reference changes the starting graphic, order, accent and caption treatment. The examples do not imply endorsement.

| Video | What to study |
| --- | --- |
| [Dr Tessa Damm](https://www.youtube.com/watch?v=l8C5jMQEC04) | Orange phrase highlights and numbered habit markers near 0:01 and 1:38 |
| [Dr Shubham Vatsya](https://www.youtube.com/watch?v=yVyUCyZEREw) | Bold terms and side-by-side explanations near 0:34 and 1:29 |
| [The Blood Pressure Doc](https://www.youtube.com/watch?v=8WqxRbdl5aU) | Teal name banner and step cards on a pale grid near 0:26 and 0:40 |

## Read the results

| WCAG ratio | Result |
| --- | --- |
| 7:1 or more | Excellent |
| 4.5:1 to below 7:1 | Good |
| Below 4.5:1 | Bad |

Ratios use unrounded luminance. The display rounds down to two decimals. The texture check tests the full tile against the text. The lowest result counts, including text on a badge or a highlighted word. Without-card contrast uses sample points under visible graphics. It is an estimate for this frame. Test other frames when the subject moves.

The 10-point rating is an editing aid. Text earns up to 8 points from 1:1 to 7:1. Card separation earns up to 2 from 1:1 to 3:1 using the lower quarter of the sampled contrast values. A Bad result scores at most 5 and Good at most 8. Use the ratio to check accessibility.

The app mixes frame colours with ink, cream, white and deep teal, with extra neutrals for simple frames. Latin font subsets are bundled with their licence. Other scripts use your system fonts. PNG exports include only visible overlays at the frame ratio, 1920 pixels wide for landscape or 1080 wide for portrait. Use 16:9 for a 1920 × 1080 output.

## Privacy and offline use

The photo stays in the browser. The app uses Canvas, has no analytics, and does not save the image. Client names, colours and your theme stay in local storage. Use a nickname for each client. Clearing site data removes saved palettes. The service worker caches the app after the first successful online load in supported browsers. The Android package includes the app and does not request internet access.

## Run locally

Open index.html directly for a quick check. For offline caching, run `python3 -m http.server 8000` in this folder and visit [localhost](http://localhost:8000/). No build or library is needed to use the website.

To publish, use **Settings → Pages → Deploy from a branch → main → / (root) → Save**. The link at the top works after GitHub finishes publishing.

## Check a build

Open CircleCI and choose the latest main commit for Before-visual-. A green check means the job passed. Open a red job and read the first failed step. If there is no run, check that the project follows this repository and its main push trigger is on.

- **check-web** checks that index.html exists, checks JavaScript syntax and contrast, validates HTML, and tests mobile layouts and offline loading. Open Artifacts for screen previews.
- **build-apk** runs after check-web passes. Open Artifacts and download **CutLabCreator.apk**.
- To run checks locally, use Node 22 with `node tests/check.cjs` and `npx --yes html-validate@9.7.1 index.html`. For the browser check, run `npm install --no-save playwright@1.51.1`, `npx playwright install chromium` and `node tests/mobile.cjs`. These tools are for testing only.

## Android

Use Android 8 or newer with a recent Android System WebView. For a local build, install a JDK 17, Android SDK platform 35 or newer, Android build tools 35 or newer and OpenSSL. Set ANDROID_HOME and run `bash android/build.sh`. The file is written to out/CutLabCreator.apk.

Default builds use a new temporary signing key. They are for testing. A different signature can require uninstalling an earlier build, which deletes saved palettes. Copy your colours first. For updates with the same signature, supply a private PKCS12 keystore path in CUTLAB_KEYSTORE and its password in CUTLAB_PASSWORD using a secure build environment. Increase versionCode for each release. Never commit keys or passwords.

Creator 2.0 uses a separate Android package so you can keep the first version and its palettes. Saved colours do not transfer between the two apps. Only the still graphic is written to the file you choose. No screenshot is included.
