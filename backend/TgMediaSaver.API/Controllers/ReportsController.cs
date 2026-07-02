using Microsoft.AspNetCore.Mvc;
using TgMediaSaver.Contracts.Interfaces;
using TgMediaSaver.Contracts.Models;

namespace TgMediaSaver.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ReportsController : ControllerBase
{
    private readonly IParseSessionRepository _sessionRepository;

    public ReportsController(IParseSessionRepository sessionRepository)
    {
        _sessionRepository = sessionRepository;
    }

    [HttpGet("sessions")]
    public async Task<IActionResult> GetSessions(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] ParseSessionStatus? status = null)
    {
        var sessions = await _sessionRepository.GetPagedAsync(page, pageSize, status);
        var total = await _sessionRepository.CountAsync(status);

        return Ok(new
        {
            data = sessions.Select(s => new
            {
                s.Id,
                s.StartedAt,
                s.FinishedAt,
                status = s.Status.ToString(),
                s.TotalFound,
                s.TotalDownloaded,
                s.TotalFailed,
                s.ErrorMessage,
                duration = s.FinishedAt.HasValue
                    ? (s.FinishedAt.Value - s.StartedAt).TotalSeconds
                    : (double?)null
            }),
            pagination = new { page, pageSize, total, pages = (int)Math.Ceiling((double)total / pageSize) }
        });
    }

    [HttpGet("sessions/{id}")]
    public async Task<IActionResult> GetSession(string id)
    {
        var session = await _sessionRepository.GetByIdAsync(id);
        if (session == null) return NotFound();
        return Ok(session);
    }

    [HttpGet("stats")]
    public async Task<IActionResult> GetStats()
    {
        var allSessions = await _sessionRepository.GetPagedAsync(1, 1000);

        var totalTracks = allSessions.Sum(s => s.TotalDownloaded);
        var totalRuns = allSessions.Count;
        var successRuns = allSessions.Count(s => s.Status == ParseSessionStatus.Completed);
        var lastRun = allSessions.OrderByDescending(s => s.StartedAt).FirstOrDefault();

        return Ok(new
        {
            totalTracks,
            totalRuns,
            successRuns,
            failedRuns = totalRuns - successRuns,
            lastRunAt = lastRun?.StartedAt,
            lastRunStatus = lastRun?.Status.ToString()
        });
    }
}
