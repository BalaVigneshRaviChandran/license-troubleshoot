public partial class App : Application {
 public App() {
  Syncfusion.Licensing.SyncfusionLicenseProvider.RegisterLicense(Environment.GetEnvironmentVariable("SYNCFUSION_LICENSE"));
  InitializeComponent();
 }
}
