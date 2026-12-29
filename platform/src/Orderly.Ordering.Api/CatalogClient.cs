using System.Net;

namespace Orderly.Ordering.Api;

public sealed record CatalogProduct(Guid Id, string Sku, string Name, decimal Price);

/// <summary>
/// Synchronous REST dependency on Catalog. Week 1 "Break it" makes this the weak point
/// (temporal coupling). Week 2 replaces it with a batched gRPC call; Week 5 wraps it in resilience.
/// </summary>
public sealed class CatalogClient(HttpClient http)
{
    public async Task<CatalogProduct?> GetProductAsync(Guid id, CancellationToken ct)
    {
        using var response = await http.GetAsync($"/products/{id}", ct);
        if (response.StatusCode == HttpStatusCode.NotFound) return null;
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<CatalogProduct>(ct);
    }
}
