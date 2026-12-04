using System.Collections.Concurrent;
using ThreeMUrban.Application.Orders.DTOs;
using ThreeMUrban.Application.Orders.Interfaces;

namespace ThreeMUrban.Tests.Infrastructure;

/// <summary>
/// Test double that records order notifications instead of calling Formspree.
/// </summary>
public sealed class RecordingOrderNotificationService : IOrderNotificationService
{
    private readonly ConcurrentQueue<OrderDto> _orders = new();

    public bool ShouldThrow { get; set; }

    public int Count => _orders.Count;

    public IReadOnlyList<OrderDto> Orders => _orders.ToArray();

    public Task SendOrderCreatedAsync(OrderDto order, CancellationToken ct = default)
    {
        if (ShouldThrow)
            throw new InvalidOperationException("Simulated notification delivery failure.");

        _orders.Enqueue(order);
        return Task.CompletedTask;
    }

    public void Clear()
    {
        while (_orders.TryDequeue(out _))
        {
        }
    }
}
