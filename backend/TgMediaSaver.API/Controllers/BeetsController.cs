using Microsoft.AspNetCore.Mvc;
using TgMediaSaver.Contracts.Interfaces;
using TgMediaSaver.Contracts.Models;

namespace TgMediaSaver.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class BeetsController : ControllerBase
{
    private readonly IBeetsService _beetsService;
    private readonly IBeetsRepository _beetsRepository;
    private readonly ISettingsRepository _settingsRepository;

    public BeetsController(
        IBeetsService beetsService,
        IBeetsRepository beetsRepository,
        ISettingsRepository settingsRepository)
    {
        _beetsService = beetsService;
        _beetsRepository = beetsRepository;
        _settingsRepository = settingsRepository;
    }

    [HttpPost("run")]
    public async Task<IActionResult> Run([FromQuery] string? path = null)
    {
        if (string.IsNullOrEmpty(path))
        {
            var settings = await _settingsRepository.GetAsync();
            path = settings?.DownloadPath ?? "/music";
        }

        var run = await _beetsService.RunImportAsync(path);
        return Ok(new { runId = run.Id, message = "Beets запущен", status = run.Status.ToString() });
    }

    [HttpGet("status")]
    public async Task<IActionResult> GetStatus()
    {
        var latest = await _beetsRepository.GetLatestAsync();
        if (latest == null) return Ok(new { status = "Never run" });

        return Ok(new
        {
            id = latest.Id,
            status = latest.Status.ToString(),
            startedAt = latest.StartedAt,
            finishedAt = latest.FinishedAt,
            exitCode = latest.ExitCode
        });
    }

    [HttpGet("history")]
    public async Task<IActionResult> GetHistory([FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        var runs = await _beetsRepository.GetPagedAsync(page, pageSize);
        return Ok(runs.Select(r => new
        {
            r.Id,
            r.StartedAt,
            r.FinishedAt,
            status = r.Status.ToString(),
            r.ExitCode,
            r.Stdout,
            r.Stderr
        }));
    }
}
