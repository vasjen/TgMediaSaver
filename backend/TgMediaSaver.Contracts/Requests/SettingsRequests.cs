using TgMediaSaver.Contracts.Models;

namespace TgMediaSaver.Contracts.Requests;

public class UpdateSettingsRequest
{
    public int ApiId { get; set; }
    public string ApiHash { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public string DownloadPath { get; set; } = "/music";

    public bool IsProxyEnabled { get; set; } = false;
    public ProxyType ProxyType { get; set; } = ProxyType.None;
    public string? ProxyHost { get; set; }
    public int? ProxyPort { get; set; }
    public string? ProxyUsername { get; set; }
    public string? ProxyPassword { get; set; }
    public string? MtProtoSecret { get; set; }
}

public class AuthorizeRequest
{
    public string PhoneNumber { get; set; } = string.Empty;
}

public class ConfirmAuthRequest
{
    public string Code { get; set; } = string.Empty;
    public string? Password { get; set; }
}
