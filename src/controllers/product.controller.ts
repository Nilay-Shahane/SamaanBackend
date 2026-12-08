import type { Request, Response } from "express";
import {
  getProducts,
  getProductDetails,
  searchProductsService,
} from "../services/product.service";

export async function getProductsController(req: Request, res: Response) {
  try {
    const products = await getProducts();

    res.status(200).json({
      success: true,
      products,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch products",
    });
  }
}

export async function getProductDetailsController(req: Request, res: Response) {
  try {
    const product = await getProductDetails(req.params.id as string);

    res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    console.error("GET PRODUCT DETAILS ERROR:", error);

    if (error instanceof Error && error.message === "Product not found") {
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    }
    return res
      .status(500)
      .json({ success: false, message: "Failed to fetch product details" });
  }
}

export const searchProductsController = async (req: Request, res: Response) => {
  try {
    const search = String(req.query.search || "");

    const products = await searchProductsService(search);

    return res.status(200).json({
      success: true,
      products,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Internal server error",
    });
  }
};
