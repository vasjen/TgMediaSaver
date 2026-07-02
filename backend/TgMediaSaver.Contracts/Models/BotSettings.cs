using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace TgMediaSaver.Contracts.Models;

public class BotSettings
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }

    public int ApiId { get; set; }
    public string ApiHash { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public string DownloadPath { get; set; } = "/music";
    public string? SessionData { get; set; }
    public bool IsAuthorized { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public bool IsProxyEnabled { get; set; } = false;
    public ProxyType ProxyType { get; set; } = ProxyType.None;
    public string? ProxyHost { get; set; }
    public int? ProxyPort { get; set; }
    public string? ProxyUsername { get; set; }
    public string? ProxyPassword { get; set; }
    public string? MtProtoSecret { get; set; }
}
