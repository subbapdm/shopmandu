import { Router } from "express";
import * as productsController from "./products.controller.ts";

export const productsRouter: Router = Router();

productsRouter.get("/", productsController.list);
productsRouter.get("/:slug", productsController.details);