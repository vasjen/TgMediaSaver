FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY TgMediaSaver.Contracts/TgMediaSaver.Contracts.csproj TgMediaSaver.Contracts/
COPY TgMediaSaver.Common/TgMediaSaver.Common.csproj TgMediaSaver.Common/
COPY TgMediaSaver.Core/TgMediaSaver.Core.csproj TgMediaSaver.Core/
COPY TgMediaSaver.API/TgMediaSaver.API.csproj TgMediaSaver.API/

RUN dotnet restore TgMediaSaver.API/TgMediaSaver.API.csproj --no-cache

COPY . .

RUN dotnet publish TgMediaSaver.API/TgMediaSaver.API.csproj -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish .

ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production

EXPOSE 8080

ENTRYPOINT ["dotnet", "TgMediaSaver.API.dll"]
