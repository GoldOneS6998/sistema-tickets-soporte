const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");

const { verifyToken } = require("../middleware/authMiddleware");

router.get("/me", verifyToken, (req, res) => res.json({ rol: req.usuario.rol, nombre: req.usuario.nombre }));
router.post("/login", authController.login);
router.post("/logout", authController.logout);

module.exports = router;
