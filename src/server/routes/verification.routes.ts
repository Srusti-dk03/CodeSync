import { Router } from "express";
import { verificationController } from "../controllers/verification.controller";
import { requireAuthMiddleware } from "../middleware/auth.middleware";
import { aiLimiter } from "../middleware/rate-limit.middleware";

const router = Router();

router.use(requireAuthMiddleware);

router.post("/", aiLimiter, (req, res, next) =>
  verificationController.createVerification(req, res, next)
);
router.get("/", (req, res, next) =>
  verificationController.getUserVerifications(req, res, next)
);
router.get("/:verificationId", (req, res, next) =>
  verificationController.getVerificationById(req, res, next)
);
router.post("/:verificationId/answer", aiLimiter, (req, res, next) =>
  verificationController.submitAnswer(req, res, next)
);
router.post("/:verificationId/answers", aiLimiter, (req, res, next) =>
  verificationController.submitAnswer(req, res, next)
);

export default router;
