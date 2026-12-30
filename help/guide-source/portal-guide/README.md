# Portal picture guide in Afrikaans and English (30 Dec 2026)

Source of `help/portal-guide.html` (one page, Afrikaans / English button) and the two PDFs in `help/portal-guide/`, sent to new students on WhatsApp.

- Words: `steps.py`. `[[...]]` is a button exactly as it stands on the portal. If a button changes there, change it here in both languages.
- Look: `page.html`. Rebuild everything with `python3 help/guide-source/portal-guide/build.py`.
- New pictures: run `shots.js` against the test copy of the portal (see `docs/testing.md`; it is written like the checks there) and pass its folder to `build.py`. The student in the pictures is made up. `todo.jpg` comes from `help/hand-in/2_press_upload.png`.
- Links: `help/portal-guide.html?lang=af` and `?lang=en` open one language.
