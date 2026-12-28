
// const mysql = require('mysql2');
// const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME } = process.env;

// const pool = mysql.createPool({
//   host: DB_HOST,
//   port: Number(DB_PORT),
//   user: DB_USER,
//   password: DB_PASSWORD,
//   database: DB_NAME,
//   waitForConnections: true,
//   connectionLimit: 10,
//   queueLimit: 0,
// });

// // Use promises with async/await
// const promisePool = pool.promise();

// // Test database connection
// pool.getConnection((err, connection) => {
//   if (err) {
//     console.error('Error connecting to the database:', err.message);
//     return;
//   }

//   console.log('Successfully connected to the database via connection pool!');
//   connection.release();
// });

// module.exports = promisePool;
const mysql = require('mysql2');
const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_SSL } = process.env;

const useSsl = DB_SSL === 'true' || (DB_HOST && !['localhost', '127.0.0.1'].includes(DB_HOST));

const pool = mysql.createPool({
  host: DB_HOST,
  port: DB_PORT ? Number(DB_PORT) : 3306,
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  ...(useSsl ? { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } } : {}),
});

const promisePool = pool.promise();

pool.getConnection((err, connection) => {
  if (err) {
    console.error('Error connecting to the database:', err.message);
    return;
  }

  console.log('Successfully connected to the database via connection pool!');
  connection.release();
});

module.exports = promisePool;