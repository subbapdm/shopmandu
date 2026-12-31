import { afterAll, beforeEach, describe, expect, test } from "@jest/globals";
import request from "supertest";
import { app } from "../../app.ts";
import { resetDB } from "../../test/db.ts";
import { db, pool } from "../../db/index.ts";
import { productVariants, type NewProductVariant, type NewProduct, products, users } from "../../db/schema.ts";
import { eq } from "drizzle-orm";

beforeEach(async () => {
   await resetDB();
});

afterAll(() => pool.end());

async function addVariant(productId: string, data: Partial<NewProductVariant> = {}){
   await db.insert(productVariants).values({
      productId,
      sku: crypto.randomUUID(),
      priceAmount: 1000,
      currency: "NPR",
      ...data
   });
}

async function createProduct(data: Partial<NewProduct> = {}){
   const [product] = await db
      .insert(products)
      .values({ title: "Shirt", slug: `shirt-${crypto.randomUUID()}`, status: "active", ...data })
      .returning();

   return product!;
};

// a client that is clready logged in as admin
async function loginAdmin(){
   const agent = request.agent(app);
   const email = "admin@example.com";

   await agent
      .post("/api/v1/auth/register")
      .send({ email, password: "test-password-123" })
      .expect(201);
   
   await db.update(users).set({ role: "admin" }).where(eq(users.email, email));

   return agent;
}

describe("GET /api/v1/products", () => {
   test("returns an active product with its price", async () => {
      const product = await createProduct();
      await addVariant(product.id);

      const res = await request(app).get("/api/v1/products");

      expect(res.status).toBe(200);
      expect(res.body.products).toHaveLength(1);
      expect(res.body.products[0]).toEqual({
         id: product.id,
         title: "Shirt",
         slug: product.slug,
         price: { amount: 1000, currency: "NPR" },
         image: null
      });
   });
});

describe("GET /api/v1/products/:slug", () => {
   test("shows inStock instead of the stock number", async () => {
      const product = await createProduct();
      await addVariant(product.id, { stockQuantity: 0 });

      const res = await request(app)
         .get(`/api/v1/products/${product.slug}`);

      expect(res.status).toBe(200);
      expect(res.body.product.variants[0].inStock).toBe(false);
      expect(res.body.product.variants[0]).not.toHaveProperty("stockQuantity");
   });
});

describe("POST /api/v1/admin/products", () => {
   test("admin can create a product", async () => {
      const admin = await loginAdmin();

      const res = await admin.post("/api/v1/admin/products").send({
         title: "New shirt",
         slug: "new-shirt",
         variants: [{ sku: "NS-1", priceAmount: 1500, currency: "NPR" }]
      });

      expect(res.status).toBe(201);

      const savedProducts = await db.select().from(products);
      const savedVariants = await db.select().from(productVariants);

      expect(savedProducts).toHaveLength(1);
      expect(savedVariants).toHaveLength(1);
      expect(savedProducts[0]!.status).toBe("draft");
   });
})