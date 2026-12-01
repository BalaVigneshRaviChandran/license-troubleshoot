// Regression suite for sf-license-doctor.mjs: builds one small project per scenario, runs the scanner, checks the result.
// Usage: node run-tests.mjs   (DOCTOR=/path/to/sf-license-doctor.mjs to test another copy)
// Key-like strings below are placeholders, never real keys.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const doctor = process.env.DOCTOR || path.join(here, '..', 'syncfusion-license-doctor', 'scripts', 'sf-license-doctor.mjs');
const work = path.join(here, 'fixtures');
fs.rmSync(work, { recursive: true, force: true });

const pkg = (deps, scripts) => JSON.stringify({ name: 'app', version: '1.0.0', ...(scripts ? { scripts } : {}), dependencies: deps }, null, 2);
const nm = (n, v) => ({ [`node_modules/${n}/package.json`]: JSON.stringify({ name: n, version: v }) });
const proj = (sdk, props, refs, extra = '') => `<Project Sdk="${sdk}"><PropertyGroup>${props}</PropertyGroup><ItemGroup>${refs.map(([n, v]) => `<PackageReference Include="${n}" Version="${v}" />`).join('')}${extra}</ItemGroup></Project>`;
const REG_NET = 'Syncfusion.Licensing.SyncfusionLicenseProvider.RegisterLicense(Environment.GetEnvironmentVariable("SYNCFUSION_LICENSE"));';
const react = "import { registerLicense } from '@syncfusion/ej2-base';\nregisterLicense(import.meta.env.VITE_SYNCFUSION_LICENSE);\ncreateRoot(document.getElementById('root')).render(<App />);\n";
const viewerSrv = u => `import { PdfViewerComponent } from '@syncfusion/ej2-react-pdfviewer';\nexport default () => <PdfViewerComponent serviceUrl="${u}" />;\n`;
const viewerStd = v => `import { PdfViewerComponent } from '@syncfusion/ej2-react-pdfviewer';\nexport default () => <PdfViewerComponent resourceUrl="https://cdn.syncfusion.com/ej2/${v}/dist/ej2-pdfviewer-lib" />;\n`;
const goodServer = `var builder = WebApplication.CreateBuilder(args);\n${REG_NET}\nvar app = builder.Build();\napp.Run();\n`;
const FAKE = 'PLACEHOLDERnotARealKey'.repeat(4);

const cases = [
  // ---------------- Web ----------------
  ['Web', 'Customer case: explicit ej2-base pin → duplicate validators', { symptom: 'file-watermark' }, ['WEB-DUPLICATE-EJ2-BASE'], {
    'package.json': pkg({ '@syncfusion/ej2-base': '35.1.37', '@syncfusion/ej2-react-pdfviewer': '~35.2.14' }), 'vite.config.ts': '', 'src/main.tsx': react, 'src/Viewer.tsx': viewerStd('35.2.14'),
    ...nm('@syncfusion/ej2-base', '35.1.37'), ...nm('@syncfusion/ej2-pdfviewer', '35.2.14'), ...nm('@syncfusion/ej2-pdf', '35.2.14'), 'node_modules/@syncfusion/ej2-pdf/node_modules/@syncfusion/ej2-base/package.json': JSON.stringify({ name: '@syncfusion/ej2-base', version: '35.2.12' }) }],
  ['Web', 'Demo serviceUrl', {}, ['WEB-DEMO-SERVICE-URL'], { 'package.json': pkg({ '@syncfusion/ej2-react-pdfviewer': '~35.2.14' }), 'vite.config.ts': '', 'src/main.tsx': react, 'src/Viewer.tsx': viewerSrv('https://services.syncfusion.com/react/production/api/pdfviewer') }],
  ['Web', 'Own web service without RegisterLicense', { symptom: 'file-watermark' }, ['NET-NOT-REGISTERED'], { 'client/package.json': pkg({ '@syncfusion/ej2-react-pdfviewer': '~35.2.14' }), 'client/vite.config.ts': '', 'client/src/main.tsx': react, 'client/src/Viewer.tsx': viewerSrv('https://api.contoso.com/pdfviewer'), 'server/Server.csproj': proj('Microsoft.NET.Sdk.Web', '', [['Syncfusion.EJ2.PdfViewer.AspNet.Core', '35.2.14']]), 'server/Program.cs': 'var app = WebApplication.CreateBuilder(args).Build();\napp.Run();\n' }],
  ['Web', 'Client v35 / server v34', {}, ['CLIENT-SERVER-VERSION-MISMATCH'], { 'client/package.json': pkg({ '@syncfusion/ej2-react-pdfviewer': '~35.2.14' }), 'client/vite.config.ts': '', 'client/src/main.tsx': react, 'client/src/Viewer.tsx': viewerSrv('https://api.contoso.com/pdfviewer'), 'server/Server.csproj': proj('Microsoft.NET.Sdk.Web', '', [['Syncfusion.EJ2.PdfViewer.AspNet.Core', '34.2.8']]), 'server/Program.cs': goodServer }],
  ['Web', 'Server-backed viewer, service elsewhere', {}, ['SERVER-NOT-IN-WORKSPACE'], { 'package.json': pkg({ '@syncfusion/ej2-react-pdfviewer': '~35.2.14' }), 'vite.config.ts': '', 'src/main.tsx': react, 'src/Viewer.tsx': viewerSrv('https://api.contoso.com/pdfviewer'), ...nm('@syncfusion/ej2-base', '35.2.12') }, true],
  ['Web', 'resourceUrl from another version', {}, ['WEB-RESOURCEURL-MISMATCH'], { 'package.json': pkg({ '@syncfusion/ej2-react-pdfviewer': '~35.2.14' }), 'vite.config.ts': '', 'src/main.tsx': react, 'src/Viewer.tsx': viewerStd('34.2.4'), ...nm('@syncfusion/ej2-pdfviewer', '35.2.14') }],
  ['Web', 'Keys joined with comma', {}, ['WEB-MULTIKEY-COMMA'], { 'package.json': pkg({ '@syncfusion/ej2-react-grids': '~35.2.12' }), 'vite.config.ts': '', 'src/main.tsx': "import { registerLicense } from '@syncfusion/ej2-base';\nregisterLicense([import.meta.env.VITE_A, import.meta.env.VITE_B].join(','));\n" }],
  ['Web', 'Vite + process.env', {}, ['WEB-VITE-ENV'], { 'package.json': pkg({ '@syncfusion/ej2-react-grids': '~35.2.12' }), 'vite.config.ts': '', 'src/main.tsx': "import { registerLicense } from '@syncfusion/ej2-base';\nregisterLicense(process.env.SYNCFUSION_LICENSE);\n" }],
  ['Web', 'Registered after render', {}, ['WEB-REGISTER-AFTER-RENDER'], { 'package.json': pkg({ '@syncfusion/ej2-react-grids': '~35.2.12' }), 'src/index.js': "import { registerLicense } from '@syncfusion/ej2-base';\nconst root = createRoot(document.getElementById('root'));\nroot.render(<App />);\nregisterLicense(window.__KEY__);\n" }],
  ['Web', 'Angular registered after bootstrap', {}, ['WEB-REGISTER-AFTER-RENDER'], { 'package.json': pkg({ '@syncfusion/ej2-angular-grids': '~35.2.12' }), 'src/main.ts': "platformBrowserDynamic().bootstrapModule(AppModule);\nregisterLicense(environment.key);\n" }],
  ['Web', 'window.syncfusionLicenseKey override', {}, ['WEB-GLOBAL-KEY-OVERRIDE'], { 'package.json': pkg({ '@syncfusion/ej2-angular-grids': '~35.2.12' }), 'src/main.ts': "import { registerLicense } from '@syncfusion/ej2-base';\nregisterLicense(environment.key);\nbootstrapApplication(AppComponent);\n", 'src/index.html': '<script>window.syncfusionLicenseKey = "old";</script>' }],
  ['Web', 'Not registered at all', {}, ['WEB-NOT-REGISTERED'], { 'package.json': pkg({ '@syncfusion/ej2-vue-grids': '~35.2.12' }), 'src/main.js': "createApp(App).mount('#app');\n" }],
  ['Web', 'npx activation not automated', {}, ['WEB-NPX-NOT-AUTOMATED'], { 'package.json': pkg({ '@syncfusion/ej2-react-grids': '~35.2.12' }), 'syncfusion-license.txt': 'x', 'src/main.tsx': "createRoot(el).render(<App />);\n" }],
  ['Web', 'Major version mix + caret', {}, ['WEB-VERSION-MAJOR-MIX'], { 'package.json': pkg({ '@syncfusion/ej2-react-grids': '^35.2.12', '@syncfusion/ej2-react-charts': '~34.2.8' }), 'src/main.tsx': react }],
  ['Web', 'CDN: register before script', {}, ['WEB-CDN-REGISTER-BEFORE-SCRIPT'], { 'index.html': '<html><head><script>ej.base.registerLicense("x");</script><script src="https://cdn.syncfusion.com/ej2/35.2.12/dist/ej2.min.js"></script></head></html>' }],
  ['Web', 'CDN: mixed versions', {}, ['WEB-CDN-VERSION-MIX'], { 'index.html': '<html><head><script src="https://cdn.syncfusion.com/ej2/35.2.12/ej2-base/dist/global/ej2-base.min.js"></script><script src="https://cdn.syncfusion.com/ej2/34.2.8/ej2-grids/dist/global/ej2-grids.min.js"></script><script>ej.base.registerLicense("x");</script></head></html>' }],
  ['Web', 'Blazor WASM client not registered', {}, ['BLAZOR-CLIENT-NOT-REGISTERED'], { 'Client/Client.csproj': proj('Microsoft.NET.Sdk.BlazorWebAssembly', '', [['Syncfusion.Blazor.Grid', '35.2.12']]), 'Client/Program.cs': 'var b = WebAssemblyHostBuilder.CreateDefault(args);\nawait b.Build().RunAsync();\n', 'Server/Server.csproj': proj('Microsoft.NET.Sdk.Web', '', [['Syncfusion.Blazor.Grid', '35.2.12']]), 'Server/Program.cs': goodServer }],
  ['Web', 'Blazor Server: unused JS registerLicense', {}, ['SERVER-DECIDED-JS-REGISTER-UNUSED'], { 'App/App.csproj': proj('Microsoft.NET.Sdk.Web', '', [['Syncfusion.Blazor.Grid', '35.2.12']]), 'App/Program.cs': goodServer, 'App/wwwroot/js/site.js': "ej.base.registerLicense('x');\n" }, true],
  ['Web', 'ASP.NET MVC without registration', {}, ['NET-NOT-REGISTERED'], { 'Web/Web.csproj': '<Project ToolsVersion="15.0"><ItemGroup><Reference Include="System.Web" /></ItemGroup></Project>', 'Web/packages.config': '<packages><package id="Syncfusion.EJ2.MVC5" version="35.2.12" /></packages>', 'Web/Global.asax': '', 'Web/Global.asax.cs': 'protected void Application_Start() { RouteConfig.RegisterRoutes(RouteTable.Routes); }\n' }],
  ['Web', 'Server NuGet versions mixed', {}, ['NET-VERSION-MIX'], { 'server/Server.csproj': proj('Microsoft.NET.Sdk.Web', '', [['Syncfusion.EJ2.PdfViewer.AspNet.Core', '35.2.14'], ['Syncfusion.Pdf.Net.Core', '35.1.37']]), 'server/Program.cs': goodServer }],
  ['Web', 'Essential JS 1', {}, ['JS1-NO-KEY'], { 'package.json': pkg({ 'syncfusion-javascript': '^20.1.0' }) }, true],
  ['Web', 'HEALTHY React + PDF Viewer standalone', { symptom: 'file-watermark' }, [], { 'package.json': pkg({ '@syncfusion/ej2-react-pdfviewer': '~35.2.14' }), 'vite.config.ts': '', 'src/main.tsx': react, 'src/Viewer.tsx': viewerStd('35.2.14'), ...nm('@syncfusion/ej2-base', '35.2.12'), ...nm('@syncfusion/ej2-pdfviewer', '35.2.14') }],
  ['Web', 'HEALTHY npx activation in postinstall', {}, [], { 'package.json': pkg({ '@syncfusion/ej2-react-grids': '~35.2.12' }, { postinstall: 'npx syncfusion-license activate' }), 'src/main.tsx': "createRoot(el).render(<App />);\n" }],
  ['Web', 'HEALTHY Blazor Server', {}, [], { 'App/App.csproj': proj('Microsoft.NET.Sdk.Web', '', [['Syncfusion.Blazor.Grid', '35.2.12']]), 'App/Program.cs': goodServer }],
  // ---------------- Mobile ----------------
  ['Mobile', 'MAUI after ConfigureSyncfusionCore', {}, ['MAUI-REGISTER-AFTER-CONFIGURE'], { 'App/App.csproj': proj('Microsoft.NET.Sdk', '<UseMaui>true</UseMaui>', [['Syncfusion.Maui.PdfViewer', '35.2.12']]), 'App/MauiProgram.cs': `var b = MauiApp.CreateBuilder();\nb.UseMauiApp<App>().ConfigureSyncfusionCore();\n${REG_NET}\nreturn b.Build();\n` }],
  ['Mobile', 'MAUI not registered', {}, ['NET-NOT-REGISTERED'], { 'App/App.csproj': proj('Microsoft.NET.Sdk', '<UseMaui>true</UseMaui>', [['Syncfusion.Maui.DataGrid', '35.2.12']]), 'App/MauiProgram.cs': 'var b = MauiApp.CreateBuilder();\nreturn b.Build();\n' }],
  ['Mobile', 'MAUI Toolkit only', {}, ['MAUI-TOOLKIT-NO-KEY'], { 'App/App.csproj': proj('Microsoft.NET.Sdk', '<UseMaui>true</UseMaui>', [['Syncfusion.Maui.Toolkit', '1.0.6']]), 'App/MauiProgram.cs': `${REG_NET}\n` }, true],
  ['Mobile', 'Xamarin.Android registered late', {}, ['XAMARIN-REGISTER-LATE'], { 'Droid/Droid.csproj': '<Project><PropertyGroup><TargetFrameworkVersion>MonoAndroid12.0</TargetFrameworkVersion></PropertyGroup><ItemGroup><PackageReference Include="Syncfusion.Xamarin.SfDataGrid" Version="25.1.35" /></ItemGroup></Project>', 'Droid/MainActivity.cs': `protected override void OnCreate(Bundle s) {\n base.OnCreate(s);\n ${REG_NET}\n LoadApplication(new App());\n}\n` }],
  ['Mobile', 'Flutter current version with key', {}, ['FLUTTER-NO-KEY-NEEDED'], { 'pubspec.yaml': 'dependencies:\n  syncfusion_flutter_pdfviewer: ^31.1.17\n', 'lib/main.dart': 'void main() { SyncfusionLicense.registerLicense(k); runApp(App()); }\n' }, true],
  ['Mobile', 'Flutter pre-18.3 without key', {}, ['FLUTTER-OLD-NOT-REGISTERED'], { 'pubspec.yaml': 'dependencies:\n  syncfusion_flutter_pdf: 18.1.42-beta\n', 'lib/main.dart': 'void main() => runApp(App());\n' }],
  ['Mobile', 'HEALTHY MAUI', {}, [], { 'App/App.csproj': proj('Microsoft.NET.Sdk', '<UseMaui>true</UseMaui>', [['Syncfusion.Maui.DataGrid', '35.2.12']]), 'App/MauiProgram.cs': `${REG_NET}\nvar b = MauiApp.CreateBuilder();\nb.UseMauiApp<App>().ConfigureSyncfusionCore();\nreturn b.Build();\n` }],
  ['Mobile', 'HEALTHY Flutter, no key', {}, [], { 'pubspec.yaml': 'dependencies:\n  syncfusion_flutter_pdfviewer: ^31.1.17\n', 'lib/main.dart': 'void main() => runApp(App());\n' }],
  // ---------------- Desktop ----------------
  ['Desktop', 'WinForms after Application.Run', {}, ['WINFORMS-REGISTER-AFTER-RUN'], { 'App/App.csproj': proj('Microsoft.NET.Sdk', '<UseWindowsForms>true</UseWindowsForms>', [['Syncfusion.Grid.Windows', '35.2.12']]), 'App/Program.cs': `static void Main() {\n Application.Run(new Form1());\n ${REG_NET}\n}\n` }],
  ['Desktop', 'WPF after InitializeComponent', {}, ['XAML-REGISTER-AFTER-INIT'], { 'App/App.csproj': proj('Microsoft.NET.Sdk', '<UseWPF>true</UseWPF>', [['Syncfusion.SfGrid.WPF', '35.2.12']]), 'App/App.xaml.cs': `public App() {\n InitializeComponent();\n ${REG_NET}\n}\n` }],
  ['Desktop', 'Installer + NuGet mixed', {}, ['NET-MIXED-SOURCES', 'NET-VERSION-MIX'], { 'App/App.csproj': proj('Microsoft.NET.Sdk', '<UseWPF>true</UseWPF>', [['Syncfusion.SfGrid.WPF', '35.2.12']], '<Reference Include="Syncfusion.Licensing"><HintPath>C:\\Program Files (x86)\\Syncfusion\\Essential Studio\\WPF\\34.2.4.0\\Assemblies\\Syncfusion.Licensing.dll</HintPath></Reference>'), 'App/App.xaml.cs': `public App() {\n ${REG_NET}\n InitializeComponent();\n}\n` }],
  ['Desktop', 'Copy Local false', {}, ['NET-LICENSING-NOT-COPIED'], { 'App/App.csproj': '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><UseWindowsForms>true</UseWindowsForms></PropertyGroup><ItemGroup><Reference Include="Syncfusion.Licensing, Version=35.2.0.12"><HintPath>lib\\35.2.0.12\\Syncfusion.Licensing.dll</HintPath><Private>False</Private></Reference></ItemGroup></Project>', 'App/Program.cs': `static void Main() {\n ${REG_NET}\n Application.Run(new Form1());\n}\n` }],
  ['Desktop', 'RegisterLicense with no Syncfusion reference', {}, ['NET-NO-LICENSING-REF'], { 'App/App.csproj': proj('Microsoft.NET.Sdk', '<UseWindowsForms>true</UseWindowsForms>', []), 'App/Program.cs': `static void Main() {\n ${REG_NET}\n Application.Run(new Form1());\n}\n` }],
  ['Desktop', 'Key literal committed', {}, ['SEC-KEY-IN-SOURCE'], { 'App/App.csproj': proj('Microsoft.NET.Sdk', '<UseWindowsForms>true</UseWindowsForms>', [['Syncfusion.Grid.Windows', '35.2.12']]), 'App/Program.cs': `static void Main() {\n Syncfusion.Licensing.SyncfusionLicenseProvider.RegisterLicense("${FAKE}");\n Application.Run(new Form1());\n}\n` }],
  ['Desktop', 'Key in appsettings.json', {}, ['SEC-KEY-IN-SOURCE'], { 'App/App.csproj': proj('Microsoft.NET.Sdk.Web', '', [['Syncfusion.EJ2.AspNet.Core', '35.2.12']]), 'App/Program.cs': goodServer, 'App/appsettings.json': `{ "SyncfusionLicenseKey": "${FAKE}" }` }],
  ['Desktop', 'Java without registration', {}, ['JAVA-NOT-REGISTERED'], { 'pom.xml': '<project><dependencies><dependency><groupId>com.syncfusion</groupId><artifactId>syncfusion-docio</artifactId><version>35.2.12</version></dependency></dependencies></project>', 'src/Main.java': 'public class Main { public static void main(String[] a) {} }\n' }],
  ['Desktop', 'HEALTHY WinForms', {}, [], { 'App/App.csproj': proj('Microsoft.NET.Sdk', '<UseWindowsForms>true</UseWindowsForms>', [['Syncfusion.Grid.Windows', '35.2.12']]), 'App/Program.cs': `static void Main() {\n ${REG_NET}\n Application.Run(new Form1());\n}\n` }],
  ['Desktop', 'HEALTHY class library + test project (no registration needed)', {}, [], { 'Lib/Lib.csproj': proj('Microsoft.NET.Sdk', '', [['Syncfusion.Pdf.Net.Core', '35.2.12']]), 'Lib/Report.cs': 'public class Report {}\n', 'Tests/Tests.csproj': proj('Microsoft.NET.Sdk', '<OutputType>Exe</OutputType>', [['Syncfusion.Pdf.Net.Core', '35.2.12'], ['Microsoft.NET.Test.Sdk', '17.0.0']]) }],
];

// Message classification: [text, expected kind]
const messages = [
  ['Created with a trial version of Syncfusion PDF library or registered the wrong key in your application. To obtain the valid key, Click here', 'file-watermark'],
  ['Created with a trial version of Syncfusion Excel library or registered the wrong key in your application', 'file-watermark'],
  ['Created with a trial version of Syncfusion', 'file-watermark'],
  ['Created with a trial version of Syncfusion Essential PDF', 'file-watermark'],
  ['The included Syncfusion® key and package versions do not match. Ensure that the license key corresponds to the same package version.', 'after-upgrade'],
  ['The included Syncfusion license (v33.1.44) is invalid for version 35.2.12.', 'after-upgrade'],
  ['The key entered is for 23.*.* version, please enter the key for 27.*.* version.', 'after-upgrade'],
  ['The included Syncfusion® license key is not compatible with this platform. Please register the appropriate platform license keys.', 'banner'],
  ['The included Syncfusion® license key is valid only for the UI Components. To use other Document solutions SDK components, please register the appropriate license keys.', 'banner'],
  ['This application was built using a trial version of Syncfusion® Essential Studio®, which has now expired.', 'banner'],
  ['(Error) License key is not valid.', 'ci-only'],
  ['Please add the syncfusion-license.txt file or set environment variable SYNCFUSION_LICENSE', 'ci-only'],
  ["The name 'Syncfusion.Licensing.SyncfusionLicenseProvider.RegisterLicense' does not exist in the current context", 'popup'],
  ["Could not load file or assembly 'Syncfusion.Licensing, Version=35.2.0.12'", 'popup'],
  ['This application was built using a trial version of Syncfusion® Essential Studio®. To remove the license validation message permanently, a valid license key must be included.', 'banner']
];

let pass = 0, total = 0; const rows = [];
cases.forEach(([platform, name, opt, expect, files, allowInfoOnly], i) => {
  total++;
  const dir = path.join(work, String(i + 1).padStart(2, '0'));
  for (const [p, c] of Object.entries(files)) { const f = path.join(dir, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, c); }
  const a = [doctor, dir, '--json']; if (opt.symptom) a.push('--symptom', opt.symptom);
  let out; try { out = execFileSync('node', a, { encoding: 'utf8' }); } catch (e) { out = e.stdout; }
  const r = JSON.parse(out);
  const ids = r.findings.map(f => f.id);
  const blocking = r.findings.filter(f => ['critical', 'error'].includes(f.severity)).map(f => f.id);
  const leaked = out.includes('PLACEHOLDERnotARealKey');
  let ok;
  if (!expect.length) ok = blocking.length === 0 && r.findings.filter(f => f.severity === 'warning').length === 0;
  else if (allowInfoOnly) ok = expect.every(id => ids.includes(id)) && blocking.length === 0;
  else ok = expect.every(id => ids.includes(id)) && expect.includes(r.findings[0]?.id);
  ok = ok && !leaked;
  if (ok) pass++;
  rows.push({ platform, case: name, result: ok ? 'PASS' : 'FAIL', top: r.findings[0]?.id || '(none)', all: ids.join(',') });
});
let mpass = 0;
const D = path.join(work, '01');
for (const [text, kind] of messages) {
  total++;
  let out; try { out = execFileSync('node', [doctor, D, '--json', '--message', text], { encoding: 'utf8' }); } catch (e) { out = e.stdout; }
  const got = JSON.parse(out).detection.message?.kind;
  const ok = got === kind; if (ok) { pass++; mpass++; }
  rows.push({ platform: 'Message', case: text.slice(0, 60), result: ok ? 'PASS' : 'FAIL', top: got || '(none)', all: `expected ${kind}` });
}
for (const r of rows) console.log(`${r.result} | ${r.platform.padEnd(7)} | ${r.case}${r.result === 'FAIL' ? `  → top=${r.top} all=${r.all}` : ''}`);
console.log(`\n${pass}/${total} passed (${cases.length} project scenarios, ${messages.length} messages)`);
fs.writeFileSync(path.join(here, 'results.json'), JSON.stringify(rows, null, 2));
process.exitCode = pass === total ? 0 : 1;
