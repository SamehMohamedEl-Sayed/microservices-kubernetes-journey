using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Logging;
using OpenTelemetry;
using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;

namespace Microsoft.Extensions.Hosting;

/// <summary>
/// Cross-cutting defaults for every Orderly service. Deliberately small in Week 1:
/// resilience (Week 5), auth (Week 2) and richer telemetry (Week 9) are added as you learn them.
/// </summary>
public static class ServiceDefaultsExtensions
{
    public static TBuilder AddServiceDefaults<TBuilder>(this TBuilder builder) where TBuilder : IHostApplicationBuilder
    {
        builder.AddLocalDevSettings();
        builder.ConfigureOpenTelemetry();

        builder.Services.AddHealthChecks()
            // "live" = the process can serve requests. Never put dependencies here (Week 7: why).
            .AddCheck("self", () => HealthCheckResult.Healthy(), tags: ["live"]);

        builder.Services.AddProblemDetails();
        builder.Services.AddSingleton<ChaosSettings>();
        return builder;
    }

    /// <summary>Loads platform/appsettings.Local.json (written by scripts/setup.ps1) when running on the host.</summary>
    private static void AddLocalDevSettings(this IHostApplicationBuilder builder)
    {
        if (!builder.Environment.IsDevelopment()) return;
        var dir = new DirectoryInfo(builder.Environment.ContentRootPath);
        for (var i = 0; i < 6 && dir is not null; i++, dir = dir.Parent)
        {
            var candidate = Path.Combine(dir.FullName, "appsettings.Local.json");
            if (!File.Exists(candidate)) continue;
            // Lowest priority (index 0): appsettings.json, env vars and command line all still win.
            builder.Configuration.Sources.Insert(0, new Microsoft.Extensions.Configuration.Json.JsonConfigurationSource
            {
                FileProvider = new Microsoft.Extensions.FileProviders.PhysicalFileProvider(dir.FullName),
                Path = "appsettings.Local.json",
                Optional = true,
            });
            return;
        }
    }

    private static void ConfigureOpenTelemetry(this IHostApplicationBuilder builder)
    {
        var serviceName = builder.Configuration["OTEL_SERVICE_NAME"] ?? builder.Environment.ApplicationName;

        builder.Logging.AddOpenTelemetry(o =>
        {
            o.IncludeFormattedMessage = true;
            o.IncludeScopes = true;
        });

        var otel = builder.Services.AddOpenTelemetry()
            .ConfigureResource(r => r.AddService(serviceName))
            .WithMetrics(m => m
                .AddAspNetCoreInstrumentation()
                .AddHttpClientInstrumentation()
                .AddRuntimeInstrumentation())
            .WithTracing(t => t
                .AddAspNetCoreInstrumentation(o =>
                    o.Filter = ctx => !ctx.Request.Path.StartsWithSegments("/health"))
                .AddHttpClientInstrumentation()
                .AddSource("Npgsql"));

        // Export only when an endpoint is configured (compose/K8s set it; host runs can set
        // OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:14317 after `infra-up.ps1 -Observability`).
        if (!string.IsNullOrWhiteSpace(builder.Configuration["OTEL_EXPORTER_OTLP_ENDPOINT"]))
            otel.UseOtlpExporter();
    }

    /// <summary>/health/live (process only) and /health/ready (process + dependencies).</summary>
    public static WebApplication MapDefaultEndpoints(this WebApplication app)
    {
        app.MapHealthChecks("/health/live", new HealthCheckOptions { Predicate = r => r.Tags.Contains("live") });
        app.MapHealthChecks("/health/ready");

        if (app.Environment.IsDevelopment())
            app.MapChaosEndpoints();

        return app;
    }
}
