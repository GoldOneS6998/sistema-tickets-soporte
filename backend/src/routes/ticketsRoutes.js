const router = require("express").Router();
const { verifyToken, requireAdmin } = require("../middleware/authMiddleware");
const tickets = require("../controllers/ticketsController");

router.use(verifyToken, requireAdmin);
router.get("/", tickets.list);
router.get("/cerrados", tickets.list);
router.delete("/cerrados/all", tickets.clearClosed);
router.delete("/respuestas/:id", tickets.removeReply);
router.get("/:id", tickets.detail);
router.get("/:id/historial", tickets.history);
router.patch("/:id/estado", tickets.updateEstado);
router.post("/:id/responder", tickets.reply);
router.delete("/:id", tickets.removeClosed);

module.exports = router;
