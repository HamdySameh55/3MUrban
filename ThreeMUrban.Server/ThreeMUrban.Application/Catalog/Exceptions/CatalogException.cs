namespace ThreeMUrban.Application.Catalog.Exceptions;

public class CatalogException : Exception
{
    public string Code { get; }

    public CatalogException(string code, string message) : base(message)
    {
        Code = code;
    }
}
