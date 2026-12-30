import { Router } from "express";
import { requireRole } from "../auth/auth.middleware.ts";
import * as productsController from "./products.controller.ts";

export const adminProductsRouter: Router = Router();

adminProductsRouter.use(requireRole("admin"));
adminProductsRouter.post("/", productsController.create);
adminProductsRouter.patch("/:id", productsController.update);