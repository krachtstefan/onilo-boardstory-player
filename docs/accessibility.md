# Accessibility acceptance checks

Target WCAG 2.2 AA for the interface. Check the actual experience of children aged 6 to 10 and teachers throughout development. Record limitations, including any missing media alternatives. Automated checks alone cannot establish conformance.

## Before the first interface PR

- Enable [Oxlint's jsx-a11y plugin](https://oxc.rs/docs/guide/usage/linter/plugins.html) explicitly in CI. Use the [accessibility skill](https://github.com/addyosmani/web-quality-skills/tree/main/skills/accessibility) to guide reviews.
- Test foreground and background pairs from the [Onilo guide](reference/Designgrundlagen_Onilo.pdf). Aim for at least 4.5:1 for normal text and 3:1 for large text and essential control boundaries and states.
- Design primary targets at least 48 by 48 CSS pixels. Use short German labels alongside familiar icons. Keep the video prominent and reserve consistent space for controls.

## Each feature

- Navigate with Tab and Shift+Tab. Check visible, unobscured focus, logical order, activation, dismissal and focus return. Provide keyboard and click alternatives to dragging.
- Give each control a name, role and state. Announce recording start, stop, permission errors and save results without announcing every playback tick. Pair color with text or another explicit cue.
- Keep “Zurück” and “Vor” in the accessible names. Explain disabled controls when the author supplied no sections. Check that dense markers remain usable at zoom and that previews identify untitled sections without relying on thumbnails. During capture, keep Stop reachable and make unavailable navigation clear.
- Check that students can select “Normal” or “Langsamer” with the keyboard and hear the selected Wiedergabetempo with a screen reader. While the speed is locked during recording and review, show it under “Mehr” and include it in that button's accessible name.
- Check layout at 200% zoom and with reduced motion. Verify that error messages explain a recovery action. Keep labels and accessible names consistent in the German catalogue.

## Integrated review

`pnpm test:a11y` builds the app and runs axe on all routes and design screens, using the same static files and rewrite as Vercel. CI repeats it on every PR. It covers recording, review, the submit dialog and microphone errors in `/player`, and the list, the assessment dialog, its questions and its errors in `/recordings`. axe can't judge whether a name makes sense or how a page works with a keyboard or screen reader. Manually complete the keyboard journey and test names, sliders, focus and status announcements with a desktop screen reader. Check readability against light and dark scenes. Document browser, assistive technology, findings and remaining gaps in the verification issue.

Reading text embedded in a video is unavailable to screen readers and may omit dialogue or sound cues. Check the example separately for captions and other alternatives. Document the limits of user-supplied media.
