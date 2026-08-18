import { Router } from "express";
import { notificationController } from "../controllers/notification.controller";
import { requireAuthMiddleware } from "../middleware/auth.middleware";

const router = Router();

router.use(requireAuthMiddleware);

router.get("/", (req, res, next) =>
  notificationController.getUserNotifications(req, res, next)
);
router.patch("/read-all", (req, res, next) =>
  notificationController.markAllAsRead(req, res, next)
);
router.patch("/:id/read", (req, res, next) =>
  notificationController.markAsRead(req, res, next)
);

export default router;
