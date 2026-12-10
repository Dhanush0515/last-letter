export function originPolicy(allowedOrigins = []) {
  const origins = new Set(allowedOrigins.filter(Boolean).map((origin) => {
    const url = new URL(origin);
    if (!['http:', 'https:'].includes(url.protocol) || url.origin !== origin) {
      throw new Error('Configured arcade origins must be exact HTTP(S) origins.');
    }
    return url.origin;
  }));

  return (request, _response, next) => {
    const { origin, host } = request.headers;
    // Same-origin polling and native tools may omit Origin. Browsers mark cross-site fetches.
    if (origin === undefined && request.headers['sec-fetch-site'] !== 'cross-site') return next();
    const scheme = request.socket.encrypted ? 'https' : 'http';
    if (typeof origin === 'string' && (origin === `${scheme}://${host}` || origins.has(origin))) return next();
    next(new Error('Origin denied.'));
  };
}
