import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { query } from '../../config/database';
import crypto from 'crypto';

const router = Router();
router.use(authenticate);

// Registrar venta - REEMPLAZO DE SP PARA MYSQL
router.post('/', async (req, res, next) => {
    try {
        const { sesion_caja_id, cliente_id, metodo_pago, items, descuento, monto_recibido, notas } = req.body;
        if (!items || items.length === 0) { res.status(400).json({ error: 'La venta debe tener al menos un producto' }); return; }

        const ventaId = crypto.randomUUID();
        let subtotal = 0;

        // Simular lógica de SP en JS
        for (const item of items) {
            subtotal += item.cantidad * item.precio;
        }

        const total = subtotal - (descuento || 0);
        const vuelto = (monto_recibido || 0) > total ? (monto_recibido || 0) - total : 0;

        // Insertar Venta
        await query(
            `INSERT INTO ventas (id, business_id, sesion_caja_id, usuario_id, cliente_id, metodo_pago, subtotal, descuento, total, monto_recibido, vuelto, notas, estado)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'COMPLETADA')`,
            [ventaId, req.businessId, sesion_caja_id, req.user!.userId, cliente_id || null, metodo_pago || 'EFECTIVO', subtotal, descuento || 0, total, monto_recibido || 0, vuelto, notas || '']
        );

        // Insertar Detalles y actualizar Inventario
        for (const item of items) {
            const detalleId = crypto.randomUUID();
            await query(
                `INSERT INTO detalle_ventas (id, venta_id, producto_id, cantidad, precio_unitario, subtotal)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [detalleId, ventaId, item.id, item.cantidad, item.precio, item.cantidad * item.precio]
            );

            // Actualizar Inventario (Stock)
            await query(
                `UPDATE inventario SET stock_actual = stock_actual - ?, updated_at = NOW() 
                 WHERE producto_id = ? AND business_id = ?`,
                [item.cantidad, item.id, req.businessId]
            );
        }

        const result = await query(`SELECT * FROM ventas WHERE id = ?`, [ventaId]);
        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (err) { next(err); }
});

// Historial de ventas
router.get('/', async (req, res, next) => {
    try {
        const { fecha_inicio, fecha_fin, estado, page = '1', limit = '20' } = req.query as any;
        const offset = (parseInt(page) - 1) * parseInt(limit);

        let sql = `SELECT v.*, u.nombre as cajero_nombre, c.nombre as cliente_nombre
               FROM ventas v
               LEFT JOIN usuarios u ON u.id=v.usuario_id
               LEFT JOIN clientes c ON c.id=v.cliente_id
               WHERE v.business_id=?`;

        const params: any[] = [req.businessId];
        if (fecha_inicio) { params.push(fecha_inicio); sql += ` AND v.created_at >= ?`; }
        if (fecha_fin) { params.push(fecha_fin + ' 23:59:59'); sql += ` AND v.created_at <= ?`; }
        if (estado) { params.push(estado); sql += ` AND v.estado = ?`; }

        sql += ` ORDER BY v.created_at DESC LIMIT ? OFFSET ?`;
        params.push(parseInt(limit), offset);

        const result = await query(sql, params);

        // Cargar items para cada venta (reemplazo de json_agg)
        const ventas = result.rows;
        for (const v of ventas) {
            const itemsResult = await query(
                `SELECT p.nombre, dv.cantidad, dv.precio_unitario as precio, dv.subtotal
                 FROM detalle_ventas dv JOIN productos p ON p.id=dv.producto_id WHERE dv.venta_id=?`,
                [v.id]
            );
            v.items = itemsResult.rows;
        }

        res.json({ success: true, data: ventas });
    } catch (err) { next(err); }
});

// Detalle de venta
router.get('/:id', async (req, res, next) => {
    try {
        const v = await query(`SELECT v.*, u.nombre as cajero_nombre, c.nombre as cliente_nombre FROM ventas v LEFT JOIN usuarios u ON u.id=v.usuario_id LEFT JOIN clientes c ON c.id=v.cliente_id WHERE v.id=? AND v.business_id=?`, [req.params.id, req.businessId]);
        if (!v.rows[0]) { res.status(404).json({ error: 'Venta no encontrada' }); return; }
        const items = await query(`SELECT dv.*,p.nombre,p.unidad FROM detalle_ventas dv JOIN productos p ON p.id=dv.producto_id WHERE dv.venta_id=?`, [req.params.id]);
        res.json({ success: true, data: { ...v.rows[0], items: items.rows } });
    } catch (err) { next(err); }
});

// Anular venta
router.patch('/:id/anular', async (req, res, next) => {
    try {
        const { motivo } = req.body;
        await query(
            `UPDATE ventas SET estado='ANULADA', anulada_at=NOW(), anulada_por=?, notas=CONCAT(notas,' | ANULACIÓN: ',?) WHERE id=? AND business_id=? AND estado='COMPLETADA'`,
            [req.user!.userId, motivo || '', req.params.id, req.businessId]
        );
        const result = await query(`SELECT * FROM ventas WHERE id=?`, [req.params.id]);
        if (!result.rows[0]) { res.status(400).json({ error: 'No se puede anular esta venta' }); return; }
        // Revertir inventario
        const items = await query(`SELECT * FROM detalle_ventas WHERE venta_id=?`, [req.params.id]);
        for (const item of items.rows) {
            await query(`UPDATE inventario SET stock_actual=stock_actual+?, updated_at=NOW() WHERE producto_id=? AND business_id=?`, [item.cantidad, item.producto_id, req.businessId]);
        }
        res.json({ success: true, data: result.rows[0] });
    } catch (err) { next(err); }
});

export default router;
