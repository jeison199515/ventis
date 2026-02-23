import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { query } from '../../config/database';
import crypto from 'crypto';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
    try {
        const result = await query(
            `SELECT c.*, p.nombre as proveedor_nombre, u.nombre as usuario_nombre
             FROM compras c LEFT JOIN proveedores p ON p.id=c.proveedor_id LEFT JOIN usuarios u ON u.id=c.usuario_id
             WHERE c.business_id=? ORDER BY c.created_at DESC`,
            [req.businessId]
        );

        const compras = result.rows;
        for (const c of compras) {
            const items = await query(
                `SELECT pr.nombre, dc.cantidad, dc.precio_costo as costo, dc.subtotal
                 FROM detalle_compras dc JOIN productos pr ON pr.id=dc.producto_id WHERE dc.compra_id=?`,
                [c.id]
            );
            c.items = items.rows;
        }

        res.json({ success: true, data: compras });
    } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
    try {
        const { proveedor_id, nro_factura, items, notas } = req.body;
        const total = items.reduce((s: number, i: any) => s + i.cantidad * i.precio_costo, 0);
        const compraId = crypto.randomUUID();

        await query(
            `INSERT INTO compras (id, business_id,proveedor_id,usuario_id,nro_factura,total,notas) VALUES (?,?,?,?,?,?,?)`,
            [compraId, req.businessId, proveedor_id, req.user!.userId, nro_factura || null, total, notas || null]
        );

        for (const item of items) {
            await query(
                `INSERT INTO detalle_compras (id,compra_id,producto_id,cantidad,precio_costo,subtotal) VALUES (?,?,?,?,?,?)`,
                [crypto.randomUUID(), compraId, item.producto_id, item.cantidad, item.precio_costo, item.cantidad * item.precio_costo]
            );
        }

        const result = await query(`SELECT * FROM compras WHERE id=?`, [compraId]);
        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (err) { next(err); }
});

export default router;
