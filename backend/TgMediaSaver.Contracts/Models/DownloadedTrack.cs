using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace TgMediaSaver.Contracts.Models;

public class DownloadedTrack
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }

    public string SessionId { get; set; } = string.Empty;
    public long MessageId { get; set; }
    public string CommunityId { get; set; } = string.Empty;
    public string CommunityName { get; set; } = string.Empty;
    public string FileName { get; set; } = string.Empty;
    public string NormalizedFileName { get; set; } = string.Empty;
    public long FileSizeBytes { get; set; }
    public string LocalPath { get; set; } = string.Empty;
    public DateTime DownloadedAt { get; set; } = DateTime.UtcNow;
    public bool Success { get; set; }
    public string? ErrorMessage { get; set; }
    public string? Artist { get; set; }
    public string? Title { get; set; }
    public int? DurationSeconds { get; set; }
}
