import { defineRelations } from "drizzle-orm";
import * as schema from "./schema.ts";

export const relations = defineRelations(schema, (r) => ({
   products: {
      variants: r.many.productVariants({ from: r.products.id, to: r.productVariants.productId }),
      images: r.many.productImages({ from: r.products.id, to: r.productImages.productId })
   }
}));