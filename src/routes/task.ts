import { Router } from "express";
import { attachmentController } from "../controllers/attachmentController";
import { commentController } from "../controllers/commentController";
import { tagController } from "../controllers/tagController";
import { requireAuth } from "../middlewares/requireAuth";
import { uploadSingleFile } from "../middlewares/upload";
import { validate } from "../middlewares/validate";
import { attachmentParamsSchema } from "../schemas/attachment";
import { commentBodySchema, commentParamsSchema } from "../schemas/comment";
import { taskTagParamsSchema } from "../schemas/tag";
import { taskIdParamsSchema } from "../schemas/task";

/** Resources that belong to one task. Tasks themselves live under projects. */
const router = Router();
router.use(requireAuth);

// Comments
router.post(
  "/:taskId/comments",
  validate(
    { params: taskIdParamsSchema, body: commentBodySchema },
    commentController.create,
  ),
);
router.get(
  "/:taskId/comments",
  validate({ params: taskIdParamsSchema }, commentController.list),
);
router.patch(
  "/:taskId/comments/:commentId",
  validate(
    { params: commentParamsSchema, body: commentBodySchema },
    commentController.update,
  ),
);
router.delete(
  "/:taskId/comments/:commentId",
  validate({ params: commentParamsSchema }, commentController.delete),
);

// Attachments
router.post(
  "/:taskId/attachments",
  validate(
    { params: taskIdParamsSchema },
    attachmentController.authorizeUpload,
  ),
  uploadSingleFile,
  validate({ params: taskIdParamsSchema }, attachmentController.create),
);
router.get(
  "/:taskId/attachments",
  validate({ params: taskIdParamsSchema }, attachmentController.list),
);
router.get(
  "/:taskId/attachments/:attachmentId/download",
  validate({ params: attachmentParamsSchema }, attachmentController.download),
);
router.delete(
  "/:taskId/attachments/:attachmentId",
  validate({ params: attachmentParamsSchema }, attachmentController.delete),
);

// Tags
router.post(
  "/:taskId/tags/:tagId",
  validate({ params: taskTagParamsSchema }, tagController.attach),
);
router.delete(
  "/:taskId/tags/:tagId",
  validate({ params: taskTagParamsSchema }, tagController.detach),
);

export default router;
