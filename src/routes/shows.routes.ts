import { Router } from "express";
import * as c from "../controllers/shows.controller.ts";
import { validate, parseId } from "../middleware/validate.ts";
import { createShowSchema, updateShowSchema } from "../validators/show.schema.ts";
import { authenticate, requireAdmin } from "../middleware/authenticate.ts";

const router = Router();

router.get("/", c.list);
router.get("/:id", parseId, c.get);
router.post("/", authenticate, requireAdmin, validate(createShowSchema), c.create);
router.put("/:id", authenticate, requireAdmin, parseId, validate(updateShowSchema), c.update);
router.delete("/:id", authenticate, requireAdmin, parseId, c.remove);

export default router;
