using Microsoft.Extensions.DependencyInjection;
using TgMediaSaver.Contracts.Interfaces;
using TgMediaSaver.Core.Background;
using TgMediaSaver.Core.Services;

namespace TgMediaSaver.API.Extensions;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddApplicationServices(this IServiceCollection services)
    {
        services.AddSingleton<IParserStateService, ParserStateService>();
        services.AddSingleton<TelegramService>();
        services.AddSingleton<ITelegramService>(sp => sp.GetRequiredService<TelegramService>());
        services.AddSingleton<ParserService>();
        services.AddSingleton<IParserService>(sp => sp.GetRequiredService<ParserService>());
        services.AddSingleton<IBeetsService, BeetsService>();
        services.AddHostedService<TelegramInitService>();

        return services;
    }
}
