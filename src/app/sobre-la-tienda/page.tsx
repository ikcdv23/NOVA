import { ButtonLink } from '@/components/ui/button';
import { StoreImage } from '@/components/store-image';
import { store } from '@/config/store';
export const metadata = { title: 'Nuestra historia' };
export default function About() {
  return (
    <div className="page-wrap">
      <div className="about-grid">
        <div>
          <h1>
            Tu forma
            <br />
            de llevarlo.
          </h1>
          <p className="lead">
            {store.name} reúne ropa, calzado y accesorios para hombre y mujer. Prendas con carácter,
            elegidas para que las hagas tuyas.
          </p>
          <p>
            Nos interesan las siluetas relajadas, las texturas que ganan con el tiempo y los básicos
            que vuelven una y otra vez. Elegimos prendas por sus tejidos, su corte y sus detalles,
            para que elijas con tu propio criterio.
          </p>
          <p>
            Cada ficha muestra la talla, las medidas y el estado de conservación. Si algo no está
            claro, lo hablamos. Puedes consultarnos antes de elegir.
          </p>
          <ButtonLink href="/catalogo">Explorar la colección ↗</ButtonLink>
        </div>
        <StoreImage
          src="/images/bamba-campaign.webp"
          alt="Editorial D Bamba: denim oscuro y ropa de corte relajado"
          width="800"
          height="1000"
          sizes="(max-width: 767px) 1100px, 1500px"
        />
      </div>
      <section className="about-notes">
        <h2>Antes de elegir</h2>
        <div>
          <h3>La talla es el principio</h3>
          <p>
            Compara las medidas con una prenda que ya te quede bien. Las tallas vintage pueden
            variar según la época y el corte.
          </p>
        </div>
        <div>
          <h3>El detalle cuenta</h3>
          <p>
            El material y los detalles se describen en cada ficha. Puedes pedir detalles o fotos
            adicionales por WhatsApp antes de decidir.
          </p>
        </div>
      </section>
      <section id="plantilla" className="template-note">
        <h2>Sobre estas imágenes</h2>
        <p>
          Las imágenes de campaña se han creado con IA para D Bamba. Consulta las fotos y la
          disponibilidad de cada artículo en su ficha.
        </p>
      </section>
    </div>
  );
}
