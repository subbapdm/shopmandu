import { and, eq, inArray } from "drizzle-orm";
import { products, productVariants } from "../../db/schema.ts";
import { db } from "../../db/index.ts";
import type { AdminListProductsType, CreateProductType, CreateVariantType, ListProductsType, UpdateProductType, UpdateVariantType } from "./products.validation.ts";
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

// Public services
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

// Admin services
export async function listProductsForAdmin({ page, limit, status }: AdminListProductsType){
   const total = await db.$count(products, status ? eq(products.status, status) : undefined);

   const productList = await db.query.products.findMany({
      columns: { id: true, title: true, slug: true, status: true, createdAt: true, updatedAt: true },
      where: status ? { status } : {},
      orderBy: { createdAt: "desc", id: "desc" },
      limit,
      offset: ( page - 1) * limit
   });

   return {
      products: productList,
      pagination: {
         page,
         limit,
         total,
         totalPages: Math.ceil(total / limit)
      }
   };
}

export async function getProductForAdmin(id: string){
   const product = await db.query.products.findFirst({
      where: { id },
      with: {
         variants: { orderBy: { createdAt: "asc", id: "asc"} },
         images: { orderBy: { position: "asc" } },
      }
   });

   if(!product) throw new AppError(404, "Product not found");

   return product;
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

export async function createVariant(productId: string, data: CreateVariantType){
   try {
      const [variant] = await db.insert(productVariants).values({ ...data, productId }).returning();
      return variant;
   } catch (err) {
      const cause = (err as { cause?: { code?: string } }).cause;
      if(cause?.code === "23505") throw new AppError(409, "SKU already exists");
      if(cause?.code === "23503") throw new AppError(404, "Product not found");
      throw err;
   }
}

export async function updateVariant(productId: string, variantId: string, data: UpdateVariantType){
   try {
      const [variant] = await db
         .update(productVariants)
         .set(data)
         .where(and(eq(productVariants.id, variantId), eq(productVariants.productId, productId)))
         .returning();

      if(!variant) throw new AppError(404, "Variant not found");
      return variant;
   } catch (err) {
      const cause = (err as { cause?: { code?: string } }).cause;
      if(cause?.code === "23505") throw new AppError(409, "SKU already exists");
      throw err;
   }
}