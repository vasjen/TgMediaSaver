using MongoDB.Driver;
using TgMediaSaver.Contracts.Interfaces;
using TgMediaSaver.Contracts.Models;

namespace TgMediaSaver.Common.Repositories;

public class CommunityRepository : ICommunityRepository
{
    private readonly IMongoCollection<Community> _collection;

    public CommunityRepository(IMongoDatabase database)
    {
        _collection = database.GetCollection<Community>("communities");
    }

    public async Task<List<Community>> GetAllAsync()
    {
        return await _collection.Find(_ => true).SortByDescending(c => c.CreatedAt).ToListAsync();
    }

    public async Task<Community?> GetByIdAsync(string id)
    {
        return await _collection.Find(c => c.Id == id).FirstOrDefaultAsync();
    }

    public async Task<Community> CreateAsync(Community community)
    {
        await _collection.InsertOneAsync(community);
        return community;
    }

    public async Task UpdateAsync(Community community)
    {
        await _collection.ReplaceOneAsync(c => c.Id == community.Id, community);
    }

    public async Task DeleteAsync(string id)
    {
        await _collection.DeleteOneAsync(c => c.Id == id);
    }

    public async Task<List<Community>> GetActiveAsync()
    {
        return await _collection.Find(c => c.IsActive).ToListAsync();
    }
}
