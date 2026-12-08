import type { Request, Response } from "express";

import {
  getCart,
  addToCart,
  updateCartQuantity,
  removeFromCart,
  clearCart,
} from "../services/cart.service";

export const getCartController = async (req: Request, res: Response) => {
  try {
    const userId = req.session.userId!;

    const cart = await getCart(userId);

    return res.status(200).json({
      success: true,
      cart,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to fetch cart",
    });
  }
};

export const addToCartController = async (req: Request, res: Response) => {
  try {
    const userId = req.session.userId!;
    const { productId } = req.body;

    const cart = await addToCart(userId, productId);
    // console.log(cart);
    return res.status(200).json({
      success: true,
      message: "Product added to cart",
      cart,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to add product",
    });
  }
};

export const updateCartQuantityController = async (
  req: Request,
  res: Response,
) => {
  try {
    const userId = req.session.userId!;
    const { productId, action } = req.body;

    const cart = await updateCartQuantity(userId, productId, action);
    // console.log(cart);

    return res.status(200).json({
      success: true,
      message: "Cart quantity updated",
      cart,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to update cart",
    });
  }
};

export const removeFromCartController = async (req: Request, res: Response) => {
  try {
    const userId = req.session.userId!;
    const { productId } = req.body;

    const cart = await removeFromCart(userId, productId);
    // console.log(cart);

    return res.status(200).json({
      success: true,
      message: "Product removed from cart",
      cart,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to remove product",
    });
  }
};

export const clearCartController = async (req: Request, res: Response) => {
  try {
    const userId = req.session.userId!;

    const cart = await clearCart(userId);
    // console.log(cart);

    return res.status(200).json({
      success: true,
      message: "Cart cleared successfully",
      cart,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to clear cart",
    });
  }
};
