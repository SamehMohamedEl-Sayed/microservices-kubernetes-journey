// Orderly API Gateway (YARP). Week 1: pure routing. It grows into the edge concern owner:
// Week 2 auth, Week 5 rate limiting, Week 8 compared against Gateway API, Week 9 trace propagation.
var builder = WebApplication.CreateBuilder(args);
builder.AddServiceDefaults();

builder.Services.AddReverseProxy()
    .LoadFromConfig(builder.Configuration.GetSection("ReverseProxy"));

var app = builder.Build();

app.MapDefaultEndpoints();
app.MapGet("/", () => Results.Ok(new
{
    service = "orderly-gateway",
    routes = new[] { "/catalog/products", "/catalog/products/{id}", "POST /ordering/orders", "/ordering/orders/{id}" }
}));
app.MapReverseProxy();

app.Run();
