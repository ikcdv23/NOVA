import { ButtonLink } from '@/components/ui/button';
export default function NotFound() {
  return (
    <div className="page-wrap empty-state">
      <h1>No está disponible</h1>
      <p>Esta página o prenda no está disponible.</p>
      <ButtonLink href="/catalogo">Volver a la colección ↗</ButtonLink>
    </div>
  );
}
