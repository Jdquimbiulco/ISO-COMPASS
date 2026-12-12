export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const url = new URL(request.url);
    const host = request.headers.get('host');
    const forwardedProtocol = request.headers.get('x-forwarded-proto');
    return origin === url.origin || (
      Boolean(host) && origin === new URL((forwardedProtocol || url.protocol.replace(':', '')) + '://' + host).origin
    );
  } catch {
    return false;
  }
}
