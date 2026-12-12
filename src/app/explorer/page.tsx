import { Suspense } from 'react';

import { ExplorerPage } from '@/components/explorer/explorer-page';

export default function ExplorerRoute() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-7xl px-4 py-6 text-sm text-muted-foreground">Loading explorer...</div>
      }
    >
      <ExplorerPage />
    </Suspense>
  );
}
