# Docs and product issues found while building the skill

For the docs and product teams. These are outside the skill; fixing them reduces how often customers need it.

## Product

| # | Issue | Suggestion |
|---|---|---|
| 1 | A failed license check while the PDF Viewer saves/downloads/prints (ej2-pdf) or the Spreadsheet saves (ej2-xlsx) shows no banner or console message; only the file is stamped. Customers see a clean UI and assume the key works. | Log a console warning with the reason (no key, version, edition) whenever a file is stamped. |
| 2 | Only one banner is shown per page; later failing components are silent. | List all failing components in the banner or the console. |
| 3 | Duplicate copies of ej2-base (e.g. an explicit older `@syncfusion/ej2-base` pin) keep the key away from libraries using another copy; `npx syncfusion-license activate` patches only the root copy. | Share the license state across copies (e.g. a global), warn when several ej2-base versions load, and have activate patch every copy or fail loudly. |
| 4 | Watermark text does not say why ("trial version… or registered the wrong key"). | Add a reason code and a link to the matching docs section. |
| 5 | `window.syncfusionLicenseKey` silently overrides the key passed to `registerLicense`. | Document it, or warn when both are set and differ. |
| 6 | The validator reads `bypassKey3` but never uses it. | Remove or complete it. |

## Documentation

| # | Page | Issue |
|---|---|---|
| 1 | All three licensing-errors pages | v31+ messages shown by the code are missing: "key and package versions do not match", "not compatible with this platform", "valid only for the UI Components / Document SDK / PDF Viewer SDK / … SDK". |
| 2 | All errors pages | No section for a watermark inside a generated or downloaded file, or for the PDF Viewer demo `serviceUrl`. |
| 3 | EJ2 errors / registration pages | JavaScript accepts only `;` between multiple keys (the .NET page says `,` or `;`). Not stated for JavaScript. |
| 4 | Document Solutions registration page | ASP.NET Core sample still uses `Startup.Configure`; add the `Program.cs` sample. |
| 5 | Document Solutions registration page | JavaScript ES6 sample imports `registerLicense` but calls `ej.base.registerLicense`. |
| 6 | Common errors page vs registration page | WinForms: "App() constructor" vs "Main before Application.Run". MAUI: "AppDelegate/MainActivity" vs "App.xaml.cs or MauiProgram.cs". |
| 7 | PDF Viewer SDK index (ai.syncfusion.com) | Minimal example pins `resourceUrl` to an older version than the index targets. |
| 8 | EJ2 registration / FAQ | Not documented: npx activation is undone by a fresh install, so CI must run it after every install. |
