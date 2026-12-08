import { Router } from "express";

import {
  getProductsController,
  getProductDetailsController,
  searchProductsController,
} from "../controllers/product.controller";

import { validate } from "../middlewares/validate.middleware";

import {
  productIdSchema,
  searchProductsSchema,
} from "../validators/product.validator";

const productRouter = Router();

productRouter.get("/", getProductsController);

productRouter.get(
  "/search",
  validate(searchProductsSchema),
  searchProductsController,
);

productRouter.get(
  "/:id",
  validate(productIdSchema),
  getProductDetailsController,
);

export default productRouter;
