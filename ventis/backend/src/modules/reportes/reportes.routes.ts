import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { query } from '../../config/database';

const router = Router();
router.use(authenticate);

// Reporte diario
router.get('/diario', async (req, res, next) => {
    try {
        const { fecha } = req.query as any;
        const f = fecha || new Date().toISOString().split('T')[0];
        const [ventas, porMetodo, porProducto, utilidad] = await Promise.all([
            query(`SELECT COALESCE(SUM(total),0) as total, COUNT(*) as cantidad, COUNT(CASE WHEN estado='ANULADA' THEN 1 END) as anuladas FROM ventas WHERE business_id=? AND DATE(created_at)=?`, [req.businessId, f]),
            query(`SELECT metodo_pago, COALESCE(SUM(total),0) as total, COUNT(*) as cantidad FROM ventas WHERE business_id=? AND DATE(created_at)=? AND estado='COMPLETADA' GROUP BY metodo_pago`, [req.businessId, f]),
            query(`SELECT p.nombre, SUM(dv.cantidad) as cantidad, SUM(dv.subtotal) as ingresos FROM detalle_ventas dv JOIN ventas v ON v.id=dv.venta_id JOIN productos p ON p.id=dv.producto_id WHERE v.business_id=? AND DATE(v.created_at)=? AND v.estado='COMPLETADA' GROUP BY p.id,p.nombre ORDER BY ingresos DESC LIMIT 10`, [req.businessId, f]),
            query(`SELECT COALESCE(SUM(dv.subtotal-(dv.cantidad*dv.precio_costo)),0) as utilidad_bruta FROM detalle_ventas dv JOIN ventas v ON v.id=dv.venta_id WHERE v.business_id=? AND DATE(v.created_at)=? AND v.estado='COMPLETADA'`, [req.businessId, f]),
        ]);
        res.json({ success: true, data: { fecha: f, resumen: ventas.rows[0], por_metodo_pago: porMetodo.rows, top_productos: porProducto.rows, utilidad: utilidad.rows[0] } });
    } catch (err) { next(err); }
});

// Reporte por rango de fechas
router.get('/rango', async (req, res, next) => {
    try {
        const { fecha_inicio, fecha_fin } = req.query as any;
        if (!fecha_inicio || !fecha_fin) { res.status(400).json({ error: 'Se requiere fecha_inicio y fecha_fin' }); return; }
        const [resumen, porDia, utilidad] = await Promise.all([
            query(`SELECT COALESCE(SUM(total),0) as total_ventas, COUNT(*) as nro_ventas FROM ventas WHERE business_id=? AND DATE(created_at) BETWEEN ? AND ? AND estado='COMPLETADA'`, [req.businessId, fecha_inicio, fecha_fin]),
            query(`SELECT DATE(created_at) as fecha, COALESCE(SUM(total),0) as total, COUNT(*) as cantidad FROM ventas WHERE business_id=? AND DATE(created_at) BETWEEN ? AND ? AND estado='COMPLETADA' GROUP BY DATE(created_at) ORDER BY fecha`, [req.businessId, fecha_inicio, fecha_fin]),
            query(`SELECT COALESCE(SUM(dv.subtotal-(dv.cantidad*dv.precio_costo)),0) as utilidad_bruta FROM detalle_ventas dv JOIN ventas v ON v.id=dv.venta_id WHERE v.business_id=? AND DATE(v.created_at) BETWEEN ? AND ? AND v.estado='COMPLETADA'`, [req.businessId, fecha_inicio, fecha_fin]),
        ]);
        res.json({ success: true, data: { fecha_inicio, fecha_fin, resumen: resumen.rows[0], por_dia: porDia.rows, utilidad: utilidad.rows[0] } });
    } catch (err) { next(err); }
});

export default router;
