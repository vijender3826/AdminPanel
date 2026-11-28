import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import ApiResponse from "../../utils/ApiResponse";
import ApiError from "../../utils/ApiError";
import { CommonService } from "../../services/common.services";
import { EducatorApplication } from "../../modals/educatorApplication.model";
import { Webinar } from "../../modals/webinar.model";
import { WebinarTicket } from "../../modals/webinarTicket.model";
import { Course } from "../../modals/course.model";
import { CourseModule } from "../../modals/courseModule.model";
import { CourseEnrollment } from "../../modals/courseEnrollment.model";

const educatorService = new CommonService(EducatorApplication);
const webinarService = new CommonService(Webinar);
const ticketService = new CommonService(WebinarTicket);
const courseService = new CommonService(Course);
const moduleService = new CommonService(CourseModule);
const enrollmentService = new CommonService(CourseEnrollment);

export class LearningAdminController {
  static async listEducators(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await educatorService.getAll(req.query);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Educators fetched"));
    } catch (err) {
      next(err);
    }
  }

  static async getEducator(req: Request, res: Response, next: NextFunction) {
    try {
      const doc = await educatorService.getById(req.params.id);
      return res
        .status(200)
        .json(new ApiResponse(200, doc, "Educator fetched"));
    } catch (err) {
      next(err);
    }
  }

  static async createEducator(req: Request, res: Response, next: NextFunction) {
    try {
      const payload: any = { ...req.body };
      if (payload.status) payload.status = String(payload.status).toLowerCase();
      if (payload.directorStatus)
        payload.directorStatus = String(payload.directorStatus).toLowerCase();
      const created = await educatorService.create(payload);
      return res
        .status(201)
        .json(new ApiResponse(201, created, "Educator created"));
    } catch (err) {
      next(err);
    }
  }

  static async updateEducator(req: Request, res: Response, next: NextFunction) {
    try {
      const payload: any = { ...req.body };
      if (payload.status) payload.status = String(payload.status).toLowerCase();
      if (payload.directorStatus)
        payload.directorStatus = String(payload.directorStatus).toLowerCase();
      const updated = await educatorService.updateById(req.params.id, payload);
      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Educator updated"));
    } catch (err) {
      next(err);
    }
  }

  static async deleteEducator(req: Request, res: Response, next: NextFunction) {
    try {
      await educatorService.deleteById(req.params.id);
      return res
        .status(200)
        .json(new ApiResponse(200, {}, "Educator deleted"));
    } catch (err) {
      next(err);
    }
  }

  static async listWebinars(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await webinarService.getAll(req.query);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Webinars fetched"));
    } catch (err) {
      next(err);
    }
  }

  static async getWebinar(req: Request, res: Response, next: NextFunction) {
    try {
      const doc = await webinarService.getById(req.params.id);
      if (!doc) {
        return res.status(404).json(new ApiResponse(404, {}, "Webinar not found"));
      }
      return res
        .status(200)
        .json(new ApiResponse(200, doc, "Webinar fetched"));
    } catch (err) {
      next(err);
    }
  }

  static async createWebinar(req: Request, res: Response, next: NextFunction) {
    try {
      const created = await webinarService.create(req.body);
      return res
        .status(201)
        .json(new ApiResponse(201, created, "Webinar created"));
    } catch (err) {
      next(err);
    }
  }

  static async updateWebinar(req: Request, res: Response, next: NextFunction) {
    try {
      const updated = await webinarService.updateById(req.params.id, req.body);
      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Webinar updated"));
    } catch (err) {
      next(err);
    }
  }

  static async deleteWebinar(req: Request, res: Response, next: NextFunction) {
    try {
      await webinarService.deleteById(req.params.id);
      return res
        .status(200)
        .json(new ApiResponse(200, {}, "Webinar deleted"));
    } catch (err) {
      next(err);
    }
  }

  static async listTickets(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await ticketService.getAll(req.query);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Tickets fetched"));
    } catch (err) {
      next(err);
    }
  }

  static async listCourses(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await courseService.getAll(req.query);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Courses fetched"));
    } catch (err) {
      next(err);
    }
  }

  static async getCourse(req: Request, res: Response, next: NextFunction) {
    try {
      const doc = await courseService.getById(req.params.id);
      if (!doc)
        return res.status(404).json(new ApiError(404, "Course not found"));
      return res
        .status(200)
        .json(new ApiResponse(200, doc, "Course fetched"));
    } catch (err) {
      next(err);
    }
  }

  static async createCourse(req: Request, res: Response, next: NextFunction) {
    try {
      const created = await courseService.create(req.body);
      return res
        .status(201)
        .json(new ApiResponse(201, created, "Course created"));
    } catch (err) {
      next(err);
    }
  }

  static async updateCourse(req: Request, res: Response, next: NextFunction) {
    try {
      const updated = await courseService.updateById(req.params.id, req.body);
      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Course updated"));
    } catch (err) {
      next(err);
    }
  }

  static async deleteCourse(req: Request, res: Response, next: NextFunction) {
    try {
      await courseService.deleteById(req.params.id);
      return res
        .status(200)
        .json(new ApiResponse(200, {}, "Course deleted"));
    } catch (err) {
      next(err);
    }
  }

  static async listModules(req: Request, res: Response, next: NextFunction) {
    try {
      const pipeline = [
        {
          $lookup: {
            from: "courses",
            localField: "course",
            foreignField: "_id",
            as: "courseData",
          },
        },
        { $unwind: { path: "$courseData", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            course: 1,
            title: 1,
            order: 1,
            lessons: 1,
            createdAt: 1,
            updatedAt: 1,
            courseTitle: "$courseData.title",
            courseInfo: "$courseData",
          },
        },
      ];
      const result = await moduleService.getAll(req.query, pipeline);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Modules fetched"));
    } catch (err) {
      next(err);
    }
  }

  static async getModule(req: Request, res: Response, next: NextFunction) {
    try {
      const pipeline = [
        { $match: { _id: new mongoose.Types.ObjectId(req.params.id) } },
        {
          $lookup: {
            from: "courses",
            localField: "course",
            foreignField: "_id",
            as: "courseData",
          },
        },
        { $unwind: { path: "$courseData", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            course: 1,
            title: 1,
            order: 1,
            lessons: 1,
            createdAt: 1,
            updatedAt: 1,
            courseTitle: "$courseData.title",
            courseInfo: "$courseData",
          },
        },
      ];
      const docs = await CourseModule.aggregate(pipeline);
      const doc = docs?.[0];
      if (!doc)
        return res.status(404).json(new ApiError(404, "Module not found"));
      return res
        .status(200)
        .json(new ApiResponse(200, doc, "Module fetched"));
    } catch (err) {
      next(err);
    }
  }

  static async createModule(req: Request, res: Response, next: NextFunction) {
    try {
      const created = await moduleService.create(req.body);
      return res
        .status(201)
        .json(new ApiResponse(201, created, "Module created"));
    } catch (err) {
      next(err);
    }
  }

  static async updateModule(req: Request, res: Response, next: NextFunction) {
    try {
      const updated = await moduleService.updateById(req.params.id, req.body);
      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Module updated"));
    } catch (err) {
      next(err);
    }
  }

  static async deleteModule(req: Request, res: Response, next: NextFunction) {
    try {
      await moduleService.deleteById(req.params.id);
      return res
        .status(200)
        .json(new ApiResponse(200, {}, "Module deleted"));
    } catch (err) {
      next(err);
    }
  }

  static async listEnrollments(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await enrollmentService.getAll(req.query);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Enrollments fetched"));
    } catch (err) {
      next(err);
    }
  }
}
