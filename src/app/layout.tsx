import type { Metadata } from 'next';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/dm-sans/700.css';
import './globals.css';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { CartProvider } from '@/modules/cart/provider';
import { customerAuthConfigured } from '@/modules/customer/auth';
import { store } from '@/config/store';
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: {
    default: `${store.name} — Ropa y calzado para hombre y mujer`,
    template: `%s — ${store.name}`,
  },
  description: store.description,
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" data-scroll-behavior="smooth">
      <body>
        <CartProvider>
          <a className="skip-link" href="#contenido">
            Saltar al contenido
          </a>
          <Header customerEnabled={customerAuthConfigured()} />
          <main id="contenido">{children}</main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}
