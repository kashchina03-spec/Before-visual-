# Shiva CutLab Contrast Checker

[Open the web app on GitHub Pages](https://kashchina03-spec.github.io/Before-visual-/) · [CircleCI results](https://app.circleci.com/pipelines/github/kashchina03-spec/Before-visual-) · [Source](https://github.com/kashchina03-spec/Before-visual-)

Plan graphics for a doctor’s video before you start in Nova Editor. The app reads up to eight colours from a screenshot and ranks 12 text and card pairs by WCAG contrast. You can check your own colours too. The sample doctor and text are fictional.

## Use it in five steps

1. Tap **Upload screenshot** or drop an image onto the page. You can also try the sample.
2. Pick **Lower third**, **Stat card** or **Captions**. Tap a graphic again to hide it. Tap the pencil to edit the words.
3. Choose a pair under **Colours**. Text comes first, then the card. Use **Manual** to enter hex codes, swap colours or copy either code.
4. Try **Fonts**, **Graphics**, **Text** and **Motion**. Use the play button to replay the animation. Turn on **Safe zones**. Check that the graphic leaves the face clear.
5. Tap a swatch to copy one code or **Copy all** to copy the frame palette. Use the bookmark to save a client palette. Paste the codes into your editor.

## Reading the result

| Ratio | Result |
| --- | --- |
| 7:1 or more | Excellent |
| 4.5:1 to below 7:1 | Good |
| Below 4.5:1 | Bad |

The verdict uses the full ratio. The display rounds down to two decimals. Aim for 7:1 for captions. Use an opaque card. A transparent background will change the result. The app mixes frame colours with ink, cream, white and deep teal, with extra neutrals for very simple frames. Font previews depend on the fonts on your device.

Auto placement checks detail on each side. It cannot find faces. For vertical Shorts leave the right edge and bottom fifth clear. Check the final video on your phone.

## Privacy and offline use

The photo stays in the browser. The app uses Canvas, has no analytics, and does not save the image. Client names, colours and your theme stay in local storage. Use a nickname for each client. Clearing site data removes saved palettes. The service worker caches the app after the first successful online load in supported browsers. The Android package includes the app and does not request internet access.

## Run locally

Open index.html directly for a quick check. For offline caching, run `python3 -m http.server 8000` in this folder and visit [localhost](http://localhost:8000/). No build or library is needed to use the website.

To publish, use **Settings → Pages → Deploy from a branch → main → / (root) → Save**. The link at the top works after GitHub finishes publishing.

## Check a build

Open CircleCI and choose the latest main commit for Before-visual-. A green check means the job passed. Open a red job and read the first failed step. If there is no run, check that the project follows this repository and its main push trigger is on.

- **check-web** checks that index.html exists, checks JavaScript syntax and contrast, validates HTML, and tests mobile layouts and offline loading. Open Artifacts for screen previews.
- **build-apk** runs after check-web passes. Open Artifacts and download **ShivaCutLab.apk**.
- To run checks locally, use Node 22 with `node tests/check.cjs` and `npx --yes html-validate@9.7.1 index.html`. For the browser check, run `npm install --no-save playwright@1.51.1`, `npx playwright install chromium` and `node tests/mobile.cjs`. These tools are for testing only.

## Android

Use Android 8 or newer with a recent Android System WebView. For a local build, install a JDK 17, Android SDK platform 35 or newer, Android build tools 35 or newer and OpenSSL. Set ANDROID_HOME and run `bash android/build.sh`. The file is written to out/ShivaCutLab.apk.

Default builds use a new temporary signing key. They are for testing. A different signature can require uninstalling an earlier build, which deletes saved palettes. Copy your colours first. For updates with the same signature, supply a private PKCS12 keystore path in CUTLAB_KEYSTORE and its password in CUTLAB_PASSWORD using a secure build environment. Increase versionCode for each release. Never commit keys or passwords.
