#!/usr/bin/env node
// Syncfusion license doctor — read-only, offline scan of a project for licensing problems.
// It never reads, prints, stores or sends license key values.
//
// Usage:
//   node sf-license-doctor.mjs <project-root> [--message "<error text the user saw>"]
//        [--symptom popup|banner|file-watermark|ci-only|after-upgrade] [--json]
//
// Exit code: 1 when a critical/error finding exists, otherwise 0.
import fs from 'node:fs';
import path from 'node:path';

// ---------------------------------------------------------------- arguments
const args = process.argv.slice(2);
const argVal = n => { const i = args.indexOf(n); return i >= 0 ? (args[i + 1] || '') : ''; };
const root = path.resolve(args.find((a, i) => !a.startsWith('--') && !['--message', '--symptom'].includes(args[i - 1])) || '.');
const message = argVal('--message');
let symptom = argVal('--symptom').toLowerCase();
let symptomSource = symptom ? 'given' : '';
const asJson = args.includes('--json');

// ---------------------------------------------------------------- data
// Components each edition key may NOT use (EJ2 v31+). Source: @syncfusion/ej2-base src/validate-lic.js.
// The maintainer kit re-checks this table against every release.
const BLOCKED = {
  pdfviewersdk: ["grid","chart","maps","schedule","gantt","richtexteditor","kanban","treegrid","filemanager","pivotview","diagram","blockeditor","spreadsheet","DocumentEditor","headless-editor","richtexteditor-ui","docx","xlsx","pptx","pptxeditor"],
  pptxeditorsdk: ["grid","maps","schedule","gantt","richtexteditor","kanban","treegrid","filemanager","pivotview","diagram","blockeditor","PdfViewer","spreadsheet","DocumentEditor","pdf","pdf-extract","headless-editor","richtexteditor-ui","docx","xlsx"],
  spreadsheeteditorsdk: ["maps","schedule","gantt","richtexteditor","kanban","treegrid","filemanager","pivotview","diagram","blockeditor","PdfViewer","DocumentEditor","pdf","pdf-extract","headless-editor","richtexteditor-ui","docx","pptx","pptxeditor"],
  docxeditorsdk: ["grid","maps","schedule","gantt","richtexteditor","kanban","treegrid","filemanager","pivotview","diagram","blockeditor","PdfViewer","spreadsheet","pdf","pdf-extract","headless-editor","richtexteditor-ui","xlsx","pptx","pptxeditor"],
  gridsdk: ["maps","schedule","gantt","richtexteditor","kanban","filemanager","diagram","blockeditor","spreadsheet","DocumentEditor","PdfViewer","pdf","pdf-extract","headless-editor","richtexteditor-ui","docx","xlsx","pptx","pptxeditor"],
  filemanagersdk: ["chart","treegrid","pivotview","maps","schedule","gantt","richtexteditor","kanban","diagram","blockeditor","spreadsheet","DocumentEditor","PdfViewer","pdf","pdf-extract","headless-editor","richtexteditor-ui","docx","xlsx","pptx","pptxeditor"],
  chartsdk: ["grid","treegrid","pivotview","schedule","gantt","richtexteditor","kanban","filemanager","diagram","blockeditor","spreadsheet","DocumentEditor","PdfViewer","pdf","pdf-extract","headless-editor","richtexteditor-ui","docx","xlsx","pptx","pptxeditor"],
  richtexteditorsdk: ["chart","treegrid","pivotview","maps","schedule","gantt","kanban","diagram","spreadsheet","DocumentEditor","PdfViewer","pdf","pdf-extract","docx","xlsx","pptx","pptxeditor"],
  diagramsdk: ["grid","treegrid","pivotview","chart","maps","schedule","gantt","richtexteditor","kanban","filemanager","blockeditor","spreadsheet","DocumentEditor","PdfViewer","pdf","pdf-extract","headless-editor","richtexteditor-ui","docx","xlsx","pptx","pptxeditor"],
  ganttsdk: ["chart","pivotview","schedule","diagram","blockeditor","spreadsheet","DocumentEditor","PdfViewer","pdf","pdf-extract","docx","xlsx","pptx","pptxeditor"],
  schedulersdk: ["grid","treegrid","pivotview","chart","maps","gantt","richtexteditor","kanban","filemanager","diagram","blockeditor","spreadsheet","DocumentEditor","PdfViewer","pdf","pdf-extract","headless-editor","richtexteditor-ui","docx","xlsx","pptx","pptxeditor"]
};
BLOCKED.essentialui = ['DocumentEditor', 'spreadsheet', 'PdfViewer'];
const DOC_COMPONENTS = ['pdf', 'pdf-extract', 'docx', 'xlsx', 'pptx'];
const EDITION_NAMES = {
  essentialui: 'UI Edition', documentsdk: 'Document SDK', pdfviewersdk: 'PDF Viewer SDK', docxeditorsdk: 'DOCX Editor SDK',
  spreadsheeteditorsdk: 'Spreadsheet Editor SDK', pptxeditorsdk: 'PPTX Editor SDK', gridsdk: 'Grid SDK', chartsdk: 'Chart SDK',
  richtexteditorsdk: 'Rich Text Editor SDK', diagramsdk: 'Diagram SDK', ganttsdk: 'Gantt SDK', schedulersdk: 'Scheduler SDK', filemanagersdk: 'File Manager SDK'
};
const covers = (edition, comp) => edition === 'documentsdk' ? DOC_COMPONENTS.includes(comp) : !(BLOCKED[edition] || []).includes(comp);
// npm package segment -> license component names it checks (verified: components pass getModuleName(); ej2-pdf checks 'pdf', ej2-xlsx checks 'xlsx').
const NPM_COMPONENTS = [
  [/pdfviewer/, ['PdfViewer', 'pdf']], [/documenteditor/, ['DocumentEditor']], [/spreadsheet/, ['spreadsheet', 'xlsx']],
  [/treegrid/, ['treegrid']], [/grids?$/, ['grid']], [/charts?$/, ['chart']], [/maps$/, ['maps']], [/schedule$/, ['schedule']],
  [/gantt$/, ['gantt']], [/richtexteditor$/, ['richtexteditor']], [/kanban$/, ['kanban']], [/filemanager$/, ['filemanager']],
  [/pivotview$/, ['pivotview']], [/diagrams?$/, ['diagram']], [/blockeditor$/, ['blockeditor']]
];
// Files written by these client libraries are stamped silently (no banner) when the check fails. Verified for pdf and xlsx.
const SILENT_FILE_COMPONENTS = { pdf: 'PDF Viewer save/download/print (ej2-pdf)', xlsx: 'Spreadsheet save (ej2-xlsx)' };

// Error-message knowledge: [pattern, symptom, meaning, next step]. Specific patterns first.
const MESSAGE_RULES = [
  [/created with a trial version|registered the wrong key in your application/i, 'file-watermark',
    'The library that wrote the file did not find a valid key (it may be a different copy or process from the one where you registered).',
    'Check the findings for duplicate ej2-base copies, the PDF Viewer service, and registration in the process that writes the file.'],
  [/please add the syncfusion-license\.txt file or set environment variable/i, 'ci-only',
    '`npx syncfusion-license activate` found no key: SYNCFUSION_LICENSE is not set where the command ran.', 'Set SYNCFUSION_LICENSE as a secret in that environment.'],
  [/the key entered is for .* version|key and package versions do not match|license \(.*\) is invalid for version/i, 'after-upgrade',
    'The key was generated for a different major version than the installed packages.', 'Generate a key for the installed version (all Syncfusion packages must share one version).'],
  [/valid only for the (ui components|document sdk|pdf viewer sdk|pptx editor sdk|spreadsheet editor sdk|docx editor sdk|grid sdk|filemanager sdk|gantt sdk|rte sdk|diagram sdk|scheduler sdk|chart sdk)/i, 'banner',
    'The key is a real key, but its edition does not include the component that shows the message.', 'Generate and add a key for the missing edition (see the editions section). Join several keys with ";" in JavaScript.'],
  [/not compatible with this platform|\(platform mismatch\)/i, 'banner',
    'The key is for another platform, or it is an old-style platform key (JavaScript, ASP.NET Core…) used with v31 or later, which needs edition keys.', 'Generate an edition key (e.g. UI Edition, PDF Viewer SDK) for the installed version.'],
  [/which has now expired|trial license has expired|license key has expired/i, 'banner', 'The trial key has expired.', 'Use a licensed key or a new trial key.'],
  [/\(error\) license key is not valid/i, 'ci-only', 'The npx command could not read the key: it is malformed, truncated, or for another platform.', 'Copy the key again from the account page into SYNCFUSION_LICENSE.'],
  [/registerlicense['"]?\s+does not exist in the (current )?context/i, 'popup', 'The project does not reference Syncfusion.Licensing, or the call is outside a startup method.', 'Reference Syncfusion.Licensing (same version) and call RegisterLicense in the startup method.'],
  [/could not load (file or )?assembly.*syncfusion\.licensing/i, 'popup', 'Syncfusion assemblies have different versions, or Syncfusion.Licensing.dll was not deployed.', 'Align versions, set Copy Local = True, clean and rebuild, and check the output folder.'],
  [/license key is invalid|license is invalid/i, 'banner', 'The key does not match this version, platform or edition, or it is malformed.', 'Run the official key validator (step 5 of the skill).'],
  [/built using a trial version|include a valid license|valid license key must be included/i, 'banner', 'No key was found by the code that showed the message.', 'Check where and when the key is registered (findings below).']
];

// ---------------------------------------------------------------- helpers
const findings = [];
const add = (id, severity, layer, evidence, fix, ref) => findings.push({ id, severity, layer, evidence, fix, ref });
const SKIP = new Set(['node_modules', '.git', 'bin', 'obj', 'dist', 'build', 'out', '.next', '.nuxt', '.angular', '.vite', '.dart_tool', 'Pods', 'packages', 'coverage', 'target', '.gradle']);
function walk(dir, out = [], depth = 0) {
  if (depth > 10) return out;
  let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of ents) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out, depth + 1); else out.push(p);
  }
  return out;
}
const files = walk(root);
const rel = p => path.relative(root, p) || '.';
const cache = new Map();
const read = p => { if (!cache.has(p)) { try { cache.set(p, fs.readFileSync(p, 'utf8')); } catch { cache.set(p, ''); } } return cache.get(p); };
const lineOf = (t, i) => t.slice(0, i).split('\n').length;
const byExt = (...ext) => files.filter(f => ext.some(x => f.toLowerCase().endsWith(x)));
const isGenerated = f => { try { return fs.statSync(f).size > 1_000_000 || /\.(min|bundle|chunk)\.js$/.test(f); } catch { return true; } };
const major = v => parseInt(String(v).replace(/^[^\d]*/, ''), 10);
const minorKey = v => (String(v).match(/\d+\.\d+/) || [''])[0];
const inDir = (f, d) => f.startsWith(d + path.sep);
const DEMO_HOSTS = /(ej2services\.syncfusion\.com|services\.syncfusion\.com|document\.syncfusion\.com\/web-services)/i;
const KEY_LIKE = /["'`]([A-Za-z0-9+/=@]{60,}(?:[;,][A-Za-z0-9+/=@]{20,})*)["'`]/;

const srcFiles = byExt('.js', '.jsx', '.mjs', '.cjs', '.ts', '.tsx', '.vue', '.svelte', '.html', '.htm', '.cshtml', '.razor', '.cs', '.vb', '.dart', '.java', '.kt').filter(f => !isGenerated(f));
const reg = { js: [], net: [], dart: [], java: [] };
for (const f of srcFiles) {
  const t = read(f); let m;
  for (const [k, re] of [['js', /(?<![.\w])(?:ej\.base\.)?registerLicense\s*\(/g], ['net', /SyncfusionLicenseProvider\.RegisterLicense\s*\(/g], ['dart', /SyncfusionLicense\.registerLicense\s*\(/g], ['java', /SyncfusionLicenseProvider\.registerLicense\s*\(/g]]) {
    if (k === 'js' && !/\.(js|jsx|mjs|cjs|ts|tsx|vue|svelte|html|htm|cshtml|razor)$/i.test(f)) continue;
    if (k === 'java' && !/\.(java|kt)$/i.test(f)) continue;
    while ((m = re.exec(t))) reg[k].push({ f, t, idx: m.index, line: lineOf(t, m.index) });
  }
}

// ---------------------------------------------------------------- web (npm)
const pkgJsons = byExt('package.json');
let npmMajor = null; const npmComponents = new Set(); let hasNpmSf = false; let npxAutomated = false;
for (const pj of pkgJsons) {
  let pkg; try { pkg = JSON.parse(read(pj)); } catch { continue; }
  const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  if (Object.values(pkg.scripts || {}).some(s => /syncfusion-license\s+activate/.test(s))) npxAutomated = true;
  if (deps['syncfusion-javascript'] || deps['syncfusion-ej1']) add('JS1-NO-KEY', 'info', 'client', `${rel(pj)}: Essential JS 1 package`, 'Essential JS 1 scripts need an active license but no key registration.', 'Registration docs: Essential JS 1');
  const sf = Object.entries(deps).filter(([n]) => n.startsWith('@syncfusion/'));
  if (!sf.length) continue;
  hasNpmSf = true;
  for (const [n] of sf) { const seg = n.split('/')[1].replace(/^ej2-(react|angular|vue)-/, '').replace(/^ej2-/, ''); for (const [re, comps] of NPM_COMPONENTS) if (re.test(seg)) { comps.forEach(c => npmComponents.add(c)); break; } }
  const majors = new Set(sf.map(([, v]) => major(v)).filter(n => !isNaN(n)));
  const minors = new Set(sf.map(([, v]) => minorKey(v)).filter(Boolean));
  npmMajor = [...majors].sort((a, b) => b - a)[0] ?? npmMajor;
  if (majors.size > 1) add('WEB-VERSION-MAJOR-MIX', 'error', 'client', `${rel(pj)}: Syncfusion majors ${[...majors].join(', ')}`, 'Use one version for every @syncfusion package and generate the key for that version.', 'Licensing errors: version mismatch');
  else if (minors.size > 1) add('WEB-VERSION-MINOR-MIX', 'warning', 'client', `${rel(pj)}: Syncfusion versions ${[...minors].join(', ')}`, 'Align all @syncfusion packages to one version with ~ ranges.', 'npx syncfusion-license validate');
  if (sf.some(([, v]) => String(v).startsWith('^'))) add('WEB-CARET-RANGE', 'warning', 'client', `${rel(pj)}: caret (^) ranges on Syncfusion packages`, 'Use ~ or exact versions so a new major is never installed under an old key.', 'npx syncfusion-license validate');
  if (deps['@syncfusion/ej2-base'] && sf.length > 1) add('WEB-EXPLICIT-BASE', 'warning', 'client', `${rel(pj)}: @syncfusion/ej2-base listed explicitly (${deps['@syncfusion/ej2-base']})`, 'Remove the explicit ej2-base dependency or pin it to exactly the components\' version.', 'Verified: duplicate validators');

  const nm = path.join(path.dirname(pj), 'node_modules');
  if (fs.existsSync(nm)) {
    const copies = [];
    const scan = (d, depth) => {
      if (depth > 7) return;
      let ents = []; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
      for (const e of ents) {
        if (!e.isDirectory()) continue;
        const p = path.join(d, e.name);
        if (e.name === 'ej2-base' && path.basename(d) === '@syncfusion') { try { copies.push({ at: rel(p), v: JSON.parse(read(path.join(p, 'package.json'))).version }); } catch {} continue; }
        if (e.name === 'node_modules' || e.name.startsWith('@') || path.basename(d) === 'node_modules' || path.basename(path.dirname(d)) === 'node_modules') scan(p, depth + 1);
      }
    };
    scan(nm, 0);
    if (copies.length > 1) {
      const fileCopy = copies.find(c => /ej2-(pdf|xlsx)[\\/]/.test(c.at));
      add('WEB-DUPLICATE-EJ2-BASE', 'critical', 'client',
        `${copies.length} copies of @syncfusion/ej2-base installed (${[...new Set(copies.map(c => c.v))].join(', ')})` + (fileCopy ? `; ${fileCopy.at} is used by the file-writing library` : ''),
        'The key reaches only one copy. Other copies (e.g. the PDF or Excel save library) stay unlicensed and stamp files silently; regenerating keys cannot fix this. Align versions, remove any explicit ej2-base pin, delete node_modules and the lockfile, reinstall, confirm `npm ls @syncfusion/ej2-base` shows one version, re-run `npx syncfusion-license activate` if used, and clear bundler caches.',
        'Verified on v35 packages (two validators in one bundle)');
    }
  }
}

const isVite = files.some(f => /vite\.config\.(js|ts|mjs|cjs)$/.test(f));
const RENDER = /(createRoot\s*\(|ReactDOM\.render\s*\(|bootstrapModule\s*\(|bootstrapApplication\s*\(|createApp\s*\([^)]*\)\s*\.mount\s*\(|new\s+Vue\s*\(|\.appendTo\s*\()/;
for (const r of reg.js) {
  const before = r.t.slice(0, r.idx); const rm = before.match(RENDER);
  if (rm && !/\.(html|htm|cshtml|razor)$/i.test(r.f)) add('WEB-REGISTER-AFTER-RENDER', 'error', 'client', `${rel(r.f)}:${r.line} registerLicense runs after the app/component is rendered (${rm[1].replace(/\s*\($/, '')})`, 'Call registerLicense at the top of the entry file, before rendering or bootstrapping.', 'Registration docs: React index.js, Angular main.ts, Vue main.js');
  const call = r.t.slice(r.idx, r.idx + 300);
  if (/^[^;]*registerLicense\s*\(\s*["'`][^"'`]*,[^"'`]*["'`]/.test(call) || /^[^;]*\.join\(\s*["'`],["'`]\s*\)/.test(call)) add('WEB-MULTIKEY-COMMA', 'error', 'client', `${rel(r.f)}:${r.line} several keys joined with "," in JavaScript`, 'JavaScript splits keys on ";" only (.NET accepts "," or ";"). Join keys with ";".', 'Verified: ej2-base getInfoFromKey');
  if (isVite && /^[^;]*registerLicense\s*\(\s*process\.env\./.test(call)) add('WEB-VITE-ENV', 'error', 'client', `${rel(r.f)}:${r.line} registerLicense(process.env…) in a Vite project`, 'Vite does not expose process.env to browser code; use import.meta.env.VITE_… or the npx activation flow.', 'Vite environment variables');
}
for (const f of srcFiles) {
  const t = read(f); let m;
  if (/\.(js|jsx|mjs|ts|tsx|vue|svelte|html|htm|cshtml|razor)$/i.test(f) && (m = t.match(/syncfusionLicenseKey\s*=/)))
    add('WEB-GLOBAL-KEY-OVERRIDE', 'error', 'client', `${rel(f)}:${lineOf(t, m.index)} sets window.syncfusionLicenseKey`, 'This global overrides the key passed to registerLicense everywhere on the page. Remove it (or make it the correct key) and register once.', 'Verified: ej2-base registerLicense/validateLicense');
  const svc = t.match(/serviceUrl\s*[:=]\s*\{?\s*["'`]([^"'`]+)["'`]/i);
  if (svc && DEMO_HOSTS.test(svc[1])) add('WEB-DEMO-SERVICE-URL', 'critical', 'server', `${rel(f)}:${lineOf(t, svc.index)} serviceUrl points to a Syncfusion demo service`, 'Files produced by the demo service are watermarked whatever key you use. Host your own PDF Viewer web service with the key registered there, or use standalone mode.', 'Syncfusion support guidance; PDF Viewer SDK index');
  const res = t.match(/resourceUrl\s*[:=]\s*\{?\s*["'`][^"'`]*\/(\d+\.\d+\.\d+)\/[^"'`]*["'`]/i);
  if (res) { const inst = installedVersion(path.dirname(f), '@syncfusion/ej2-pdfviewer'); if (inst && minorKey(inst) !== minorKey(res[1])) add('WEB-RESOURCEURL-MISMATCH', 'error', 'client', `${rel(f)}:${lineOf(t, res.index)} resourceUrl ${res[1]} but ej2-pdfviewer ${inst} installed`, 'Use a resourceUrl for the installed version, or self-host the matching ej2-pdfviewer-lib.', 'PDF Viewer SDK index'); }
  if (/\.(html|htm|cshtml)$/i.test(f)) {
    const scripts = [...t.matchAll(/<script[^>]+src=["'][^"']*cdn\.syncfusion\.com\/ej2\/(\d+\.\d+\.\d+)\/[^"']*["']/gi)];
    if (scripts.length) {
      hasNpmSf = true; npmMajor = npmMajor ?? major(scripts[0][1]);
      const vers = new Set(scripts.map(s => minorKey(s[1])));
      if (vers.size > 1) add('WEB-CDN-VERSION-MIX', 'error', 'client', `${rel(f)}: Syncfusion CDN scripts from versions ${[...vers].join(', ')}`, 'Load every Syncfusion script from the same version.', 'Licensing errors: version mismatch');
      const regAt = t.search(/ej\.base\.registerLicense\s*\(/);
      if (regAt >= 0 && regAt < scripts[0].index) add('WEB-CDN-REGISTER-BEFORE-SCRIPT', 'error', 'client', `${rel(f)}:${lineOf(t, regAt)} ej.base.registerLicense runs before the Syncfusion script is loaded`, 'Call ej.base.registerLicense after the Syncfusion script tag and before creating controls.', 'Registration docs: JavaScript ES5');
    }
  }
  if (/\.(cs|vb|ts|tsx|js|jsx|dart|java|kt|html|cshtml|razor|json|config)$/i.test(f) && /licen[sc]e/i.test(t) && (m = t.match(KEY_LIKE)) && /licen[sc]e/i.test(t.slice(Math.max(0, m.index - 200), m.index)))
    add('SEC-KEY-IN-SOURCE', 'warning', 'security', `${rel(f)}:${lineOf(t, m.index)} a license-key-like value is committed (value not shown)`, 'Move the key to an environment variable or secret store; rotate it if the repository is shared.', 'licensing.md rules');
}
for (const f of byExt('appsettings.json', 'web.config', '.env')) {
  const t = read(f); const m = t.match(/(syncfusion[^"'\n=:]*licen[sc]e[^"'\n=:]*)["']?\s*[:=]\s*["']?([A-Za-z0-9+/=@;,]{60,})/i);
  if (m && !findings.some(x => x.id === 'SEC-KEY-IN-SOURCE' && x.evidence.startsWith(rel(f)))) add('SEC-KEY-IN-SOURCE', 'warning', 'security', `${rel(f)}:${lineOf(t, m.index)} a license key is stored in a committed config file (value not shown)`, 'Keep the key in user secrets, CI secrets or deployment environment variables instead.', 'licensing.md rules');
}
function installedVersion(start, name) {
  let d = start;
  while (d.startsWith(root)) {
    const p = path.join(d, 'node_modules', ...name.split('/'), 'package.json');
    if (fs.existsSync(p)) { try { return JSON.parse(read(p)).version; } catch { return null; } }
    const up = path.dirname(d); if (up === d) break; d = up;
  }
  return null;
}

// ---------------------------------------------------------------- .NET
const projects = byExt('.csproj', '.vbproj').map(p => {
  const t = read(p); const dir = path.dirname(p);
  const refs = [...t.matchAll(/<PackageReference\s+Include="(Syncfusion\.[^"]+)"\s+Version="([^"]+)"/gi)].map(m => ({ name: m[1], v: m[2] }));
  const pc = path.join(dir, 'packages.config');
  if (fs.existsSync(pc)) for (const m of read(pc).matchAll(/<package\s+id="(Syncfusion\.[^"]+)"\s+version="([^"]+)"/gi)) refs.push({ name: m[1], v: m[2] });
  const hintRefs = [...t.matchAll(/<Reference\s+Include="(Syncfusion\.[^",]+)[^"]*"[^>]*>([\s\S]*?)<\/Reference>/gi)].map(m => ({ name: m[1], body: m[2], v: (m[2].match(/(\d+\.\d+\.\d+\.\d+)/) || [])[1] }));
  const sdk = (t.match(/<Project\s+Sdk="([^"]+)"/i) || [])[1] || '';
  const kind = /BlazorWebAssembly/i.test(sdk) ? 'blazor-wasm'
    : /<UseMaui>\s*true/i.test(t) ? 'maui'
    : /Xamarin\.(Forms|Android|iOS)|MonoAndroid|Xamarin\.iOS/i.test(t) ? 'xamarin'
    : /<UseWPF>\s*true/i.test(t) ? 'wpf'
    : /<UseWindowsForms>\s*true/i.test(t) ? 'winforms'
    : /<UseWinUI>\s*true/i.test(t) ? 'winui'
    : /WindowsAppContainer|UAP|uap10/i.test(t) ? 'uwp'
    : /Microsoft\.NET\.Sdk\.Web/i.test(sdk) ? 'aspnetcore'
    : (fs.existsSync(path.join(dir, 'Global.asax')) || /System\.Web\b/.test(t)) ? 'aspnet'
    : 'dotnet';
  const isApp = kind !== 'dotnet' || /<OutputType>\s*(Win)?Exe/i.test(t);
  const isTest = /Microsoft\.NET\.Test\.Sdk|xunit|nunit|MSTest/i.test(t);
  const usesBlazor = refs.some(r => /^Syncfusion\.Blazor/i.test(r.name));
  const usesEj2Wrapper = refs.some(r => /^Syncfusion\.EJ2\.(AspNet|MVC)/i.test(r.name)) || hintRefs.some(r => /^Syncfusion\.EJ2/i.test(r.name));
  return { p, t, dir, refs, hintRefs, kind, isApp, isTest, usesBlazor, usesEj2Wrapper };
});
const sfProjects = projects.filter(p => p.refs.length || p.hintRefs.length || reg.net.some(r => inDir(r.f, p.dir)));
let nugetMajor = null; const validatorPlatforms = new Set(); const nugetVersions = [];
const LAYER = { aspnetcore: 'server', aspnet: 'server', 'blazor-wasm': 'client', maui: 'mobile-app', xamarin: 'mobile-app', wpf: 'desktop-app', winforms: 'desktop-app', winui: 'desktop-app', uwp: 'desktop-app', dotnet: 'app' };
const PLACE = {
  aspnetcore: 'Program.cs at startup, before app.Run() and before any Syncfusion type is used (Startup.Configure in older apps). Blazor Web App Auto/WebAssembly: also in the client project.',
  aspnet: 'Application_Start in Global.asax.cs / Global.asax.vb.',
  'blazor-wasm': 'the client project\'s Program.cs (Blazor Web App Auto/WebAssembly: register in both server and client Program.cs).',
  maui: 'the top of MauiProgram.CreateMauiApp (before ConfigureSyncfusionCore) or the App() constructor before InitializeComponent.',
  xamarin: 'the App() constructor before InitializeComponent (Prism: OnInitialized before InitializeComponent; Xamarin.Android: MainActivity.OnCreate before base.OnCreate; Xamarin.iOS: AppDelegate.FinishedLaunching first). Consider migrating to .NET MAUI.',
  wpf: 'the App() constructor in App.xaml.cs (App.xaml.vb in VB) before InitializeComponent or any window.',
  winforms: 'Main before Application.Run (VB: the constructor in Application.Designer.vb).',
  winui: 'the App() constructor before InitializeComponent.', uwp: 'the App() constructor before InitializeComponent (VB: App.xaml.vb before OnLaunched).',
  dotnet: 'the beginning of Main.'
};
for (const pr of sfProjects) {
  const L = LAYER[pr.kind];
  const allVers = [...pr.refs.map(r => r.v), ...pr.hintRefs.map(r => r.v).filter(Boolean)];
  const vset = new Set(allVers.map(minorKey).filter(Boolean));
  nugetVersions.push(...allVers.filter(v => /^\d+\.\d+\.\d+/.test(v)));
  if (allVers.length) { const mj = Math.max(...allVers.map(major).filter(n => !isNaN(n))); if (isFinite(mj)) nugetMajor = Math.max(nugetMajor || 0, mj); }
  if (vset.size > 1) add('NET-VERSION-MIX', 'error', L, `${rel(pr.p)}: Syncfusion versions ${[...vset].join(', ')}`, 'Use one version for every Syncfusion package/assembly (including Syncfusion.Licensing), generate the key for it, then clean and rebuild.', 'Licensing errors: Could not load Syncfusion.Licensing.dll');
  if (pr.hintRefs.length && pr.refs.length) add('NET-MIXED-SOURCES', 'error', L, `${rel(pr.p)}: installer assembly references mixed with NuGet packages`, 'Reference Syncfusion from one source only (all NuGet or all installer assemblies) at one version.', 'Licensing errors: Could not load Syncfusion.Licensing.dll');
  const lic = pr.hintRefs.find(r => /^Syncfusion\.Licensing$/i.test(r.name));
  if (lic && /<Private>\s*False/i.test(lic.body)) add('NET-LICENSING-NOT-COPIED', 'error', L, `${rel(pr.p)}: Syncfusion.Licensing has Copy Local = False`, 'Set Copy Local = True for Syncfusion.Licensing (and other Syncfusion assemblies) and make sure the DLL is in the deployed output.', 'Licensing errors: Copy Local');
  const regs = reg.net.filter(r => inDir(r.f, pr.dir));
  if (regs.length && !pr.refs.length && !pr.hintRefs.length) add('NET-NO-LICENSING-REF', 'error', L, `${rel(pr.p)}: calls RegisterLicense but references no Syncfusion package`, 'Add the Syncfusion.Licensing package (same version as the other Syncfusion packages) to this project.', 'Licensing errors: RegisterLicense does not exist in the current context');
  const onlyToolkit = pr.refs.length && pr.refs.every(r => /^Syncfusion\.Maui\.Toolkit$/i.test(r.name));
  if (onlyToolkit) { if (regs.length) add('MAUI-TOOLKIT-NO-KEY', 'info', L, `${rel(pr.p)}: only Syncfusion.Maui.Toolkit (MIT) is used`, 'The MIT Toolkit needs no key; the RegisterLicense call can be removed.', 'licensing.md MIT exception'); continue; }
  for (const r of [...pr.refs, ...pr.hintRefs]) validatorPlatforms.add(validatorPlatformFor(r.name, pr.kind, major(r.v || pr.refs[0]?.v)));
  if (!pr.isApp || pr.isTest) continue;
  if (!regs.length) {
    add(pr.kind === 'blazor-wasm' ? 'BLAZOR-CLIENT-NOT-REGISTERED' : 'NET-NOT-REGISTERED', 'critical', L, `${rel(pr.p)} (${pr.kind}) uses Syncfusion but never calls SyncfusionLicenseProvider.RegisterLicense`, `Register in ${PLACE[pr.kind]}` + (pr.usesEj2Wrapper || pr.usesBlazor ? ' For this project type the license is decided in .NET, so a JavaScript registerLicense call does not help.' : ''), 'Registration docs');
    continue;
  }
  for (const r of regs) {
    const before = r.t.slice(0, r.idx);
    const late = (re, what, id) => { if (re.test(before)) add(id, 'error', L, `${rel(r.f)}:${r.line} RegisterLicense runs after ${what}`, `Register in ${PLACE[pr.kind]}`, 'Registration docs'); };
    late(/Application\.Run\s*\(/, 'Application.Run', 'WINFORMS-REGISTER-AFTER-RUN');
    late(/ConfigureSyncfusionCore\s*\(/, 'ConfigureSyncfusionCore', 'MAUI-REGISTER-AFTER-CONFIGURE');
    if (/App\.xaml\.(cs|vb)$/i.test(r.f)) late(/\bInitializeComponent\s*\(/, 'InitializeComponent', 'XAML-REGISTER-AFTER-INIT');
    late(/\bapp\.Run(Async)?\s*\(|\.RunAsync\s*\(\s*\)/, 'the app starts running', 'ASPNET-REGISTER-AFTER-RUN');
    late(/base\.OnCreate\s*\(|SetContentView\s*\(|LoadApplication\s*\(/, 'Android activity start-up', 'XAMARIN-REGISTER-LATE');
    late(/MakeKeyAndVisible\s*\(/, 'the iOS window is shown', 'XAMARIN-REGISTER-LATE');
  }
  if (pr.usesEj2Wrapper || pr.usesBlazor) {
    const jsHere = reg.js.filter(r => inDir(r.f, pr.dir));
    if (jsHere.length) add('SERVER-DECIDED-JS-REGISTER-UNUSED', 'info', L, `${rel(jsHere[0].f)}:${jsHere[0].line} JavaScript registerLicense in a ${pr.usesBlazor ? 'Blazor' : 'ASP.NET EJ2 wrapper'} project`, 'Licensing for this project is checked in .NET (RegisterLicense); the JavaScript call is not used and can be removed.', 'Verified: ej2-base skips client validation for Blazor and server-validated pages');
  }
}
function validatorPlatformFor(name, kind, mj) {
  const era = mj >= 34 ? 3 : mj >= 31 ? 2 : 1;
  const plat = { aspnetcore: 'ASPNETCore', aspnet: 'ASPNETMVC', 'blazor-wasm': 'Blazor', maui: 'MAUI', xamarin: 'Xamarin', wpf: 'WPF', winforms: 'WindowsForms', winui: 'WinUI', uwp: 'UWP', dotnet: 'UIComponent' }[kind];
  const n = name.toLowerCase();
  const doc = [[/pdfviewer|sfpdfviewer/, 'PDFViewer'], [/documenteditor|wordprocessor|wordeditor/, 'WordEditor'], [/spreadsheet/, 'SpreadsheetEditor'], [/docio\.?renderer|docio.*renderer/, 'WordToPDF'], [/xlsio\.?renderer/, 'ExcelToPDF'], [/presentation\.?renderer|presentationrenderer/, 'PowerPointToPDF'], [/\.docio/, 'Word'], [/\.xlsio/, 'Excel'], [/\.presentation/, 'PowerPoint'], [/\.pdf|pdftoimage/, 'PDF'], [/markdown/, 'Markdown']];
  for (const [re, p] of doc) if (re.test(n)) {
    if (era === 1) return /PDFViewer|WordEditor|SpreadsheetEditor/.test(p) ? (plat || 'UIComponent') : 'FileFormats';
    if (era >= 2 && p === 'Markdown' && era < 3) break;
    return p;
  }
  if (n === 'syncfusion.licensing') return era === 3 ? 'UIComponent' : (plat || 'UIComponent');
  return era === 3 ? 'UIComponent' : (plat || 'UIComponent');
}

// ---------------------------------------------------------------- Flutter, Java
for (const p of byExt('pubspec.yaml')) {
  const t = read(p); const m = [...t.matchAll(/^\s*(syncfusion_flutter_[a-z_]+)\s*:\s*\^?([\d.]+)/gm)];
  if (!m.length) continue;
  const old = m.some(x => { const [a, b] = x[2].split('.').map(Number); return a < 18 || (a === 18 && b < 3); });
  const regs = reg.dart.filter(r => inDir(r.f, path.dirname(p)));
  if (!old && regs.length) add('FLUTTER-NO-KEY-NEEDED', 'info', 'mobile-app', `${rel(p)}: Syncfusion Flutter ${m[0][2]} with SyncfusionLicense.registerLicense`, 'Syncfusion Flutter 18.3 and later needs no key registration; remove the call and the key from the app.', 'Flutter licensing overview');
  if (old && !regs.length) add('FLUTTER-OLD-NOT-REGISTERED', 'error', 'mobile-app', `${rel(p)}: Syncfusion Flutter ${m[0][2]} (before 18.3) without registration`, 'Upgrade to a current version (no key needed) or register the key in main() for this old version.', 'Flutter licensing overview');
}
for (const p of byExt('pom.xml', 'build.gradle', 'build.gradle.kts')) {
  const t = read(p); if (!/com\.syncfusion/i.test(t)) continue;
  const v = (t.match(/com\.syncfusion[\s\S]{0,200}?(\d+\.\d+\.\d+(?:\.\d+)?)/) || [])[1];
  const needs = v ? (major(v) > 19 || (major(v) === 19 && Number(v.split('.')[1]) >= 1)) : true;
  if (needs && !reg.java.length) add('JAVA-NOT-REGISTERED', 'critical', 'app', `${rel(p)}: Syncfusion Java ${v || '(version unknown)'} without SyncfusionLicenseProvider.registerLicense`, 'From v19.1, call SyncfusionLicenseProvider.registerLicense in main before using Syncfusion (import com.syncfusion.licensing.*).', 'Registration docs: Java');
}

// ---------------------------------------------------------------- cross-layer
if (npmMajor && nugetMajor && npmMajor !== nugetMajor) add('CLIENT-SERVER-VERSION-MISMATCH', 'error', 'server', `npm/CDN Syncfusion ${npmMajor} vs NuGet Syncfusion ${nugetMajor}`, 'Keep the client and the server on the same Syncfusion version; the key must match both.', 'Syncfusion support guidance');
const serverDecided = sfProjects.some(p => p.usesBlazor || p.usesEj2Wrapper);
const hasTxt = files.some(f => path.basename(f) === 'syncfusion-license.txt');
if (hasNpmSf && !reg.js.length && !serverDecided) {
  if (npxAutomated || hasTxt) { if (!npxAutomated) add('WEB-NPX-NOT-AUTOMATED', 'warning', 'client', 'The project relies on `npx syncfusion-license activate`, but no package.json script runs it', 'Activation patches files inside node_modules, so every fresh install (CI, Docker, new machine) undoes it. Run it in a postinstall or prebuild script with SYNCFUSION_LICENSE set.', 'EJ2 licensing: npx command'); }
  else add('WEB-NOT-REGISTERED', 'critical', 'client', 'No registerLicense call and no npx activation found', 'Call registerLicense at the top of the entry file, or set SYNCFUSION_LICENSE and run `npx syncfusion-license activate` after every install.', 'EJ2 registration docs');
}
const txtIgnored = hasTxt && files.filter(f => path.basename(f) === '.gitignore').some(f => read(f).split(/\r?\n/).some(l => /^\/?syncfusion-license\.txt\s*$/.test(l.trim())));
if (hasTxt && !txtIgnored) add('SEC-KEY-IN-SOURCE', 'warning', 'security', 'syncfusion-license.txt is in the project folder', 'Make sure it is listed in .gitignore and never committed; prefer the SYNCFUSION_LICENSE environment variable in CI.', 'EJ2 licensing: npx command');
const usesServerViewer = srcFiles.some(f => /serviceUrl\s*[:=]/i.test(read(f)) && /pdfviewer/i.test(read(f)));
if (usesServerViewer && !findings.some(f => f.id === 'WEB-DEMO-SERVICE-URL') && !sfProjects.some(p => p.kind === 'aspnetcore' || p.kind === 'aspnet'))
  add('SERVER-NOT-IN-WORKSPACE', 'info', 'server', 'PDF Viewer runs in server-backed mode, but its web service project is not in this folder', 'Downloads and prints are licensed by that service. Run this tool where the service lives, or check its RegisterLicense call and Syncfusion version.', 'Triage: watermark in generated file');

// ---------------------------------------------------------------- editions (v31+)
let editions = null;
if (npmComponents.size && (npmMajor || 99) >= 31) {
  const per = {};
  for (const c of npmComponents) per[c] = Object.keys(EDITION_NAMES).filter(e => covers(e, c)).map(e => EDITION_NAMES[e]);
  const single = Object.keys(EDITION_NAMES).filter(e => [...npmComponents].every(c => covers(e, c))).map(e => EDITION_NAMES[e]);
  const combo = [];
  if (!single.length) {
    let left = [...npmComponents];
    const order = ['essentialui', ...Object.keys(EDITION_NAMES).filter(e => e !== 'essentialui')];
    while (left.length) {
      const best = order.map(e => [e, left.filter(c => covers(e, c)).length]).sort((a, b) => b[1] - a[1])[0];
      if (!best || !best[1]) break;
      combo.push(EDITION_NAMES[best[0]]); left = left.filter(c => !covers(best[0], c));
    }
  }
  editions = { components: per, oneKeyCovers: single, smallestCombination: combo, silentFileComponents: [...npmComponents].filter(c => SILENT_FILE_COMPONENTS[c]).map(c => SILENT_FILE_COMPONENTS[c]) };
  const needSdk = [...npmComponents].filter(c => !covers('essentialui', c));
  if (needSdk.length) add('EDITIONS-NEEDED', 'info', 'key', `Components that the UI Edition key does not cover: ${needSdk.join(', ')}`, `Confirm the registered key(s) include: ${needSdk.map(c => `${c} → ${per[c].filter(e => e !== 'UI Edition').join(' or ')}`).join('; ')}. Join several keys with ";".`, 'Edition matrix (references/edition-matrix.md)');
}
if (validatorPlatforms.size) validatorPlatforms.delete(undefined);

// ---------------------------------------------------------------- symptom detection
let messageMeaning = null;
if (message) for (const [re, kind, meaning, next] of MESSAGE_RULES) if (re.test(message)) { messageMeaning = { kind, meaning, next }; break; }
const appKinds = [...new Set(sfProjects.map(p => p.kind))];
const desktopish = appKinds.some(k => ['wpf', 'winforms', 'winui', 'uwp', 'maui', 'xamarin', 'dotnet', 'aspnet', 'aspnetcore'].includes(k));
if (!symptom && messageMeaning) { symptom = messageMeaning.kind === 'banner' && !hasNpmSf && desktopish ? 'popup' : messageMeaning.kind; symptomSource = 'from error text'; }
const writesFiles = (editions && editions.silentFileComponents.length > 0) || usesServerViewer || sfProjects.some(p => p.refs.some(r => /pdf|docio|xlsio|presentation/i.test(r.name)));
const platforms = [
  hasNpmSf && 'Web (npm/CDN)', appKinds.includes('aspnetcore') && 'ASP.NET Core / Blazor Server', appKinds.includes('aspnet') && 'ASP.NET / MVC', appKinds.includes('blazor-wasm') && 'Blazor WebAssembly',
  appKinds.includes('maui') && '.NET MAUI', appKinds.includes('xamarin') && 'Xamarin', byExt('pubspec.yaml').some(p => /syncfusion_flutter/.test(read(p))) && 'Flutter',
  appKinds.includes('wpf') && 'WPF', appKinds.includes('winforms') && 'WinForms', appKinds.includes('winui') && 'WinUI', appKinds.includes('uwp') && 'UWP',
  byExt('pom.xml', 'build.gradle', 'build.gradle.kts').some(p => /com\.syncfusion/i.test(read(p))) && 'Java'
].filter(Boolean);
const possibleSymptoms = [];
if (writesFiles) possibleSymptoms.push('file-watermark');
if (hasNpmSf) possibleSymptoms.push('banner');
if (desktopish || platforms.includes('Java')) possibleSymptoms.push('popup');
if (!symptom && possibleSymptoms.length === 1) { symptom = possibleSymptoms[0]; symptomSource = 'inferred from project'; }
const blocking = findings.filter(f => f.severity === 'critical' || f.severity === 'error');
const needToAsk = !symptom && possibleSymptoms.length > 1 && !blocking.length;

function mostCommon(list) { const c = {}; for (const v of list) c[v] = (c[v] || 0) + 1; return Object.keys(c).sort((a, b) => c[b] - c[a])[0] || null; }

// ---------------------------------------------------------------- ranking + output
const rank = { critical: 0, error: 1, warning: 2, info: 3 };
const layersFor = { 'file-watermark': ['server', 'client', 'key'], popup: ['app', 'mobile-app', 'desktop-app', 'server', 'key'], banner: ['client', 'key'], 'ci-only': ['client', 'server', 'security'], 'after-upgrade': ['client', 'server', 'app', 'key'] }[symptom];
findings.sort((a, b) => (rank[a.severity] - rank[b.severity]) || ((layersFor && !layersFor.includes(a.layer)) - (layersFor && !layersFor.includes(b.layer))));
const era = v => v ? (v >= 34 ? 'v34.1.29+ (UIComponent + SDK editions)' : v >= 31 ? 'v31.1.17–v33 (platforms; file formats split)' : 'v30 or earlier (platform keys)') : null;
const detection = { platforms, possibleSymptoms, symptom: symptom || 'unknown', symptomSource: symptomSource || 'not determined', needToAsk,
  syncfusionVersion: { npm: npmMajor, nuget: nugetMajor, keyEra: era(nugetMajor || npmMajor) }, message: messageMeaning || (message ? { kind: 'unrecognised' } : null) };
const keyCheck = {
  web: hasNpmSf && !serverDecided ? 'From an empty temporary folder (with a copy of syncfusion-license.txt, or SYNCFUSION_LICENSE set; never pasted into chat), run `node <project>/node_modules/@syncfusion/ej2-base/bin/syncfusion-license.js activate`; it reports a wrong version or invalid key without changing the project.' : null,
  dotnet: validatorPlatforms.size ? { platforms: [...validatorPlatforms], version: mostCommon(nugetVersions) || nugetMajor, run: `scripts/validate-key-templates/dotnet → dotnet run -p:SyncfusionVersion=${mostCommon(nugetVersions) || '<installed version>'} -- ${[...validatorPlatforms].join(' ')}` } : null,
  windows: validatorPlatforms.size ? 'scripts/validate-key-templates/windows/Validate-Key.ps1 (wraps Syncfusion LicenseKeyValidatorConsole.exe)' : null
};
const bundle = { project: path.basename(root), detection, editions, projects: sfProjects.map(p => ({ project: rel(p.p), kind: p.kind, packages: [...p.refs, ...p.hintRefs].map(r => `${r.name}@${r.v || '?'}`) })),
  registrationSites: [...reg.js, ...reg.net, ...reg.dart, ...reg.java].map(r => `${rel(r.f)}:${r.line}`), findings: findings.map(f => f.id), note: 'License key values are never collected.' };

if (asJson) console.log(JSON.stringify({ detection, findings, editions, keyCheck, supportBundle: bundle }, null, 2));
else {
  console.log(`Syncfusion license doctor — ${root}`);
  console.log(`Detected: ${platforms.join(', ') || 'no Syncfusion usage found'}`);
  console.log(`Possible symptoms: ${possibleSymptoms.join(', ') || 'none'} | symptom: ${detection.symptom} (${detection.symptomSource})`);
  if (messageMeaning) console.log(`\nYour message means: ${messageMeaning.meaning}\nNext: ${messageMeaning.next}`);
  else if (message) console.log('\nThe error text was not recognised; continue with the findings below.');
  if (needToAsk) console.log('\nASK USER: no blocking cause found and several symptoms are possible. Ask whether the message is a startup popup, a browser banner, or inside a downloaded/exported file, then re-run with --symptom.');
  console.log('');
  if (!findings.length) console.log('No known licensing cause found in the project files.\n');
  for (const f of findings) console.log(`[${f.severity.toUpperCase()}] ${f.id} (${f.layer})\n  Evidence: ${f.evidence}\n  Fix: ${f.fix}\n  Ref: ${f.ref}\n`);
  if (editions) console.log(`Editions: ${editions.oneKeyCovers.length ? 'one key of ' + editions.oneKeyCovers.join(' / ') + ' covers everything used' : 'keys needed together: ' + editions.smallestCombination.join(' + ') + ' (join with ";")'}${editions.silentFileComponents.length ? `\nSilent watermark possible in: ${editions.silentFileComponents.join('; ')}` : ''}\n`);
  if (keyCheck.dotnet || keyCheck.web) console.log(`If the problem remains after fixing findings, check the key with Syncfusion's validator:${keyCheck.web ? '\n  web: ' + keyCheck.web : ''}${keyCheck.dotnet ? `\n  .NET: platforms ${keyCheck.dotnet.platforms.join(', ')} — ${keyCheck.dotnet.run}` : ''}\n`);
  console.log('Support bundle (key-free):\n' + JSON.stringify(bundle, null, 2));
}
process.exitCode = blocking.length ? 1 : 0;
