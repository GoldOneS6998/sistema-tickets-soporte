const bcrypt = require("bcryptjs");
const password = process.env.PASSWORD;
if (!password) throw new Error("Define PASSWORD para generar un hash local.");
console.log(bcrypt.hashSync(password, 12));
