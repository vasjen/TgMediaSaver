using TgMediaSaver.Contracts.Models;


namespace TgMediaSaver.Contracts.Interfaces;

public interface ITelegramService
{
    Task<bool> ConnectAsync();
    Task<(bool Success, string Message)> TestConnectionAsync();
    Task<string> SendCodeAsync(string phoneNumber);
    Task<bool> ConfirmCodeAsync(string code, string? password = null);
    bool IsAuthorized { get; }
    Task DisconnectAsync();
}

public interface IParserService
{
    Task<ParseSession> StartAsync(string sessionId, ParseOptions options);
    Task StopAsync();
}

public interface IBeetsService
{
    Task<BeetsRun> RunImportAsync(string path);
}

public interface IParserStateService
{
    bool IsRunning { get; }
    string? CurrentSessionId { get; }
    void SetRunning(string sessionId);
    void SetIdle();
}
