using Microsoft.AspNetCore.Mvc;
using TgMediaSaver.Contracts.Interfaces;
using TgMediaSaver.Contracts.Models;
using TgMediaSaver.Contracts.Requests;
using TgMediaSaver.Core.Services;

namespace TgMediaSaver.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SettingsController : ControllerBase
{
    private readonly ISettingsRepository _settingsRepository;
    private readonly TelegramService _telegramService;

    public SettingsController(ISettingsRepository settingsRepository, TelegramService telegramService)
    {
        _settingsRepository = settingsRepository;
        _telegramService = telegramService;
    }

    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var settings = await _settingsRepository.GetAsync();
        if (settings == null) return Ok(new { configured = false });

        return Ok(new
        {
            configured = true,
            apiId = settings.ApiId,
            apiHash = settings.ApiHash.Length > 4 ? settings.ApiHash[..4] + "****" : "****",
            phoneNumber = settings.PhoneNumber,
            downloadPath = settings.DownloadPath,
            isAuthorized = settings.IsAuthorized,
            isProxyEnabled = settings.IsProxyEnabled,
            proxyType = settings.ProxyType.ToString(),
            proxyHost = settings.ProxyHost,
            proxyPort = settings.ProxyPort,
            proxyUsername = settings.ProxyUsername,
            proxyPasswordSet = !string.IsNullOrEmpty(settings.ProxyPassword),
            mtProtoSecret = settings.MtProtoSecret
        });
    }

    [HttpPut]
    public async Task<IActionResult> Update([FromBody] UpdateSettingsRequest request)
    {
        var settings = await _settingsRepository.GetAsync() ?? new BotSettings();
        settings.ApiId = request.ApiId;
        if (!string.IsNullOrEmpty(request.ApiHash))
        {
            settings.ApiHash = request.ApiHash;
            settings.IsAuthorized = false;
            settings.SessionData = null;
        }
        settings.PhoneNumber = request.PhoneNumber;
        settings.DownloadPath = request.DownloadPath;

        settings.IsProxyEnabled = request.IsProxyEnabled;
        settings.ProxyType = request.ProxyType;
        settings.ProxyHost = request.ProxyHost;
        settings.ProxyPort = request.ProxyPort;
        settings.ProxyUsername = request.ProxyUsername;
        if (!string.IsNullOrEmpty(request.ProxyPassword))
            settings.ProxyPassword = request.ProxyPassword;
        settings.MtProtoSecret = request.MtProtoSecret;

        await _settingsRepository.SaveAsync(settings);
        return Ok(new { success = true });
    }

    [HttpPost("authorize")]
    public async Task<IActionResult> Authorize([FromBody] AuthorizeRequest request)
    {
        try
        {
            var hash = await _telegramService.SendCodeAsync(request.PhoneNumber);
            return Ok(new { success = true, phoneCodeHash = hash });
        }
        catch (Exception ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpPost("authorize/confirm")]
    public async Task<IActionResult> ConfirmAuth([FromBody] ConfirmAuthRequest request)
    {
        try
        {
            var success = await _telegramService.ConfirmCodeAsync(request.Code, request.Password);
            return Ok(new { success });
        }
        catch (Exception ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpGet("status")]
    public async Task<IActionResult> Status()
    {
        if (_telegramService.IsAuthorized)
            return Ok(new { isAuthorized = true });

        var settings = await _settingsRepository.GetAsync();
        return Ok(new { isAuthorized = settings?.IsAuthorized ?? false });
    }

    [HttpPost("authorize/clear")]
    public async Task<IActionResult> ClearAuth()
    {
        var settings = await _settingsRepository.GetAsync();
        if (settings != null)
        {
            settings.IsAuthorized = false;
            settings.SessionData = null;
            await _settingsRepository.SaveAsync(settings);
        }
        await _telegramService.DisconnectAsync();
        return Ok(new { success = true });
    }

    [HttpGet("test-connection")]
    public async Task<IActionResult> TestConnection()
    {
        var (success, message) = await _telegramService.TestConnectionAsync();
        return Ok(new { success, message });
    }
}
