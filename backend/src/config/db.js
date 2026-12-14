if (process.env.DEMO_LOCAL === "1") {
  module.exports = require("./demoDb");
} else {
  const mysql = require("mysql2/promise");
  module.exports = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });
}
