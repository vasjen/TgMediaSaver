namespace TgMediaSaver.Contracts.Models;

public class ParseOptions
{
    public bool ForceRedownload { get; set; } = false;

    public bool IncludeHistorical { get; set; } = false;

    public DateTime? DateFrom { get; set; }

    public DateTime? DateTo { get; set; }

    public int MaxTracksPerSession { get; set; } = 0;

    public int DelayBetweenDownloadsMs { get; set; } = 500;

    public MediaFilterMode MediaFilter { get; set; } = MediaFilterMode.All;

    public List<string> IncludeExtensions { get; set; } = new();

    public List<string> ExcludeExtensions { get; set; } = new();
}
