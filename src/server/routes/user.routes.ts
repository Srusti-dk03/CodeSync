import { Router } from "express";
import { userController } from "../controllers/user.controller";
import { requireAuthMiddleware } from "../middleware/auth.middleware";

const router = Router();

// Protect all user routes with Clerk authentication
router.get("/me", requireAuthMiddleware, (req, res, next) =>
  userController.getCurrentUser(req, res, next)
);

router.patch("/me", requireAuthMiddleware, (req, res, next) =>
  userController.updateProfile(req, res, next)
);

export default router;
