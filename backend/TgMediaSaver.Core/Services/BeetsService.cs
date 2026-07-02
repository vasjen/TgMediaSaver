using Microsoft.Extensions.Logging;
using TgMediaSaver.Contracts.Interfaces;
using TgMediaSaver.Contracts.Models;

namespace TgMediaSaver.Core.Services;

public class BeetsService : IBeetsService
{
    private readonly IBeetsRepository _beetsRepository;
    private readonly ILogger<BeetsService> _logger;

    public BeetsService(IBeetsRepository beetsRepository, ILogger<BeetsService> logger)
    {
        _beetsRepository = beetsRepository;
        _logger = logger;
    }

    public async Task<BeetsRun> RunImportAsync(string path)
    {
        var run = new BeetsRun { StartedAt = DateTime.UtcNow, Status = BeetsRunStatus.Running };
        run = await _beetsRepository.CreateAsync(run);

        _ = Task.Run(async () =>
        {
            try
            {
                var result = await ExecuteBeetsAsync(path);
                run.Stdout = result.Stdout;
                run.Stderr = result.Stderr;
                run.ExitCode = result.ExitCode;
                run.Status = result.ExitCode == 0 ? BeetsRunStatus.Completed : BeetsRunStatus.Failed;
                run.FinishedAt = DateTime.UtcNow;
                await _beetsRepository.UpdateAsync(run);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Beets execution error");
                run.Status = BeetsRunStatus.Failed;
                run.Stderr = ex.Message;
                run.FinishedAt = DateTime.UtcNow;
                await _beetsRepository.UpdateAsync(run);
            }
        });

        return run;
    }

    private static async Task<(string Stdout, string Stderr, int ExitCode)> ExecuteBeetsAsync(string path)
    {
        using var process = new System.Diagnostics.Process();
        process.StartInfo = new System.Diagnostics.ProcessStartInfo
        {
            FileName = "beet",
            Arguments = $"import -q \"{path}\"",
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true
        };

        process.Start();

        var stdout = await process.StandardOutput.ReadToEndAsync();
        var stderr = await process.StandardError.ReadToEndAsync();
        await process.WaitForExitAsync();

        return (stdout, stderr, process.ExitCode);
    }
}
