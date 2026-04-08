const express = require("express");
const authMiddleware = require("../middleware/auth.middleware");
const accountController = require("../controllers/account.controller");

const router = express.Router(); 



/**
 * - POST /api/accounts/
 * - Create a new bank account for the authenticated user
 * - Protected Route
 */
router.post("/", authMiddleware.authMiddleware,accountController.createAccountController);

/**
 * - GET /api/accounts/
 * - Get all bank accounts of the authenticated user
 * - Protected Route
 */
router.get("/", authMiddleware.authMiddleware, accountController.getUserAccountsController);
 
/**
 * - GET /api/accounts/balance/:accountId
 */
router.get("/balance/:accountId", authMiddleware.authMiddleware, accountController.getAccountBalanceController);

module.exports = router;