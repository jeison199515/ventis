import { query } from '../../config/database';

export class AuthRepository {
    async findUserByEmailAndSlug(email: string, slug: string) {
        const res = await query(
            `SELECT 
                u.id, 
                u.business_id, 
                u.nombre, 
                u.email, 
                u.password_hash, 
                u.activo,
                r.nombre as rol_nombre, 
                b.slug, 
                b.nombre as business_nombre
            FROM usuarios u
            JOIN roles r ON r.id = u.rol_id
            JOIN businesses b ON b.id = u.business_id
            WHERE u.email = ? AND b.slug = ? AND u.activo = TRUE AND u.deleted_at IS NULL`,
            [email, slug]
        );
        return res.rows[0] || null;
    }

    async updateLastLogin(userId: string, refreshTokenHash: string) {
        await query(
            'UPDATE usuarios SET ultimo_login = NOW(), refresh_token = ? WHERE id = ?',
            [refreshTokenHash, userId]
        );
    }

    async findById(userId: string) {
        const res = await query(
            `SELECT 
                u.id, 
                u.business_id, 
                u.nombre, 
                u.email, 
                r.nombre as rol_nombre, 
                b.nombre as business_nombre
            FROM usuarios u 
            JOIN roles r ON r.id = u.rol_id 
            JOIN businesses b ON b.id = u.business_id
            WHERE u.id = ? AND u.activo = TRUE`,
            [userId]
        );
        return res.rows[0] || null;
    }

    async getRefreshToken(userId: string): Promise<string | null> {
        const res = await query('SELECT refresh_token FROM usuarios WHERE id = ?', [userId]);
        return res.rows[0]?.refresh_token || null;
    }

    async clearRefreshToken(userId: string) {
        await query('UPDATE usuarios SET refresh_token = NULL WHERE id = ?', [userId]);
    }
}
