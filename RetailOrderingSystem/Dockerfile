
# Stage 1: Build application
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build

WORKDIR /src

COPY ["RetailOrderingSystem.API/RetailOrderingSystem.API.csproj", "RetailOrderingSystem.API/"]
COPY ["RetailOrderingSystem.Core/RetailOrderingSystem.Core.csproj", "RetailOrderingSystem.Core/"]

RUN dotnet restore "RetailOrderingSystem.API/RetailOrderingSystem.API.csproj"

COPY . .

WORKDIR /src/RetailOrderingSystem.API

RUN dotnet publish "RetailOrderingSystem.API.csproj" -c Release -o /app/publish /p:UseAppHost=false

# Stage 2: Run application
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final

WORKDIR /app

COPY --from=build /app/publish .

ENV ASPNETCORE_URLS=http://+:8080

EXPOSE 8080

ENTRYPOINT ["dotnet", "RetailOrderingSystem.API.dll"]
