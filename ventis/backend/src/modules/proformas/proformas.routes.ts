import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { query } from '../../config/database';
import crypto from 'crypto';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
    try {
        const result = await query(
            `SELECT pf.*, c.nombre as cliente_nombre, u.nombre as usuario_nombre FROM proformas pf
       LEFT JOIN clientes c ON c.id=pf.cliente_id LEFT JOIN usuarios u ON u.id=pf.usuario_id
       WHERE pf.business_id=? ORDER BY pf.created_at DESC`,
            [req.businessId]
        );
        res.json({ success: true, data: result.rows });
    } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
    try {
        const { cliente_id, items, valid_hasta, notas } = req.body;
        const subtotal = items.reduce((s: number, i: any) => s + i.cantidad * i.precio_unitario, 0);
        const count = await query(`SELECT COUNT(*)+1 as n FROM proformas WHERE business_id=?`, [req.businessId]);
        const nro = 'PRO-' + String(count.rows[0].n).padStart(5, '0');
        const pfId = crypto.randomUUID();

        await query(
            `INSERT INTO proformas (id, business_id,cliente_id,usuario_id,nro_proforma,subtotal,total,valid_hasta,notas) VALUES (?,?,?,?,?,?,?,?,?)`,
            [pfId, req.businessId, cliente_id || null, req.user!.userId, nro, subtotal, subtotal, valid_hasta || null, notas || null]
        );

        for (const item of items) {
            await query(`INSERT INTO detalle_proformas (id,proforma_id,producto_id,cantidad,precio_unitario,subtotal) VALUES (?,?,?,?,?,?)`,
                [crypto.randomUUID(), pfId, item.producto_id, item.cantidad, item.precio_unitario, item.cantidad * item.precio_unitario]);
        }

        const result = await query(`SELECT * FROM proformas WHERE id=?`, [pfId]);
        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
    try {
        const pf = await query(`SELECT pf.*,c.nombre as cliente_nombre FROM proformas pf LEFT JOIN clientes c ON c.id=pf.cliente_id WHERE pf.id=? AND pf.business_id=?`, [req.params.id, req.businessId]);
        if (!pf.rows[0]) { res.status(404).json({ error: 'Proforma no encontrada' }); return; }
        const items = await query(`SELECT dp.*,p.nombre,p.unidad FROM detalle_proformas dp JOIN productos p ON p.id=dp.producto_id WHERE dp.proforma_id=?`, [req.params.id]);
        res.json({ success: true, data: { ...pf.rows[0], items: items.rows } });
    } catch (err) { next(err); }
});

export default router;
