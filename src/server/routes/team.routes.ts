import { Router } from "express";
import { teamController } from "../controllers/team.controller";
import { requireAuthMiddleware } from "../middleware/auth.middleware";

const router = Router();

// Public discovery endpoint (unauthenticated allowed)
router.get("/public", (req, res, next) => teamController.getPublicTeams(req, res, next));

// Protected team endpoints (authenticated members only)
router.post("/", requireAuthMiddleware, (req, res, next) =>
  teamController.createTeam(req, res, next)
);
router.get("/", requireAuthMiddleware, (req, res, next) =>
  teamController.getUserTeams(req, res, next)
);
router.post("/join", requireAuthMiddleware, (req, res, next) =>
  teamController.joinTeam(req, res, next)
);
router.post("/:teamId/join", requireAuthMiddleware, (req, res, next) =>
  teamController.joinPublicTeam(req, res, next)
);
router.get("/:teamId", requireAuthMiddleware, (req, res, next) =>
  teamController.getTeamById(req, res, next)
);
router.patch("/:teamId", requireAuthMiddleware, (req, res, next) =>
  teamController.updateTeam(req, res, next)
);
router.post("/:teamId/leave", requireAuthMiddleware, (req, res, next) =>
  teamController.leaveTeam(req, res, next)
);
router.delete("/:teamId/members/:userId", requireAuthMiddleware, (req, res, next) =>
  teamController.removeMember(req, res, next)
);
router.post("/:teamId/regenerate-invite", requireAuthMiddleware, (req, res, next) =>
  teamController.regenerateInviteCode(req, res, next)
);

export default router;
