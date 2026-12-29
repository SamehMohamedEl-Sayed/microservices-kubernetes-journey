using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;

namespace Microsoft.Extensions.Hosting;

/// <summary>
/// Development-only fault injection used by the "Break it" labs.
///   POST /chaos?delayMs=2000&amp;errorRate=0.3   inject latency and/or 503s into every non-health request
///   DELETE /chaos                            back to normal
///   GET /chaos                               current settings
/// Week 5 replaces this with Toxiproxy (network-level faults) and Polly's chaos strategies.
/// </summary>
public sealed class ChaosSettings
{
    public volatile int DelayMs;
    private double _errorRate;
    public double ErrorRate { get => Volatile.Read(ref _errorRate); set => Volatile.Write(ref _errorRate, value); }
}

public static class ChaosExtensions
{
    public static IApplicationBuilder UseChaos(this IApplicationBuilder app) => app.Use(async (ctx, next) =>
    {
        var path = ctx.Request.Path;
        if (path.StartsWithSegments("/health") || path.StartsWithSegments("/chaos")) { await next(); return; }

        var chaos = ctx.RequestServices.GetRequiredService<ChaosSettings>();
        if (chaos.DelayMs > 0) await Task.Delay(chaos.DelayMs, ctx.RequestAborted);
        if (chaos.ErrorRate > 0 && Random.Shared.NextDouble() < chaos.ErrorRate)
        {
            ctx.Response.StatusCode = StatusCodes.Status503ServiceUnavailable;
            await ctx.Response.WriteAsync("chaos: injected failure");
            return;
        }
        await next();
    });

    internal static void MapChaosEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/chaos", (ChaosSettings c) => new { c.DelayMs, c.ErrorRate });
        app.MapPost("/chaos", (ChaosSettings c, int? delayMs, double? errorRate) =>
        {
            c.DelayMs = Math.Max(0, delayMs ?? 0);
            c.ErrorRate = Math.Clamp(errorRate ?? 0, 0, 1);
            return Results.Ok(new { c.DelayMs, c.ErrorRate });
        });
        app.MapDelete("/chaos", (ChaosSettings c) => { c.DelayMs = 0; c.ErrorRate = 0; return Results.NoContent(); });
    }
}
