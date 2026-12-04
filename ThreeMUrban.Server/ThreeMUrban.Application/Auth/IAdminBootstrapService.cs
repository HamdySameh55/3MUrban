namespace ThreeMUrban.Application.Auth;

/// <summary>Seeds the initial Admin account from configuration if none exists.</summary>
public interface IAdminBootstrapService
{
    Task RunAsync(CancellationToken ct = default);
}
