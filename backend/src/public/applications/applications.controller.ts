import { Response, Request, NextFunction } from "express";
import ApiResponse from "../../utils/ApiResponse";
import Brand from "../../modals/brand.model";
import Influencer from "../../modals/influencer.model";
import Educator from "../../modals/educator.model";

export class ApplicationsController {
  static async getAll(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const [brands, influencers, educators] = await Promise.all([
        Brand.find().lean(),
        Influencer.find().lean(),
        Educator.find().lean(),
      ]);
      return res
        .status(200)
        .json(
          new ApiResponse(200, { brands, influencers, educators }, "Applications fetched")
        );
    } catch (error) {
      next(error);
    }
  }
}
