using Microsoft.Extensions.Logging;
using TL;
using TgMediaSaver.Contracts.Interfaces;
using TgMediaSaver.Contracts.Models;

namespace TgMediaSaver.Core.Services;

public class ParserService : IParserService
{
    private static readonly HashSet<string> AudioExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".mp3", ".flac", ".ogg", ".m4a", ".wav", ".aac", ".opus", ".wma", ".aiff"
    };

    private static readonly HashSet<string> AudioMimeTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "audio/mpeg", "audio/mp3", "audio/flac", "audio/ogg", "audio/mp4",
        "audio/x-m4a", "audio/wav", "audio/aac", "audio/opus", "audio/x-wav"
    };

    private readonly TelegramService _telegramService;
    private readonly ICommunityRepository _communityRepository;
    private readonly IParseSessionRepository _sessionRepository;
    private readonly IDownloadedTrackRepository _trackRepository;
    private readonly ISettingsRepository _settingsRepository;
    private readonly IParserStateService _stateService;
    private readonly ILogger<ParserService> _logger;
    private CancellationTokenSource? _cts;

    public ParserService(
        TelegramService telegramService,
        ICommunityRepository communityRepository,
        IParseSessionRepository sessionRepository,
        IDownloadedTrackRepository trackRepository,
        ISettingsRepository settingsRepository,
        IParserStateService stateService,
        ILogger<ParserService> logger)
    {
        _telegramService = telegramService;
        _communityRepository = communityRepository;
        _sessionRepository = sessionRepository;
        _trackRepository = trackRepository;
        _settingsRepository = settingsRepository;
        _stateService = stateService;
        _logger = logger;
    }

    public async Task<ParseSession> StartAsync(string sessionId, ParseOptions options)
    {
        var session = await _sessionRepository.GetByIdAsync(sessionId)
            ?? throw new InvalidOperationException($"Session {sessionId} not found");

        _cts = new CancellationTokenSource();
        var token = _cts.Token;

        _ = Task.Run(async () =>
        {
            try
            {
                await RunParserAsync(session, options, token);
            }
            catch (OperationCanceledException)
            {
                await FinishSessionAsync(session.Id!, ParseSessionStatus.Cancelled, "Stopped by user");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Parser error");
                await FinishSessionAsync(session.Id!, ParseSessionStatus.Failed, ex.Message);
            }
            finally
            {
                _stateService.SetIdle();
            }
        }, token);

        return session;
    }

    public Task StopAsync()
    {
        _cts?.Cancel();
        return Task.CompletedTask;
    }

    private async Task RunParserAsync(ParseSession session, ParseOptions options, CancellationToken token)
    {
        var settings = await _settingsRepository.GetAsync();
        if (settings == null) throw new InvalidOperationException("Settings not configured");

        var connected = await _telegramService.ConnectAsync();
        if (!connected) throw new InvalidOperationException("Failed to connect to Telegram");

        await LogAsync(session.Id!, BuildOptionsLog(options));

        var communities = await _communityRepository.GetActiveAsync();
        if (communities.Count == 0)
        {
            await LogAsync(session.Id!, "No active communities for parsing");
            await FinishSessionAsync(session.Id!, ParseSessionStatus.Completed, null);
            return;
        }

        var totalDownloaded = 0;

        foreach (var community in communities)
        {
            token.ThrowIfCancellationRequested();

            if (options.MaxTracksPerSession > 0 && totalDownloaded >= options.MaxTracksPerSession)
            {
                await LogAsync(session.Id!, $"Track limit reached ({options.MaxTracksPerSession}), stopping");
                break;
            }

            var downloaded = await ProcessCommunityAsync(session, community, settings, options,
                options.MaxTracksPerSession > 0 ? options.MaxTracksPerSession - totalDownloaded : 0, token);
            totalDownloaded += downloaded;
        }

        session = await _sessionRepository.GetByIdAsync(session.Id!) ?? session;
        await LogAsync(session.Id!,
            $"Parsing completed. Downloaded: {session.TotalDownloaded}, Errors: {session.TotalFailed}");

        await FinishSessionAsync(session.Id!, ParseSessionStatus.Completed, null);
    }

    private async Task<int> ProcessCommunityAsync(
        ParseSession session,
        Community community,
        BotSettings settings,
        ParseOptions options,
        int remainingLimit,
        CancellationToken token)
    {
        await LogAsync(session.Id!, $"Processing: {community.Name} (@{community.Username})");

        var peer = await _telegramService.ResolvePeerAsync(community.Username);
        if (peer == null)
        {
            await LogAsync(session.Id!, $"Failed to resolve peer for {community.Username}");
            return 0;
        }

        var downloadPath = community.CustomDownloadPath ?? settings.DownloadPath;
        Directory.CreateDirectory(downloadPath);

        var offset = 0;
        const int batchSize = 100;
        var skippedBatches = 0;
        var downloaded = 0;

        var startDate = options.DateTo ?? DateTime.UtcNow;

        while (!token.IsCancellationRequested)
        {
            if (remainingLimit > 0 && downloaded >= remainingLimit) break;

            var history = await _telegramService.GetChannelHistoryAsync(
                peer,
                offset,
                offset == 0 && options.DateTo.HasValue ? options.DateTo : null);

            if (history == null) break;

            var messages = history.Messages.OfType<Message>().ToList();
            if (messages.Count == 0) break;

            var newInBatch = 0;

            foreach (var message in messages)
            {
                token.ThrowIfCancellationRequested();

                if (remainingLimit > 0 && downloaded >= remainingLimit) break;

                var messageDate = message.Date.ToUniversalTime();

                if (options.DateFrom.HasValue && messageDate < options.DateFrom.Value)
                {
                    await LogAsync(session.Id!, $"[{community.Name}] Reached start of date range ({options.DateFrom:dd.MM.yyyy}), stopping");
                    goto done;
                }

                if (message.media is MessageMediaDocument { document: Document doc } && IsAudioDocument(doc, options))
                {
                    await _sessionRepository.IncrementCountersAsync(session.Id!, downloaded: false, failed: false);

                    var alreadyExists = await CheckDuplicateAsync(community.Id!, message.id, doc.Filename, options.ForceRedownload);
                    if (alreadyExists)
                    {
                        skippedBatches++;
                        continue;
                    }

                    newInBatch++;
                    var ok = await DownloadTrackAsync(session, community, message, doc, messageDate, downloadPath, options, token);
                    if (ok) downloaded++;
                }
            }

            if (messages.Count < batchSize) break;

            if (!options.IncludeHistorical && !options.ForceRedownload && newInBatch == 0 && skippedBatches > 0)
            {
                await LogAsync(session.Id!,
                    $"[{community.Name}] All tracks in batch already downloaded (NewOnly mode). " +
                    $"Use IncludeHistorical for a full pass.");
                break;
            }

            offset += messages.Count;
        }

        done:
        community.LastParsedAt = DateTime.UtcNow;
        await _communityRepository.UpdateAsync(community);

        await LogAsync(session.Id!, $"[{community.Name}] Done. Downloaded: {downloaded}");
        return downloaded;
    }

    private async Task<bool> CheckDuplicateAsync(string communityId, long messageId, string? fileName, bool force)
    {
        if (force) return false;

        if (await _trackRepository.ExistsAsync(communityId, messageId)) return true;

        if (!string.IsNullOrEmpty(fileName))
        {
            var normalized = NormalizeFileName(fileName);
            if (await _trackRepository.ExistsByNormalizedFileNameAsync(normalized)) return true;
        }

        return false;
    }

    private static bool IsAudioDocument(Document doc, ParseOptions options)
    {
        var isAudio = AudioMimeTypes.Contains(doc.mime_type);
        if (!isAudio)
        {
            var ext = Path.GetExtension(doc.Filename);
            isAudio = !string.IsNullOrEmpty(ext) && AudioExtensions.Contains(ext);
        }

        if (!isAudio) return false;

        var docExt = Path.GetExtension(doc.Filename)?.TrimStart('.').ToLowerInvariant() ?? string.Empty;

        return options.MediaFilter switch
        {
            MediaFilterMode.Include when options.IncludeExtensions.Count > 0 =>
                options.IncludeExtensions.Any(e => e.TrimStart('.').Equals(docExt, StringComparison.OrdinalIgnoreCase)),
            MediaFilterMode.Exclude when options.ExcludeExtensions.Count > 0 =>
                !options.ExcludeExtensions.Any(e => e.TrimStart('.').Equals(docExt, StringComparison.OrdinalIgnoreCase)),
            _ => true
        };
    }

    private async Task<bool> DownloadTrackAsync(
        ParseSession session,
        Community community,
        Message message,
        Document doc,
        DateTime messageDate,
        string downloadPath,
        ParseOptions options,
        CancellationToken token)
    {
        var fileName = doc.Filename;
        if (string.IsNullOrEmpty(fileName))
            fileName = $"track_{message.id}_{doc.id}.mp3";

        var sanitized = SanitizeFileName(fileName);
        var localPath = Path.Combine(downloadPath, sanitized);

        var track = new DownloadedTrack
        {
            SessionId = session.Id!,
            MessageId = message.id,
            CommunityId = community.Id!,
            CommunityName = community.Name,
            FileName = fileName,
            NormalizedFileName = NormalizeFileName(fileName),
            FileSizeBytes = doc.size,
            LocalPath = localPath,
            DownloadedAt = DateTime.UtcNow
        };

        if (doc.attributes is { } attrs)
        {
            foreach (var attr in attrs)
            {
                if (attr is DocumentAttributeAudio audio)
                {
                    track.Artist = audio.performer;
                    track.Title = audio.title;
                    track.DurationSeconds = audio.duration;
                }
            }
        }

        try
        {
            token.ThrowIfCancellationRequested();
            var data = await _telegramService.DownloadDocumentAsync(doc, token);
            if (data == null) throw new Exception("Empty response from Telegram");

            await File.WriteAllBytesAsync(localPath, data, token);
            track.Success = true;

            await _trackRepository.SaveAsync(track);
            await LogAsync(session.Id!, $"✓ {fileName} ({doc.size / 1024 / 1024.0:F1} MB) [{messageDate:dd.MM.yy}]");
            await _sessionRepository.IncrementCountersAsync(session.Id!, downloaded: true, failed: false);

            if (options.DelayBetweenDownloadsMs > 0)
                await Task.Delay(options.DelayBetweenDownloadsMs, token);

            return true;
        }
        catch (OperationCanceledException)
        {
            throw;
        }
        catch (Exception ex)
        {
            track.Success = false;
            track.ErrorMessage = ex.Message;
            await LogAsync(session.Id!, $"✗ {fileName}: {ex.Message}");
            await _sessionRepository.IncrementCountersAsync(session.Id!, downloaded: false, failed: true);
            return false;
        }
    }

    private async Task FinishSessionAsync(string sessionId, ParseSessionStatus status, string? error)
    {
        var session = await _sessionRepository.GetByIdAsync(sessionId);
        if (session == null) return;
        session.Status = status;
        session.FinishedAt = DateTime.UtcNow;
        session.ErrorMessage = error;
        await _sessionRepository.UpdateAsync(session);
    }

    private async Task LogAsync(string sessionId, string message)
    {
        _logger.LogInformation("[Session {Id}] {Msg}", sessionId, message);
        await _sessionRepository.AppendLogAsync(sessionId, message);
    }

    private static string BuildOptionsLog(ParseOptions opts)
    {
        var parts = new List<string>();
        if (opts.ForceRedownload) parts.Add("ForceRedownload=ON");
        if (opts.IncludeHistorical) parts.Add("IncludeHistorical=ON");
        if (opts.DateFrom.HasValue) parts.Add($"DateFrom={opts.DateFrom:dd.MM.yyyy}");
        if (opts.DateTo.HasValue) parts.Add($"DateTo={opts.DateTo:dd.MM.yyyy}");
        if (opts.MaxTracksPerSession > 0) parts.Add($"Limit={opts.MaxTracksPerSession}");
        if (opts.DelayBetweenDownloadsMs != 500) parts.Add($"Delay={opts.DelayBetweenDownloadsMs}ms");

        if (opts.MediaFilter == MediaFilterMode.Include && opts.IncludeExtensions.Count > 0)
            parts.Add($"Formats=only [{string.Join(",", opts.IncludeExtensions)}]");
        else if (opts.MediaFilter == MediaFilterMode.Exclude && opts.ExcludeExtensions.Count > 0)
            parts.Add($"Formats=exclude [{string.Join(",", opts.ExcludeExtensions)}]");

        return parts.Count > 0
            ? $"Run options: {string.Join(", ", parts)}"
            : "Run options: standard mode (new tracks only)";
    }

    private static string NormalizeFileName(string fileName)
    {
        return Path.GetFileNameWithoutExtension(fileName)
            .ToLowerInvariant()
            .Trim()
            .Replace(" - ", "_")
            .Replace(" ", "_");
    }

    private static string SanitizeFileName(string fileName)
    {
        var invalid = Path.GetInvalidFileNameChars();
        return string.Join("_", fileName.Split(invalid));
    }
}
