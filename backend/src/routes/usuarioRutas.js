const router = require("express").Router();
const { verifyToken, requireDepartamento } = require("../middleware/authMiddleware");
const tickets = require("../controllers/ticketsController");

router.use(verifyToken, requireDepartamento);
router.get("/mis-tickets", tickets.list);
router.post("/tickets", tickets.create);
router.get("/tickets/:id", tickets.detail);
router.post("/tickets/:id/responder", tickets.reply);

module.exports = router;
