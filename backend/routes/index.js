import { Router } from "express";
import pingRoutes from "./ping.routes.js";
import dataRoutes from "./data.routes.js";
import statusRoutes from "./status.routes.js";

const router = Router();

router.use(pingRoutes);
router.use(dataRoutes);
router.use(statusRoutes);

export default router;
