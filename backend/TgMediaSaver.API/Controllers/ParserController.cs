using Microsoft.AspNetCore.Mvc;
using TgMediaSaver.Contracts.Interfaces;
using TgMediaSaver.Contracts.Models;
using TgMediaSaver.Core.Services;

namespace TgMediaSaver.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ParserController : ControllerBase
{
    private readonly ParserService _parserService;
    private readonly IParserStateService _stateService;
    private readonly IParseSessionRepository _sessionRepository;

    public ParserController(
        ParserService parserService,
        IParserStateService stateService,
        IParseSessionRepository sessionRepository)
    {
        _parserService = parserService;
        _stateService = stateService;
        _sessionRepository = sessionRepository;
    }

    [HttpGet("status")]
    public IActionResult GetStatus()
    {
        return Ok(new
        {
            isRunning = _stateService.IsRunning,
            currentSessionId = _stateService.CurrentSessionId
        });
    }

    [HttpPost("start")]
    public async Task<IActionResult> Start([FromBody] ParseOptions? options)
    {
        if (_stateService.IsRunning)
            return Conflict(new { error = "Parser is already running" });

        var opts = options ?? new ParseOptions();
        var session = new ParseSession { Status = ParseSessionStatus.Running };
        session = await _sessionRepository.CreateAsync(session);

        _stateService.SetRunning(session.Id!);
        await _parserService.StartAsync(session.Id!, opts);

        return Ok(new { sessionId = session.Id, message = "Parsing started" });
    }

    [HttpPost("stop")]
    public async Task<IActionResult> Stop()
    {
        if (!_stateService.IsRunning)
            return BadRequest(new { error = "Parser is not running" });

        await _parserService.StopAsync();
        return Ok(new { message = "Stop command sent" });
    }

    [HttpGet("session/{id}/logs")]
    public async Task<IActionResult> GetSessionLogs(string id)
    {
        var session = await _sessionRepository.GetByIdAsync(id);
        if (session == null) return NotFound();

        return Ok(new
        {
            sessionId = id,
            status = session.Status.ToString(),
            logs = session.Logs,
            totalFound = session.TotalFound,
            totalDownloaded = session.TotalDownloaded,
            totalFailed = session.TotalFailed
        });
    }
}
