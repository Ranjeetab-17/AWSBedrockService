using Amazon;
using Amazon.Bedrock;
using Amazon.Bedrock.Model;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();
builder.Services.AddSingleton<IAmazonBedrock>(_ =>
{
    var region = builder.Configuration["AWS:Region"];
    return string.IsNullOrWhiteSpace(region)
        ? new AmazonBedrockClient()
        : new AmazonBedrockClient(RegionEndpoint.GetBySystemName(region));
});

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

var summaries = new[]
{
    "Freezing", "Bracing", "Chilly", "Cool", "Mild", "Warm", "Balmy", "Hot", "Sweltering", "Scorching"
};

app.MapGet("/weatherforecast", () =>
{
    var forecast =  Enumerable.Range(1, 5).Select(index =>
        new WeatherForecast
        (
            DateOnly.FromDateTime(DateTime.Now.AddDays(index)),
            Random.Shared.Next(-20, 55),
            summaries[Random.Shared.Next(summaries.Length)]
        ))
        .ToArray();
    return forecast;
})
.WithName("GetWeatherForecast");

app.MapGet("/api/bedrock/models", async (IAmazonBedrock bedrock, CancellationToken cancellationToken) =>
{
    var response = await bedrock.ListFoundationModelsAsync(
        new ListFoundationModelsRequest(),
        cancellationToken);

    return Results.Ok(response.ModelSummaries);
})
.WithName("GetBedrockModels");

app.Run();

record WeatherForecast(DateOnly Date, int TemperatureC, string? Summary)
{
    public int TemperatureF => 32 + (int)(TemperatureC / 0.5556);
}
