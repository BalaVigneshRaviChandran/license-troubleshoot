# Edition matrix (EJ2 web, v31+)

Which edition key lets each license component run without a banner (✓) or blocks it (✗).
Generated from `@syncfusion/ej2-base` 35.2.12 `src/validate-lic.js`; the maintainer kit re-checks it on every release.

| Component | UI Edition | Document SDK | PDF Viewer SDK | DOCX Editor SDK | Spreadsheet Editor SDK | PPTX Editor SDK | Grid SDK | Chart SDK | RTE SDK | Diagram SDK | Gantt SDK | Scheduler SDK | File Manager SDK |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| `grid` | ✓ | ✗ | ✗ | ✗ | ✓ | ✗ | ✓ | ✗ | ✓ | ✗ | ✓ | ✗ | ✓ |
| `treegrid` | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ | ✗ | ✗ | ✗ | ✓ | ✗ | ✗ |
| `chart` | ✓ | ✗ | ✗ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ |
| `pivotview` | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| `maps` | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ | ✗ | ✗ | ✓ | ✗ | ✗ |
| `schedule` | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ | ✗ |
| `gantt` | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ | ✗ | ✗ |
| `kanban` | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ | ✗ | ✗ |
| `richtexteditor` | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ | ✗ | ✓ | ✗ | ✗ |
| `filemanager` | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ | ✗ | ✓ | ✗ | ✓ |
| `diagram` | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ | ✗ | ✗ | ✗ |
| `blockeditor` | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ | ✗ | ✗ | ✗ | ✗ |
| `PdfViewer` | ✗ | ✗ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| `DocumentEditor` | ✗ | ✗ | ✗ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| `spreadsheet` | ✗ | ✗ | ✗ | ✗ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| `pdf` | ✓ | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| `pdf-extract` | ✓ | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| `xlsx` | ✓ | ✓ | ✗ | ✗ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| `docx` | ✓ | ✓ | ✗ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| `pptx` | ✓ | ✓ | ✗ | ✗ | ✗ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |

## How to read it

- Components check the license with their module name (`grid`, `PdfViewer`…). Components not listed (buttons, inputs, navigation…) are allowed by every edition except Document SDK.
- `pdf` is checked when the **PDF Viewer saves, downloads or prints** (`ej2-pdf`); `xlsx` when the **Spreadsheet saves** (`ej2-xlsx`). A failed check here shows **no banner** and stamps the file instead (verified on v35).
- Grid, Chart, Pivot Table and Maps exports use `ej2-pdf-export` / `ej2-excel-export`, which do **not** check the license on the client.
- Several keys can be registered together; in JavaScript join them with ";" (comma does not work), in .NET use "," or ";".
- The browser shows only **one banner per page** (the first failing component). Fix it and re-check: another component may be failing behind it.

## Typical answers

| Project uses | One key that covers everything |
|---|---|
| Grid, Chart, Scheduler… (UI only) | UI Edition |
| PDF Viewer only | PDF Viewer SDK |
| UI components + PDF Viewer | UI Edition **and** PDF Viewer SDK (two keys, joined with ";") |
| Spreadsheet only | Spreadsheet Editor SDK |
| Document Editor only | DOCX Editor SDK |

## .NET validator platform names (for the key-check templates)

| Version | Names |
|---|---|
| v34.1.29+ | UIComponent, PDF, Word, Excel, PowerPoint, WordToPDF, ExcelToPDF, PowerPointToPDF, PDFViewer, WordEditor, SpreadsheetEditor, SchedulerSDK, GanttSDK, DiagramSDK, RichTextEditorSDK, GridSDK, ChartSDK, FileManagerSDK, Markdown |
| v31.1.17–v33 | WindowsForms, WPF, ASPNETCore, ASPNETMVC, UWP, ASPNET, Blazor, WinUI, MAUI, PDF, Word, Excel, PowerPoint, WordToPDF, ExcelToPDF, PowerPointToPDF, PDFViewer, WordEditor, SpreadsheetEditor |
| v30 and earlier | WindowsForms, WPF, ASPNETCore, ASPNETMVC, FileFormats, Xamarin, UWP, ASPNET, Blazor, WinUI, MAUI |
