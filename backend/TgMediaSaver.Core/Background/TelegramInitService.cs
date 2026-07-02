using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using TgMediaSaver.Core.Services;

namespace TgMediaSaver.Core.Background;

public class TelegramInitService : BackgroundService
{
    private readonly TelegramService _telegramService;
    private readonly ILogger<TelegramInitService> _logger;

    public TelegramInitService(TelegramService telegramService, ILogger<TelegramInitService> logger)
    {
        _telegramService = telegramService;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await Task.Delay(1500, stoppingToken);
        try
        {
            var connected = await _telegramService.ConnectAsync();
            if (connected)
                _logger.LogInformation("Telegram session restored on startup");
            else
                _logger.LogInformation("Telegram: no active session to restore");
        }
        catch (OperationCanceledException)
        {
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to restore Telegram session on startup");
        }
    }
}
