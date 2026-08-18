import { Router } from "express";
import { leetCodeController } from "../controllers/leetcode.controller";
import { requireAuthMiddleware } from "../middleware/auth.middleware";
import { syncLimiter } from "../middleware/rate-limit.middleware";
import { config } from "../config";

const router = Router();

router.use(requireAuthMiddleware);

router.post("/connect", syncLimiter, (req, res, next) =>
  leetCodeController.connect(req, res, next)
);
router.post("/verify", syncLimiter, (req, res, next) =>
  leetCodeController.verify(req, res, next)
);
router.get("/profile", (req, res, next) =>
  leetCodeController.getProfile(req, res, next)
);
router.post("/sync", syncLimiter, (req, res, next) =>
  leetCodeController.sync(req, res, next)
);
router.delete("/profile", (req, res, next) =>
  leetCodeController.disconnect(req, res, next)
);

export default router;
