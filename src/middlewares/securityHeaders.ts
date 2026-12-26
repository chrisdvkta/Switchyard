import helmet from "helmet";

export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      // Avatars are remote https images; attachment previews are blob URLs.
      "img-src": ["'self'", "https:", "data:", "blob:"],
      "font-src": ["'self'", "data:"],
      // TLS is the job of the proxy; this would break plain http on localhost.
      "upgrade-insecure-requests": null,
    },
  },
});
