import { Router } from "express";
import { challengeController } from "../controllers/challenge.controller";
import { requireAuthMiddleware } from "../middleware/auth.middleware";
import { reportLimiter } from "../middleware/rate-limit.middleware";

const router = Router();

router.use(requireAuthMiddleware);

router.post("/", (req, res, next) => challengeController.createChallenge(req, res, next));
router.get("/", (req, res, next) => challengeController.getChallenges(req, res, next));
router.get("/:challengeId", (req, res, next) =>
  challengeController.getChallengeById(req, res, next)
);
router.post("/:challengeId/join", (req, res, next) =>
  challengeController.joinChallenge(req, res, next)
);
router.post("/:challengeId/leave", (req, res, next) =>
  challengeController.leaveChallenge(req, res, next)
);
router.post("/:challengeId/report", reportLimiter, (req, res, next) =>
  challengeController.reportChallenge(req, res, next)
);
router.patch("/:challengeId", (req, res, next) =>
  challengeController.updateChallenge(req, res, next)
);
router.delete("/:challengeId", (req, res, next) =>
  challengeController.deleteChallenge(req, res, next)
);

export default router;

