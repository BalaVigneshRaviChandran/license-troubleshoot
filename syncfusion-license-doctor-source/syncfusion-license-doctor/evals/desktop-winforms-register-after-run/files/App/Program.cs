static class Program {
 [STAThread]
 static void Main() {
  Application.Run(new Form1());
  Syncfusion.Licensing.SyncfusionLicenseProvider.RegisterLicense(Secrets.Key);
 }
}
