using System.Reflection;
using QuestPDF.Drawing;
using QuestPDF.Fluent;
using QuestPDF.Infrastructure;
using Stockma.Application.Platform.Income;

namespace Stockma.Infrastructure.Platform;

public sealed class QuestPdfPlatformIncomePdfExporter : IPlatformIncomePdfExporter
{
    static QuestPdfPlatformIncomePdfExporter()
    {
        QuestPDF.Settings.License = LicenseType.Community;

        foreach (var font in new[] { "Inter-Regular.ttf", "Inter-SemiBold.ttf", "Inter-Bold.ttf" })
        {
            using var fontStream = Assembly.GetExecutingAssembly().GetManifestResourceStream($"Stockma.Infrastructure.Assets.Fonts.{font}");
            if (fontStream is not null)
            {
                FontManager.RegisterFontFromStream(fontStream);
            }
        }
    }

    public byte[] Generate(PlatformIncomePdfReportData data)
    {
        var document = new PlatformIncomeReportDocument(data);
        return document.GeneratePdf();
    }
}