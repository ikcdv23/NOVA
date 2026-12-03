export const collections = { nueva: 'Nueva', vintage: 'Estilo vintage' } as const;
export const categories = [
  'Chaquetas',
  'Camisas',
  'Denim',
  'Punto',
  'Pantalones',
  'Accesorios',
  'Calzado',
] as const;

export const conditions = [
  'Nueva con etiquetas',
  'Como nueva',
  'Muy buen estado',
  'Buen estado',
] as const;

export type ProductImage = { id: string; url: string; alt: string; position: number };
export type Variant = { size: string; stock: number };
export const genders = { MALE: 'Hombre', FEMALE: 'Mujer', MIX: 'Mixto / unisex' } as const;
export const saleConditions = {
  NEW: 'Nuevo',
  USED: 'Segunda mano',
  UNREVIEWED: 'Pendiente de clasificar',
} as const;
export type Product = {
  gender: keyof typeof genders;
  saleCondition: keyof typeof saleConditions;
  id: string;
  name: string;
  slug: string;
  collection: keyof typeof collections;
  category: string;
  priceCents: number;
  description: string;
  condition: string;
  measurements: string;
  published: boolean;
  featured: boolean;
  variants: Variant[];
  images: ProductImage[];
};
export type Filters = {
  gender?: string;
  q?: string;
  collection?: string;
  category?: string;
  size?: string;
  min?: string;
  max?: string;
  available?: string;
  condition?: string;
  sort?: string;
};
