public static class MauiProgram {
 public static MauiApp CreateMauiApp() {
  var builder = MauiApp.CreateBuilder();
  builder.UseMauiApp<App>().ConfigureSyncfusionCore();
  Syncfusion.Licensing.SyncfusionLicenseProvider.RegisterLicense(Secrets.Key);
  return builder.Build();
 }
}
