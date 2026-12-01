<#
  Checks a Syncfusion license key with Syncfusion's LicenseKeyValidatorConsole.exe (Windows only).
  1. Download and extract the official utility yourself:
     https://s3.amazonaws.com/files2.syncfusion.com/Installs/LicenseKeyValidation/LicenseKeyValidator.zip
  2. Set the key in this PowerShell session only:  $env:SYNCFUSION_LICENSE = "<your key>"
  3. Run:  .\Validate-Key.ps1 -ValidatorFolder <extracted folder> -Platform UIComponent,PDFViewer -Version 35.2.12
  Platform names: v34.1.29+ UIComponent, PDF, Word, Excel, PowerPoint, PDFViewer, WordEditor, SpreadsheetEditor,
  WordToPDF, ExcelToPDF, PowerPointToPDF, GridSDK, ChartSDK, SchedulerSDK, GanttSDK, DiagramSDK, RichTextEditorSDK,
  FileManagerSDK, Markdown. v31-v33: WindowsForms, WPF, WinUI, UWP, MAUI, Blazor, PDF, Word, Excel, PowerPoint, PDFViewer,
  WordEditor, SpreadsheetEditor. v30 and earlier: WindowsForms, WPF, WinUI, UWP, MAUI, Xamarin, Blazor, FileFormats.
  The key is passed to Syncfusion's tool only and is never printed.
#>
param(
  [Parameter(Mandatory = $true)][string]$ValidatorFolder,
  [Parameter(Mandatory = $true)][string[]]$Platform,
  [Parameter(Mandatory = $true)][string]$Version
)
$exe = Join-Path $ValidatorFolder 'LicenseKeyValidatorConsole.exe'
if (-not (Test-Path $exe)) { Write-Host "LicenseKeyValidatorConsole.exe not found in $ValidatorFolder"; exit 2 }
if ([string]::IsNullOrWhiteSpace($env:SYNCFUSION_LICENSE)) { Write-Host 'Set $env:SYNCFUSION_LICENSE in this session first.'; exit 2 }
$failed = $false
foreach ($p in $Platform) {
  $result = & $exe /platform:"$p" /version:"$Version" /licensekey:"$($env:SYNCFUSION_LICENSE)"
  Write-Host "$p $Version : $result"
  if ($LASTEXITCODE -ne 0 -or "$result" -match 'invalid|not valid|mismatch|expired') { $failed = $true }
}
if ($failed) { exit 1 } else { exit 0 }
