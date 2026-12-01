// Validates the key in the SYNCFUSION_LICENSE environment variable against the given platforms
// using SyncfusionLicenseProvider.ValidateLicense. The key itself is never printed.
using Syncfusion.Licensing;

var key = Environment.GetEnvironmentVariable("SYNCFUSION_LICENSE");
if (string.IsNullOrWhiteSpace(key))
{
    Console.WriteLine("SYNCFUSION_LICENSE is not set. Set it in this terminal (do not paste the key into chat) and run again.");
    return 2;
}
if (args.Length == 0)
{
    Console.WriteLine("Pass one or more platforms, e.g.: UIComponent PDFViewer (v34.1.29+), WPF PDF (v31-v33), WPF FileFormats (v30 and earlier).");
    return 2;
}

SyncfusionLicenseProvider.RegisterLicense(key);
Console.WriteLine($"Syncfusion.Licensing {typeof(SyncfusionLicenseProvider).Assembly.GetName().Version}");
var allValid = true;
foreach (var name in args)
{
    if (!Enum.TryParse<Platform>(name, ignoreCase: true, out var platform))
    {
        Console.WriteLine($"{name}: not a platform name in this Syncfusion version. Valid names: {string.Join(", ", Enum.GetNames<Platform>())}");
        allValid = false;
        continue;
    }
    var valid = SyncfusionLicenseProvider.ValidateLicense(platform, out var message);
    allValid &= valid;
    Console.WriteLine($"{platform}: {(valid ? "VALID" : "NOT VALID")}{(string.IsNullOrWhiteSpace(message) ? "" : " - " + message)}");
}
Console.WriteLine(allValid ? "Result: the key is valid for every platform checked." : "Result: share the lines above (they contain no key) with the assistant or Syncfusion support.");
return allValid ? 0 : 1;
