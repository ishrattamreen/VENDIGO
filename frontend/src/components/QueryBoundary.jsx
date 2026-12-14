import { getErrorMessage } from "../lib/errors";

/** Shows loading / error states for one or more queries, and the page once all have data. */
export default function QueryBoundary({ queries, children }) {
  const failed = queries.filter((q) => q.isError);
  if (failed.length) {
    return (
      <div className="empty-state" role="alert">
        <p>{getErrorMessage(failed[0].error, "We couldn't load this.")}</p>
        <button className="outline-button" onClick={() => failed.forEach((q) => q.refetch())}>
          Try again
        </button>
      </div>
    );
  }
  if (queries.some((q) => q.isPending)) {
    return (
      <div className="empty-state" role="status">
        Loading...
      </div>
    );
  }
  return children;
}
