import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { query } from '../../config/database';
import crypto from 'crypto';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
    try {
        const result = await query(
            `SELECT * FROM proveedores WHERE business_id=? AND deleted_at IS NULL ORDER BY nombre`,
            [req.businessId]
        );
        res.json({ success: true, data: result.rows });
    } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
    try {
        const { nombre, ruc, contacto, telefono, email } = req.body;
        const id = crypto.randomUUID();
        await query(
            `INSERT INTO proveedores (id,business_id,nombre,ruc,contacto,telefono,email) VALUES (?,?,?,?,?,?,?)`,
            [id, req.businessId, nombre, ruc || null, contacto || null, telefono || null, email || null]
        );
        res.status(201).json({ success: true, data: { id, business_id: req.businessId, nombre, ruc, contacto, telefono, email } });
    } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
    try {
        const { nombre, ruc, contacto, telefono, email } = req.body;
        await query(
            `UPDATE proveedores SET nombre=?,ruc=?,contacto=?,telefono=?,email=? WHERE id=? AND business_id=?`,
            [nombre, ruc, contacto, telefono, email, req.params.id, req.businessId]
        );
        const result = await query(`SELECT * FROM proveedores WHERE id=?`, [req.params.id]);
        res.json({ success: true, data: result.rows[0] });
    } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
    try {
        await query(`UPDATE proveedores SET deleted_at=NOW() WHERE id=? AND business_id=?`, [req.params.id, req.businessId]);
        res.json({ success: true });
    } catch (err) { next(err); }
});

export default router;
