import { afterAll, beforeEach, describe, expect, test } from "@jest/globals";
import { desc, eq } from "drizzle-orm";
import request from "supertest";
import { app } from "../../app.ts";

import { resetDB } from "../../test/db.ts";
import { db, pool } from "../../db/index.ts";
import { products, productVariants, users, type NewProduct, type NewProductVariant } from "../../db/schema.ts";


beforeEach(async () => {
   await resetDB();
});

afterAll(() => pool.end());

async function addVariant(productId: string, data: Partial<NewProductVariant> = {}){
   const [variant] = await db
      .insert(productVariants)
      .values({ productId, sku: crypto.randomUUID(), priceAmount: 1000, currency: "NPR", ...data })
      .returning();
   
   return variant!;
}

async function findVariant(id: string){
   const [variant] = await db.select().from(productVariants).where(eq(productVariants.id, id));
   return variant!;
}

async function createProduct(data: Partial<NewProduct> = {}){
   const [product] = await db
      .insert(products)
      .values({ title: "Shirt", slug: `shirt-${crypto.randomUUID()}`, status: "active", ...data })
      .returning();

   return product!;
}

async function loginCustomer(email = "customer@example.com"){
   const agent = request.agent(app);

   await agent
      .post("/api/v1/auth/register")
      .send({ email, password: "test-password-123"})
      .expect(201);

   return agent;
}

async function loginAdmin(){
   const email = "admin@example.com";
   const agent = await loginCustomer(email);
   await db.update(users).set({ role: "admin" }).where(eq(users.email, email));

   return agent;
}

const someId = "00000000-0000-4000-8000-000000000000";

const adminRoutes = [
   ["get", "/api/v1/admin/products"],
   ["get", `/api/v1/admin/products/${someId}`],
   ["post", "/api/v1/admin/products"],
   ["patch", `/api/v1/admin/products/${someId}`],
   ["post",  `/api/v1/admin/products/${someId}/variants`],
   ["patch", `/api/v1/admin/products/${someId}/variants/${someId}`]
] as const;

// Tests
describe("admin access", () => {
   test.each(adminRoutes)("%s %s without login returns 401", async (method, url) => {
      await request(app)[method](url).expect(401);
   });

   test.each(adminRoutes)("%s %s as a customer returning 403", async (method, url) => {
      const customer = await loginCustomer();

      await customer[method](url).expect(403);
   });
});

describe("GET /api/v1/products", () => {
   test("returns the cheapest active variant as the price", async () => {
      const product = await createProduct();
      await addVariant(product.id);
      await addVariant(product.id, { priceAmount: 500, isActive: false });

      const res = await request(app).get("/api/v1/products").expect(200);

      expect(res.body.products).toEqual([{
         id: product.id,
         title: "Shirt",
         slug: product.slug,
         price: { amount: 1000, currency: "NPR" },
         image: null
      }]);
   });

   test.each([
      ["a draft", "draft", true],
      ["archived", "archived", true],
      ["without an active variant", "active", false]
   ] as const)("hides a product that is %s", async (_label, status, isActive) => {
      const product = await createProduct({ status });
      await addVariant(product.id, { isActive });

      const list = await request(app).get("/api/v1/products").expect(200);

      expect(list.body.products).toEqual([]);
      await request(app).get(`/api/v1/products/${product.slug}`).expect(404);
   });

   test("paginates", async () => {
      for(let i = 0; i < 3; i++){
         const product = await createProduct();
         await addVariant(product.id);
      }

      const res = await request(app).get("/api/v1/products?page=2&limit=2").expect(200);

      expect(res.body.products).toHaveLength(1);
      expect(res.body.pagination).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
   })
})

describe("GET /api/v1/products/:slug", () => {
   test("shows inStock instead of the stock number, and only active variants", async () => {
      const product = await createProduct();
      await addVariant(product.id, { stockQuantity: 0 });
      await addVariant(product.id, { isActive: false });

      const res = await request(app).get(`/api/v1/products/${product.slug}`).expect(200);

      expect(res.body.product.variants).toHaveLength(1);
      expect(res.body.product.variants[0].inStock).toBe(false);
      expect(res.body.product.variants[0]).not.toHaveProperty("stockQuantity");
   });

   test.each(["no-such-product", "Bad_Slug"])("returns 404 for %s", async (slug) => {
      await request(app).get(`/api/v1/products/${slug}`).expect(404);
   });
});


describe("POST /api/v1/admin/products", () => {
   const variant = { sku: "NS-1", priceAmount: 1500, currency: "NPR" };
   const body = { title: "New shirt", slug: "new-shirt", variants: [variant] };

   test("creates a draft product with it's variant", async () => {
      const admin = await loginAdmin();

      await admin.post("/api/v1/admin/products").send(body).expect(201);

      const savedProducts = await db.select().from(products);
      expect(savedProducts).toHaveLength(1);
      expect(savedProducts[0]!.status).toBe("draft");
      expect(await db.select().from(productVariants)).toHaveLength(1);
   });

   test("saves nothing when the SKU is taken", async () => {
      const existing = await createProduct();
      await addVariant(existing.id, { sku: "NS-1" });
      const admin = await loginAdmin();

      await admin.post("/api/v1/admin/products").send(body).expect(409);

      expect(await db.select().from(products)).toHaveLength(1);
   });

   test.each([
      ["no variants", { ...body, variants: [] }],
      ["a negative price", { ...body, variants: [{ ...variant, priceAmount: -1 }] }],
      ["a bad slug", { ...body, slug: "Bad_Slug" }]
   ])("returns 400 for %s", async (_label, invalidBody) => {
      const admin = await loginAdmin();

      await admin.post("/api/v1/admin/products").send(invalidBody).expect(400);

      expect(await db.select().from(products)).toHaveLength(0);
   });
});

describe("PATCH /api/v1/admin/products/:id", () => {
   test("publishing a draft makes it public", async () => {
      const product = await createProduct({ status: "draft" });
      await addVariant(product.id);
      const admin = await loginAdmin();

      await admin.patch(`/api/v1/admin/products/${product.id}`).send({ status: "active" }).expect(200);

      const res = await request(app).get("/api/v1/products").expect(200);
      expect(res.body.products).toHaveLength(1);
   });

   test("returns 400 for an empty body", async () => {
      const product = await createProduct();
      const admin = await loginAdmin();

      await admin.patch(`/api/v1/admin/products/${product.id}`).send({}).expect(400);
   });
});

describe("admin variants", () => {
   const newVariant = { sku: "NEW-1", priceAmount: 900, currency: "NPR" };

   test("adds a variant, then rejects the same SKU", async () => {
      const product = await createProduct();
      const admin = await loginAdmin();
      const url = `/api/v1/admin/products/${product.id}/variants`;

      await admin.post(url).send(newVariant).expect(201);
      await admin.post(url).send(newVariant).expect(409);
   });

   test("returns 404 when the product does not exist", async () => {
      const admin = await loginAdmin();

      await admin.post(`/api/v1/admin/products/${someId}/variants`).send(newVariant).expect(404);
   });

   test("changing only the price keeps the stock", async () => {
      const product = await createProduct();
      const variant = await addVariant(product.id, { stockQuantity: 5 });
      const admin = await loginAdmin();

      await admin
         .patch(`/api/v1/admin/products/${product.id}/variants/${variant.id}`)
         .send({ priceAmount: 1200 })
         .expect(200);

      const saved = await findVariant(variant.id);
      expect(saved.priceAmount).toBe(1200);
      expect(saved.stockQuantity).toBe(5);
   });

   test("cannot edit a variant through another product", async () => {
      const owner = await createProduct();
      const other = await createProduct();
      const variant = await addVariant(owner.id);
      const admin = await loginAdmin();

      await admin
         .patch(`/api/v1/admin/products/${other.id}/variants/${variant.id}`)
         .send({ priceAmount: 1 })
         .expect(404);

      expect((await findVariant(variant.id)).priceAmount).toBe(1000);
   });
});