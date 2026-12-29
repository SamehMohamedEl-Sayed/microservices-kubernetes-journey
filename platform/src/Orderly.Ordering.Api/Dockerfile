# Week 1 baseline multi-stage image. Week 6 hardens it (chiseled base, non-root, layer caching, SBOM, size budget).
# Build context: platform/   e.g.  docker build -f src/Orderly.Ordering.Api/Dockerfile -t orderly/ordering:dev .
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY global.json nuget.config Directory.Build.props ./
COPY src/Orderly.ServiceDefaults/Orderly.ServiceDefaults.csproj src/Orderly.ServiceDefaults/
COPY src/Orderly.Ordering.Api/Orderly.Ordering.Api.csproj src/Orderly.Ordering.Api/
RUN dotnet restore src/Orderly.Ordering.Api/Orderly.Ordering.Api.csproj
COPY src/ src/
RUN dotnet publish src/Orderly.Ordering.Api/Orderly.Ordering.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=build /app .
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "Orderly.Ordering.Api.dll"]
