import Link from 'next/link';
import { store } from '@/config/store';
import { Wordmark } from '@/components/brand/wordmark';

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-top">
        <div className="footer-intro">
          <Wordmark emblem />
        </div>
        <nav aria-label="Enlaces al pie">
          <div>
            <Link href="/catalogo">Explorar la colección</Link>
            <Link href="/catalogo?category=Calzado">Calzado</Link>
            <Link href="/catalogo?category=Accesorios">Accesorios</Link>
          </div>
          <div>
            <Link href="/sobre-la-tienda">Sobre {store.name}</Link>
            <Link href="/contacto">Contacto</Link>
            <a href={store.instagram} target="_blank" rel="noreferrer">
              Instagram ↗
            </a>
            <Link href="/admin">Acceso privado</Link>
          </div>
        </nav>
      </div>
      <div className="footer-bottom">
        <span>
          © {new Date().getFullYear()} {store.name}
        </span>
        <span>Ropa · Calzado · Accesorios</span>
        <Link href="/sobre-la-tienda#plantilla">Sobre las imágenes</Link>
      </div>
    </footer>
  );
}
