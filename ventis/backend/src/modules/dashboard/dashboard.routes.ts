import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { query } from '../../config/database';

const router = Router();
router.use(authenticate);

// Dashboard: métricas del día y totales
router.get('/', async (req, res, next) => {
    try {
        const hoy = new Date().toISOString().split('T')[0];
        const [ventasHoy, ventasMes, topProductos, stockBajo, ventasGrafico] = await Promise.all([
            query(`SELECT COALESCE(SUM(total),0) as total, COUNT(*) as cantidad FROM ventas WHERE business_id=? AND DATE(created_at)=? AND estado='COMPLETADA'`, [req.businessId, hoy]),
            query(`SELECT COALESCE(SUM(total),0) as total, COUNT(*) as cantidad FROM ventas WHERE business_id=? AND DATE_FORMAT(created_at, '%Y-%m')=DATE_FORMAT(NOW(), '%Y-%m') AND estado='COMPLETADA'`, [req.businessId]),
            query(`SELECT p.nombre, SUM(dv.cantidad) as total_vendido, SUM(dv.subtotal) as total_ingresos FROM detalle_ventas dv JOIN ventas v ON v.id=dv.venta_id JOIN productos p ON p.id=dv.producto_id WHERE v.business_id=? AND DATE(v.created_at)=? AND v.estado='COMPLETADA' GROUP BY p.id,p.nombre ORDER BY total_vendido DESC LIMIT 5`, [req.businessId, hoy]),
            query(`SELECT COUNT(*) as cantidad FROM inventario WHERE business_id=? AND stock_actual<=stock_minimo`, [req.businessId]),
            query(`SELECT DATE(created_at) as fecha, COALESCE(SUM(total),0) as total FROM ventas WHERE business_id=? AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) AND estado='COMPLETADA' GROUP BY DATE(created_at) ORDER BY fecha`, [req.businessId]),
        ]);
        const utilidadHoy = await query(
            `SELECT COALESCE(SUM(dv.subtotal - (dv.cantidad * dv.precio_costo)),0) as utilidad FROM detalle_ventas dv JOIN ventas v ON v.id=dv.venta_id WHERE v.business_id=? AND DATE(v.created_at)=? AND v.estado='COMPLETADA'`,
            [req.businessId, hoy]
        );
        res.json({
            success: true, data: {
                ventas_hoy: ventasHoy.rows[0],
                ventas_mes: ventasMes.rows[0],
                utilidad_hoy: utilidadHoy.rows[0].utilidad,
                top_productos: topProductos.rows,
                stock_bajo: parseInt(stockBajo.rows[0].cantidad),
                ventas_grafico: ventasGrafico.rows,
            }
        });
    } catch (err) { next(err); }
});

export default router;
