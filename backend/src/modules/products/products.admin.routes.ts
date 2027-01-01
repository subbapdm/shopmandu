import { Router } from "express";
import { requireRole } from "../auth/auth.middleware.ts";
import * as productsController from "./products.controller.ts";

export const adminProductsRouter: Router = Router();

adminProductsRouter.use(requireRole("admin"));

adminProductsRouter.get("/", productsController.adminList);
adminProductsRouter.get("/:id", productsController.adminDetails);

adminProductsRouter.post("/", productsController.create);
adminProductsRouter.patch("/:id", productsController.update);
adminProductsRouter.post("/:id/variants", productsController.addVariant);
adminProductsRouter.patch("/:id/variants/:variantId", productsController.editVariant);