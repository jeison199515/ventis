const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function setupDatabase() {
    // Connect with multipleStatements: true
    const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: '',
        multipleStatements: true
    });

    try {
        console.log('Connected to MySQL');

        // Drop and Recreate database
        console.log('Dropping and recreating database ventispos...');
        await connection.query('DROP DATABASE IF EXISTS ventispos');
        await connection.query('CREATE DATABASE ventispos');
        await connection.query('USE ventispos');

        // Read and execute the entire init.sql
        const sqlPath = path.join(__dirname, 'db', 'init.sql');
        const sqlContent = fs.readFileSync(sqlPath, 'utf8');

        console.log('Executing init.sql...');
        await connection.query(sqlContent);
        console.log('Database schema and seed data initialized successfully');

    } catch (err) {
        console.error('Error during database setup:', err.message);
        process.exit(1);
    } finally {
        await connection.end();
    }
}

setupDatabase();
