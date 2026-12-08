import User from "../models/user.model";
import bcrypt from "bcryptjs";

export async function signupUser(
  name: string,
  email: string,
  password: string,
) {
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new Error("Email already registered");
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
  });

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
  };
}

export async function loginUser(email: string, password: string) {
  const user = await User.findOne({ email }).select("+password");

  if (!user) {
    throw new Error("Invalid email or password");
  }

  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    throw new Error("Invalid email or password");
  }

  return {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
  };
}

export async function getUserInfo(id: string) {
  const user = await User.findById(id);

  if (!user) {
    throw new Error("User not found");
  }

  return {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    address: user.address || "",
    phone: user.phone || "",
    city: user.city || "",
    state: user.state || "",
    pincode: user.pincode || "",
  };
}

interface UpdateProfileData {
  name?: string;
  email?: string;
  address?: string;
  phone?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

export const updateUserProfile = async (
  userId: string,
  data: UpdateProfileData,
) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: data },
    {
      new: true,
      runValidators: true,
    },
  ).select("-password");

  if (!user) {
    throw new Error("User not found");
  }

  return user;
};
