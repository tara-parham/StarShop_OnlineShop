import { z } from "zod";
const text = (max: number) => z.string().trim().min(1).max(max);
export const credentialsSchema = z.object({
  email: z
    .email()
    .max(254)
    .transform((s) => s.toLowerCase()),
  password: z.string().min(8).max(128),
});
export const registrationSchema = credentialsSchema.extend({ name: text(100) });
export const passwordChangeSchema = z.object({
  oldPassword: z.string().min(1).max(128),
  newPassword: credentialsSchema.shape.password,
});
export const userInfoSchema = z.object({
  name: text(100),
  email: credentialsSchema.shape.email,
  address: z.string().trim().max(300),
  city: z.string().trim().max(100),
  zipcode: z.string().trim().max(20),
});
export const orderSchema = z.object({
  shipping: userInfoSchema.extend({ address: text(300), city: text(100), zipcode: text(20) }),
  items: z.array(z.object({
    productId: text(100),
    quantity: z.number().int().min(1).max(99),
  })).min(1).max(100).refine(
    (items) => new Set(items.map((item) => item.productId)).size === items.length,
    "Each product must appear only once.",
  ),
});
export const ratingSchema = z.object({ rating: z.number().min(1).max(5).multipleOf(0.5) });
export const commentSchema = z.object({
  name: z.string().trim().max(100).optional(),
  body: text(2000),
  parentId: z.uuid().optional(),
});
export const reactionSchema = z.object({ reaction: z.enum(["like", "dislike"]).nullable() });
export const productSchema = z.object({
  name: text(160),
  brand: text(100),
  category: z.enum(["Cosmetics", "Skin Care", "Hair Care", "Self Care"]),
  description: text(5000),
  image: text(2048).refine(
    (s) =>
      /^\/uploads\/[a-f0-9-]+\.(jpg|png|webp)$/.test(s) ||
      /^\/images\/[\w.-]+$/.test(s) ||
      /^https:\/\//.test(s),
    "Use an uploaded image, local image path, or HTTPS URL.",
  ),
  price: z
    .number()
    .finite()
    .min(0)
    .max(1_000_000)
    .refine(
      (n) => Math.abs(n * 100 - Math.round(n * 100)) < 0.00001,
      "Use at most two decimal places.",
    ),
  inStock: z.boolean(),
  newProduct: z.boolean().optional(),
  popularProduct: z.boolean().optional(),
});
export const settingsSchema = z.object({
  storeName: text(80),
  heroTitle: text(120),
  heroDescription: text(600),
  announcement: z.string().trim().max(200),
  contactEmail: z.email().max(254),
});
