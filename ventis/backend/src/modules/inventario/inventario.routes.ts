import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { query } from '../../config/database';
import crypto from 'crypto';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
    try {
        const { alerta } = req.query as any;
        let sql = `SELECT i.*, p.nombre, p.codigo_barras, p.unidad, p.precio_venta, p.precio_costo,
               c.nombre as categoria_nombre, c.icono as categoria_icono
               FROM inventario i JOIN productos p ON p.id=i.producto_id AND p.deleted_at IS NULL
               LEFT JOIN categorias c ON c.id=p.categoria_id
               WHERE i.business_id=?`;
        if (alerta === 'bajo') sql += ' AND i.stock_actual <= i.stock_minimo';
        sql += ' ORDER BY p.nombre';
        const result = await query(sql, [req.businessId]);
        res.json({ success: true, data: result.rows });
    } catch (err) { next(err); }
});

// Ajustar stock manualmente
router.patch('/:productoId', async (req, res, next) => {
    try {
        const { stock_actual, stock_minimo, ubicacion, motivo } = req.body;
        await query(
            `UPDATE inventario SET stock_actual=COALESCE(?,stock_actual), stock_minimo=COALESCE(?,stock_minimo), ubicacion=COALESCE(?,ubicacion), updated_at=NOW()
       WHERE producto_id=? AND business_id=?`,
            [stock_actual, stock_minimo, ubicacion, req.params.productoId, req.businessId]
        );
        const result = await query(`SELECT * FROM inventario WHERE producto_id=? AND business_id=?`, [req.params.productoId, req.businessId]);
        if (!result.rows[0]) { res.status(404).json({ error: 'Inventario no encontrado' }); return; }
        // Log en auditoría
        await query(`INSERT INTO auditoria (id,business_id,usuario_id,accion,tabla,registro_id) VALUES (?,?,'AJUSTE_INVENTARIO','inventario',?)`,
            [crypto.randomUUID(), req.businessId, req.user!.userId, result.rows[0].id]);
        res.json({ success: true, data: result.rows[0] });
    } catch (err) { next(err); }
});

export default router;
