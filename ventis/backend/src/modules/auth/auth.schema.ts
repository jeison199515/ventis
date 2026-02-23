import { z } from 'zod';

export const loginSchema = z.object({
    email: z.string().email('Email inválido'),
    password: z.string().min(6, 'Contraseña muy corta'),
    businessSlug: z.string().min(1, 'Negocio requerido'),
});

export const refreshSchema = z.object({
    refreshToken: z.string().min(1, 'Refresh token requerido'),
});

export type LoginDTO = z.infer<typeof loginSchema>;
