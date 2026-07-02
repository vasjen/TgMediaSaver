using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace TgMediaSaver.Contracts.Models;

public class Community
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }

    public string Name { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public string? CustomDownloadPath { get; set; }
    public DateTime? LastParsedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
