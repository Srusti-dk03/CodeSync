import { Router } from "express";
import { teamController } from "../controllers/team.controller";
import { requireAuthMiddleware } from "../middleware/auth.middleware";

const router = Router();

router.use(requireAuthMiddleware);

router.post("/", (req, res, next) => teamController.createTeam(req, res, next));
router.get("/", (req, res, next) => teamController.getUserTeams(req, res, next));
router.get("/public", (req, res, next) => teamController.getPublicTeams(req, res, next));
router.post("/join", (req, res, next) => teamController.joinTeam(req, res, next));
router.post("/:teamId/join", (req, res, next) => teamController.joinPublicTeam(req, res, next));
router.get("/:teamId", (req, res, next) => teamController.getTeamById(req, res, next));
router.patch("/:teamId", (req, res, next) => teamController.updateTeam(req, res, next));
router.post("/:teamId/leave", (req, res, next) => teamController.leaveTeam(req, res, next));
router.delete("/:teamId/members/:userId", (req, res, next) =>
  teamController.removeMember(req, res, next)
);
router.post("/:teamId/regenerate-invite", (req, res, next) =>
  teamController.regenerateInviteCode(req, res, next)
);

export default router;
