// Branding and public contact data: replace this file for another client.
export const store = {
  name: 'D Bamba',
  shortName: 'D Bamba',
  email: 'nogayediop307@gmail.com ',
  whatsapp: '34634987561',
  instagram: 'https://www.instagram.com/bambaaa06/',
  tagline: 'Tu forma de llevarlo.',
  description:
    'Ropa, calzado y accesorios para hombre y mujer. Descubre la colección de D Bamba y encuentra tu talla.',
};
export const money = (cents: number) =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(cents / 100);
