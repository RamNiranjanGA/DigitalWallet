import { z } from 'zod';

export const signupSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  name: z.string().min(1, 'Name is required').max(100, 'Name is too long'),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format (E.164 expected)'),
  username: z.string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must not exceed 30 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores')
    .optional(),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const resetPasswordRequestSchema = z.object({
  email: z.string().email('Invalid email address'),
});

export const updatePasswordSchema = z.object({
  password: z.string().min(6, 'Password must be at least 6 characters long'),
});

export const topupSchema = z.object({
  amount: z.number().int().positive('Amount must be a positive integer in smallest currency units'),
});

export const transferSchema = z.object({
  recipient: z.string().min(3, 'Recipient email or username must be provided'),
  amount: z.number().int().positive('Amount must be a positive integer in smallest currency units'),
  pin: z.string().regex(/^\d{4}$/, 'Transaction PIN must be exactly 4-digit code'),
});

export const profileUpdateSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name is too long').optional(),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format').optional(),
});

export const kycSchema = z.object({
  documentType: z.enum(['PASSPORT', 'NATIONAL_ID', 'DRIVERS_LICENSE'], {
    errorMap: () => ({ message: 'Document type must be PASSPORT, NATIONAL_ID, or DRIVERS_LICENSE' }),
  }),
  documentNumber: z.string().min(5, 'Document number must be at least 5 characters').max(50, 'Document number is too long'),
});

/**
 * Express middleware helper to validate request bodies against a schema.
 */
export const validateBody = (schema) => (req, res, next) => {
  try {
    req.body = schema.parse(req.body);
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.warn('Request Body Validation Failed:', error.errors);
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: error.errors.map(err => ({
          path: err.path.join('.'),
          message: err.message,
        })),
      });
    }
    next(error);
  }
};
