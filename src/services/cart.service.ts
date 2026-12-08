import mongoose from "mongoose";
import Cart from "../models/cart.model";
import Product from "../models/product.model";

const findUserCart = async (userId: string) => {
  const cart = await Cart.findOne({ user: userId });

  if (!cart) {
    throw new Error("Cart not found");
  }

  return cart;
};

const populateCart = async (cart: InstanceType<typeof Cart>) => {
  await cart.populate("items.product");
  return cart;
};

export const getCart = async (userId: string) => {
  let cart = await Cart.findOne({ user: userId });

  if (!cart) {
    cart = await Cart.create({
      user: userId,
      items: [],
    });
  }

  return populateCart(cart);
};

//#TODO
export const addToCart = async (
  userId: string,
  productId: string,
  quantity: number = 1,
) => {
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error("Quantity must be a positive integer");
  }

  const product = await Product.findById(productId);

  if (!product) {
    throw new Error("Product not found");
  }

  let cart = await Cart.findOne({ user: userId });

  if (!cart) {
    cart = await Cart.create({
      user: userId,
      items: [],
    });
  }

  const existingItem = cart.items.find(
    (item) => item.product.toString() === productId,
  );

  if (existingItem) {
    existingItem.quantity += quantity;
  } else {
    cart.items.push({
      product: new mongoose.Types.ObjectId(productId),
      quantity,
    });
  }

  await cart.save();

  return populateCart(cart);
};

type QuantityAction = "increase" | "decrease";

export const updateCartQuantity = async (
  userId: string,
  productId: string,
  action: QuantityAction,
) => {
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  if (action !== "increase" && action !== "decrease") {
    throw new Error("Invalid quantity action");
  }

  const cart = await findUserCart(userId);
  const item = cart.items.find((item) => item.product.toString() === productId);

  if (!item) {
    throw new Error("Product not found in cart");
  }

  if (action === "increase") {
    item.quantity += 1;
  } else {
    item.quantity -= 1;
  }

  if (item.quantity <= 0) {
    const itemIndex = cart.items.findIndex(
      (cartItem) => cartItem.product.toString() === productId,
    );

    if (item.quantity <= 0) {
      cart.items.splice(itemIndex, 1); //splice() modifies the existing array rather than replacing it.
    } //array.splice(startIndex, deleteCount);
  }

  await cart.save();

  return populateCart(cart);
};

export const removeFromCart = async (userId: string, productId: string) => {
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const cart = await findUserCart(userId);

  const itemIndex = cart.items.findIndex(
    (item) => item.product.toString() === productId,
  );

  if (itemIndex === -1) {
    throw new Error("Product not found in cart");
  }

  cart.items.splice(itemIndex, 1);

  await cart.save();

  return populateCart(cart);
};

export const clearCart = async (userId: string) => {
  const cart = await findUserCart(userId);

  cart.items.splice(0, cart.items.length);

  await cart.save();

  return cart;
};

// Without populate:
// {
//   "product": "product789",
//   "quantity": 2
// }

// With populate:
// {
//   "product": {
//     "_id": "product789",
//     "name": "Nike Shoes",
//     "price": 2499,
//     "image": "shoe.jpg"
//   },
//   "quantity": 2
// }
