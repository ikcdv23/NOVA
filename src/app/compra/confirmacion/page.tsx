import Link from 'next/link';

export const metadata = {
  title: 'Estado de tu compra',
  robots: { index: false, follow: false },
};

export default function PurchaseConfirmationPage() {
  return (
    <div className="page-wrap empty-state">
      <h1>Gracias por tu compra</h1>
      <p>
        Puedes consultar el estado de tu pedido en tu cuenta. El pago se confirmará cuando la tienda
        reciba la confirmación de la pasarela.
      </p>
      <Link className="button" href="/cuenta">
        Ver mis pedidos
      </Link>
      <p>
        <Link className="text-link" href="/catalogo">
          Seguir explorando →
        </Link>
      </p>
    </div>
  );
}
