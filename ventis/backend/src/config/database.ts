import mysql from 'mysql2/promise';
import { env } from './env';

export const db = mysql.createPool({
    uri: env.DATABASE_URL,
    waitForConnections: true,
    connectionLimit: 20,
    queueLimit: 0
});

export async function query(text: string, params?: any[]): Promise<any> {
    console.log('SQL Query:', text);
    if (params) console.log('SQL Params:', params);
    const start = Date.now();
    try {
        const [rows] = await db.query(text, params);
        const duration = Date.now() - start;
        if (duration > 1000) {
            console.warn('Slow query detected', { text, duration });
        }

        return {
            rows: Array.isArray(rows) ? rows : [rows],
            rowCount: Array.isArray(rows) ? rows.length : (rows ? 1 : 0)
        };
    } catch (err) {
        console.error('Database Query Error:', err);
        throw err;
    }
}
