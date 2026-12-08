import Product from "../models/product.model";

export async function getProducts() {
  const products = await Product.find()
    .select("name price image category rating")
    .lean();

  return products;
}

export async function getProductDetails(productId: string) {
  const product = await Product.findById(productId).lean();

  if (!product) {
    throw new Error("Product not found");
  }

  return product;
}

export const searchProductsService = async (search: string) => {
  console.log("SEARCH ROUTE HIT");
  const products = await Product.find({
    name: { $regex: search, $options: "i" }, //#TODO
  });

  return products;
};
