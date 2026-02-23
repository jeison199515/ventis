import { Request, Response, NextFunction } from 'express';

export const authorize = (...roles: string[]) =>
    (req: Request, res: Response, next: NextFunction): void => {
        if (!req.user) {
            res.status(401).json({ error: 'No autenticado' });
            return;
        }
        if (roles.length > 0 && !roles.includes(req.user.role)) {
            res.status(403).json({ error: `Acceso denegado. Roles requeridos: ${roles.join(', ')}` });
            return;
        }
        next();
    };
