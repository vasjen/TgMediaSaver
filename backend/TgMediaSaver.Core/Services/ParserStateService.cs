using TgMediaSaver.Contracts.Interfaces;

namespace TgMediaSaver.Core.Services;

public class ParserStateService : IParserStateService
{
    private volatile bool _isRunning;
    private string? _currentSessionId;
    private readonly object _lock = new();

    public bool IsRunning => _isRunning;
    public string? CurrentSessionId => _currentSessionId;

    public void SetRunning(string sessionId)
    {
        lock (_lock)
        {
            _isRunning = true;
            _currentSessionId = sessionId;
        }
    }

    public void SetIdle()
    {
        lock (_lock)
        {
            _isRunning = false;
            _currentSessionId = null;
        }
    }
}
