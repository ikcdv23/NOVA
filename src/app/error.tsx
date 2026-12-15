'use client';
import { Button } from '@/components/ui/button';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="page-wrap empty-state">
      <h1>Volvemos enseguida</h1>
      <p>No hemos podido cargar esta página. Inténtalo de nuevo en un momento.</p>
      <Button onClick={reset}>Reintentar</Button>
    </div>
  );
}
