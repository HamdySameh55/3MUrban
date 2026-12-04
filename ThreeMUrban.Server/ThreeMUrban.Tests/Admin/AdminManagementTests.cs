using System.Net;
using System.Net.Http.Json;
using System.Text.RegularExpressions;
using ThreeMUrban.Application.Admin.DTOs;
using ThreeMUrban.Application.Catalog.DTOs;
using ThreeMUrban.Core.Enums;
using ThreeMUrban.Tests.Infrastructure;
using Xunit;

namespace ThreeMUrban.Tests.Admin;

public class AdminManagementTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public AdminManagementTests(TestWebApplicationFactory factory)
    {
        _factory = factory;
    }

    private static string? ExtractCsrfToken(HttpResponseMessage response)
    {
        if (!response.Headers.TryGetValues("Set-Cookie", out var cookies))
            return null;

        foreach (var cookie in cookies)
        {
            var match = Regex.Match(cookie, @"3murban_csrf=([^;]+)");
            if (match.Success)
                return Uri.UnescapeDataString(match.Groups[1].Value);
        }
        return null;
    }

    private async Task<HttpClient> CreateAdminClientAsync()
    {
        var client = _factory.CreateClient();
        var loginRes = await client.PostAsJsonAsync("/api/auth/login", new
        {
            email = "bootstrap@test.com",
            password = "Bootstrap1!Test"
        });
        var csrfToken = ExtractCsrfToken(loginRes);
        if (!string.IsNullOrEmpty(csrfToken))
        {
            client.DefaultRequestHeaders.Add("X-CSRF-Token", csrfToken);
        }
        return client;
    }

    private async Task<HttpClient> CreateCustomerClientAsync(string email = "adminmgmtcust@test.com")
    {
        var client = _factory.CreateClient();
        await client.PostAsJsonAsync("/api/auth/register", new
        {
            name = "Normal Customer",
            email,
            password = "Password1!"
        });
        var loginRes = await client.PostAsJsonAsync("/api/auth/login", new
        {
            email,
            password = "Password1!"
        });
        var csrfToken = ExtractCsrfToken(loginRes);
        if (!string.IsNullOrEmpty(csrfToken))
        {
            client.DefaultRequestHeaders.Add("X-CSRF-Token", csrfToken);
        }
        return client;
    }

    [Fact]
    public async Task Admin_CanGetAllSettings_AndUpdateSetting()
    {
        var admin = await CreateAdminClientAsync();

        var getRes = await admin.GetAsync("/api/admin/settings");
        Assert.Equal(HttpStatusCode.OK, getRes.StatusCode);
        var settings = await getRes.Content.ReadFromJsonAsync<List<StoreSettingDto>>();
        Assert.NotNull(settings);
        Assert.Contains(settings, s => s.Key == "FreeShippingThreshold");

        // Update threshold
        var updateRes = await admin.PutAsJsonAsync("/api/admin/settings/FreeShippingThreshold", new UpdateStoreSettingRequest
        {
            ValueEn = "750",
            ValueAr = "750"
        });
        Assert.Equal(HttpStatusCode.OK, updateRes.StatusCode);
        var updated = await updateRes.Content.ReadFromJsonAsync<StoreSettingDto>();
        Assert.Equal("750", updated!.ValueEn);

        // Reset back to 500 for test stability
        await admin.PutAsJsonAsync("/api/admin/settings/FreeShippingThreshold", new UpdateStoreSettingRequest
        {
            ValueEn = "500",
            ValueAr = "500"
        });
    }

    [Fact]
    public async Task Settings_PublicEndpoint_ReturnsKeyValueMap()
    {
        var client = _factory.CreateClient();
        var res = await client.GetAsync("/api/settings/public");
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);

        var map = await res.Content.ReadFromJsonAsync<Dictionary<string, string>>();
        Assert.NotNull(map);
        Assert.True(map.ContainsKey("FreeShippingThreshold"));
        Assert.True(map.ContainsKey("StoreName"));
    }

    [Fact]
    public async Task Admin_CanManageShippingMethods_CreateUpdateDelete()
    {
        var admin = await CreateAdminClientAsync();

        // 1. Create a custom shipping method
        var createRes = await admin.PostAsJsonAsync("/api/admin/shipping-methods", new CreateShippingMethodRequest
        {
            Code = "overnight",
            NameEn = "Overnight VIP",
            NameAr = "شحن فوري VIP",
            Cost = 120m,
            DeliveryTime = "24h"
        });
        Assert.Equal(HttpStatusCode.Created, createRes.StatusCode);
        var method = await createRes.Content.ReadFromJsonAsync<ShippingMethodDto>();
        Assert.NotNull(method);
        Assert.Equal("overnight", method.Code);

        // 2. Update cost
        var updateRes = await admin.PutAsJsonAsync($"/api/admin/shipping-methods/{method.Id}", new UpdateShippingMethodRequest
        {
            NameEn = "Overnight VIP",
            NameAr = "شحن فوري VIP",
            Cost = 130m,
            DeliveryTime = "24h",
            IsActive = true
        });
        Assert.Equal(HttpStatusCode.OK, updateRes.StatusCode);
        var updated = await updateRes.Content.ReadFromJsonAsync<ShippingMethodDto>();
        Assert.Equal(130m, updated!.Cost);

        // 3. Deactivate
        var delRes = await admin.DeleteAsync($"/api/admin/shipping-methods/{method.Id}");
        Assert.Equal(HttpStatusCode.NoContent, delRes.StatusCode);

        // 4. Verify public endpoint does not include it
        var pubClient = _factory.CreateClient();
        var pubMethods = await pubClient.GetFromJsonAsync<List<ShippingMethodDto>>("/api/shipping-methods");
        Assert.DoesNotContain(pubMethods!, m => m.Id == method.Id);
    }

    [Fact]
    public async Task Admin_CanCreateAnotherAdminUser_WithStrongPassword()
    {
        var admin = await CreateAdminClientAsync();
        var newAdminEmail = $"subadmin_{Guid.NewGuid():N}@test.com";

        var createRes = await admin.PostAsJsonAsync("/api/admin/users", new CreateAdminUserRequest
        {
            Name = "Second Administrator",
            Email = newAdminEmail,
            Password = "StrongAdminPass1!"
        });

        Assert.Equal(HttpStatusCode.Created, createRes.StatusCode);
        var created = await createRes.Content.ReadFromJsonAsync<AdminUserDto>();
        Assert.NotNull(created);
        Assert.Equal("Admin", created.Role);
        Assert.Equal("active", created.Status);

        // Verify the new admin can log in and access admin endpoints
        var newAdminClient = _factory.CreateClient();
        var loginRes = await newAdminClient.PostAsJsonAsync("/api/auth/login", new
        {
            email = newAdminEmail,
            password = "StrongAdminPass1!"
        });
        Assert.Equal(HttpStatusCode.OK, loginRes.StatusCode);

        var csrfToken = ExtractCsrfToken(loginRes);
        if (!string.IsNullOrEmpty(csrfToken))
            newAdminClient.DefaultRequestHeaders.Add("X-CSRF-Token", csrfToken);

        var probeRes = await newAdminClient.GetAsync("/api/auth/admin-probe");
        Assert.Equal(HttpStatusCode.OK, probeRes.StatusCode);
    }

    [Fact]
    public async Task Admin_CreateAdmin_WithWeakPassword_ReturnsBadRequest()
    {
        var admin = await CreateAdminClientAsync();

        var res = await admin.PostAsJsonAsync("/api/admin/users", new CreateAdminUserRequest
        {
            Name = "Weak Admin",
            Email = "weakadmin@test.com",
            Password = "weak"
        });

        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
    }

    [Fact]
    public async Task Admin_CanChangeUserStatus_ActiveToInactive()
    {
        var admin = await CreateAdminClientAsync();
        var customer = await CreateCustomerClientAsync("statustestuser@test.com");

        // Look up the customer user id via admin list
        var usersRes = await admin.GetAsync("/api/admin/users?search=statustestuser@test.com");
        var pagedUsers = await usersRes.Content.ReadFromJsonAsync<PagedResult<AdminUserDto>>();
        var targetUser = pagedUsers!.Items.First();

        // Deactivate user
        var patchRes = await admin.PatchAsJsonAsync($"/api/admin/users/{targetUser.Id}/status", new UpdateUserStatusRequest
        {
            Status = UserStatus.Inactive
        });
        Assert.Equal(HttpStatusCode.OK, patchRes.StatusCode);
        var updated = await patchRes.Content.ReadFromJsonAsync<AdminUserDto>();
        Assert.Equal("inactive", updated!.Status);

        // Customer's subsequent call to /me returns 403 Forbidden
        var meRes = await customer.GetAsync("/api/auth/me");
        Assert.Equal(HttpStatusCode.Forbidden, meRes.StatusCode);
    }

    [Fact]
    public async Task Admin_CanGetDashboardSummary_ReturnsAggregates()
    {
        var admin = await CreateAdminClientAsync();

        var res = await admin.GetAsync("/api/admin/dashboard/summary");
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);

        var summary = await res.Content.ReadFromJsonAsync<DashboardSummaryDto>();
        Assert.NotNull(summary);
        Assert.True(summary.TotalProducts >= 0);
        Assert.True(summary.TotalOrders >= 0);
        Assert.True(summary.TotalCustomers >= 0);
    }

    [Fact]
    public async Task Customer_CannotAccessAdminSettingsOrUsers_Returns403()
    {
        var customer = await CreateCustomerClientAsync("badhacker2@test.com");

        var res1 = await customer.GetAsync("/api/admin/settings");
        Assert.Equal(HttpStatusCode.Forbidden, res1.StatusCode);

        var res2 = await customer.GetAsync("/api/admin/users");
        Assert.Equal(HttpStatusCode.Forbidden, res2.StatusCode);

        var res3 = await customer.GetAsync("/api/admin/dashboard/summary");
        Assert.Equal(HttpStatusCode.Forbidden, res3.StatusCode);
    }
}
