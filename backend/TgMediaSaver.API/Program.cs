using Scalar.AspNetCore;
using TgMediaSaver.API.Extensions;
using TgMediaSaver.Common.Extensions;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers()
    .AddJsonOptions(o =>
        o.JsonSerializerOptions.Converters.Add(new System.Text.Json.Serialization.JsonStringEnumConverter()));
builder.Services.AddMongoDb(builder.Configuration);
builder.Services.AddApplicationServices();
builder.Services.AddSwaggerConfiguration();
builder.Services.AddOpenApi(options =>
{
    options.AddDocumentTransformer((document, _, _) =>
    {
        document.Info.Title = "TgMediaSaver API";
        document.Info.Version = "v1";
        document.Info.Description = "API для управления ботом скачивания музыки из Telegram";
        return Task.CompletedTask;
    });
});
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod());
});

var app = builder.Build();

app.UseCors();
app.MapOpenApi();
app.MapScalarApiReference(options =>
{
    options.Title = "TgMediaSaver API";
    options.OpenApiRoutePattern = "/openapi/v1.json";
});
app.MapControllers();

app.Run();
