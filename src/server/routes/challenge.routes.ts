import { Router } from "express";
import { challengeController } from "../controllers/challenge.controller";
import { requireAuthMiddleware } from "../middleware/auth.middleware";
import { reportLimiter } from "../middleware/rate-limit.middleware";

const router = Router();

// Public challenge discovery (unauthenticated allowed for public/community scope)
router.get("/", (req, res, next) => challengeController.getChallenges(req, res, next));

// Protected challenge operations (authentication required)
router.post("/", requireAuthMiddleware, (req, res, next) =>
  challengeController.createChallenge(req, res, next)
);
router.get("/:challengeId", requireAuthMiddleware, (req, res, next) =>
  challengeController.getChallengeById(req, res, next)
);
router.post("/:challengeId/join", requireAuthMiddleware, (req, res, next) =>
  challengeController.joinChallenge(req, res, next)
);
router.post("/:challengeId/leave", requireAuthMiddleware, (req, res, next) =>
  challengeController.leaveChallenge(req, res, next)
);
router.post("/:challengeId/report", requireAuthMiddleware, reportLimiter, (req, res, next) =>
  challengeController.reportChallenge(req, res, next)
);
router.patch("/:challengeId", requireAuthMiddleware, (req, res, next) =>
  challengeController.updateChallenge(req, res, next)
);
router.delete("/:challengeId", requireAuthMiddleware, (req, res, next) =>
  challengeController.deleteChallenge(req, res, next)
);

export default router;

