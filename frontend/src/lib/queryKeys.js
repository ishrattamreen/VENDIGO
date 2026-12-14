/**
 * Every React Query cache key in one place.
 * Keep them flat: invalidating ["vendors"] also hits anything nested under it, which is why
 * the signed-in vendor lives under its own "me" key.
 */
export const queryKeys = {
  me: ["me"],
  vendors: ["vendors"],
  inventory: ["inventory"],
  stopRequests: ["stop-requests"],
  notifications: ["notifications"],
};
