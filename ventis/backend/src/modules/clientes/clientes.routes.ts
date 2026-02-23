import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { query } from '../../config/database';
import crypto from 'crypto';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
    try {
        const { search } = req.query as any;
        let sql = `SELECT * FROM clientes WHERE business_id=? AND deleted_at IS NULL`;
        const params: any[] = [req.businessId];
        if (search) { params.push(`%${search}%`); sql += ` AND (nombre LIKE ? OR nro_doc LIKE ?)`; params.push(`%${search}%`); }
        sql += ` ORDER BY nombre`;
        const result = await query(sql, params);
        res.json({ success: true, data: result.rows });
    } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
    try {
        const { nombre, tipo_doc, nro_doc, email, telefono, direccion } = req.body;
        const id = crypto.randomUUID();
        await query(
            `INSERT INTO clientes (id, business_id,nombre,tipo_doc,nro_doc,email,telefono,direccion) VALUES (?,?,?,?,?,?,?,?)`,
            [id, req.businessId, nombre, tipo_doc || 'DNI', nro_doc || null, email || null, telefono || null, direccion || null]
        );
        res.status(201).json({ success: true, data: { id, business_id: req.businessId, nombre, tipo_doc, nro_doc, email, telefono, direccion } });
    } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
    try {
        const { nombre, tipo_doc, nro_doc, email, telefono, direccion } = req.body;
        await query(
            `UPDATE clientes SET nombre=?,tipo_doc=?,nro_doc=?,email=?,telefono=?,direccion=? WHERE id=? AND business_id=? AND deleted_at IS NULL`,
            [nombre, tipo_doc, nro_doc, email, telefono, direccion, req.params.id, req.businessId]
        );
        const result = await query(`SELECT * FROM clientes WHERE id=? AND business_id=?`, [req.params.id, req.businessId]);
        if (!result.rows[0]) { res.status(404).json({ error: 'Cliente no encontrado' }); return; }
        res.json({ success: true, data: result.rows[0] });
    } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
    try {
        await query(`UPDATE clientes SET deleted_at=NOW() WHERE id=? AND business_id=?`, [req.params.id, req.businessId]);
        res.json({ success: true });
    } catch (err) { next(err); }
});

export default router;
