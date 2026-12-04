using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace ThreeMUrban.Infrastructure.Configurations;

/// <summary>
/// SQL Server stores the documented status values in lower-case (for example
/// "active", "pending", "shipped"). C# enums use PascalCase member names, so
/// these converters keep the database representation aligned with the schema
/// documentation without changing the domain model.
/// </summary>
internal static class EnumValueConverters
{
    public static ValueConverter<TEnum, string> LowerCase<TEnum>()
        where TEnum : struct, Enum
    {
        return new ValueConverter<TEnum, string>(
            value => value.ToString().ToLowerInvariant(),
            value => Enum.Parse<TEnum>(value, true));
    }
}
