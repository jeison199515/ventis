-- VentisPOS Local Database Schema (MySQL version)
-- Create Database
CREATE DATABASE IF NOT EXISTS ventispos;
USE ventispos;

-- Businesses
CREATE TABLE IF NOT EXISTS businesses (
    id VARCHAR(50) PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    ruc VARCHAR(20),
    direccion TEXT,
    telefono VARCHAR(20),
    logo_url TEXT,
    activo BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Roles
CREATE TABLE IF NOT EXISTS roles (
    id VARCHAR(50) PRIMARY KEY,
    business_id VARCHAR(50),
    nombre VARCHAR(100) NOT NULL,
    permisos JSON,
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
);

-- Usuarios
CREATE TABLE IF NOT EXISTS usuarios (
    id VARCHAR(50) PRIMARY KEY,
    business_id VARCHAR(50),
    rol_id VARCHAR(50),
    nombre VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    telefono VARCHAR(20),
    activo BOOLEAN DEFAULT true,
    ultimo_login TIMESTAMP NULL,
    refresh_token TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY (rol_id) REFERENCES roles(id)
);

-- Categorias
CREATE TABLE IF NOT EXISTS categorias (
    id VARCHAR(50) PRIMARY KEY,
    business_id VARCHAR(50),
    nombre VARCHAR(100) NOT NULL,
    color VARCHAR(20) DEFAULT '#6366F1',
    icono VARCHAR(50) DEFAULT '📦',
    activo BOOLEAN DEFAULT true,
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
);

-- Productos
CREATE TABLE IF NOT EXISTS productos (
    id VARCHAR(50) PRIMARY KEY,
    business_id VARCHAR(50),
    categoria_id VARCHAR(50),
    codigo_barras VARCHAR(100),
    nombre VARCHAR(255) NOT NULL,
    descripcion TEXT,
    precio_venta DECIMAL(10,2) DEFAULT 0,
    precio_costo DECIMAL(10,2) DEFAULT 0,
    unidad VARCHAR(20) DEFAULT 'UND',
    imagen_url TEXT,
    activo BOOLEAN DEFAULT true,
    es_servicio BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY (categoria_id) REFERENCES categorias(id)
);

-- Inventario
CREATE TABLE IF NOT EXISTS inventario (
    id VARCHAR(50) PRIMARY KEY,
    business_id VARCHAR(50),
    producto_id VARCHAR(50),
    stock_actual DECIMAL(10,2) DEFAULT 0,
    stock_minimo DECIMAL(10,2) DEFAULT 5,
    stock_maximo DECIMAL(10,2) DEFAULT 1000,
    ubicacion VARCHAR(255),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE
);

-- Clientes
CREATE TABLE IF NOT EXISTS clientes (
    id VARCHAR(50) PRIMARY KEY,
    business_id VARCHAR(50),
    nombre VARCHAR(255) NOT NULL,
    tipo_doc VARCHAR(20) DEFAULT 'DNI',
    nro_doc VARCHAR(20),
    email VARCHAR(255),
    telefono VARCHAR(20),
    direccion TEXT,
    deuda_pendiente DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
);

-- Proveedores
CREATE TABLE IF NOT EXISTS proveedores (
    id VARCHAR(50) PRIMARY KEY,
    business_id VARCHAR(50),
    nombre VARCHAR(255) NOT NULL,
    ruc VARCHAR(20),
    contacto VARCHAR(255),
    telefono VARCHAR(20),
    email VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
);

-- Cajas
CREATE TABLE IF NOT EXISTS cajas (
    id VARCHAR(50) PRIMARY KEY,
    business_id VARCHAR(50),
    nombre VARCHAR(100) NOT NULL DEFAULT 'Caja Principal',
    activo BOOLEAN DEFAULT true,
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
);

-- Sesiones de Caja
CREATE TABLE IF NOT EXISTS sesiones_caja (
    id VARCHAR(50) PRIMARY KEY,
    business_id VARCHAR(50),
    caja_id VARCHAR(50),
    usuario_id VARCHAR(50),
    monto_apertura DECIMAL(10,2) DEFAULT 0,
    monto_cierre DECIMAL(10,2),
    total_ventas DECIMAL(10,2) DEFAULT 0,
    total_efectivo DECIMAL(10,2) DEFAULT 0,
    total_tarjeta DECIMAL(10,2) DEFAULT 0,
    total_yape DECIMAL(10,2) DEFAULT 0,
    estado VARCHAR(20) DEFAULT 'ABIERTA',
    apertura_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    cierre_at TIMESTAMP NULL,
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY (caja_id) REFERENCES cajas(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

-- Ventas
CREATE TABLE IF NOT EXISTS ventas (
    id VARCHAR(50) PRIMARY KEY,
    business_id VARCHAR(50),
    sesion_caja_id VARCHAR(50),
    usuario_id VARCHAR(50),
    cliente_id VARCHAR(50),
    nro_comprobante VARCHAR(100),
    tipo_comprobante VARCHAR(20) DEFAULT 'TICKET',
    metodo_pago VARCHAR(20) DEFAULT 'EFECTIVO',
    subtotal DECIMAL(10,2) DEFAULT 0,
    igv DECIMAL(10,2) DEFAULT 0,
    descuento DECIMAL(10,2) DEFAULT 0,
    total DECIMAL(10,2) DEFAULT 0,
    monto_recibido DECIMAL(10,2),
    vuelto DECIMAL(10,2),
    estado VARCHAR(20) DEFAULT 'COMPLETADA',
    notas TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    anulada_at TIMESTAMP NULL,
    anulada_por VARCHAR(50),
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY (sesion_caja_id) REFERENCES sesiones_caja(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    FOREIGN KEY (cliente_id) REFERENCES clientes(id),
    FOREIGN KEY (anulada_por) REFERENCES usuarios(id)
);

-- Detalle de Ventas
CREATE TABLE IF NOT EXISTS detalle_ventas (
    id VARCHAR(50) PRIMARY KEY,
    venta_id VARCHAR(50),
    producto_id VARCHAR(50),
    cantidad DECIMAL(10,2) NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    precio_costo DECIMAL(10,2) DEFAULT 0,
    descuento DECIMAL(10,2) DEFAULT 0,
    subtotal DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (venta_id) REFERENCES ventas(id) ON DELETE CASCADE,
    FOREIGN KEY (producto_id) REFERENCES productos(id)
);

-- Movimientos de Caja
CREATE TABLE IF NOT EXISTS movimientos_caja (
    id VARCHAR(50) PRIMARY KEY,
    business_id VARCHAR(50),
    sesion_caja_id VARCHAR(50),
    usuario_id VARCHAR(50),
    tipo VARCHAR(20),
    concepto VARCHAR(255) NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    metodo_pago VARCHAR(20) DEFAULT 'EFECTIVO',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY (sesion_caja_id) REFERENCES sesiones_caja(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

-- Compras
CREATE TABLE IF NOT EXISTS compras (
    id VARCHAR(50) PRIMARY KEY,
    business_id VARCHAR(50),
    proveedor_id VARCHAR(50),
    usuario_id VARCHAR(50),
    nro_factura VARCHAR(100),
    total DECIMAL(10,2) DEFAULT 0,
    estado VARCHAR(20) DEFAULT 'PENDIENTE',
    notas TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY (proveedor_id) REFERENCES proveedores(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

-- Detalle de Compras
CREATE TABLE IF NOT EXISTS detalle_compras (
    id VARCHAR(50) PRIMARY KEY,
    compra_id VARCHAR(50),
    producto_id VARCHAR(50),
    cantidad DECIMAL(10,2) NOT NULL,
    precio_costo DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (compra_id) REFERENCES compras(id) ON DELETE CASCADE,
    FOREIGN KEY (producto_id) REFERENCES productos(id)
);

-- Proformas
CREATE TABLE IF NOT EXISTS proformas (
    id VARCHAR(50) PRIMARY KEY,
    business_id VARCHAR(50),
    cliente_id VARCHAR(50),
    usuario_id VARCHAR(50),
    nro_proforma VARCHAR(100),
    subtotal DECIMAL(10,2) DEFAULT 0,
    total DECIMAL(10,2) DEFAULT 0,
    estado VARCHAR(20) DEFAULT 'PENDIENTE',
    valid_hasta DATE,
    notas TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY (cliente_id) REFERENCES clientes(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

-- Detalle de Proformas
CREATE TABLE IF NOT EXISTS detalle_proformas (
    id VARCHAR(50) PRIMARY KEY,
    proforma_id VARCHAR(50),
    producto_id VARCHAR(50),
    cantidad DECIMAL(10,2) NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (proforma_id) REFERENCES proformas(id) ON DELETE CASCADE,
    FOREIGN KEY (producto_id) REFERENCES productos(id)
);

-- Auditoria
CREATE TABLE IF NOT EXISTS auditoria (
    id VARCHAR(50) PRIMARY KEY,
    business_id VARCHAR(50),
    usuario_id VARCHAR(50),
    accion VARCHAR(255) NOT NULL,
    tabla VARCHAR(100),
    registro_id VARCHAR(50),
    datos_previos JSON,
    datos_nuevos JSON,
    fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

-- Seed Data
INSERT INTO businesses (id, nombre, slug) VALUES 
('f47ac10b-58cc-4372-a567-0e02b2c3d479', 'VentisPOS Corp', 'ventis');

INSERT INTO roles (id, business_id, nombre, permisos) VALUES
('a1b2c3d4-e5f6-4a5b-b6c7-d8e9f0a1b2c3', 'f47ac10b-58cc-4372-a567-0e02b2c3d479', 'ADMIN', '{"all": true}'),
('b2c3d4e5-f6a7-4b5c-c6d7-e8f9a0b1c2d3', 'f47ac10b-58cc-4372-a567-0e02b2c3d479', 'CAJERO', '{"pos": true, "caja": true}');

INSERT INTO usuarios (id, business_id, rol_id, nombre, email, password_hash) VALUES
('d2e3f4a5-b6c7-4d5e-f6a7-0b1c2d3e4f5a', 'f47ac10b-58cc-4372-a567-0e02b2c3d479', 'a1b2c3d4-e5f6-4a5b-b6c7-d8e9f0a1b2c3', 'Admin Ventis', 'admin@ventis.com', '$2b$10$BV828D.y4ZmAdOLkylMXP.AKjHwqu7ClxsokWQGgKhr0/4yk09n6O');

INSERT INTO categorias (id, business_id, nombre, icono) VALUES
('c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f', 'f47ac10b-58cc-4372-a567-0e02b2c3d479', 'Bebidas', '🥤'),
('d2e3f4a5-b6c7-4d5e-f6a7-0b1c2d3e4f5a_cat', 'f47ac10b-58cc-4372-a567-0e02b2c3d479', 'Snacks', '🍿');

INSERT INTO productos (id, business_id, categoria_id, nombre, precio_venta, precio_costo) VALUES
('p1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f', 'f47ac10b-58cc-4372-a567-0e02b2c3d479', 'c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f', 'Inca Kola 500ml', 3.50, 2.50),
('p2d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f', 'f47ac10b-58cc-4372-a567-0e02b2c3d479', 'd2e3f4a5-b6c7-4d5e-f6a7-0b1c2d3e4f5a_cat', 'Papitas Lay´s', 2.00, 1.20);

INSERT INTO inventario (id, business_id, producto_id, stock_actual) VALUES
('i1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f', 'f47ac10b-58cc-4372-a567-0e02b2c3d479', 'p1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f', 100),
('i2d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f', 'f47ac10b-58cc-4372-a567-0e02b2c3d479', 'p2d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f', 50);

INSERT INTO cajas (id, business_id, nombre) VALUES
('ca1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f', 'f47ac10b-58cc-4372-a567-0e02b2c3d479', 'Caja Principal');
