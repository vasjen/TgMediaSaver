using MongoDB.Driver;
using TgMediaSaver.Contracts.Interfaces;
using TgMediaSaver.Contracts.Models;

namespace TgMediaSaver.Common.Repositories;

public class DownloadedTrackRepository : IDownloadedTrackRepository
{
    private readonly IMongoCollection<DownloadedTrack> _collection;

    public DownloadedTrackRepository(IMongoDatabase database)
    {
        _collection = database.GetCollection<DownloadedTrack>("downloaded_tracks");
        EnsureIndexes();
    }

    private void EnsureIndexes()
    {
        try
        {
            var byMessage = Builders<DownloadedTrack>.IndexKeys
                .Ascending(t => t.CommunityId)
                .Ascending(t => t.MessageId);

            _collection.Indexes.CreateOne(new CreateIndexModel<DownloadedTrack>(
                byMessage,
                new CreateIndexOptions
                {
                    Unique = true,
                    Sparse = true,
                    Name = "CommunityId_1_MessageId_1"
                }));
        }
        catch { }

        try
        {
            var byFileName = Builders<DownloadedTrack>.IndexKeys
                .Ascending(t => t.NormalizedFileName);

            _collection.Indexes.CreateOne(new CreateIndexModel<DownloadedTrack>(
                byFileName,
                new CreateIndexOptions
                {
                    Sparse = true,
                    Name = "NormalizedFileName_1"
                }));
        }
        catch { }
    }

    public async Task<bool> ExistsAsync(string communityId, long messageId)
    {
        var count = await _collection.CountDocumentsAsync(
            t => t.CommunityId == communityId && t.MessageId == messageId && t.Success);
        return count > 0;
    }

    public async Task<bool> ExistsByNormalizedFileNameAsync(string normalizedFileName)
    {
        if (string.IsNullOrWhiteSpace(normalizedFileName)) return false;
        var count = await _collection.CountDocumentsAsync(
            t => t.NormalizedFileName == normalizedFileName && t.Success);
        return count > 0;
    }

    public async Task SaveAsync(DownloadedTrack track)
    {
        try
        {
            await _collection.InsertOneAsync(track);
        }
        catch (MongoWriteException ex) when (ex.WriteError.Category == ServerErrorCategory.DuplicateKey)
        {
        }
    }

    public async Task<long> CountByCommunityAsync(string communityId)
    {
        return await _collection.CountDocumentsAsync(t => t.CommunityId == communityId && t.Success);
    }

    public async Task<long> TotalCountAsync()
    {
        return await _collection.CountDocumentsAsync(t => t.Success);
    }
}
