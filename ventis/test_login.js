const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

async function testLogin() {
    const db = mysql.createPool('mysql://root:@localhost:3306/ventispos');
    const email = 'admin@ventis.com';
    const slug = 'ventis';
    const password = '123456';

    console.log('Testing login for:', email, 'on business:', slug);

    try {
        const [rows] = await db.query(
            `SELECT u.*, r.nombre as rol_nombre, b.slug, b.nombre as business_nombre
             FROM usuarios u
             JOIN roles r ON r.id = u.rol_id
             JOIN businesses b ON b.id = u.business_id
             WHERE u.email = ? AND b.slug = ? AND u.activo = TRUE AND u.deleted_at IS NULL`,
            [email, slug]
        );

        console.log('Rows found:', rows.length);
        if (rows.length === 0) {
            console.log('User not found in database');
            return;
        }

        const user = rows[0];
        console.log('User found:', user.nombre);

        const valid = await bcrypt.compare(password, user.password_hash);
        console.log('Password valid:', valid);

        if (valid) {
            const token = jwt.sign(
                { userId: user.id, businessId: user.business_id, role: user.rol_nombre },
                'ventispos_jwt_secret_change_in_production_min32chars',
                { expiresIn: '15m' }
            );
            console.log('JWT signed successfully');
        }

    } catch (err) {
        console.error('Error during test:', err);
    } finally {
        await db.end();
    }
}

testLogin();
