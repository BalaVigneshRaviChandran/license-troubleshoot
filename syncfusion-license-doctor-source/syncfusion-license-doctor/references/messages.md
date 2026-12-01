# Licensing messages

Pass any message the user shares to the scanner with `--message`; it classifies these automatically. Use this table to explain a message in plain words.

| Message (stable fragment) | Where it appears | Meaning | Next step |
|---|---|---|---|
| "Created with a trial version of Syncfusion PDF library / Excel library / Essential PDF… or registered the wrong key" | Inside a saved, downloaded, printed or exported file | The library that wrote the file found no valid key. Often a different copy (duplicate `ej2-base`) or a different process (web service, demo service). In EJ2 v35 there is **no banner** for this. | Scanner findings for the file-writing layer. |
| "This application was built using a trial version… a valid license key must be included" / "…include the valid license key" | Banner (web) or popup (.NET) | No key was found by the code showing it. | Registration location and timing. |
| "…trial version…, which has now expired" / "Your Syncfusion trial license has expired" / "license key has expired" (npx) | Banner, popup, terminal | Trial key expired. | Licensed key or new trial key. |
| "The included Syncfusion license key is invalid" / "license is invalid" | Banner, popup | Key does not fit this version, platform or edition, or is malformed. | Version alignment, then the official key validator. |
| "key and package versions do not match" / "license (X) is invalid for version Y" / "The key entered is for 23.\*.\* version" (npx) | Banner, popup, terminal | Key generated for another major version. | Key for the installed version; one version for every package. |
| "not compatible with this platform" / "(Platform mismatch)" | Banner, popup | Key for another platform, or an old-style platform key (JavaScript, ASP.NET Core…) used on v31+, which needs edition keys. | Generate edition keys for the installed version. |
| "valid only for the UI Components / Document SDK / PDF Viewer SDK / … SDK" | Banner | Real key, wrong edition for the component showing the banner. | Add the edition from `edition-matrix.md`. |
| "(Error) License key is not valid." | Terminal (npx activate) | Malformed or truncated key, or another platform's key. | Copy the key again into `syncfusion-license.txt` or `SYNCFUSION_LICENSE`. |
| "Please add the syncfusion-license.txt file or set environment variable SYNCFUSION_LICENSE" | Terminal / CI | npx found no key in that environment. | Set the CI secret. |
| "The key entered is for the X platform. Please enter a valid key." / "…for the X NN.\*.\* platform…" (npx) | Terminal | Unknown platform prefix, or an old platform-specific key (JavaScript, ASP.NET…) on v31+. | Generate the current edition key for the installed version. |
| "The included Syncfusion license key has expired." (npx) | Terminal | The key's expiry date has passed. | Renew or generate a new key. |
| "(INFO) Syncfusion License imported successfully." (npx) | Terminal | Key valid for this version and not expired. Editions are not checked, and a key in `registerLicense` takes priority over it. | Look at duplicate `ej2-base`, the key in code, editions and registration timing. |
| "RegisterLicense does not exist in the current context" | Build error | `Syncfusion.Licensing` not referenced, or the call is outside a startup method. | Add the package; move the call. |
| "Could not load file or assembly Syncfusion.Licensing…" | Runtime error | Mixed Syncfusion versions or DLL not deployed. | Align versions, Copy Local = True, clean, rebuild. |

The browser shows only one banner per page. After fixing the cause behind one message, re-check: another component may have been failing behind it. Older (16.2–20.3) wording is covered by the same patterns.
