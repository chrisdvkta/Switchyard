import { Router } from "express";
import { userController } from "../controllers/userController";
import { requireAuth } from "../middlewares/requireAuth";
import { validate } from "../middlewares/validate";
import {
  userParamsSchema,
  userSearchSchema,
  userUpdateSchema,
} from "../schemas/user";

const router = Router();
router.use(requireAuth);

router.get(
  "/search",
  validate({ query: userSearchSchema }, userController.search),
);
router.get(
  "/:userId",
  validate({ params: userParamsSchema }, userController.get),
);
router.patch(
  "/:userId",
  validate(
    { params: userParamsSchema, body: userUpdateSchema },
    userController.update,
  ),
);
router.delete(
  "/:userId",
  validate({ params: userParamsSchema }, userController.delete),
);

export default router;
