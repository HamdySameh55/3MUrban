using System.Text;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using ThreeMUrban.API.Authorization;
using ThreeMUrban.API.Middleware;
using ThreeMUrban.Application.Admin.Interfaces;
using ThreeMUrban.Application.Auth;
using ThreeMUrban.Application.Carts.Interfaces;
using ThreeMUrban.Application.Catalog.Interfaces;
using ThreeMUrban.Application.Orders.Interfaces;
using ThreeMUrban.Infrastructure.Admin;
using ThreeMUrban.Infrastructure.Auth;
using ThreeMUrban.Infrastructure.Carts;
using ThreeMUrban.Infrastructure.Catalog;
using ThreeMUrban.Infrastructure.Data;
using ThreeMUrban.Infrastructure.Orders;

var builder = WebApplication.CreateBuilder(args);

// ── Database (SQL Server only in production API) ─────────────────────────────

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException(
        "Connection string 'DefaultConnection' is not configured. Set ConnectionStrings:DefaultConnection.");

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(connectionString));

// ── Authentication — JWT in HttpOnly cookie (A1, A2) ─────────────────────────

var jwtKey    = builder.Configuration["Jwt:Key"]      ?? throw new InvalidOperationException("Jwt:Key must be configured.");
var jwtIssuer = builder.Configuration["Jwt:Issuer"]   ?? throw new InvalidOperationException("Jwt:Issuer must be configured.");
var jwtAud    = builder.Configuration["Jwt:Audience"] ?? throw new InvalidOperationException("Jwt:Audience must be configured.");

builder.Services
    .AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme    = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer           = true,
            ValidateAudience         = true,
            ValidateLifetime         = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer              = jwtIssuer,
            ValidAudience            = jwtAud,
            IssuerSigningKey         = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ClockSkew                = TimeSpan.Zero,
        };
    });

// ── Authorization policies (A3) ───────────────────────────────────────────────

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("AdminOnly",         p => p.RequireRole("Admin"));
    options.AddPolicy("CustomerOnly",      p => p.RequireRole("Customer"));
    options.AddPolicy("AuthenticatedOnly", p => p.RequireAuthenticatedUser());
});

// ── CORS (A7) ─────────────────────────────────────────────────────────────────

var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? ["http://localhost:5173"];

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        policy
            .WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();   // Required for cookies
    });
});

// ── Forwarded Headers for reverse proxy deployment (A5, A8) ───────────────────

builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;

    // By default ASP.NET Core populates KnownProxies and KnownNetworks with loopback.
    // Explicitly bind any configured trusted proxies or networks from configuration:
    var knownProxies = builder.Configuration.GetSection("ForwardedHeaders:KnownProxies").Get<string[]>();
    if (knownProxies is { Length: > 0 })
    {
        foreach (var proxy in knownProxies)
        {
            if (System.Net.IPAddress.TryParse(proxy, out var ip))
                options.KnownProxies.Add(ip);
        }
    }

    var knownNetworks = builder.Configuration.GetSection("ForwardedHeaders:KnownNetworks").Get<string[]>();
    if (knownNetworks is { Length: > 0 })
    {
        foreach (var network in knownNetworks)
        {
            var parts = network.Split('/');
            if (parts.Length == 2 &&
                System.Net.IPAddress.TryParse(parts[0], out var prefix) &&
                int.TryParse(parts[1], out var prefixLength))
            {
                options.KnownNetworks.Add(new IPNetwork(prefix, prefixLength));
            }
        }
    }
});

// ── Rate limiting by IP (A5) ──────────────────────────────────────────────────

builder.Services.AddRateLimiter(options =>
{
    var permitLimit   = int.TryParse(builder.Configuration["RateLimit:Auth:PermitLimit"], out var p) ? p : 10;
    var windowMinutes = int.TryParse(builder.Configuration["RateLimit:Auth:WindowMinutes"], out var w) ? w : 1;

    options.AddPolicy("AuthByIp", httpContext =>
    {
        var clientIp = httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        return RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: clientIp,
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit          = permitLimit,
                Window               = TimeSpan.FromMinutes(windowMinutes),
                QueueLimit           = 0,
                QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
            });
    });

    options.OnRejected = async (context, token) =>
    {
        context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
        await context.HttpContext.Response.WriteAsJsonAsync(new
        {
            code    = "RATE_LIMIT_EXCEEDED",
            message = "Too many requests. Please try again later.",
        }, token);
    };
});

// ── Application services & Resource ownership foundation (A2, A3, A5/A6) ──────

builder.Services.AddSingleton<IFailedLoginTracker, InMemoryFailedLoginTracker>();
builder.Services.AddScoped<IAuthService,          AuthService>();
builder.Services.AddScoped<IJwtTokenService,      JwtTokenService>();
builder.Services.AddScoped<IAdminBootstrapService, AdminBootstrapService>();
builder.Services.AddScoped<AccountStatusValidator>();
builder.Services.AddScoped<IResourceOwnershipService, ResourceOwnershipService>();
builder.Services.AddScoped<IAuthorizationHandler, ResourceOwnerAuthorizationHandler>();
builder.Services.AddScoped<IProductService, ProductService>();
builder.Services.AddScoped<ICategoryService, CategoryService>();
builder.Services.AddScoped<ISizeService, SizeService>();
// Image storage: Cloudinary if configured, otherwise local filesystem (dev).
builder.Services.AddScoped<IImageStorageService>(sp =>
{
    var config = sp.GetRequiredService<IConfiguration>();
    var cloudName = config["Cloudinary:CloudName"];
    var apiKey = config["Cloudinary:ApiKey"];
    var apiSecret = config["Cloudinary:ApiSecret"];

    if (!string.IsNullOrWhiteSpace(cloudName) && !string.IsNullOrWhiteSpace(apiKey) && !string.IsNullOrWhiteSpace(apiSecret))
    {
        return new CloudinaryImageStorageService(cloudName, apiKey, apiSecret);
    }

    var env = sp.GetRequiredService<IWebHostEnvironment>();
    var webRoot = env.WebRootPath ?? Path.Combine(env.ContentRootPath, "wwwroot");
    var uploadDir = Path.Combine(webRoot, "images", "products");
    return new LocalImageStorageService(uploadDir);
});
builder.Services.AddScoped<IProductImageService, ProductImageService>();
builder.Services.AddScoped<ICartService, CartService>();
builder.Services.AddScoped<IWishlistService, WishlistService>();
builder.Services.AddScoped<IOrderService, OrderService>();
builder.Services.Configure<FormspreeOptions>(builder.Configuration.GetSection(FormspreeOptions.SectionName));
var formspreeTimeoutSeconds = int.TryParse(builder.Configuration["Formspree:TimeoutSeconds"], out var configuredTimeout)
    ? configuredTimeout
    : 10;
builder.Services.AddHttpClient<IOrderNotificationService, FormspreeOrderNotificationService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(Math.Clamp(formspreeTimeoutSeconds, 1, 30));
});
builder.Services.AddScoped<IStoreSettingService, StoreSettingService>();
builder.Services.AddScoped<IShippingMethodService, ShippingMethodService>();
builder.Services.AddScoped<IAdminUserService, AdminUserService>();
builder.Services.AddScoped<IDashboardService, DashboardService>();
builder.Services.AddScoped<ThreeMUrban.Application.CMS.Interfaces.ICmsService, ThreeMUrban.Infrastructure.CMS.CmsService>();

// ── MVC + OpenAPI ─────────────────────────────────────────────────────────────

builder.Services.AddControllers();
builder.Services.AddOpenApi();

// ─────────────────────────────────────────────────────────────────────────────

var app = builder.Build();

// ── Admin bootstrap & Catalog seed (B8, A2) ──────────────────────────────────

using (var scope = app.Services.CreateScope())
{
    var bootstrap = scope.ServiceProvider.GetRequiredService<IAdminBootstrapService>();
    await bootstrap.RunAsync();

    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await CatalogDataSeeder.SeedAsync(db);
}

// ── Middleware pipeline ───────────────────────────────────────────────────────

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

// Forwarded headers must execute before HttpsRedirection and RateLimiter
app.UseForwardedHeaders();

// A8: HTTPS enforcement (redirect in all envs; HSTS in non-dev)
app.UseHttpsRedirection();
if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
}

// A7: CORS before auth/routing
app.UseCors("FrontendPolicy");

// A5: Rate limiting
app.UseRateLimiter();

// D4: locally stored product images served from wwwroot
app.UseStaticFiles();

// Cookie→Bearer adapter (must run before UseAuthentication)
app.UseMiddleware<CookieTokenReaderMiddleware>();

app.UseAuthentication();
app.UseAuthorization();

// A1: CSRF validation for authenticated state-changing requests
app.UseMiddleware<CsrfValidationMiddleware>();

app.MapControllers();

// Health check endpoint for container orchestration
app.MapGet("/health", () => Results.Ok(new { status = "healthy", timestamp = DateTime.UtcNow }));

app.Run();

/// <summary>Marker class for integration-test factory.</summary>
public partial class Program { }
