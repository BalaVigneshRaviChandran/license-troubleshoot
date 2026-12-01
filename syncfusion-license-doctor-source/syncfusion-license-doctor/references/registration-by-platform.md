# Where to register, by platform

Register once, at application start-up, before any Syncfusion control or library is used. Keys: JavaScript joins several with `;`; .NET accepts `,` or `;`. Keep the key in environment variables or secrets, not in source.

| Platform | Location | Notes |
|---|---|---|
| React | Top of `index.js` / `main.tsx`, before `createRoot`/`render` | Vite: `import.meta.env.VITE_…`, not `process.env`. |
| Angular | `main.ts`, before `bootstrapModule` / `bootstrapApplication` | Clear the `.angular` cache after changes. |
| Vue | `main.js`, before `createApp(...).mount` | |
| JavaScript ES6/TypeScript | Entry point, before creating controls | `import { registerLicense } from '@syncfusion/ej2-base'` |
| JavaScript ES5 / CDN | `ej.base.registerLicense('…')` after the Syncfusion `<script>` tag | All CDN scripts from one version. |
| npm alternative | `SYNCFUSION_LICENSE` + `npx syncfusion-license activate` after every install | Add it to a postinstall/prebuild script for CI. |
| Essential JS 1 | No key registration | Active license still required. |
| ASP.NET Core (incl. EJ2 tag helpers) | `Program.cs` at startup, before `app.Run()` (older apps: `Startup.Configure`) | JavaScript `registerLicense` is not used for server-wrapped EJ2. |
| Blazor Web App — Interactive Server | `Program.cs` (the docs place it after `builder.Build()`, before `app.Run()`) | |
| Blazor Web App — Interactive Auto / WebAssembly | `Program.cs` of **both** server and client projects | |
| Blazor standalone WebAssembly | Client `Program.cs` | |
| ASP.NET / ASP.NET MVC | `Application_Start` in `Global.asax.cs` / `Global.asax.vb` | |
| .NET MAUI | Top of `MauiProgram.CreateMauiApp` (before `ConfigureSyncfusionCore`) **or** `App()` constructor before `InitializeComponent` | `Syncfusion.Maui.Toolkit` (MIT) needs no key. |
| Xamarin.Forms | `App()` constructor before `InitializeComponent`; Prism: `OnInitialized` before `InitializeComponent` | Gorilla Player: also in Android, iOS and UWP heads. Consider MAUI. |
| Xamarin.Android | `MainActivity.OnCreate` before `base.OnCreate` | |
| Xamarin.iOS | `AppDelegate.FinishedLaunching`, first line | |
| WPF | `App()` constructor in `App.xaml.cs` (VB: `App.xaml.vb`) | Create the constructor if missing. |
| WinForms | `Main` before `Application.Run` (VB: constructor in `Application.Designer.vb`) | |
| WinUI | `App()` constructor before `InitializeComponent` | |
| UWP | `App()` constructor before `InitializeComponent` (VB: `App.xaml.vb` before `OnLaunched`) | |
| Console / services | Start of `Main` | |
| Flutter 18.3+ | No key registration | Older versions: `SyncfusionLicense.registerLicense` in `main()`. |
| Java (v19.1+) | `SyncfusionLicenseProvider.registerLicense("…")` in `main` | `import com.syncfusion.licensing.*` |

All .NET projects: every Syncfusion package (including `Syncfusion.Licensing`) on one version, one source (NuGet or installer), Copy Local = True, and `Syncfusion.Licensing.dll` present in the deployed output.
