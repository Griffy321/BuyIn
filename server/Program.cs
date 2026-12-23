using BuyIn.Api.Players;
using BuyIn.Api.Sessions;
using BuyIn.Data.Config;
using BuyIn.Features.Player;
using BuyIn.Features.PlayerRepository;
using BuyIn.Features.SessionRepository;
using Amazon.Lambda.AspNetCoreServer.Hosting;


var builder = WebApplication.CreateBuilder(args); 
builder.Services.AddProblemDetails();
builder.Services.AddAWSLambdaHosting(LambdaEventSource.HttpApi);
var app = builder.Build();
app.UseExceptionHandler();
app.UseStatusCodePages();

// #~#~ comment these out
// Setup.CreateTable(PlayerData.DbName, PlayerData.TableName, typeof(Player), nameof(Player.PlayerId));
// Setup.RunSchema(SessionData.DbName, "sessions.sql");

app.MapPlayerEndpoints();
app.MapSessionEndpoints();

app.Run();
