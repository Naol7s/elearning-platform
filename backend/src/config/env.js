// const {config} = require('dotenv');

// config({path:`.env.${process.env.NODE_ENV || 'development'}.local`});

// const {PORT, NODE_ENV} = process.env;

// module.exports = {
//     PORT: process.env.PORT || 5000,
//     NODE_ENV: process.env.NODE_ENV || 'development',
// };

const dotenv = require('dotenv');

const NODE_ENV = process.env.NODE_ENV || 'development';

dotenv.config({
  path: `.env.${NODE_ENV}.local`,
});

module.exports = {
  PORT: process.env.PORT || 5500,
  NODE_ENV,
  DB_HOST: process.env.DB_HOST,
  DB_PORT: process.env.DB_PORT,
  DB_USER: process.env.DB_USER,
  DB_PASSWORD: process.env.DB_PASSWORD,
  DB_NAME: process.env.DB_NAME,
  JWT_SECRET: process.env.JWT_SECRET,
  ADMIN_SETUP_KEY: process.env.ADMIN_SETUP_KEY,
  EMAIL_USER: process.env.EMAIL_USER,
  EMAIL_APP_PASSWORD: process.env.EMAIL_APP_PASSWORD,
  FRONTEND_URL: process.env.FRONTEND_URL,
};
