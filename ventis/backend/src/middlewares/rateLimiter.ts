import rateLimit from 'express-rate-limit';

export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 min
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Demasiados intentos. Intenta en 15 minutos.' },
});

export const apiLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 min
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Límite de requests excedido.' },
});
