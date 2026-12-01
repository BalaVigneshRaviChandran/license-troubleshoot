# syncfusion-license-doctor — maintainer kit (owner: Licensing team)

Not part of the installable skill. Use it to keep the skill correct on every Syncfusion release.

| Task | Command | When |
|---|---|---|
| Re-check Syncfusion behaviour the skill relies on (real npm packages, no key needed) | `node real-package/verify-release.mjs [version]` | Every release, before publishing the skill |
| Scanner regression suite (42 project scenarios across web, mobile and desktop + 15 messages) | `node run-tests.mjs` | Every scanner change |
| Agent-level evals (9 cases, standard format) | `claude plugin eval ../syncfusion-license-doctor --allow-tools Write,Edit,Bash --scaffold` (Claude Code) | Every SKILL.md change |

`verify-release.mjs` checks: edition block-lists equal the scanner table; UI Edition restrictions; `;` key splitting; no banner for pdf/xlsx/docx/pptx checks; one banner per page; the `window.syncfusionLicenseKey` override; Blazor skip; npx activation paths; which libraries check `pdf`/`xlsx`; Grid/Chart exports unchecked; runtime watermark with no banner; and the duplicate `ej2-base` effect on a real install. A failure names the rule to update in `scripts/sf-license-doctor.mjs`, `references/` and `SKILL.md`.

Last run: Syncfusion 35.2.12 — 17/17 behaviour checks, 57/57 regression cases.

Not verifiable in the build environment (no .NET runtime or NuGet access): the .NET validator template and real MAUI/WPF/WinForms/ASP.NET projects. Run the scanner and `scripts/validate-key-templates/dotnet` on one real project per platform before the first release.
