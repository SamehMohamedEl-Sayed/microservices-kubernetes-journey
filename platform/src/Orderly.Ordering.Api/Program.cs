using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Orderly.Ordering.Api;

var builder = WebApplication.CreateBuilder(args);
builder.AddServiceDefaults();

var cs = builder.Configuration.GetConnectionString("OrderingDb")
         ?? throw new InvalidOperationException("ConnectionStrings:OrderingDb missing. Run scripts/setup.ps1.");
builder.Services.AddDbContext<OrderingDbContext>(o => o.UseNpgsql(cs));
builder.Services.AddHealthChecks().AddNpgSql(cs, name: "ordering-db");
builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));

builder.Services.AddHttpClient<CatalogClient>(c =>
{
    c.BaseAddress = new Uri(builder.Configuration["Services:Catalog"] ?? "http://localhost:8081");
    c.Timeout = TimeSpan.FromSeconds(10);   // Week 5: why a single fixed timeout is not a strategy
});

var app = builder.Build();
await OrderingDbContext.EnsureCreatedAsync(app.Services);

app.UseChaos();
app.MapDefaultEndpoints();

app.MapGet("/orders/{id:guid}", async (Guid id, OrderingDbContext db, CancellationToken ct) =>
    await db.Orders.AsNoTracking().Include(o => o.Lines).FirstOrDefaultAsync(o => o.Id == id, ct) is { } o
        ? Results.Ok(o)
        : Results.NotFound());

// ---------------------------------------------------------------------------------------------
// POST /orders with an Idempotency-Key header.
//
// ⚠ LAB W1-L2: this implementation is intentionally NAIVE. It has (at least) two correctness bugs
//   that only show up under concurrency or partial failure. Run scripts/lab-w1-duplicate-submit.ps1,
//   observe, explain the bugs in weeks/week-01/README.md terms, then fix them. Don't peek at Week 3's
//   Inbox pattern yet: the fix here should use only Postgres.
// ---------------------------------------------------------------------------------------------
app.MapPost("/orders", async (
    [FromHeader(Name = "Idempotency-Key")] string? idempotencyKey,
    PlaceOrderRequest request,
    OrderingDbContext db,
    CatalogClient catalog,
    CancellationToken ct) =>
{
    if (string.IsNullOrWhiteSpace(idempotencyKey) || idempotencyKey.Length > 100)
        return Results.Problem("Idempotency-Key header (1-100 chars) is required", statusCode: 400);
    if (request.Lines is not { Count: > 0 } || request.Lines.Any(l => l.Quantity <= 0))
        return Results.Problem("At least one line with quantity > 0 is required", statusCode: 400);

    var requestHash = Hash(request);

    // 1. Seen this key before? Replay the stored response.
    var existing = await db.IdempotencyRecords.AsNoTracking().FirstOrDefaultAsync(r => r.Key == idempotencyKey, ct);
    if (existing is not null)
    {
        if (existing.RequestHash != requestHash)
            return Results.Problem("Idempotency-Key reused with a different request body", statusCode: 422);
        return Results.Text(existing.ResponseBody ?? "", "application/json", statusCode: existing.StatusCode);
    }

    // 2. Price every line from Catalog (synchronous dependency, one call per line).
    var order = new Order { CustomerId = request.CustomerId };
    foreach (var line in request.Lines)
    {
        var product = await catalog.GetProductAsync(line.ProductId, ct);
        if (product is null) return Results.Problem($"Unknown product {line.ProductId}", statusCode: 422);
        order.Lines.Add(new OrderLine { ProductId = product.Id, Sku = product.Sku, Quantity = line.Quantity, UnitPrice = product.Price });
    }
    order.Total = order.Lines.Sum(l => l.UnitPrice * l.Quantity);

    // 3. Save the order.
    db.Orders.Add(order);
    await db.SaveChangesAsync(ct);

    // (simulates real work between the two writes so the race window is visible in the lab)
    await Task.Delay(50, ct);

    // 4. Save the idempotency record.
    var body = JsonSerializer.Serialize(new { orderId = order.Id, status = order.Status.ToString(), order.Total }, JsonSerializerOptions.Web);
    db.IdempotencyRecords.Add(new IdempotencyRecord
    {
        Key = idempotencyKey, RequestHash = requestHash, OrderId = order.Id, StatusCode = 201, ResponseBody = body
    });
    await db.SaveChangesAsync(ct);

    return Results.Text(body, "application/json", statusCode: 201);
});

app.MapGet("/orders", async (OrderingDbContext db, string? customerId, CancellationToken ct) =>
    await db.Orders.AsNoTracking()
        .Where(o => customerId == null || o.CustomerId == customerId)
        .OrderByDescending(o => o.CreatedAt).Take(50)
        .Select(o => new { o.Id, o.CustomerId, o.Status, o.Total, o.CreatedAt })
        .ToListAsync(ct));

app.Run();

static string Hash(PlaceOrderRequest r) =>
    Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(r))));

public sealed record PlaceOrderRequest(string CustomerId, List<PlaceOrderLine> Lines);
public sealed record PlaceOrderLine(Guid ProductId, int Quantity);
