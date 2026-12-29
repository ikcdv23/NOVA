import { ProductCard } from "./product-card";

export default function FewUnits(scarce: { length: number, products: any[] }) {
  return (
    scarce.length > 0 && (
      <section className="scarce-section" aria-labelledby="scarce-title">
        <div className="scarce-marquee" aria-hidden="true">
          <div className="scarce-track">
            {[0, 1].map((copy) => (
              <span key={copy}>
                QUEDAN POCAS · ÚLTIMAS UNIDADES · QUEDAN POCAS · ÚLTIMAS UNIDADES ·&nbsp;
              </span>
            ))}
          </div>
        </div>
        <div className="section-heading">
          <div>
            <h2 id="scarce-title">Quedan pocas</h2>
            <p>Últimas unidades disponibles.</p>
          </div>
        </div>
        <div className="catalog-grid">
          
          {scarce.products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    )
  );
}
