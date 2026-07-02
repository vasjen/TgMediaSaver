using TgMediaSaver.Contracts.Models;

namespace TgMediaSaver.Contracts.Interfaces;

public interface ISettingsRepository
{
    Task<BotSettings?> GetAsync();
    Task SaveAsync(BotSettings settings);
}

public interface ICommunityRepository
{
    Task<List<Community>> GetAllAsync();
    Task<Community?> GetByIdAsync(string id);
    Task<Community> CreateAsync(Community community);
    Task UpdateAsync(Community community);
    Task DeleteAsync(string id);
    Task<List<Community>> GetActiveAsync();
}

public interface IParseSessionRepository
{
    Task<ParseSession> CreateAsync(ParseSession session);
    Task UpdateAsync(ParseSession session);
    Task<ParseSession?> GetByIdAsync(string id);
    Task<List<ParseSession>> GetPagedAsync(int page, int pageSize, ParseSessionStatus? status = null);
    Task<long> CountAsync(ParseSessionStatus? status = null);
    Task<ParseSession?> GetRunningAsync();
    Task AppendLogAsync(string sessionId, string log);
    Task IncrementCountersAsync(string sessionId, bool downloaded, bool failed);
}

public interface IDownloadedTrackRepository
{
    Task<bool> ExistsAsync(string communityId, long messageId);
    Task<bool> ExistsByNormalizedFileNameAsync(string normalizedFileName);
    Task SaveAsync(DownloadedTrack track);
    Task<long> CountByCommunityAsync(string communityId);
    Task<long> TotalCountAsync();
}

public interface IBeetsRepository
{
    Task<BeetsRun> CreateAsync(BeetsRun run);
    Task UpdateAsync(BeetsRun run);
    Task<BeetsRun?> GetLatestAsync();
    Task<List<BeetsRun>> GetPagedAsync(int page, int pageSize);
}
