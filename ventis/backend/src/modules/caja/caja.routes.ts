import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { query } from '../../config/database';
import crypto from 'crypto';

const router = Router();
router.use(authenticate);

// Abrir sesión de caja
router.post('/abrir', async (req, res, next) => {
    try {
        const { caja_id, monto_apertura } = req.body;
        // Verificar que no haya una sesión abierta para esta caja
        const existing = await query(
            `SELECT id FROM sesiones_caja WHERE caja_id=? AND business_id=? AND estado='ABIERTA' LIMIT 1`,
            [caja_id, req.businessId]
        );
        if (existing.rows[0]) { res.status(400).json({ error: 'Ya hay una sesión abierta para esta caja' }); return; }

        const id = crypto.randomUUID();
        await query(
            `INSERT INTO sesiones_caja (id, business_id, caja_id, usuario_id, monto_apertura) VALUES (?,?,?,?,?)`,
            [id, req.businessId, caja_id, req.user!.userId, monto_apertura || 0]
        );
        const result = await query(`SELECT * FROM sesiones_caja WHERE id=?`, [id]);
        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (err) { next(err); }
});

// Cerrar sesión de caja
router.post('/:sesionId/cerrar', async (req, res, next) => {
    try {
        const { monto_cierre } = req.body;
        // Basic closure logic in JS for now instead of complex SP
        const totals = await query(
            `SELECT 
                COALESCE(SUM(total), 0) as total_ventas,
                COALESCE(SUM(CASE WHEN metodo_pago='EFECTIVO' THEN total ELSE 0 END), 0) as total_efectivo,
                COALESCE(SUM(CASE WHEN metodo_pago='TARJETA' THEN total ELSE 0 END), 0) as total_tarjeta,
                COALESCE(SUM(CASE WHEN metodo_pago='YAPE' THEN total ELSE 0 END), 0) as total_yape
             FROM ventas WHERE sesion_caja_id=? AND estado='COMPLETADA'`,
            [req.params.sesionId]
        );

        const { total_ventas, total_efectivo, total_tarjeta, total_yape } = totals.rows[0];

        await query(
            `UPDATE sesiones_caja SET 
                monto_cierre=?, 
                total_ventas=?, 
                total_efectivo=?, 
                total_tarjeta=?, 
                total_yape=?, 
                estado='CERRADA', 
                cierre_at=NOW() 
             WHERE id=? AND business_id=?`,
            [monto_cierre || 0, total_ventas, total_efectivo, total_tarjeta, total_yape, req.params.sesionId, req.businessId]
        );

        res.json({ success: true, data: { total_ventas, total_efectivo, total_tarjeta, total_yape } });
    } catch (err) { next(err); }
});

// Sesión activa
router.get('/activa', async (req, res, next) => {
    try {
        const result = await query(
            `SELECT sc.*, c.nombre as caja_nombre, u.nombre as cajero_nombre FROM sesiones_caja sc
       JOIN cajas c ON c.id=sc.caja_id JOIN usuarios u ON u.id=sc.usuario_id
       WHERE sc.business_id=? AND sc.estado='ABIERTA' ORDER BY sc.apertura_at DESC LIMIT 1`,
            [req.businessId]
        );
        res.json({ success: true, data: result.rows[0] || null });
    } catch (err) { next(err); }
});

// Historial de sesiones
router.get('/historial', async (req, res, next) => {
    try {
        const result = await query(
            `SELECT sc.*, c.nombre as caja_nombre, u.nombre as cajero_nombre FROM sesiones_caja sc
       JOIN cajas c ON c.id=sc.caja_id JOIN usuarios u ON u.id=sc.usuario_id
       WHERE sc.business_id=? ORDER BY sc.apertura_at DESC LIMIT 30`,
            [req.businessId]
        );
        res.json({ success: true, data: result.rows });
    } catch (err) { next(err); }
});

// Movimientos de caja
router.post('/movimiento', async (req, res, next) => {
    try {
        const { sesion_caja_id, tipo, concepto, monto, metodo_pago } = req.body;
        const id = crypto.randomUUID();
        await query(
            `INSERT INTO movimientos_caja (id, business_id, sesion_caja_id, usuario_id, tipo, concepto, monto, metodo_pago)
       VALUES (?,?,?,?,?,?,?,?)`,
            [id, req.businessId, sesion_caja_id, req.user!.userId, tipo, concepto, monto, metodo_pago || 'EFECTIVO']
        );
        const result = await query(`SELECT * FROM movimientos_caja WHERE id=?`, [id]);
        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (err) { next(err); }
});

router.get('/:sesionId/movimientos', async (req, res, next) => {
    try {
        const result = await query(
            `SELECT mc.*, u.nombre as usuario_nombre FROM movimientos_caja mc
       LEFT JOIN usuarios u ON u.id=mc.usuario_id WHERE mc.sesion_caja_id=? AND mc.business_id=? ORDER BY mc.created_at`,
            [req.params.sesionId, req.businessId]
        );
        res.json({ success: true, data: result.rows });
    } catch (err) { next(err); }
});

// Listar cajas del negocio
router.get('/cajas', async (req, res, next) => {
    try {
        const result = await query(`SELECT * FROM cajas WHERE business_id=? AND activo=TRUE ORDER BY nombre`, [req.businessId]);
        res.json({ success: true, data: result.rows });
    } catch (err) { next(err); }
});

export default router;
