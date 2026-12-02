---
name: syncfusion-license-doctor
description: Diagnose and fix Syncfusion licensing problems on every platform — React, Angular, Vue, JavaScript/CDN, Blazor, ASP.NET Core, ASP.NET/MVC, .NET MAUI, Xamarin, Flutter, WPF, WinForms, WinUI, UWP, Java, Document SDK and PDF Viewer SDK. Use whenever a user mentions a Syncfusion license popup, trial banner, "license key is invalid", version or platform mismatch, "valid only for the UI Components/SDK", "Created with a trial version" text or a watermark in a downloaded, printed, saved or exported PDF or Excel file, a licensing warning only in CI or after an upgrade, npx syncfusion-license errors, "RegisterLicense does not exist", "Could not load Syncfusion.Licensing", or says the key is registered but the message will not go away. Use it before suggesting that anyone regenerate or re-register a key.
---

# Syncfusion license doctor

Most failed licensing fixes repair the wrong layer: a new key is generated when the message actually comes from a second copy of the license code, a separate web service, a missing edition, or registration that runs too late. Regenerating a key fixes none of those. So check the project first and change keys last.

## Scope — what this skill does and does not do

This skill **confirms and reports**. It does three things: (1) run the project and capture the exact banner or error, (2) validate the customer's key with Syncfusion's validator (Step 4), and (3) report the confirmed result, or the actual cause if it is in the project (duplicate `ej2-base`, wrong registration place, late registration, demo service URL). 

It cannot resolve key-related issues: an invalid, expired, wrong-version or wrong-edition key, or which editions the customer bought. When the cause is the key, say plainly "this is a key issue I cannot resolve; check or regenerate the key in your Syncfusion account, or contact Syncfusion support", and stop. Do not ask the user questions that only they could answer about their key (which editions they selected, which keys they own, whether to add another key). The only thing you may ask for is the key file in Step 4.

**Exception — the key validates cleanly.** When the Step 4 check shows the key is valid for the project's version and not expired (and no other key problem), the key itself is not the cause. Then look for how the key is registered (place, timing, duplicates, wrong platform call, a global override, several keys not joined with `;`, a key left commented out, server-side vs client-side registration) and suggest solutions. You may apply fixes to the registration, and must explain them. Even then, never print key values, and never swap in a different key or add a key you were not given.

If validation reports a problem (wrong version, expired, not valid, platform-specific key), the key is the cause: report it and stop, as above.

Otherwise, do not change key registration to "try" a different key: do not uncomment, swap, join, add or remove keys in code. You may fix registration structure that is not about the key's value (place, timing, duplicates).

## Step 0 — Get the exact banner text first

Do not suggest any fix, and do not say what is wrong, until you know the exact message the user sees. Until then you may share only neutral facts (detected platform, Syncfusion version, where a license is registered).

**Order is mandatory: try to capture the message yourself first. Ask the user only after a real capture attempt has failed.** Never ask the user for the message as your first reply unless they have told you not to run the project. If they have said so, respect that and ask for the text instead.

1. **Message already given?** If the user pasted an error, log line, screenshot text or banner wording, use it as `--message` and go to Step 1.
2. **Capture it yourself.** Tell the user what you are doing ("Starting your app to read the banner…"), then run the project. You may start a dev server in the background without asking, and stop it afterwards.
   - **Web (React, Angular, Vue, JavaScript/CDN):** first map where Syncfusion is used, then run those pages.
     1. Search the source for imports from `@syncfusion/*` (and CDN script tags). List each file and the component it uses.
     2. Read the router (`<Route>`, `createBrowserRouter`, Angular routes, Vue router, page files) and map each component file to the URL that renders it. Include lazy-loaded and nested routes.
     3. Start the dev server. If one is already running (for example Vite reports "Found another Vite dev process"), reuse its port.
     4. Open **every mapped URL** in a fresh headless session (Playwright, Puppeteer or installed Chrome), not just `/`. Wait until the component has rendered, then read the banner text, the DOM and the browser console. Note which component showed it; only the first failing component shows a banner.
     - Detect the banner by its DOM element (a class containing `license`, such as `sf-license-validation-banner`) and read its text, instead of searching the page for keywords.
     - Read the whole rendered banner text, not just the first characters of the page.
     5. A page with no Syncfusion component proves nothing. Report "no banner" only for pages that render a component, and list those pages in your message.
     6. Components that fail only on an action (PDF Viewer save/print, Spreadsheet save) need that action triggered, or say it was not tested.
   - **Blazor, ASP.NET Core, ASP.NET/MVC:** run the server, load the page in a headless browser, and read the rendered banner, the console and the server log.
   - **Desktop and mobile (WPF, WinForms, WinUI, UWP, MAUI, Xamarin, Flutter) and Java:** build and run the app, and capture stdout/stderr. A popup window may not be visible from the shell.
   - **File watermark (PDF, Excel):** if the export or download can be triggered by a script, trigger it and extract the text from the file.
   - **CI-only or after-upgrade problems:** these usually cannot be reproduced locally; go to item 3.
   - Never print or log the license key while doing this.
3. **Only if your capture attempt failed, ask once, clearly.** You must have actually tried item 2 first (started the app and read the page or console, or explain why it cannot run here). Say what you tried and why it did not show the banner. Then ask for the exact wording (pasted text or a screenshot) and where it appears: a startup popup, a browser banner, or inside a downloaded or exported file. Add a short tip on where to look (top or bottom of the page, the browser console, the first page of the PDF, the CI log line). Do not paraphrase, guess or move on without it.
4. **Quote it back.** Write "I saw: '<exact text>'", look the text up in `references/messages.md` before doing anything else, then pass it to the scanner as `--message` with `--symptom popup|banner|file-watermark|ci-only|after-upgrade`.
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

Then report the `EDITIONS-NEEDED` result if present: list which components need which edition (`references/edition-matrix.md`) as information only. Do not ask which editions the user selected, and never ask for the key itself. Whether the key has those editions is a key issue the user checks in their Syncfusion account.

## Step 3 — Re-test the original symptom

A clean scan is not proof. Only the original symptom disappearing is proof.

1. **Re-test it yourself first.** Repeat the Step 0 capture on the same mapped set of pages (run the app, reload the page in a fresh headless session, trigger the export if you can) and compare the new banner text with the one you quoted. Report "the banner is gone" or "it now says '<text>'".
2. **Ask the user to re-test only what you cannot observe:** a download or watermark you cannot trigger, a CI job, a desktop popup you cannot see, or a change only the user can make (such as a new key). Give the instruction as a plain message ("Replace the key, reload `/grid` in a fresh browser session, then tell me what you see") and end your turn. Do not open a blocking question form, and do not ask about a result that has not happened yet.
3. **Do not give the user a diagnosis of the error until the Step 4 key check has run.** Run it first, so any key or edition advice rests on a confirmed result. Banner wording about an edition stays "from the banner, not yet confirmed" even after the check, because the CLI check does not test editions; say so, list the editions the used components need, and tell the user to confirm their key's editions in their Syncfusion account. Do not ask them which editions they chose.
4. Report a stored key found in source (`SEC-KEY-IN-SOURCE`) as one separate short note after the main result. The scanner skips this finding when `.gitignore` already lists `syncfusion-license.txt`. Never tell the user to add that entry again, and never add a duplicate line.

## Step 4 — Validate the key with Syncfusion's own validator (MANDATORY)

This step is required for every licensing report that involves a key, whether or not the banner already seems to explain the cause. Run it right after Step 1 and before you tell the user what the error means or what is wrong. Until it has run, label every conclusion "unconfirmed" and do not state a cause, an edition problem or a fix as fact. Do not wait for the problem to "still fail" before running it. Never read, print or ask for the key in the chat, and never print key values in tool output.

If the user declines or cannot provide the key, say plainly that the diagnosis is unconfirmed because the key was not validated, show scanner findings labelled "not confirmed", and stop short of a verdict. A decline is not permission to confirm the cause.

**Web (npm projects) — you run the check, the user only pastes the key into a file:**

1. Find the installed Syncfusion version yourself (from `node_modules` or the scanner). Do not ask the user about versions, and do not explain key versions to them.
2. Always validate from a temporary folder, never from the project root, so the project is not changed. Create an empty folder named `.sf-license-check` **inside the project root**, so the user can open the file in their editor. It must not contain `node_modules`. Before asking for the key, confirm `syncfusion-license.txt` is covered by `.gitignore` (add the line only if it is missing), and give the user the project-relative path `.sf-license-check/syncfusion-license.txt`.
   - If the project has a `syncfusion-license.txt`, copy it into the temporary folder. Never move, edit or delete the original, and do not ask before copying.
   - If the key is in the `SYNCFUSION_LICENSE` environment variable, leave the temporary folder empty; the CLI reads the variable.
   - Otherwise create an empty `syncfusion-license.txt` in the temporary folder and ask: "Please paste the license key your project uses into `<full temp path>/syncfusion-license.txt` and save it. Reply **yes** when done, or **no** if you would rather not." Do not open, print or quote the file.
3. When a file is used, check only that it is not empty.
4. Run the project's own CLI from inside the temporary folder and read only its output: `node <project>/node_modules/@syncfusion/ej2-base/bin/syncfusion-license.js activate`. The CLI uses `./syncfusion-license.txt` first, then `SYNCFUSION_LICENSE`, then a path argument, so always run it from the temporary folder instead of passing a path. It writes to `./node_modules/...` relative to the working folder, so the project's `node_modules` is not modified.
5. Delete the `.sf-license-check` folder and confirm it is gone. The project's own `syncfusion-license.txt` is never deleted.
6. Report the confirmed result in plain words. Quote the CLI line, then explain it, using the exact versions you found:

| CLI output | Report to the user |
|---|---|
| `The key entered is for NN.*.* version, please enter the key for V.*.* version.` | Confirmed: your key is for version NN, but this project uses V. Generate a key for V in your Syncfusion account. |
| `The key entered is for the X platform…` / `…X NN.*.* platform…` | Confirmed: this is an old platform-specific key. Generate the current edition key for your installed version. |
| `The included Syncfusion license key has expired.` | Confirmed: the key has expired. Renew it or generate a new one. |
| `(Error) License key is not valid.` | The key text is incomplete or copied wrongly. Copy it again from your account. |
| `Please add the syncfusion-license.txt file…` | The file was empty or in the wrong folder. Fix it and run again. |
| `(INFO) Syncfusion License imported successfully.` | The key is valid for this version and not expired. This does not check editions, and a key passed to `registerLicense` in your code takes priority over this one, so keep looking at duplicate `ej2-base`, the key in code, the editions and registration timing. |

If the user answers no, report the diagnosis as unconfirmed (see the start of this step) and go to Step 5 only if the problem remains.

**.NET and Windows — the official validators, which read `SYNCFUSION_LICENSE` and print only the result:**

- **.NET projects**: `scripts/validate-key-templates/dotnet` — `dotnet run -p:SyncfusionVersion=<installed version> -- <platforms>` using `keyCheck.dotnet.platforms` from the scanner's JSON (`UIComponent`, `PDFViewer`… on v34.1.29+; names differ for older versions, see `references/edition-matrix.md`).
- **Windows / CI agents**: `scripts/validate-key-templates/windows/Validate-Key.ps1`, which wraps Syncfusion's `LicenseKeyValidatorConsole.exe` (the user downloads it from Syncfusion).

Ask the user to share the result lines. A "not valid" result for a platform means they need a key for that version and edition.

## Step 5 — Hand over to support

If one full pass (capture → scan → fix → re-test → key check) does not solve it, stop retrying. Give the user the scanner's key-free support bundle (printed at the end, or `supportBundle` in JSON), add the validator result and the editions they selected, and direct them to https://support.syncfusion.com/. Do not suggest generating another key.

## Rules

- Never ask for, guess, print, log, store or commit a license key, and never hide or suppress a licensing banner or watermark. The only way a key reaches you is a file in the Step 4 temporary folder (copied from the project or pasted by the user); never open or quote it, and delete the temporary folder after the check. Never delete the project's own `syncfusion-license.txt`.
- Never conclude "cannot reproduce" from a page that has no Syncfusion component. Map components to routes and run those pages first.
- No fix suggestions until the exact banner text is known (Step 0). The only exception is the labelled fallback in Step 0 item 5.
- Never tell the user what the licensing error means, or state its cause as confirmed, before the Step 4 key validation has run. If it has not run, say the diagnosis is unconfirmed and ask for the key file (Step 4).
- Never suggest regenerating or re-registering a key before Steps 1–3 and the Step 4 key check have confirmed the key is the problem.
- Never print key values in tool output. Do not search with commands that echo matching lines from files that may contain keys (for example `findstr` or `grep` for `registerLicense`); list file names or line numbers only.
- Unless the Step 4 check found the key valid, never edit key values or which keys are registered (including commented-out keys) to make a banner go away. If the key validated cleanly, registration problems are yours to find and suggest fixes for (see Scope).
- Do not ask the user key-related questions you cannot act on (editions chosen, number of keys, which key to use). Report the finding and that key issues are for the user and Syncfusion support to resolve.
- Never say the problem is fixed until the original symptom has been re-tested, by you where you can observe it and by the user where you cannot.
- Flutter 18.3+ and `Syncfusion.Maui.Toolkit` need no key — do not add one.
