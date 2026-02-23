import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { query } from '../../config/database';
import crypto from 'crypto';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
    try {
        const result = await query(
            `SELECT * FROM categorias WHERE business_id=? AND activo=TRUE ORDER BY nombre`,
            [req.businessId]
        );
        res.json({ success: true, data: result.rows });
    } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
    try {
        const { nombre, color, icono } = req.body;
        const id = crypto.randomUUID();
        await query(
            `INSERT INTO categorias (id, business_id, nombre, color, icono) VALUES (?,?,?,?,?)`,
            [id, req.businessId, nombre, color || '#6366F1', icono || '📦']
        );
        res.status(201).json({ success: true, data: { id, business_id: req.businessId, nombre, color, icono, activo: true } });
    } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
    try {
        const { nombre, color, icono, activo } = req.body;
        await query(
            `UPDATE categorias SET nombre=?,color=?,icono=?,activo=? WHERE id=? AND business_id=?`,
            [nombre, color, icono, activo ?? true, req.params.id, req.businessId]
        );
        const result = await query(`SELECT * FROM categorias WHERE id=?`, [req.params.id]);
        res.json({ success: true, data: result.rows[0] });
    } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
    try {
        await query(`UPDATE categorias SET activo=FALSE WHERE id=? AND business_id=?`, [req.params.id, req.businessId]);
        res.json({ success: true });
    } catch (err) { next(err); }
});

export default router;
