import { Router } from "express";
import { leetCodeController } from "../controllers/leetcode.controller";
import { requireAuthMiddleware } from "../middleware/auth.middleware";
import { syncLimiter, verificationLimiter } from "../middleware/rate-limit.middleware";
import { config } from "../config";

const router = Router();

router.use(requireAuthMiddleware);

// Dedicated Verification Session Routes
router.post("/verification/start", (req, res, next) =>
  leetCodeController.startVerification(req, res, next)
);
router.get("/verification/status", verificationLimiter, (req, res, next) =>
  leetCodeController.getVerificationStatus(req, res, next)
);
router.post("/verification/cancel", (req, res, next) =>
  leetCodeController.cancelVerification(req, res, next)
);
router.post("/verification/regenerate", (req, res, next) =>
  leetCodeController.regenerateProblem(req, res, next)
);

// Profile and Sync Routes
router.post("/connect", (req, res, next) =>
  leetCodeController.connect(req, res, next)
);
router.post("/verify", verificationLimiter, (req, res, next) =>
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
