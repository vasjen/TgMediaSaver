using MongoDB.Driver;
using TgMediaSaver.Contracts.Interfaces;
using TgMediaSaver.Contracts.Models;

namespace TgMediaSaver.Common.Repositories;

public class SettingsRepository : ISettingsRepository
{
    private readonly IMongoCollection<BotSettings> _collection;

    public SettingsRepository(IMongoDatabase database)
    {
        _collection = database.GetCollection<BotSettings>("settings");
    }

    public async Task<BotSettings?> GetAsync()
    {
        return await _collection.Find(_ => true).FirstOrDefaultAsync();
    }

    public async Task SaveAsync(BotSettings settings)
    {
        settings.UpdatedAt = DateTime.UtcNow;
        if (settings.Id == null)
        {
            await _collection.InsertOneAsync(settings);
        }
        else
        {
            await _collection.ReplaceOneAsync(
                s => s.Id == settings.Id,
                settings,
                new ReplaceOptions { IsUpsert = true });
        }
    }
}
