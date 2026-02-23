import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { query } from '../../config/database';
import crypto from 'crypto';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
    try {
        const { search, categoria_id, page = '1', limit = '50' } = req.query as any;
        const offset = (parseInt(page) - 1) * parseInt(limit);
        let sql = `SELECT p.*, c.nombre as categoria_nombre, c.color as categoria_color, c.icono as categoria_icono,
               COALESCE(i.stock_actual, 0) as stock_actual, COALESCE(i.stock_minimo, 5) as stock_minimo
               FROM productos p
               LEFT JOIN categorias c ON c.id = p.categoria_id
               LEFT JOIN inventario i ON i.producto_id = p.id AND i.business_id = p.business_id
               WHERE p.business_id = ? AND p.deleted_at IS NULL AND p.activo = TRUE`;
        const params: any[] = [req.businessId];
        if (search) { params.push(`%${search}%`); sql += ` AND (p.nombre LIKE ? OR p.codigo_barras LIKE ?)`; params.push(`%${search}%`); }
        if (categoria_id) { params.push(categoria_id); sql += ` AND p.categoria_id = ?`; }
        sql += ` ORDER BY p.nombre LIMIT ? OFFSET ?`;
        params.push(parseInt(limit), offset);
        const result = await query(sql, params);
        res.json({ success: true, data: result.rows });
    } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
    try {
        const result = await query(
            `SELECT p.*, c.nombre as categoria_nombre, COALESCE(i.stock_actual,0) as stock_actual
       FROM productos p LEFT JOIN categorias c ON c.id=p.categoria_id LEFT JOIN inventario i ON i.producto_id=p.id AND i.business_id=p.business_id
       WHERE p.id=? AND p.business_id=? AND p.deleted_at IS NULL`,
            [req.params.id, req.businessId]
        );
        if (!result.rows[0]) { res.status(404).json({ error: 'Producto no encontrado' }); return; }
        res.json({ success: true, data: result.rows[0] });
    } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
    try {
        const { nombre, precio_venta, precio_costo, categoria_id, codigo_barras, unidad, descripcion, es_servicio, stock_inicial, stock_minimo } = req.body;
        const id = crypto.randomUUID();
        await query(
            `INSERT INTO productos (id, business_id, categoria_id, codigo_barras, nombre, descripcion, precio_venta, precio_costo, unidad, es_servicio)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
            [id, req.businessId, categoria_id || null, codigo_barras || null, nombre, descripcion || null, precio_venta, precio_costo || 0, unidad || 'UND', es_servicio || false]
        );

        if (!es_servicio) {
            await query(
                `INSERT IGNORE INTO inventario (id, business_id, producto_id, stock_actual, stock_minimo) VALUES (?,?,?,?,?)`,
                [crypto.randomUUID(), req.businessId, id, stock_inicial || 0, stock_minimo || 5]
            );
        }

        const prod = await query(`SELECT * FROM productos WHERE id=?`, [id]);
        res.status(201).json({ success: true, data: prod.rows[0] });
    } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
    try {
        const { nombre, precio_venta, precio_costo, categoria_id, codigo_barras, unidad, descripcion, es_servicio, activo } = req.body;
        await query(
            `UPDATE productos SET nombre=?, precio_venta=?, precio_costo=?, categoria_id=?, codigo_barras=?, unidad=?, descripcion=?, es_servicio=?, activo=?
       WHERE id=? AND business_id=? AND deleted_at IS NULL`,
            [nombre, precio_venta, precio_costo || 0, categoria_id || null, codigo_barras || null, unidad || 'UND', descripcion || null, es_servicio || false, activo ?? true, req.params.id, req.businessId]
        );
        const result = await query(`SELECT * FROM productos WHERE id=? AND business_id=?`, [req.params.id, req.businessId]);
        if (!result.rows[0]) { res.status(404).json({ error: 'Producto no encontrado' }); return; }
        res.json({ success: true, data: result.rows[0] });
    } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
    try {
        await query(
            `UPDATE productos SET deleted_at=NOW() WHERE id=? AND business_id=?`,
            [req.params.id, req.businessId]
        );
        res.json({ success: true, message: 'Producto eliminado' });
    } catch (err) { next(err); }
});

export default router;
