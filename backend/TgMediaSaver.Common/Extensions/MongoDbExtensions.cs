using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using MongoDB.Driver;
using TgMediaSaver.Common.Repositories;
using TgMediaSaver.Contracts.Interfaces;

namespace TgMediaSaver.Common.Extensions;

public static class MongoDbExtensions
{
    public static IServiceCollection AddMongoDb(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration["MongoDB:ConnectionString"] ?? "mongodb://localhost:27017";
        var databaseName = configuration["MongoDB:DatabaseName"] ?? "tgmediasaver";

        services.AddSingleton<IMongoClient>(_ => new MongoClient(connectionString));
        services.AddSingleton(sp =>
        {
            var client = sp.GetRequiredService<IMongoClient>();
            return client.GetDatabase(databaseName);
        });

        services.AddSingleton<ISettingsRepository, SettingsRepository>();
        services.AddSingleton<ICommunityRepository, CommunityRepository>();
        services.AddSingleton<IParseSessionRepository, ParseSessionRepository>();
        services.AddSingleton<IBeetsRepository, BeetsRepository>();
        services.AddSingleton<IDownloadedTrackRepository, DownloadedTrackRepository>();

        return services;
    }
}
