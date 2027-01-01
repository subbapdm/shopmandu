import type { RequestHandler } from "express";
import { adminListProductsSchema, createProductSchema, createVariantSchema, listProductsSchema, idSchema, slugSchema, updateProductSchema, updateVariantSchema } from "./products.validation.ts";
import { z } from "zod";

import * as productService from "./products.service.ts";
import { sendError } from "../../errors/send-error.ts";

// Public
export const list: RequestHandler = async (req, res) => {
   const validated = listProductsSchema.safeParse(req.query);
   if(!validated.success){
      res.status(400).json({
         error: { 
            message: "Invalid query parameters", 
            details: z.flattenError(validated.error).fieldErrors 
         }
      });
      return;
   }

   try {
      res.json(await productService.listProducts(validated.data));
   } catch (err) {
      sendError(err, req, res);
   }
}

export const details: RequestHandler = async (req, res) => {
   const slug = slugSchema.safeParse(req.params.slug);
   if(!slug.success){
      res.status(404).json({ 
         error: { 
            message: "Product not found" 
         } 
      });
      return;
   }

   try {
      res.json({ product: await productService.getProductBySlug(slug.data) });
   } catch (err) {
      sendError(err, req, res);
   }
}

// Admin
export const adminList: RequestHandler = async (req, res) => {
   const validated = adminListProductsSchema.safeParse(req.query);
   if(!validated.success){
      res.status(400).json({
         error: { 
            message: "Invalid query parameters",
            details: z.flattenError(validated.error).fieldErrors
         }
      });
      return;
   }

   try {
      res.json(await productService.listProductsForAdmin(validated.data));
   } catch (err) {
      sendError(err, req, res);
   }
}

export const adminDetails: RequestHandler = async (req, res) => {
   const id = idSchema.safeParse(req.params.id);
   if(!id.success){
      res.status(404).json({
         error: {
            message: "Product not founed"
         }
      })
      return;
   }

   try {
      res.json({ product: await productService.getProductForAdmin(id.data) });
   } catch (err) {
      sendError(err, req, res);
   }
}

export const create: RequestHandler = async (req, res) => {
   const validated = createProductSchema.safeParse(req.body);
   if(!validated.success){
      res.status(400).json({
         error: { 
            message: "Invalid request body", 
            details: z.flattenError(validated.error).fieldErrors 
         }
      });
      return;
   }

   try {
      res.status(201).json({ product: await productService.createProduct(validated.data) });
   } catch (err) {
      sendError(err, req, res);
   }
}

export const update: RequestHandler = async (req, res) => {
   const id = idSchema.safeParse(req.params.id);
   if(!id.success){
      res.status(404).json({ error: { message: "Product not found" } });
      return;
   }

   const validated = updateProductSchema.safeParse(req.body);
   if(!validated.success){
      res.status(400).json({
         error: { 
            message: "Invalid request body", 
            details: z.flattenError(validated.error).fieldErrors 
         }
      });
      return;
   }

   try {
      res.json({ product: await productService.updateProduct(id.data, validated.data ) });
   } catch (err) {
      sendError(err, req, res);
   }
}

export const addVariant: RequestHandler = async (req, res) => {
   const id = idSchema.safeParse(req.params.id);
   if(!id.success){
      res.status(404).json({
         error: {
            message: "Product not found"
         }
      });
      return;
   }

   const validated = createVariantSchema.safeParse(req.body);
   if(!validated.success){
      res.status(400).json({
         error: {
            message: "Invalid request body",
            details: z.flattenError(validated.error).fieldErrors
         }
      });
      return;
   }

   try {
      res.status(201).json({ variant: await productService.createVariant(id.data, validated.data)});
   } catch (err) {
      sendError(err, req, res);
   }
}

export const editVariant: RequestHandler = async (req, res) => {
   const id = idSchema.safeParse(req.params.id);
   const variantId = idSchema.safeParse(req.params.variantId);
   if(!id.success || !variantId.success){
      res.status(404).json({ 
         error: {
            message: "Variant not found"
         }
      });
      return;
   }

   const validated = updateVariantSchema.safeParse(req.body);
   if(!validated.success){
      res.status(400).json({
         error: {
            message: "Invalid request body",
            details: z.flattenError(validated.error).fieldErrors
         }
      });
      return;
   }

   try {
      res.json({ variant: await productService.updateVariant(id.data, variantId.data, validated.data) });
   } catch (err) {
      sendError(err, req, res);
   }
}