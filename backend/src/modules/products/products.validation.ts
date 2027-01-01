import { z } from 'zod';
import { productStatus } from '../../db/schema.ts';

export const slugSchema = z.string().max(200).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const idSchema = z.uuid();


export const listProductsSchema = z.object({
   page: z.coerce.number().int().min(1).max(10_000).default(1),
   limit: z.coerce.number().int().min(1).max(100).default(20)
});

export type ListProductsType = z.infer<typeof listProductsSchema>;


const variantSchema = z.object({
   sku: z.string().trim().min(1).max(64),
   attributes: z.record(z.string(), z.string()).default({}),
   priceAmount: z.number().int().min(0).max(2_147_483_647),
   currency: z.string().regex(/^[A-Z]{3}$/),
   stockQuantity: z.number().int().min(0).max(1_000_000).default(0),
   isActive: z.boolean().default(true)
});

export const createProductSchema = z.object({
   title: z.string().trim().min(1).max(200),
   slug: slugSchema,
   description: z.string().trim().max(5000).optional(),
   status: z.enum(productStatus.enumValues).default("draft"),
   variants: z.array(variantSchema).min(1).max(100)
});

export type CreateProductType = z.infer<typeof createProductSchema>;


export const updateProductSchema = z.object({
   title: z.string().trim().min(1).max(200),
   slug: slugSchema,
   description: z.string().trim().max(5000).nullable(),
   status: z.enum(productStatus.enumValues)
}).partial().refine((data) => Object.keys(data).length > 0, "Provide at least one field");

export type UpdateProductType = z.infer<typeof updateProductSchema>;


export const adminListProductsSchema = listProductsSchema.extend({
   status: z.enum(productStatus.enumValues).optional()
});

export type AdminListProductsType = z.infer<typeof adminListProductsSchema>;


export const createVariantSchema = variantSchema;

export const updateVariantSchema = z.object({
   sku: z.string().trim().min(1).max(64),
   attributes: z.record(z.string(), z.string()),
   priceAmount: z.number().int().min(0).max(2_147_483_647),
   currency: z.string().regex(/^[A-Z]{3}$/),
   stockQuantity: z.number().int().min(0).max(1_000_000),
   isActive: z.boolean()
}).partial().refine((data) => Object.keys(data).length > 0, "Provide at least one field");


export type CreateVariantType = z.infer<typeof createVariantSchema>;
export type UpdateVariantType = z.infer<typeof updateVariantSchema>;