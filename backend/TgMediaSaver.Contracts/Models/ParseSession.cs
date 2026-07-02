using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace TgMediaSaver.Contracts.Models;

public enum ParseSessionStatus
{
    Running,
    Completed,
    Failed,
    Cancelled
}

public class ParseSession
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }

    public DateTime StartedAt { get; set; } = DateTime.UtcNow;
    public DateTime? FinishedAt { get; set; }
    public ParseSessionStatus Status { get; set; } = ParseSessionStatus.Running;
    public int TotalFound { get; set; }
    public int TotalDownloaded { get; set; }
    public int TotalFailed { get; set; }
    public string? ErrorMessage { get; set; }
    public List<DownloadedTrack> Tracks { get; set; } = [];
    public List<string> Logs { get; set; } = [];
}
