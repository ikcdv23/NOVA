import { ButtonLink } from '@/components/ui/button';
import { StoreImage } from '@/components/store-image';

export function BrandStory() {
  return (
    <section className="editorial" aria-labelledby="editorial-title">
      <div className="split-photo">
        <StoreImage
          src="/brand/editorial.webp"
          width={950}
          height={1187}
          alt="Bomber marrón con camiseta clara y vaqueros"
        />
      </div>
      <div className="split-copy">
        <h2 id="editorial-title">Para echarte encima.</h2>
        <p>Chaquetas para salir, combinar y llevar cuando refresca.</p>
        <ButtonLink variant="light" href="/catalogo?category=Chaquetas">
          Ver chaquetas
        </ButtonLink>
      </div>
    </section>
  );
}
