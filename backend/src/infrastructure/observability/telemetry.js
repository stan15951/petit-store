const { trace, SpanStatusCode } = require('@opentelemetry/api');

const tracer = trace.getTracer('kusi-petit-store', '2.0.0');

/**
 * Ejecuta una operación envuelta en un Span de OpenTelemetry.
 */
async function withSpan(spanName, attributes, fn) {
  return tracer.startActiveSpan(spanName, { attributes }, async (span) => {
    try {
      const result = await fn(span);
      span.setStatus({ code: SpanStatusCode.OK });
      return result;
    } catch (error) {
      span.recordException(error);
      span.setStatus({ code: SpanStatusCode.ERROR, message: error.message });
      throw error;
    } finally {
      span.end();
    }
  });
}

module.exports = { tracer, withSpan };
