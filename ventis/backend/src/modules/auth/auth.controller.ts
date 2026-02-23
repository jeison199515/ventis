import { Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service';

const service = new AuthService();

export class AuthController {
    login = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await service.login(req.body);
            res.json({ success: true, data: result });
        } catch (err) { next(err); }
    };

    refresh = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await service.refresh(req.body.refreshToken);
            res.json({ success: true, data: result });
        } catch (err) { next(err); }
    };

    logout = async (req: Request, res: Response, next: NextFunction) => {
        try {
            await service.logout(req.user!.userId);
            res.json({ success: true, message: 'Sesión cerrada' });
        } catch (err) { next(err); }
    };

    me = async (req: Request, res: Response, next: NextFunction) => {
        try {
            res.json({ success: true, data: req.user });
        } catch (err) { next(err); }
    };
}
