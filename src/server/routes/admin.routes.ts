import { Router } from "express";
import { adminController } from "../controllers/admin.controller";
import {
  requireAuthMiddleware,
  requireAdminMiddleware,
} from "../middleware/auth.middleware";

const router = Router();

// Strictly enforce authenticated user + admin/moderator role for all admin routes
router.use(requireAuthMiddleware);
router.use(requireAdminMiddleware);

router.get("/reports", (req, res, next) =>
  adminController.getReports(req, res, next)
);

router.get("/reports/:reportId", (req, res, next) =>
  adminController.getReportById(req, res, next)
);

router.patch("/challenges/:challengeId/moderation", (req, res, next) =>
  adminController.moderateChallenge(req, res, next)
);

router.get("/stats", (req, res, next) =>
  adminController.getStats(req, res, next)
);

export default router;
