import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { AuthRepository } from './auth.repository';
import { LoginDTO } from './auth.schema';

const repo = new AuthRepository();

export class AuthService {
    async login(data: LoginDTO) {
        const user = await repo.findUserByEmailAndSlug(data.email, data.businessSlug);
        if (!user) throw { status: 401, message: 'Credenciales inválidas' };

        const valid = await bcrypt.compare(data.password, user.password_hash);
        if (!valid) throw { status: 401, message: 'Credenciales inválidas' };

        const accessToken = jwt.sign(
            { userId: user.id, businessId: user.business_id, role: user.rol_nombre },
            env.JWT_SECRET,
            { expiresIn: '15m' }
        );
        const refreshToken = jwt.sign(
            { userId: user.id },
            env.JWT_REFRESH_SECRET,
            { expiresIn: '7d' }
        );

        const hash = await bcrypt.hash(refreshToken, 10);
        await repo.updateLastLogin(user.id, hash);

        return {
            accessToken,
            refreshToken,
            user: {
                id: user.id,
                nombre: user.nombre,
                email: user.email,
                role: user.rol_nombre,
                businessId: user.business_id,
                businessNombre: user.business_nombre,
            },
        };
    }

    async refresh(refreshToken: string) {
        let payload: any;
        try {
            payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);
        } catch {
            throw { status: 401, message: 'Refresh token inválido o expirado' };
        }

        const storedHash = await repo.getRefreshToken(payload.userId);
        if (!storedHash) throw { status: 401, message: 'Sesión terminada' };

        const valid = await bcrypt.compare(refreshToken, storedHash);
        if (!valid) throw { status: 401, message: 'Refresh token inválido' };

        const user = await repo.findById(payload.userId);
        if (!user) throw { status: 401, message: 'Usuario no encontrado' };

        const newAccessToken = jwt.sign(
            { userId: user.id, businessId: user.business_id, role: user.rol_nombre },
            env.JWT_SECRET,
            { expiresIn: '15m' }
        );
        return { accessToken: newAccessToken };
    }

    async logout(userId: string) {
        await repo.clearRefreshToken(userId);
    }
}
