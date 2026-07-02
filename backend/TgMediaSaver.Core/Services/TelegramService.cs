using System.Net;
using System.Net.Sockets;
using Microsoft.Extensions.Logging;
using TL;
using TgMediaSaver.Contracts.Interfaces;
using TgMediaSaver.Contracts.Models;
using WTelegram;

namespace TgMediaSaver.Core.Services;

public class TelegramService : ITelegramService, IAsyncDisposable
{
    private readonly ISettingsRepository _settingsRepository;
    private readonly ILogger<TelegramService> _logger;

    private Client? _client;
    private BotSettings? _settings;
    private bool _isAuthorized;
    private MemoryStream? _sessionStream;

    private TaskCompletionSource<string>? _codeSource;
    private TaskCompletionSource<string>? _passwordSource;

    public bool IsAuthorized => _isAuthorized;

    public TelegramService(ISettingsRepository settingsRepository, ILogger<TelegramService> logger)
    {
        _settingsRepository = settingsRepository;
        _logger = logger;
        WTelegram.Helpers.Log = (lvl, str) =>
        {
            var level = lvl switch
            {
                0 => Microsoft.Extensions.Logging.LogLevel.Trace,
                1 => Microsoft.Extensions.Logging.LogLevel.Debug,
                2 => Microsoft.Extensions.Logging.LogLevel.Information,
                3 => Microsoft.Extensions.Logging.LogLevel.Warning,
                4 => Microsoft.Extensions.Logging.LogLevel.Error,
                _ => Microsoft.Extensions.Logging.LogLevel.Critical
            };
            _logger.Log(level, 0, str, null, (s, _) => s);
        };
    }

    private string? Config(string what)
    {
        return what switch
        {
            "api_id" => _settings?.ApiId.ToString(),
            "api_hash" => _settings?.ApiHash,
            "phone_number" => _settings?.PhoneNumber,
            "verification_code" => WaitForCode(),
            "password" => WaitForPassword(),
            _ => null
        };
    }

    private string? WaitForCode()
    {
        _logger.LogInformation("Waiting for verification code...");
        _codeSource = new TaskCompletionSource<string>();
        var result = _codeSource.Task.GetAwaiter().GetResult();
        _codeSource = null;
        return result;
    }

    private string? WaitForPassword()
    {
        _logger.LogInformation("Waiting for 2FA password...");
        if (_passwordSource == null) return null;
        var result = _passwordSource.Task.GetAwaiter().GetResult();
        _passwordSource = null;
        return result;
    }

    private Client CreateClient(MemoryStream session)
    {
        var client = new Client(Config, session);

        if (_settings == null || !_settings.IsProxyEnabled || _settings.ProxyType == ProxyType.None) return client;

        if (_settings.ProxyType == ProxyType.MtProto &&
            !string.IsNullOrEmpty(_settings.ProxyHost) && _settings.ProxyPort.HasValue)
        {
            var secret = string.IsNullOrEmpty(_settings.MtProtoSecret) ? "" : $"&secret={_settings.MtProtoSecret}";
            client.MTProxyUrl = $"https://t.me/proxy?server={_settings.ProxyHost}&port={_settings.ProxyPort}{secret}";
            _logger.LogInformation("MTProto proxy configured: {Host}:{Port}", _settings.ProxyHost, _settings.ProxyPort);
            return client;
        }

        if ((_settings.ProxyType == ProxyType.Http || _settings.ProxyType == ProxyType.Socks5) &&
            !string.IsNullOrEmpty(_settings.ProxyHost) && _settings.ProxyPort.HasValue)
        {
            var proxyHost = _settings.ProxyHost;
            var proxyPort = _settings.ProxyPort.Value;
            var proxyUser = _settings.ProxyUsername;
            var proxyPass = _settings.ProxyPassword;
            var proxyType = _settings.ProxyType;

            client.TcpHandler = async (host, port) =>
            {
                _logger.LogInformation("Connecting via {Type} proxy {ProxyHost}:{ProxyPort} -> {Host}:{Port}",
                    proxyType, proxyHost, proxyPort, host, port);
                return proxyType == ProxyType.Socks5
                    ? await ConnectViaSocks5Async(proxyHost, proxyPort, proxyUser, proxyPass, host, port)
                    : await ConnectViaHttpAsync(proxyHost, proxyPort, proxyUser, proxyPass, host, port);
            };
        }

        return client;
    }

    private static async Task<TcpClient> ConnectViaHttpAsync(
        string proxyHost, int proxyPort,
        string? username, string? password,
        string targetHost, int targetPort)
    {
        var tcpClient = new TcpClient();
        await tcpClient.ConnectAsync(proxyHost, proxyPort);
        var stream = tcpClient.GetStream();

        var auth = string.Empty;
        if (!string.IsNullOrEmpty(username) && !string.IsNullOrEmpty(password))
        {
            var credentials = Convert.ToBase64String(System.Text.Encoding.ASCII.GetBytes($"{username}:{password}"));
            auth = $"\r\nProxy-Authorization: Basic {credentials}";
        }

        var connectRequest = $"CONNECT {targetHost}:{targetPort} HTTP/1.1\r\nHost: {targetHost}:{targetPort}{auth}\r\n\r\n";
        var requestBytes = System.Text.Encoding.ASCII.GetBytes(connectRequest);
        await stream.WriteAsync(requestBytes);

        var buffer = new byte[4096];
        var read = await stream.ReadAsync(buffer);
        var response = System.Text.Encoding.ASCII.GetString(buffer, 0, read);

        if (!response.Contains("200"))
            throw new Exception($"HTTP proxy CONNECT failed: {response.Split('\n')[0].Trim()}");

        return tcpClient;
    }

    private static async Task<TcpClient> ConnectViaSocks5Async(
        string proxyHost, int proxyPort,
        string? username, string? password,
        string targetHost, int targetPort)
    {
        var tcpClient = new TcpClient();
        await tcpClient.ConnectAsync(proxyHost, proxyPort);
        var stream = tcpClient.GetStream();

        var useAuth = !string.IsNullOrEmpty(username) && !string.IsNullOrEmpty(password);
        await stream.WriteAsync(useAuth ? new byte[] { 5, 2, 0, 2 } : new byte[] { 5, 1, 0 });

        var response = new byte[2];
        await stream.ReadExactlyAsync(response);

        if (response[0] != 5)
            throw new Exception("Invalid SOCKS5 response");

        if (response[1] == 2)
        {
            if (!useAuth)
                throw new Exception("SOCKS5 proxy requires authentication");

            var user = System.Text.Encoding.UTF8.GetBytes(username!);
            var pass = System.Text.Encoding.UTF8.GetBytes(password!);
            var authMsg = new byte[3 + user.Length + pass.Length];
            authMsg[0] = 1;
            authMsg[1] = (byte)user.Length;
            user.CopyTo(authMsg, 2);
            authMsg[2 + user.Length] = (byte)pass.Length;
            pass.CopyTo(authMsg, 3 + user.Length);
            await stream.WriteAsync(authMsg);

            var authResp = new byte[2];
            await stream.ReadExactlyAsync(authResp);
            if (authResp[1] != 0)
                throw new Exception("SOCKS5 authentication failed");
        }
        else if (response[1] != 0)
        {
            throw new Exception($"SOCKS5 no acceptable auth method (got {response[1]})");
        }

        var hostBytes = System.Text.Encoding.ASCII.GetBytes(targetHost);
        var request = new byte[7 + hostBytes.Length];
        request[0] = 5;
        request[1] = 1;
        request[2] = 0;
        request[3] = 3;
        request[4] = (byte)hostBytes.Length;
        hostBytes.CopyTo(request, 5);
        request[5 + hostBytes.Length] = (byte)(targetPort >> 8);
        request[6 + hostBytes.Length] = (byte)(targetPort & 0xFF);
        await stream.WriteAsync(request);

        var connResp = new byte[10];
        await stream.ReadExactlyAsync(connResp);
        if (connResp[1] != 0)
            throw new Exception($"SOCKS5 connection failed with code {connResp[1]}");

        return tcpClient;
    }

    public async Task<bool> ConnectAsync()
    {
        try
        {
            _settings = await _settingsRepository.GetAsync();
            if (_settings == null || _settings.ApiId == 0 || string.IsNullOrEmpty(_settings.ApiHash))
            {
                _logger.LogWarning("Telegram settings not configured");
                return false;
            }

            if (!_settings.IsAuthorized || string.IsNullOrEmpty(_settings.SessionData))
            {
                _logger.LogWarning("Telegram not authorized yet — use Settings to authorize first");
                return false;
            }

            if (_client != null)
            {
                await _client.DisposeAsync();
                _client = null;
                _sessionStream?.Dispose();
                _sessionStream = null;
            }

            var sessionBytes = Convert.FromBase64String(_settings.SessionData);
            _sessionStream = new MemoryStream(sessionBytes.Length + 1024);
            _sessionStream.Write(sessionBytes);
            _sessionStream.Position = 0;

            _client = CreateClient(_sessionStream);

            var user = await _client.LoginUserIfNeeded();
            if (user != null)
            {
                _isAuthorized = true;
                _logger.LogInformation("Telegram connected as {User}", user.username ?? user.first_name);
                await PersistSessionAsync();
            }

            return _isAuthorized;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to connect to Telegram");
            return false;
        }
    }

    public async Task<(bool Success, string Message)> TestConnectionAsync()
    {
        const string telegramHost = "149.154.167.51";
        const int telegramPort = 443;
        using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(10));

        try
        {
            _settings = await _settingsRepository.GetAsync();
            if (_settings == null || _settings.ApiId == 0 || string.IsNullOrEmpty(_settings.ApiHash))
                return (false, "Settings not configured: API ID and API Hash are required.");

            if (_settings.IsProxyEnabled && _settings.ProxyType != ProxyType.None &&
                !string.IsNullOrEmpty(_settings.ProxyHost) && _settings.ProxyPort.HasValue)
            {
                var proxyLabel = $"{_settings.ProxyType} {_settings.ProxyHost}:{_settings.ProxyPort}";
                TcpClient? tcp = null;
                try
                {
                    tcp = _settings.ProxyType switch
                    {
                        ProxyType.Http => await ConnectViaHttpAsync(
                            _settings.ProxyHost, _settings.ProxyPort.Value,
                            _settings.ProxyUsername, _settings.ProxyPassword,
                            telegramHost, telegramPort),
                        ProxyType.Socks5 => await ConnectViaSocks5Async(
                            _settings.ProxyHost, _settings.ProxyPort.Value,
                            _settings.ProxyUsername, _settings.ProxyPassword,
                            telegramHost, telegramPort),
                        ProxyType.MtProto => throw new Exception("MTProto proxy validation requires a full connection — will be tested on parser start."),
                        _ => throw new Exception("Unknown proxy type")
                    };
                    tcp.Dispose();
                    return (true, $"OK — connected to Telegram via {proxyLabel}");
                }
                catch (Exception ex)
                {
                    tcp?.Dispose();
                    return (false, $"Proxy connection failed ({proxyLabel}): {ex.Message}");
                }
            }
            else
            {
                using var tcp = new TcpClient();
                await tcp.ConnectAsync(telegramHost, telegramPort, cts.Token);
                return (true, "OK — connected to Telegram directly (no proxy)");
            }
        }
        catch (OperationCanceledException)
        {
            return (false, "Connection timed out (10 sec). Check your network or proxy settings.");
        }
        catch (Exception ex)
        {
            return (false, $"Connection failed: {ex.Message}");
        }
    }


    public async Task<string> SendCodeAsync(string phoneNumber)
    {
        _settings = await _settingsRepository.GetAsync();
        if (_settings == null) throw new InvalidOperationException("Settings not configured");

        _settings.PhoneNumber = phoneNumber;
        _settings.IsAuthorized = false;
        _settings.SessionData = null;
        await _settingsRepository.SaveAsync(_settings);

        if (_client != null)
        {
            await _client.DisposeAsync();
            _client = null;
        }
        _sessionStream?.Dispose();
        _sessionStream = new MemoryStream(4096);

        _isAuthorized = false;
        _client = CreateClient(_sessionStream);

        _ = Task.Run(async () =>
        {
            try
            {
                var user = await _client.LoginUserIfNeeded();
                if (user != null)
                {
                    _isAuthorized = true;
                    _settings.IsAuthorized = true;
                    await PersistSessionAsync();
                    await _settingsRepository.SaveAsync(_settings);
                    _logger.LogInformation("Authorized as {User}", user.username ?? user.first_name);
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Authorization flow failed");
                _codeSource?.TrySetException(ex);
                _passwordSource?.TrySetException(ex);
            }
        });

        await Task.Delay(2000);
        return "pending_code";
    }

    public Task<bool> ConfirmCodeAsync(string code, string? password = null)
    {
        if (!string.IsNullOrEmpty(password))
        {
            _passwordSource = new TaskCompletionSource<string>();
        }

        _codeSource?.TrySetResult(code);

        if (!string.IsNullOrEmpty(password))
        {
            Task.Delay(500).ContinueWith(_ => _passwordSource?.TrySetResult(password));
        }

        return Task.FromResult(true);
    }

    public async Task<Messages_MessagesBase?> GetChannelHistoryAsync(InputPeer peer, int offset = 0, DateTime? offsetDate = null)
    {
        if (_client == null || !_isAuthorized) return null;
        return await _client.Messages_GetHistory(peer, add_offset: offset, limit: 100,
            offset_date: offsetDate?.ToUniversalTime() ?? default);
    }

    public async Task<InputPeer?> ResolvePeerAsync(string username)
    {
        if (_client == null || !_isAuthorized) return null;
        try
        {
            var resolved = await _client.Contacts_ResolveUsername(username.TrimStart('@'));
            return resolved.UserOrChat switch
            {
                Channel channel => new InputPeerChannel(channel.id, channel.access_hash),
                Chat chat => new InputPeerChat(chat.id),
                User user => new InputPeerUser(user.id, user.access_hash),
                _ => null
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to resolve peer {Username}", username);
            return null;
        }
    }

    public async Task<byte[]?> DownloadDocumentAsync(Document document, CancellationToken cancellationToken = default)
    {
        if (_client == null || !_isAuthorized) return null;
        using var ms = new MemoryStream();

        var downloadTask = _client.DownloadFileAsync(document, ms);
        var cancelTask = Task.Delay(Timeout.Infinite, cancellationToken);

        var completed = await Task.WhenAny(downloadTask, cancelTask);
        if (completed == cancelTask)
        {
            cancellationToken.ThrowIfCancellationRequested();
        }

        await downloadTask;
        return ms.ToArray();
    }

    public Task DisconnectAsync()
    {
        _client?.Dispose();
        _client = null;
        _isAuthorized = false;
        return Task.CompletedTask;
    }

    private async Task PersistSessionAsync()
    {
        if (_sessionStream == null || _settings == null) return;
        var data = _sessionStream.ToArray();
        if (data.Length > 0)
        {
            _settings.SessionData = Convert.ToBase64String(data);
            await _settingsRepository.SaveAsync(_settings);
            _logger.LogInformation("Session persisted ({Bytes} bytes)", data.Length);
        }
    }

    public async ValueTask DisposeAsync()
    {
        await PersistSessionAsync();
        if (_client != null)
            await _client.DisposeAsync();
        _sessionStream?.Dispose();
    }
}
