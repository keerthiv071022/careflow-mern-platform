
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// ========================================
// USER SCHEMA
// ========================================

const userSchema = new mongoose.Schema(
  {
    // ========================================
    // PERSONAL INFORMATION
    // ========================================

    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      trim: true,
      default: "",

      match: [
        /^(\+?[0-9]{10,15})?$/,
        "Invalid phone number",
      ],
    },

    // ========================================
    // PASSWORD SECURITY
    // ========================================

    passwordHash: {
      type: String,
      required: true,
      select: false,
    },

    // ========================================
    // ROLE-BASED ACCESS CONTROL
    // ========================================

    role: {
      type: String,

      enum: [
        "patient",
        "doctor",
        "staff",
      ],

      default: "patient",
    },
  },

  {
    timestamps: true,

    // Explicit document versioning

    versionKey: "__v",

    // Detect conflicting document saves

    optimisticConcurrency: true,
  }
);

// ========================================
// PASSWORD COMPARISON
// ========================================

userSchema.methods.comparePassword =
  async function (enteredPassword) {
    if (
      typeof enteredPassword !== "string" ||
      !this.passwordHash
    ) {
      return false;
    }

    return bcrypt.compare(
      enteredPassword,
      this.passwordHash
    );
  };

// ========================================
// REMOVE SENSITIVE RESPONSE FIELDS
// ========================================

userSchema.set("toJSON", {
  transform: function (doc, ret) {
    delete ret.passwordHash;
    delete ret.__v;

    return ret;
  },
});

// ========================================
// CREATE USER MODEL
// ========================================

const User = mongoose.model(
  "User",
  userSchema
);

export default User;
