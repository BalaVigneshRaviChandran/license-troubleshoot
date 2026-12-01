---
name: syncfusion-license-doctor
description: Diagnose and fix Syncfusion licensing problems on every platform — React, Angular, Vue, JavaScript/CDN, Blazor, ASP.NET Core, ASP.NET/MVC, .NET MAUI, Xamarin, Flutter, WPF, WinForms, WinUI, UWP, Java, Document SDK and PDF Viewer SDK. Use whenever a user mentions a Syncfusion license popup, trial banner, "license key is invalid", version or platform mismatch, "valid only for the UI Components/SDK", "Created with a trial version" text or a watermark in a downloaded, printed, saved or exported PDF or Excel file, a licensing warning only in CI or after an upgrade, npx syncfusion-license errors, "RegisterLicense does not exist", "Could not load Syncfusion.Licensing", or says the key is registered but the message will not go away. Use it before suggesting that anyone regenerate or re-register a key.
---

# Syncfusion license doctor

Most failed licensing fixes repair the wrong layer: a new key is generated when the message actually comes from a second copy of the license code, a separate web service, a missing edition, or registration that runs too late. Regenerating a key fixes none of those. So check the project first and change keys last.

## Step 0 — Get the exact banner text first

Do not suggest any fix, and do not say what is wrong, until you know the exact message the user sees. Until then you may share only neutral facts (detected platform, Syncfusion version, where a license is registered).

1. **Message already given?** If the user pasted an error, log line, screenshot text or banner wording, use it as `--message` and go to Step 1.
2. **Capture it yourself.** Tell the user what you are doing ("Starting your app to read the banner…"), then run the project. You may start a dev server in the background without asking, and stop it afterwards.
   - **Web (React, Angular, Vue, JavaScript/CDN):** start the dev server, open the page in a headless browser (Playwright, Puppeteer or installed Chrome), and read the banner text from the page and the browser console. Note which component showed it; only the first failing component shows a banner.
   - **Blazor, ASP.NET Core, ASP.NET/MVC:** run the server, load the page in a headless browser, and read the rendered banner, the console and the server log.
   - **Desktop and mobile (WPF, WinForms, WinUI, UWP, MAUI, Xamarin, Flutter) and Java:** build and run the app, and capture stdout/stderr. A popup window may not be visible from the shell.
   - **File watermark (PDF, Excel):** if the export or download can be triggered by a script, trigger it and extract the text from the file.
   - **CI-only or after-upgrade problems:** these usually cannot be reproduced locally; go to item 3.
   - Never print or log the license key while doing this.
3. **If you could not capture it, ask once, clearly.** Say what you tried and why it did not show the banner. Then ask for the exact wording (pasted text or a screenshot) and where it appears: a startup popup, a browser banner, or inside a downloaded or exported file. Add a short tip on where to look (top or bottom of the page, the browser console, the first page of the PDF, the CI log line). Do not paraphrase, guess or move on without it.
4. **Quote it back.** Write "I saw: '<exact text>'", then pass it to the scanner as `--message` with `--symptom popup|banner|file-watermark|ci-only|after-upgrade`.
5. **If the user cannot provide the text,** say the diagnosis is unconfirmed. You may then show the scanner findings, each labelled "found in your code, not confirmed as the cause of your message". Still do not suggest regenerating a key.

## Step 1 — Run the scanner

Run the scanner on the repository root (Node.js 18+, read-only, offline, never prints keys):

```bash
node <skill-dir>/scripts/sf-license-doctor.mjs <project-root> --message "<error text the user already shared, if any>"
```

Add `--json` when you want to read fields such as `detection`, `editions` and `keyCheck`.

- Pass any message, screenshot text or log line the user already gave as `--message`. `references/messages.md` explains every known message.
- The scanner detects the platforms and the possible symptoms. If only one symptom is possible (a WinForms app can only show a popup) it uses that.
- If the PDF Viewer's web service or the .NET server lives in another repository, the scanner says so (`SERVER-NOT-IN-WORKSPACE`); ask for that project and scan it too.

If the output says `ASK USER` (`detection.needToAsk`), the symptom is still unclear. Follow Step 0 item 3 to ask for the exact banner text and where it appears, then re-run with `--symptom popup|banner|file-watermark|ci-only|after-upgrade`.

Facts to keep in mind while reading the results:

- In EJ2 v35 a failed check while the **PDF Viewer saves/downloads/prints** or the **Spreadsheet saves** shows **no banner**; only the file is stamped. A clean screen does not prove the download path is licensed. Grid/Chart/Pivot/Maps exports have no client-side license check.
- The browser shows **one banner per page** — only the first failing component. More may be failing behind it.
- Blazor and server-wrapped EJ2 (ASP.NET Core/MVC tag helpers) are licensed by .NET `RegisterLicense`; a JavaScript `registerLicense` does nothing there.

## Step 2 — Fix in the order printed

Fix critical findings first, then errors, then warnings. For each:

1. Explain the evidence line in plain words (what is wrong and why it causes the symptom). Use `references/findings.md` for detail and `references/registration-by-platform.md` for the correct registration place.
2. Make the change. Ask before deleting anything (`node_modules`, lockfiles, caches) or editing files outside the project.
3. Re-run the scanner. Because only one banner shows at a time, repeat until no blocking finding remains.

Then report the `EDITIONS-NEEDED` result if present: list which components need which edition (`references/edition-matrix.md`) and ask the user which editions they selected when they generated their key(s). Never ask for the key itself.

## Step 3 — Ask the user to re-test

A clean scan is not proof. Ask the user to repeat the exact action that showed the problem (open the page in a fresh browser session, download the PDF again, start the app, run the CI job) and tell you what they see.

## Step 4 — If it still fails, check the key with Syncfusion's own validator

Only now suspect the key itself (wrong version, wrong edition, expired). Do not read or ask for the key. Give the user the official check, which reads the key from the `SYNCFUSION_LICENSE` environment variable and prints only the result:

- **.NET projects**: `scripts/validate-key-templates/dotnet` — `dotnet run -p:SyncfusionVersion=<installed version> -- <platforms>` using `keyCheck.dotnet.platforms` from the scanner's JSON (`UIComponent`, `PDFViewer`… on v34.1.29+; names differ for older versions, see `references/edition-matrix.md`).
- **Windows / CI agents**: `scripts/validate-key-templates/windows/Validate-Key.ps1`, which wraps Syncfusion's `LicenseKeyValidatorConsole.exe` (the user downloads it from Syncfusion).
- **Web**: with `SYNCFUSION_LICENSE` set in their terminal, `npx syncfusion-license activate` reports a wrong version or invalid key.

Ask the user to share the result lines. A "not valid" result for a platform means they need a key for that version and edition.

## Step 5 — Hand over to support

If one full pass (scan → fix → re-test → key check) does not solve it, stop retrying. Give the user the scanner's key-free support bundle (printed at the end, or `supportBundle` in JSON), add the validator result and the editions they selected, and direct them to https://support.syncfusion.com/. Do not suggest generating another key.

## Rules

- Never ask for, guess, print, log, store or commit a license key, and never hide or suppress a licensing banner or watermark.
- No fix suggestions until the exact banner text is known (Step 0). The only exception is the labelled fallback in Step 0 item 5.
- Never suggest regenerating or re-registering a key before Steps 1–3.
- Never say the problem is fixed until the user has re-tested.
- Flutter 18.3+ and `Syncfusion.Maui.Toolkit` need no key — do not add one.
