'use client';

import dynamic from 'next/dynamic';

// The OpenAPI schema UI (with shiki) is the heaviest client chunk in the
// docs. Loading it through a client-side dynamic boundary keeps it out of
// prose pages entirely: the chunk is fetched only when an API page
// actually renders <OpenAPIPage>. SSR stays on so examples are still
// server-rendered into API page HTML.
export const OpenAPIPage = dynamic(
  () => import('./api-page').then((m) => ({ default: m.OpenAPIPage })),
  { ssr: true },
);
