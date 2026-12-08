import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      select: false,
    },

    address: {
      type: String,
      required: false,
      trim: true,
    },

    phone: {
      type: String,
      required: false,
      trim: true,
    },

    city: {
      type: String,
      required: false,
      trim: true,
    },

    state: {
      type: String,
      required: false,
      trim: true,
    },

    pincode: {
      type: String,
      required: false,
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

const User = mongoose.model("User", userSchema);

export default User;
