const { Client } = require('pg');

async function createDatabase() {
    const client = new Client({
        host: 'localhost',
        port: 5432,
        user: 'postgres',
        password: '', // Laragon default
    });

    try {
        await client.connect();
        console.log('Connected to PostgreSQL');

        // Check if database exists
        const res = await client.query("SELECT 1 FROM pg_database WHERE datname = 'ventispos'");
        if (res.rowCount === 0) {
            await client.query('CREATE DATABASE ventispos');
            console.log('Database "ventispos" created successfully');
        } else {
            console.log('Database "ventispos" already exists');
        }
    } catch (err) {
        console.error('Error creating database:', err.message);
        process.exit(1);
    } finally {
        await client.end();
    }
}

createDatabase();
