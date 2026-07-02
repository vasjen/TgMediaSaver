using MongoDB.Driver;
using TgMediaSaver.Contracts.Interfaces;
using TgMediaSaver.Contracts.Models;

namespace TgMediaSaver.Common.Repositories;

public class ParseSessionRepository : IParseSessionRepository
{
    private readonly IMongoCollection<ParseSession> _collection;

    public ParseSessionRepository(IMongoDatabase database)
    {
        _collection = database.GetCollection<ParseSession>("parse_sessions");
    }

    public async Task<ParseSession> CreateAsync(ParseSession session)
    {
        await _collection.InsertOneAsync(session);
        return session;
    }

    public async Task UpdateAsync(ParseSession session)
    {
        await _collection.ReplaceOneAsync(s => s.Id == session.Id, session);
    }

    public async Task<ParseSession?> GetByIdAsync(string id)
    {
        return await _collection.Find(s => s.Id == id).FirstOrDefaultAsync();
    }

    public async Task<List<ParseSession>> GetPagedAsync(int page, int pageSize, ParseSessionStatus? status = null)
    {
        var filter = status.HasValue
            ? Builders<ParseSession>.Filter.Eq(s => s.Status, status.Value)
            : Builders<ParseSession>.Filter.Empty;

        return await _collection
            .Find(filter)
            .SortByDescending(s => s.StartedAt)
            .Skip((page - 1) * pageSize)
            .Limit(pageSize)
            .ToListAsync();
    }

    public async Task<long> CountAsync(ParseSessionStatus? status = null)
    {
        var filter = status.HasValue
            ? Builders<ParseSession>.Filter.Eq(s => s.Status, status.Value)
            : Builders<ParseSession>.Filter.Empty;

        return await _collection.CountDocumentsAsync(filter);
    }

    public async Task<ParseSession?> GetRunningAsync()
    {
        return await _collection
            .Find(s => s.Status == ParseSessionStatus.Running)
            .FirstOrDefaultAsync();
    }

    public async Task AppendLogAsync(string sessionId, string log)
    {
        var update = Builders<ParseSession>.Update
            .Push(s => s.Logs, $"[{DateTime.UtcNow:HH:mm:ss}] {log}");

        await _collection.UpdateOneAsync(s => s.Id == sessionId, update);
    }

    public async Task IncrementCountersAsync(string sessionId, bool downloaded, bool failed)
    {
        var update = Builders<ParseSession>.Update
            .Inc(s => s.TotalFound, 1);

        if (downloaded) update = update.Inc(s => s.TotalDownloaded, 1);
        if (failed) update = update.Inc(s => s.TotalFailed, 1);

        await _collection.UpdateOneAsync(s => s.Id == sessionId, update);
    }
}
