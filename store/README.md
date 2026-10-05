# ScrollMate — Chrome Web Store submission kit

## What's in this folder

- `listing-en.md` / `-fr.md` / `-es.md` / `-de.md` / `-it.md` — Name, summary, category and detailed description for each supported locale. Paste each into the matching language section of the developer dashboard.
- `banner-440x280.png` — **Small promo tile** (required for store listing).
- `banner-1400x560.png` — **Marquee promo tile** (optional, used if your extension gets featured).
- `banner-*.svg` — Source files if you want to tweak colors or copy.
- `screenshot-1.png` — **Store screenshot** (1280×800). Add more as `screenshot-2.png`, `screenshot-3.png`… up to 5.

## Still to produce before submitting

- **More screenshots** (optional): `screenshot-1.png` is included. You can add up to 4 more (`screenshot-2.png`, `screenshot-3.png`…) at 1280×800 or 640×400 to showcase additional features.
- **Privacy policy URL**: a `PRIVACY.md` (with FR/ES/DE/IT translations) is included at the repo root. After pushing to GitHub, link `https://github.com/<user>/<repo>/blob/main/PRIVACY.md`, or enable GitHub Pages for a cleaner rendered version.
- **Developer account**: one-time $5 fee on the Chrome Web Store dashboard if you don't already have one.

## Submission steps

1. Open the [Chrome Web Store developer dashboard](https://chrome.google.com/webstore/devconsole).
2. Click "New item" and upload the release zip (`../scrollmate-<version>.zip`, see the root README).
3. Default language: set to **English (en)**.
4. For each of the 5 supported languages, click "Add language", then paste name / summary / detailed description from the corresponding `listing-*.md`.
5. Upload `banner-440x280.png` as Small promo tile. Optionally upload `banner-1400x560.png` as Marquee.
6. Upload your screenshots.
7. Fill in privacy section: declare `scripting`, `activeTab` and `storage` permissions (justifications ready in `privacy-form.md`), paste your privacy policy URL.
8. Submit for review. First review typically takes a few days.
