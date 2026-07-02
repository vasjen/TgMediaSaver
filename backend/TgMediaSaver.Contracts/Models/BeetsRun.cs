using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace TgMediaSaver.Contracts.Models;

public enum BeetsRunStatus
{
    Idle,
    Running,
    Completed,
    Failed
}

public class BeetsRun
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }

    public DateTime StartedAt { get; set; } = DateTime.UtcNow;
    public DateTime? FinishedAt { get; set; }
    public BeetsRunStatus Status { get; set; } = BeetsRunStatus.Running;
    public string? Stdout { get; set; }
    public string? Stderr { get; set; }
    public int? ExitCode { get; set; }
}
