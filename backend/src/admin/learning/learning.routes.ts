import express from "express";
import { AdminRole } from "../../modals/admin.model";
import { asyncHandler } from "../../utils/asyncHandler";
import { LearningAdminController } from "./learning.controller";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import {
  dynamicUpload,
  s3UploaderMiddleware,
} from "../../middlewares/s3FileUploadMiddleware";
import { Course } from "../../modals/course.model";
import { Webinar } from "../../modals/webinar.model";
import { mediaUrlMiddleware } from "../../middlewares/mediaUrlMiddleware";

const router = express.Router();

router.use(authenticateToken, authorize(AdminRole.ADMIN));

router
  .get("/educators", asyncHandler(LearningAdminController.listEducators))
  .get("/educators/:id", asyncHandler(LearningAdminController.getEducator))
  .post("/educators", asyncHandler(LearningAdminController.createEducator))
  .put("/educators/:id", asyncHandler(LearningAdminController.updateEducator))
  .delete("/educators/:id", asyncHandler(LearningAdminController.deleteEducator))
  .get("/webinars", asyncHandler(LearningAdminController.listWebinars))
  .get("/webinars/:id", asyncHandler(LearningAdminController.getWebinar))
  .post(
    "/webinars",
    dynamicUpload([{ name: "coverImage", maxCount: 1 }]),
    s3UploaderMiddleware("banners"),
    asyncHandler(
      mediaUrlMiddleware(Webinar, [{ key: "coverImage", type: "single" }])
    ),
    asyncHandler(LearningAdminController.createWebinar)
  )
  .put(
    "/webinars/:id",
    dynamicUpload([{ name: "coverImage", maxCount: 1 }]),
    s3UploaderMiddleware("banners"),
    asyncHandler(
      mediaUrlMiddleware(Webinar, [
        { key: "coverImage", type: "single", useExtractOnUpdate: true },
      ])
    ),
    asyncHandler(LearningAdminController.updateWebinar)
  )
  .delete("/webinars/:id", asyncHandler(LearningAdminController.deleteWebinar))
  .get("/tickets", asyncHandler(LearningAdminController.listTickets))
  .get("/courses", asyncHandler(LearningAdminController.listCourses))
  .get("/courses/:id", asyncHandler(LearningAdminController.getCourse))
  .post(
    "/courses",
    dynamicUpload([{ name: "coverImage", maxCount: 1 }]),
    s3UploaderMiddleware("banners"),
    asyncHandler(
      mediaUrlMiddleware(Course, [{ key: "coverImage", type: "single" }])
    ),
    asyncHandler(LearningAdminController.createCourse)
  )
  .put(
    "/courses/:id",
    dynamicUpload([{ name: "coverImage", maxCount: 1 }]),
    s3UploaderMiddleware("banners"),
    asyncHandler(
      mediaUrlMiddleware(Course, [
        { key: "coverImage", type: "single", useExtractOnUpdate: true },
      ])
    ),
    asyncHandler(LearningAdminController.updateCourse)
  )
  .delete("/courses/:id", asyncHandler(LearningAdminController.deleteCourse))
  .get("/modules", asyncHandler(LearningAdminController.listModules))
  .get("/modules/:id", asyncHandler(LearningAdminController.getModule))
  .post("/modules", asyncHandler(LearningAdminController.createModule))
  .put("/modules/:id", asyncHandler(LearningAdminController.updateModule))
  .delete("/modules/:id", asyncHandler(LearningAdminController.deleteModule))
  .get("/enrollments", asyncHandler(LearningAdminController.listEnrollments));

export default router;
