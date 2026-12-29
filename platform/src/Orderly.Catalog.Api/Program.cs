using Microsoft.EntityFrameworkCore;
using Orderly.Catalog.Api;

// Catalog owns product data and prices. Nobody else reads its database (see ADR-0001, Week 1).
var builder = WebApplication.CreateBuilder(args);
builder.AddServiceDefaults();

var cs = builder.Configuration.GetConnectionString("CatalogDb")
         ?? throw new InvalidOperationException("ConnectionStrings:CatalogDb missing. Run scripts/setup.ps1.");
builder.Services.AddDbContext<CatalogDbContext>(o => o.UseNpgsql(cs));
builder.Services.AddHealthChecks().AddNpgSql(cs, name: "catalog-db");

var app = builder.Build();

await CatalogDbContext.EnsureSeededAsync(app.Services);   // Week 1 shortcut: migrations arrive in Week 6/10

app.UseChaos();
app.MapDefaultEndpoints();

app.MapGet("/products", async (CatalogDbContext db, CancellationToken ct) =>
    await db.Products.AsNoTracking().OrderBy(p => p.Sku).ToListAsync(ct));

app.MapGet("/products/{id:guid}", async (Guid id, CatalogDbContext db, CancellationToken ct) =>
    await db.Products.AsNoTracking().FirstOrDefaultAsync(p => p.Id == id, ct) is { } p
        ? Results.Ok(p)
        : Results.NotFound());

app.Run();
