# Findings reference

Every ID the scanner can report, what it means, and how it was established. Read the row for a finding when its one-line fix is not enough to explain it to the user.

## Web (npm, CDN)

| ID | Meaning | Basis |
|---|---|---|
| WEB-DUPLICATE-EJ2-BASE | Several copies of `@syncfusion/ej2-base` are installed. `registerLicense` and `npx syncfusion-license activate` reach only one copy (activate patches only `./node_modules/@syncfusion/ej2-base`). Libraries using another copy, e.g. the PDF Viewer save path, stay unlicensed and stamp files silently. Regenerating keys cannot fix it. | Reproduced with v35: an explicit `ej2-base@35.1.37` next to `ej2-pdfviewer@~35.2.14` gave 24 copies and two validators in one bundle; removing the pin gave one. |
| WEB-EXPLICIT-BASE | `ej2-base` is listed in package.json at its own version; the usual cause of the duplicate above. | Same reproduction. |
| WEB-VERSION-MAJOR-MIX / WEB-VERSION-MINOR-MIX / WEB-CARET-RANGE | Syncfusion packages on different versions, or `^` ranges that can pull a new major under an old key. | Licensing errors docs; `npx syncfusion-license validate` checks the same. |
| WEB-NOT-REGISTERED | No `registerLicense` and no npx activation. | EJ2 registration docs. |
| WEB-REGISTER-AFTER-RENDER | `registerLicense` runs after `createRoot`/`render`/`bootstrapModule`/`mount`, so the first components validate with no key. | Registration docs (register in the entry file first). |
| WEB-GLOBAL-KEY-OVERRIDE | `window.syncfusionLicenseKey` is set somewhere; it overrides the key passed to every `registerLicense` call on the page. | `ej2-base` `registerLicense` / `validateLicense` source. |
| WEB-MULTIKEY-COMMA | Keys joined with `,` in JavaScript. JavaScript splits on `;` only. | `ej2-base` `getInfoFromKey` source. |
| WEB-VITE-ENV | `registerLicense(process.env.X)` in a Vite app; the value is undefined in the browser. | Vite env behaviour. |
| WEB-NPX-NOT-AUTOMATED | The project relies on `npx syncfusion-license activate`, but no script runs it. Activation patches files in node_modules, so each fresh install (CI, Docker, new machine) undoes it. | `syncfusion-license` CLI source. |
| WEB-DEMO-SERVICE-URL | PDF Viewer `serviceUrl` uses Syncfusion's demo service; files it produces are watermarked whatever key the app uses. | Syncfusion support guidance. |
| WEB-RESOURCEURL-MISMATCH | Standalone viewer loads `ej2-pdfviewer-lib` from another version. | PDF Viewer SDK index. |
| WEB-CDN-VERSION-MIX / WEB-CDN-REGISTER-BEFORE-SCRIPT | CDN scripts from several versions, or `ej.base.registerLicense` called before the Syncfusion script loads. | Registration docs (JavaScript ES5). |
| JS1-NO-KEY | Essential JS 1 needs no key registration. | Registration docs. |

## Server-decided licensing

| ID | Meaning | Basis |
|---|---|---|
| SERVER-DECIDED-JS-REGISTER-UNUSED | A JavaScript `registerLicense` call in a Blazor or ASP.NET EJ2-wrapper project. Client validation is skipped there; the .NET `RegisterLicense` decides. | `ej2-base` skips validation when a `Blazor` global or a server-validated flag exists. |
| SERVER-NOT-IN-WORKSPACE | The PDF Viewer runs in server mode, but the service project is not in the scanned folder. Downloads/prints are licensed by that service. | Triage rule. |
| CLIENT-SERVER-VERSION-MISMATCH | npm/CDN and NuGet Syncfusion majors differ. | Syncfusion support guidance. |

## .NET (web servers, Blazor, MAUI, Xamarin, desktop)

| ID | Meaning | Basis |
|---|---|---|
| NET-NOT-REGISTERED / BLAZOR-CLIENT-NOT-REGISTERED | An application project uses Syncfusion but never calls `RegisterLicense`. Libraries and test projects are skipped. Blazor Auto/WebAssembly needs it in the client project too. | Registration docs. |
| WINFORMS-REGISTER-AFTER-RUN, XAML-REGISTER-AFTER-INIT, MAUI-REGISTER-AFTER-CONFIGURE, ASPNET-REGISTER-AFTER-RUN, XAMARIN-REGISTER-LATE | `RegisterLicense` runs after controls or the app start. | Registration docs, per platform (see `registration-by-platform.md`). |
| NET-VERSION-MIX / NET-MIXED-SOURCES | Different Syncfusion versions, or installer assemblies mixed with NuGet; causes "invalid key" or `Could not load Syncfusion.Licensing.dll`. | Licensing errors docs. |
| NET-LICENSING-NOT-COPIED | `Syncfusion.Licensing` reference has Copy Local = False, so the DLL is missing at runtime. | Licensing errors docs (Copy Local). |
| NET-NO-LICENSING-REF | `RegisterLicense` is called in a project with no Syncfusion reference: "does not exist in the current context". | Licensing errors docs. |
| MAUI-TOOLKIT-NO-KEY | Only the MIT `Syncfusion.Maui.Toolkit` is used; no key needed. | ai.syncfusion.com licensing rules. |

## Mobile (Flutter), Java

| ID | Meaning | Basis |
|---|---|---|
| FLUTTER-NO-KEY-NEEDED | Syncfusion Flutter 18.3+ needs no key; remove the registration. | Flutter licensing docs. |
| FLUTTER-OLD-NOT-REGISTERED | Flutter before 18.3 without registration. | Flutter licensing docs. |
| JAVA-NOT-REGISTERED | Syncfusion Java v19.1+ without `SyncfusionLicenseProvider.registerLicense`. | Registration docs (Java). |

## Key, security

| ID | Meaning | Basis |
|---|---|---|
| EDITIONS-NEEDED | Components in use that the UI Edition key does not cover, and which editions do. Ask the user which editions they generated; never ask for the key. | `edition-matrix.md`. |
| SEC-KEY-IN-SOURCE | A key-like value is committed (source, appsettings, web.config, .env) or `syncfusion-license.txt` sits in the project. The value is never printed. | ai.syncfusion.com licensing rules. |
