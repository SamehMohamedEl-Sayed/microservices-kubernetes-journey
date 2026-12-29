using Microsoft.EntityFrameworkCore;

namespace Orderly.Catalog.Api;

public sealed class Product
{
    public Guid Id { get; init; }
    public required string Sku { get; init; }
    public required string Name { get; set; }
    public decimal Price { get; set; }
}

public sealed class CatalogDbContext(DbContextOptions<CatalogDbContext> options) : DbContext(options)
{
    public DbSet<Product> Products => Set<Product>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Product>(e =>
        {
            e.ToTable("products");
            e.HasKey(p => p.Id);
            e.HasIndex(p => p.Sku).IsUnique();
            e.Property(p => p.Price).HasPrecision(12, 2);
        });
    }

    // Stable IDs so labs and scripts can reference products directly.
    public static readonly Product[] Seed =
    [
        new() { Id = Guid.Parse("11111111-0000-0000-0000-000000000001"), Sku = "KB-001", Name = "Mechanical keyboard", Price = 89.00m },
        new() { Id = Guid.Parse("11111111-0000-0000-0000-000000000002"), Sku = "MS-001", Name = "Wireless mouse", Price = 39.50m },
        new() { Id = Guid.Parse("11111111-0000-0000-0000-000000000003"), Sku = "MN-027", Name = "27\" 4K monitor", Price = 329.00m },
        new() { Id = Guid.Parse("11111111-0000-0000-0000-000000000004"), Sku = "HS-001", Name = "Noise-cancelling headset", Price = 149.00m },
        new() { Id = Guid.Parse("11111111-0000-0000-0000-000000000005"), Sku = "DK-001", Name = "USB-C dock", Price = 119.90m },
    ];

    public static async Task EnsureSeededAsync(IServiceProvider services)
    {
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<CatalogDbContext>();
        await db.Database.EnsureCreatedAsync();
        if (!await db.Products.AnyAsync())
        {
            db.Products.AddRange(Seed);
            await db.SaveChangesAsync();
        }
    }
}
