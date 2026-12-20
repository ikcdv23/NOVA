import Link from 'next/link';

const sections = [
  ['Mujer', 'gender=FEMALE'],
  ['Hombre', 'gender=MALE'],
  ['Calzado', 'category=Calzado'],
  ['Accesorios', 'category=Accesorios'],
];

export function CollectionStories() {
  return (
    <nav className="browse-ribbon" aria-label="Explorar la tienda">
      {sections.map(([title, query]) => (
        <Link key={title} href={'/catalogo?' + query}>
          {title}
          <span aria-hidden="true">↗</span>
        </Link>
      ))}
    </nav>
  );
}
