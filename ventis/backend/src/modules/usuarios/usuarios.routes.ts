import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { authorize } from '../../middlewares/authorize';
import { query } from '../../config/database';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

const router = Router();
router.use(authenticate);

router.get('/', authorize('ADMIN', 'GERENTE'), async (req, res, next) => {
    try {
        const result = await query(
            `SELECT u.id,u.nombre,u.email,u.telefono,u.activo,u.ultimo_login,u.created_at,r.nombre as rol FROM usuarios u JOIN roles r ON r.id=u.rol_id WHERE u.business_id=? AND u.deleted_at IS NULL ORDER BY u.nombre`,
            [req.businessId]
        );
        res.json({ success: true, data: result.rows });
    } catch (err) { next(err); }
});

router.post('/', authorize('ADMIN'), async (req, res, next) => {
    try {
        const { nombre, email, password, rol_nombre, telefono } = req.body;
        const rol = await query(`SELECT id FROM roles WHERE business_id=? AND nombre=?`, [req.businessId, rol_nombre]);
        if (!rol.rows[0]) { res.status(400).json({ error: 'Rol no encontrado' }); return; }
        const hash = await bcrypt.hash(password, 10);
        const id = crypto.randomUUID();
        await query(
            `INSERT INTO usuarios (id,business_id,rol_id,nombre,email,password_hash,telefono) VALUES (?,?,?,?,?,?,?)`,
            [id, req.businessId, rol.rows[0].id, nombre, email, hash, telefono || null]
        );
        res.status(201).json({ success: true, data: { id, nombre, email, telefono, activo: true } });
    } catch (err) { next(err); }
});

router.patch('/:id', authorize('ADMIN'), async (req, res, next) => {
    try {
        const { activo, rol_nombre, telefono } = req.body;
        let rolId = null;
        if (rol_nombre) {
            const rol = await query(`SELECT id FROM roles WHERE business_id=? AND nombre=?`, [req.businessId, rol_nombre]);
            rolId = rol.rows[0]?.id;
        }
        await query(
            `UPDATE usuarios SET activo=COALESCE(?,activo), rol_id=COALESCE(?,rol_id), telefono=COALESCE(?,telefono) WHERE id=? AND business_id=?`,
            [activo, rolId, telefono, req.params.id, req.businessId]
        );
        const updated = await query(`SELECT id,nombre,email,activo FROM usuarios WHERE id=? AND business_id=?`, [req.params.id, req.businessId]);
        res.json({ success: true, data: updated.rows[0] });
    } catch (err) { next(err); }
});

router.delete('/:id', authorize('ADMIN'), async (req, res, next) => {
    try {
        if (req.params.id === req.user!.userId) { res.status(400).json({ error: 'No puedes eliminarte a ti mismo' }); return; }
        await query(`UPDATE usuarios SET deleted_at=NOW(), activo=FALSE WHERE id=? AND business_id=?`, [req.params.id, req.businessId]);
        res.json({ success: true });
    } catch (err) { next(err); }
});

export default router;
