import app from './app';
import { env } from './config/env';
import { db } from './config/database';

const PORT = parseInt(env.PORT, 10);

async function start() {
    try {
        await db.query('SELECT 1');
        console.log('✅ Database connected');
        app.listen(PORT, () => {
            console.log(`🚀 VentisPOS API running on http://localhost:${PORT}`);
            console.log(`   Environment: ${env.NODE_ENV}`);
        });
    } catch (err) {
        console.error('❌ Failed to start server:', err);
        process.exit(1);
    }
}

start();
