const express = require("express");

const { getOverview, getAnalytics } = require("../controllers/adminController");
const requireAdmin = require("../middlewares/requireAdmin");

const router = express.Router();

/**
 * Painel do dono.
 *
 * `requireAdmin` fica no router inteiro, e não rota a rota: endpoint novo aqui
 * nasce fechado. Um portão por rota só precisa ser esquecido uma vez.
 *
 * NÃO passa por `requirePaidPlan`: isto não é recurso de assinante, é operação.
 */
router.use(requireAdmin);

router.get("/overview", getOverview);
router.get("/analytics", getAnalytics);

module.exports = router;
