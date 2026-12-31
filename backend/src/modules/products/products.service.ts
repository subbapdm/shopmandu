import { and, eq, inArray } from "drizzle-orm";
import { products, productVariants } from "../../db/schema.ts";
import { db } from "../../db/index.ts";
import type { CreateProductType, ListProductsType, UpdateProductType } from "./products.validation.ts";
import { AppError } from "../../errors/app-error.ts";


const isPublic = (table: typeof products) => and(
   eq(table.status, "active"),
   inArray(
      table.id,
      db.select({ id: productVariants.productId })
         .from(productVariants)
         .where(eq(productVariants.isActive, true))
   )
)!;

export async function listProducts({ page, limit }: ListProductsType){
   const total = await db.$count(products, isPublic(products))

   const rows = await db.query.products.findMany({
      columns: { id: true, title: true, slug: true },
      where: { RAW: isPublic },
      with: {
         variants: {
            columns: { priceAmount: true, currency: true },
            where: { isActive: true },
            orderBy: { priceAmount: "asc" },
            limit: 1
         },

         images: {
            columns: { url: true, altText: true },
            orderBy: { position: "asc" },
            limit: 1
         }
      },
      orderBy: { createdAt: "desc", id: "desc" },
      limit,
      offset: (page - 1) * limit
   });

   return {
      products: rows.map(({ variants, images, ...product}) => ({
         ...product,
         price: variants[0]
            ? { amount: variants[0].priceAmount, currency: variants[0].currency }
            : null,
         image: images[0] ?? null
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
   }
}

export async function getProductBySlug(slug: string) {
   const product = await db.query.products.findFirst({
      columns: { id: true, title: true, slug: true, description: true },
      where: { slug, RAW: isPublic },
      with: {
         variants: {
            columns: { id: true, sku: true, attributes: true, priceAmount: true, currency: true, stockQuantity: true  },
            where: { isActive: true },
            orderBy: { priceAmount: "asc" }
         },
         images: {
            columns: { url: true, altText: true },
            orderBy: { position: "asc" }
         }
      }
   });

   if(!product) throw new AppError(404, "Product not found");

   return {
      ...product,
      variants: product.variants.map(({ stockQuantity, ...variant }) => ({
         ...variant,
         inStock: stockQuantity > 0
      }))
   }
}

export async function createProduct({ variants, ...data }: CreateProductType) {
   try {
      return await db.transaction(async (tx) => {
         const [product] = await tx.insert(products).values(data).returning();
         const createdVariants = await tx
            .insert(productVariants)
            .values(variants.map((variant) => ({ ...variant, productId: product!.id })))
            .returning();

         return { ...product!, variants: createdVariants };
      });
   } catch (err) {
      const cause = (err as { cause?: { code?: string; constraint: string } }).cause;
      if(cause?.code === "23505"){
         const field = cause.constraint?.includes("slug") ? "slug" : "SKU";
         throw new AppError(409, `${field} already exists`);
      }
      throw err;
   }
}

export async function updateProduct(id: string, data: UpdateProductType) {
   try {
      const [product] = await db.update(products).set(data).where(eq(products.id, id)).returning();
      if(!product) throw new AppError(404, "Product not found");

      return product;
   } catch (err) {
      const cause = (err as { cause?: {code?: string }}).cause;
      if(cause?.code === "23505") throw new AppError(409, "Slug already exists");
      throw err;
   }
}