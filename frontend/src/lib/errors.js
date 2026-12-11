/** FastAPI validation issue -> "Display name: String should have at least 2 characters". */
function describeValidationIssue(issue) {
  if (!issue?.msg) return null;
  const field = [...(issue.loc ?? [])].reverse().find((part) => typeof part === "string" && part !== "body");
  if (!field) return issue.msg;
  const label = field.replace(/_/g, " ");
  return `${label.charAt(0).toUpperCase()}${label.slice(1)}: ${issue.msg}`;
}

/** Turn any thrown value (axios, FastAPI validation, network) into a user-facing string. */
export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (error?.code === "ECONNABORTED") return "The request timed out. Check your connection and try again.";
  if (error?.request && !error?.response) return "Can't reach the server. Check your connection and try again.";

  const data = error?.response?.data;
  const detail = data?.detail ?? data?.message;
  if (typeof detail === "string" && detail) return detail;
  if (Array.isArray(detail) && detail.length) {
    return detail.map(describeValidationIssue).filter(Boolean).join(". ") || fallback;
  }
  return fallback;
}

export const getStatus = (error) => error?.response?.status ?? null;
