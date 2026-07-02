using MongoDB.Driver;
using TgMediaSaver.Contracts.Interfaces;
using TgMediaSaver.Contracts.Models;

namespace TgMediaSaver.Common.Repositories;

public class BeetsRepository : IBeetsRepository
{
    private readonly IMongoCollection<BeetsRun> _collection;

    public BeetsRepository(IMongoDatabase database)
    {
        _collection = database.GetCollection<BeetsRun>("beets_runs");
    }

    public async Task<BeetsRun> CreateAsync(BeetsRun run)
    {
        await _collection.InsertOneAsync(run);
        return run;
    }

    public async Task UpdateAsync(BeetsRun run)
    {
        await _collection.ReplaceOneAsync(r => r.Id == run.Id, run);
    }

    public async Task<BeetsRun?> GetLatestAsync()
    {
        return await _collection.Find(_ => true).SortByDescending(r => r.StartedAt).FirstOrDefaultAsync();
    }

    public async Task<List<BeetsRun>> GetPagedAsync(int page, int pageSize)
    {
        return await _collection
            .Find(_ => true)
            .SortByDescending(r => r.StartedAt)
            .Skip((page - 1) * pageSize)
            .Limit(pageSize)
            .ToListAsync();
    }
}
