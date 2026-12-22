import type { APIRoute } from 'astro';
import { ADSENSE_CLIENT, ADS_ON } from '../config/ads';

// Who may sell ads on this site. Ad networks read it at the root of the domain only (example.com/ads.txt), so it
// counts once The Pantry has its own domain. f08c47fec0942fa0 is Google's own ID, the same for every publisher.
export const GET: APIRoute = () =>
  new Response(ADS_ON ? `google.com, ${ADSENSE_CLIENT.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n` : '# No ads are sold on this site.\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
