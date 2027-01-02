namespace Stockma.Application.Platform;

public static class PlatformPaging
{
    public static (int Page, int PageSize) Normalize(int page, int pageSize, int defaultPageSize, int maxPageSize)
    {
        var safePage = page < 1 ? 1 : page;
        var safePageSize = pageSize < 1 || pageSize > maxPageSize ? defaultPageSize : pageSize;
        return (safePage, safePageSize);
    }

    public static int TotalPages(int totalItems, int pageSize) =>
        totalItems == 0 ? 0 : (int)Math.Ceiling(totalItems / (double)pageSize);
}
