# Bedrock Model Atlas

An Angular catalog for exploring foundation models returned by the AWS Bedrock API. The interface supports searching by model or provider, filtering by provider and modality, refreshing the catalog, and viewing model capabilities.

## Run locally

From the `AWSGenAIService` directory, start the ASP.NET API in one terminal:

```powershell
dotnet run
```

From the same directory in another terminal, start the Angular app:

```powershell
cd client
npm.cmd start
```

Open `http://localhost:4200`. The Angular development server proxies `/api` requests to `http://localhost:5215`, where the API exposes `GET /api/bedrock/models`. Configure the AWS region and credentials for the API using the standard AWS SDK configuration.

## Build

```powershell
npm.cmd run build
```
