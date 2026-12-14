/** Wraps an async function so that callers arriving while it runs share the one in-flight call. */
export function singleFlight(fn) {
  let pending = null;
  return () =>
    (pending ??= fn().finally(() => {
      pending = null;
    }));
}
