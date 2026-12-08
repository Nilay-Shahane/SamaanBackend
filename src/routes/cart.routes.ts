import { Router } from "express";

import {
  getCartController,
  addToCartController,
  updateCartQuantityController,
  removeFromCartController,
  clearCartController,
} from "../controllers/cart.controller";

import { validate } from "../middlewares/validate.middleware";

import {
  addToCartSchema,
  updateCartSchema,
  removeFromCartSchema,
} from "../validators/cart.validator";

const cartRouter = Router();

cartRouter.get("/", getCartController);

cartRouter.post("/add", validate(addToCartSchema), addToCartController);

cartRouter.patch(
  "/update",
  validate(updateCartSchema),
  updateCartQuantityController,
);

cartRouter.delete(
  "/remove",
  validate(removeFromCartSchema),
  removeFromCartController,
);

cartRouter.delete("/", clearCartController);

export default cartRouter;
