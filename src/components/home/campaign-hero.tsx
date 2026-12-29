import { ButtonLink } from '@/components/ui/button';
import { StoreImage } from '@/components/store-image';
import Link from 'next/link';

export function CampaignHero() {
  return (
    <section className="hero" aria-labelledby="campaign-title">
      <div className="hero-copy">
        <span className="meta">D Bamba · Colección</span>
        <h1 id="campaign-title">
          <span>De calle.</span>
          <span>A tu aire.</span>
        </h1>
        <p>Ropa, accesorios y, por supuesto, <Link className="hero-bambas" href="/catalogo?category=Calzado">bambas</Link>.</p>
        <ButtonLink href="/catalogo">Ver la colección</ButtonLink>
      </div>
      <figure className="hero-photo">
        <picture>
          <source media="(max-width:760px)" srcSet="/brand/campana-mobile.webp" />
          <StoreImage
            src="/brand/campana.webp"
            width={1774}
            height={887}
            alt="Chaqueta oscura y vaqueros en la campaña de D Bamba"
            fetchPriority="high"
          />
        </picture>
        <figcaption>Editorial D Bamba</figcaption>
      </figure>
    </section>
  );
}
