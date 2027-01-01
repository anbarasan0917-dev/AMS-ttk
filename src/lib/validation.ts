import { z } from "zod";

export const memberStatusSchema = z.enum(["ACTIVE", "INACTIVE"]);
export const categoryTypeSchema = z.enum(["INCOME", "EXPENSE"]);
export const categoryStatusSchema = z.enum(["ACTIVE", "INACTIVE"]);
export const transactionTypeSchema = z.enum(["INCOME", "EXPENSE"]);
export const eventStatusSchema = z.enum(["ACTIVE", "INACTIVE"]);

export const createMemberSchema = z.object({
  memberName: z.string().trim().min(1, "Member name is required").max(200),
  phoneNumber: z
    .string()
    .trim()
    .regex(/^[0-9]{10}$/, "Enter a valid 10-digit mobile number")
    .optional()
    .or(z.literal("")),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const updateMemberSchema = createMemberSchema.partial().extend({
  status: memberStatusSchema.optional(),
});

export const createCategorySchema = z.object({
  categoryName: z.string().trim().min(1, "Category name is required").max(150),
  categoryType: categoryTypeSchema,
});

export const updateCategorySchema = z.object({
  categoryName: z.string().trim().min(1).max(150).optional(),
  status: categoryStatusSchema.optional(),
});

export const createTransactionSchema = z.object({
  transactionType: transactionTypeSchema,
  memberId: z.string().trim().min(1).optional().nullable(),
  categoryId: z.string().trim().min(1, "Category is required"),
  eventId: z.string().trim().min(1).optional().nullable(),
  amount: z.coerce.number().positive("Amount must be greater than zero"),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  transactionDate: z.coerce.date(),
});

export const updateTransactionSchema = createTransactionSchema.partial();

export const createEventSchema = z.object({
  eventName: z.string().trim().min(1, "Event name is required").max(150),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const updateEventSchema = z.object({
  eventName: z.string().trim().min(1).max(150).optional(),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  status: eventStatusSchema.optional(),
});

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export const adminRoleSchema = z.enum(["SUPER_ADMIN", "ADMIN"]);

export const createAdminSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(50)
    .regex(/^[a-zA-Z0-9_.-]+$/, "Username can only contain letters, numbers, dots, dashes and underscores"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: adminRoleSchema.optional(),
});

export const updateAdminSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(50)
    .regex(/^[a-zA-Z0-9_.-]+$/, "Username can only contain letters, numbers, dots, dashes and underscores")
    .optional(),
  password: z.string().min(8, "Password must be at least 8 characters").optional().or(z.literal("")),
  role: adminRoleSchema.optional(),
});

export const updateProfileSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(50)
    .regex(/^[a-zA-Z0-9_.-]+$/, "Username can only contain letters, numbers, dots, dashes and underscores")
    .optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, "New password must be at least 8 characters"),
});

export const dateRangeSchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});
