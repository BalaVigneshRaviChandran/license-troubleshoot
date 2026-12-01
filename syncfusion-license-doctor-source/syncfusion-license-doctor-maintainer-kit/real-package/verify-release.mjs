// Re-checks, against real published npm packages, every Syncfusion behaviour the skill relies on.
// Run on each release:  node verify-release.mjs [version]      (default: latest)
// Needs network access to the npm registry. Uses no license key.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const scanner = path.join(here, '..', '..', 'syncfusion-license-doctor', 'scripts', 'sf-license-doctor.mjs');
const version = process.argv[2] || 'latest';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sf-verify-'));
const sh = (cmd, cwd = dir) => execSync(cmd, { cwd, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', timeout: 280000 });
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ' — ' + detail : ''}`); };

console.log(`Installing @syncfusion/ej2-pdfviewer@${version}, @syncfusion/ej2-xlsx@${version} into ${dir}`);
sh('npm init -y');
sh(`npm install @syncfusion/ej2-pdfviewer@${version} @syncfusion/ej2-xlsx@${version} jsdom esbuild --no-audit --no-fund`);
const base = path.join(dir, 'node_modules/@syncfusion/ej2-base');
const lic = fs.readFileSync(path.join(base, 'src/validate-lic.js'), 'utf8');
const cli = fs.readFileSync(path.join(base, 'bin/syncfusion-license.js'), 'utf8');
console.log(`ej2-base ${JSON.parse(fs.readFileSync(path.join(base, 'package.json'))).version}\n`);

// 1. Edition block-lists match the scanner's table
const src = fs.readFileSync(scanner, 'utf8');
const scannerTable = eval('(' + src.match(/const BLOCKED = (\{[\s\S]*?\n\});/)[1] + ')');
const names = { pdfViewerSDKComponents: 'pdfviewersdk', pptxEditorSDKComponents: 'pptxeditorsdk', spreadsheetEditorSDKComponents: 'spreadsheeteditorsdk', wordEditorSDKComponents: 'docxeditorsdk', gridSDKComponents: 'gridsdk', fileManagerSDKComponents: 'filemanagersdk', chartsSDKComponents: 'chartsdk', rteSDKComponents: 'richtexteditorsdk', diagramSDKComponents: 'diagramsdk', ganttSDKComponents: 'ganttsdk', schedulerSDKComponents: 'schedulersdk' };
const diffs = [];
for (const [v, k] of Object.entries(names)) {
  const m = lic.match(new RegExp('var ' + v + ' = (\\[[^\\]]*\\])'));
  if (!m) { diffs.push(`${v} missing`); continue; }
  const pub = eval(m[1]); const ours = scannerTable[k] || [];
  if (JSON.stringify([...pub].sort()) !== JSON.stringify([...ours].sort())) diffs.push(k);
}
check('Edition block-lists match the scanner table', !diffs.length, diffs.join(', '));
check('UI Edition blocks only DocumentEditor, spreadsheet, PdfViewer', /platform === 'essentialui'[\s\S]{0,120}\['DocumentEditor', 'spreadsheet', 'PdfViewer'\]|\['DocumentEditor', 'spreadsheet', 'PdfViewer'\][\s\S]{0,200}essentialui/.test(lic));
// 2. Behaviours the scanner and SKILL.md depend on
check('Multiple keys split on ";" only', /licKey\.split\(';'\)/.test(lic) && !/licKey\.split\(','\)/.test(lic));
check('No banner for pdf / xlsx / docx / pptx checks', /component !== 'pdf' && component !== 'pdf-extract' && component !== 'docx' && component !== 'xlsx' && component !== 'pptx'/.test(lic));
check('Only one banner per page', /banner = false/.test(lic));
check('window.syncfusionLicenseKey overrides registerLicense', /window\.syncfusionLicenseKey \? window\.syncfusionLicenseKey : key/.test(lic));
check('Client validation skipped for Blazor', /getValue\('Blazor', containerObject\)/.test(lic));
check('npx activate patches only ./node_modules/@syncfusion/ej2-base', cli.includes('./node_modules/@syncfusion/ej2-base/src/validate-lic.js') && !/node_modules\/@syncfusion\/ej2-pdf\//.test(cli));
check('ej2-pdf checks the "pdf" component', /validateLicense\('pdf'\)/.test(fs.readFileSync(path.join(dir, 'node_modules/@syncfusion/ej2-pdf/src/pdf/core/pdf-document.js'), 'utf8')));
const xlsxHits = sh('grep -rl "validateLicense(\'xlsx\')\\|validateLicense(\\"xlsx\\")" node_modules/@syncfusion/ej2-xlsx/src || true').trim();
check('ej2-xlsx checks the "xlsx" component', xlsxHits.length > 0);
for (const p of ['ej2-grids', 'ej2-charts']) {
  let dep = ''; try { dep = sh(`npm view @syncfusion/${p}@${version} dependencies --json`); } catch {}
  check(`${p} exports do not use the license-checked libraries`, dep && !/ej2-pdf"|ej2-xlsx"/.test(dep));
}

// 3. Runtime: no key → PDF saved with watermark and no banner
fs.writeFileSync(path.join(dir, 'run.mjs'), `
import { JSDOM } from 'jsdom'; import zlib from 'node:zlib';
const dom = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' });
for (const [k, v] of Object.entries({ window: dom.window, document: dom.window.document, navigator: dom.window.navigator })) Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
const base = await import('@syncfusion/ej2-base');
const pdfOk = base.validateLicense('pdf');
const bannerPdf = document.querySelectorAll('.sf-license-validation-banner').length;
base.validateLicense('grid'); base.validateLicense('chart');
const bannersUi = document.querySelectorAll('.sf-license-validation-banner').length;
const { PdfDocument } = await import('@syncfusion/ej2-pdf');
const d = new PdfDocument(); d.addPage(); const bytes = Buffer.from(d.save());
let all = bytes.toString('latin1'); const re = /stream\\r?\\n/g; let m;
while ((m = re.exec(all))) { const s = m.index + m[0].length, e = all.indexOf('endstream', s); try { all += zlib.inflateSync(bytes.subarray(s, e)).toString('latin1'); } catch {} }
console.log(JSON.stringify({ pdfOk, bannerPdf, bannersUi, watermark: /trial version of Syncfusion/i.test(all) }));
process.exit(0);`);
sh('npx esbuild run.mjs --bundle --platform=node --format=esm --main-fields=module,main --external:jsdom --outfile=run.bundle.mjs --log-level=error');
const rt = JSON.parse(sh('node run.bundle.mjs').trim().split('\n').pop());
check('No key: PDF save is watermarked', rt.watermark === true && rt.pdfOk === false);
check('No key: no banner for the PDF save check', rt.bannerPdf === 0);
check('Two failing UI components show one banner', rt.bannersUi === 1, `banners=${rt.bannersUi}`);

// 4. Duplicate ej2-base: an older explicit pin creates a second validator in the bundle
const dup = path.join(dir, 'dup'); fs.mkdirSync(dup);
const current = JSON.parse(fs.readFileSync(path.join(base, 'package.json'))).version;
const all = JSON.parse(sh('npm view @syncfusion/ej2-base versions --json'));
const older = all.filter(v => /^\d+\.\d+\.\d+$/.test(v) && v.split('.')[0] === current.split('.')[0] && v.split('.')[1] !== current.split('.')[1]).pop()
  || all.filter(v => /^\d+\.\d+\.\d+$/.test(v) && Number(v.split('.')[0]) < Number(current.split('.')[0])).pop();
fs.writeFileSync(path.join(dup, 'package.json'), JSON.stringify({ name: 'dup', private: true, dependencies: { '@syncfusion/ej2-base': older, '@syncfusion/ej2-pdfviewer': `~${JSON.parse(fs.readFileSync(path.join(dir, 'node_modules/@syncfusion/ej2-pdfviewer/package.json'))).version}` } }));
sh('npm install --no-audit --no-fund --ignore-scripts', dup);
fs.writeFileSync(path.join(dup, 'app.js'), "import { registerLicense } from '@syncfusion/ej2-base';\nimport { PdfDocument } from '@syncfusion/ej2-pdf';\nregisterLicense('x');\nexport const d = PdfDocument;\n");
sh(`${path.join(dir, 'node_modules/.bin/esbuild')} app.js --bundle --format=esm --main-fields=module,main --outfile=out.js --metafile=meta.json --log-level=error`, dup);
const validators = Object.keys(JSON.parse(fs.readFileSync(path.join(dup, 'meta.json'))).inputs).filter(k => k.endsWith('validate-lic.js'));
check(`Explicit ej2-base@${older} pin → two validators in one bundle`, validators.length === 2, validators.join(' | '));
let scan = ''; try { scan = execSync(`node ${scanner} ${dup} --json`, { encoding: 'utf8' }); } catch (e) { scan = e.stdout; }
check('Scanner reports WEB-DUPLICATE-EJ2-BASE on that real install', JSON.parse(scan).findings.some(f => f.id === 'WEB-DUPLICATE-EJ2-BASE'));

const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed for ${version}.`);
if (failed.length) console.log('Update the scanner table, references/ and SKILL.md for the failed checks before publishing the skill.');
fs.rmSync(dir, { recursive: true, force: true });
process.exitCode = failed.length ? 1 : 0;
