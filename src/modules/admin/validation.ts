import { z } from 'zod';
import { sizesFor, sizeValue } from '../catalog/sizes';
import { categories, conditions } from '../catalog/types';

export function slugifyProductName(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export const productSchema = z
  .object({
    name: z.string().trim().min(3, 'El nombre necesita al menos 3 caracteres.').max(100),
    slug: z
      .string()
      .trim()
      .min(3, 'Escribe un nombre de al menos 3 caracteres para crear la dirección web.')
      .max(120, 'La dirección web es demasiado larga.')
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Usa solo letras, números y guiones.'),
    gender: z.enum(['MALE', 'FEMALE', 'MIX']),
    saleCondition: z.enum(['NEW', 'USED', 'UNREVIEWED']),
    collection: z.enum(['nueva', 'vintage']),
    category: z.enum(categories),
    price: z
      .string()
      .regex(/^\d{1,6}([.,]\d{1,2})?$/, 'Introduce un precio válido, con hasta 2 decimales.')
      .transform((v) => Math.round(Number(v.replace(',', '.')) * 100))
      .pipe(
        z
          .number()
          .int()
          .min(1, 'El precio debe ser mayor que 0 €.')
          .max(10000000, 'El precio es demasiado alto.'),
      ),
    description: z
      .string()
      .trim()
      .min(10, 'Cuenta algo más sobre la prenda (mínimo 10 caracteres).')
      .max(5000, 'La descripción es demasiado larga.'),
    measurements: z
      .string()
      .trim()
      .min(3, 'Añade al menos una medida para ayudar al cliente.')
      .max(2000, 'Las medidas son demasiado largas.'),
    condition: z.enum(conditions),
    published: z.boolean(),
    featured: z.boolean(),
    variants: z
      .array(
        z.object({
          size: z
            .string()
            .trim()
            .min(1, 'Indica la talla.')
            .max(20, 'La talla es demasiado larga.'),
          stock: z
            .number({ error: 'Indica cuántas unidades hay.' })
            .int('El stock debe ser un número entero.')
            .min(0, 'El stock no puede ser negativo.')
            .max(10000, 'El stock es demasiado alto.'),
        }),
      )
      .min(1)
      .max(20),
  })
  .superRefine(({ category, variants }, context) => {
    const allowed = sizesFor(category);
    const selected = variants.map(({ size }) => sizeValue(category, size));
    if (selected.some((size) => !allowed.includes(size))) {
      context.addIssue({
        code: 'custom',
        path: ['variants'],
        message: 'Revisa las tallas de ' + category + '.',
      });
    } else if (new Set(selected).size !== selected.length) {
      context.addIssue({ code: 'custom', path: ['variants'], message: 'No repitas tallas.' });
    }
  })
  .refine((p) => !p.published || p.saleCondition !== 'UNREVIEWED', {
    message: 'Clasifica el producto como nuevo o de segunda mano antes de publicarlo.',
    path: ['saleCondition'],
  });
export const idSchema = z.uuid();
export type ActionState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string[]>;
};
