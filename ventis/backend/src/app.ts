import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env';
import { errorHandler } from './middlewares/errorHandler';
import { apiLimiter, authLimiter } from './middlewares/rateLimiter';

// Routers
import authRoutes from './modules/auth/auth.routes';
import productosRoutes from './modules/productos/productos.routes';
import categoriasRoutes from './modules/categorias/categorias.routes';
import ventasRoutes from './modules/ventas/ventas.routes';
import cajaRoutes from './modules/caja/caja.routes';
import inventarioRoutes from './modules/inventario/inventario.routes';
import clientesRoutes from './modules/clientes/clientes.routes';
import proveedoresRoutes from './modules/proveedores/proveedores.routes';
import comprasRoutes from './modules/compras/compras.routes';
import proformasRoutes from './modules/proformas/proformas.routes';
import reportesRoutes from './modules/reportes/reportes.routes';
import dashboardRoutes from './modules/dashboard/dashboard.routes';
import usuariosRoutes from './modules/usuarios/usuarios.routes';

const app = express();

// Security
app.use(helmet());
app.use(cors({
    origin: env.FRONTEND_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
}));

// Body parsing
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// Health check (no auth)
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString(), service: 'VentisPOS API' });
});

// Rate limiting
app.use('/api/auth', authLimiter);
app.use('/api', apiLimiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/productos', productosRoutes);
app.use('/api/categorias', categoriasRoutes);
app.use('/api/ventas', ventasRoutes);
app.use('/api/caja', cajaRoutes);
app.use('/api/inventario', inventarioRoutes);
app.use('/api/clientes', clientesRoutes);
app.use('/api/proveedores', proveedoresRoutes);
app.use('/api/compras', comprasRoutes);
app.use('/api/proformas', proformasRoutes);
app.use('/api/reportes', reportesRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/usuarios', usuariosRoutes);

// 404
app.use((_req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

// Global error handler
app.use(errorHandler);

export default app;
