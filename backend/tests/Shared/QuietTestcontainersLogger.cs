using Microsoft.Extensions.Logging;

namespace Stockma.Testing;

/// <summary>
/// Logger que descarta todo por debajo de Warning. Se inyecta en los builders de
/// Testcontainers para silenciar el spam de pg_isready y el ciclo de vida de los
/// contenedores en la salida de CI, sin ocultar errores reales de Docker.
/// </summary>
public sealed class QuietTestcontainersLogger : ILogger
{
    public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;

    public bool IsEnabled(LogLevel logLevel) => logLevel >= LogLevel.Warning;

    public void Log<TState>(
        LogLevel logLevel,
        EventId eventId,
        TState state,
        Exception? exception,
        Func<TState, Exception?, string> formatter)
    {
        if (!IsEnabled(logLevel))
        {
            return;
        }

        Console.WriteLine($"[testcontainers] {formatter(state, exception)}");
    }
}
