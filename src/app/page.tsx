import { ButtonLink } from '@/components/ui/button';
import Link from 'next/link';
import { getPublicProducts } from '@/modules/catalog/service/catalog-service';
import { ProductCard } from '@/components/catalog/product-card';
import { Reveal } from '@/components/reveal';
import { CampaignHero } from '@/components/home/campaign-hero';
import { CollectionStories } from '@/components/home/collection-stories';
import { BrandStory } from '@/components/home/brand-story';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const products = await getPublicProducts();
  const featured = products.filter((product) => product.featured).slice(0, 4);
  const selection = featured.length ? featured : products.slice(0, 4);
  return (
    <div className="home-frame">
      <CampaignHero />
      <CollectionStories />
      <section className="featured" id="seleccion" aria-labelledby="selection-title">
        <div className="section-heading" data-reveal>
          <div>
            <h2 id="selection-title">La selección</h2>
            <p>Prendas para hacer tuyas.</p>
          </div>
          <Link className="text-link" href="/catalogo">
            Ver todo <span aria-hidden="true">↗</span>
          </Link>
        </div>
        {selection.length ? (
          <div className="catalog-grid">
            {selection.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="selection-empty">
            <p>Estamos preparando la próxima selección.</p>
            <Link className="text-link" href="/catalogo">
              Explorar la colección ↗
            </Link>
          </div>
        )}
      </section>
      <BrandStory />
      <section className="section-call" aria-labelledby="contact-title">
        <div>
          <h2 id="contact-title">Encuentra tu talla.</h2>
          <p>¿Necesitas otra medida o una foto más? Escríbenos y lo vemos contigo.</p>
        </div>
        <ButtonLink href="/contacto">Hablemos ↗</ButtonLink>
      </section>
      <Reveal />
    </div>
  );
}
