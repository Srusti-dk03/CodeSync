import { Router } from "express";
import { userController } from "../controllers/user.controller";
import { requireAuthMiddleware } from "../middleware/auth.middleware";

const router = Router();

// Public Developer Profile (Unauthenticated)
router.get("/public/:username", (req, res, next) =>
  userController.getPublicProfile(req, res, next)
);

// Protected User Routes (Require Authentication)
router.get("/me", requireAuthMiddleware, (req, res, next) =>
  userController.getCurrentUser(req, res, next)
);

router.patch("/me", requireAuthMiddleware, (req, res, next) =>
  userController.updateProfile(req, res, next)
);

export default router;
