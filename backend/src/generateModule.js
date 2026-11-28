import { fileURLToPath } from "url";
import { dirname, join } from "path";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Read arguments
const moduleName = process.argv[2];
const target = process.argv[3]; // "admin" or "public"

if (!moduleName || !target || !["admin", "public"].includes(target)) {
  console.log(
    `❌ Please provide a module name and target (admin/public).\nUsage: node dist/generateModule.js <moduleName> <admin|public>`
  );
  process.exit(1);
}

const lowerName = moduleName.toLowerCase();
const capitalName = lowerName.charAt(0).toUpperCase() + lowerName.slice(1);

// Paths
const targetBase = join(__dirname, target, lowerName); // admin/faq or public/faq
const modelPath = join(__dirname, "modals");
const modelFile = join(modelPath, `${lowerName}.model.ts`);
const controllerFile = join(targetBase, `${lowerName}.controller.ts`);
const routeFile = join(targetBase, `${lowerName}.routes.ts`);

// Create folders if not exists
fs.mkdirSync(targetBase, { recursive: true });
fs.mkdirSync(modelPath, { recursive: true });

// Controller content
const controllerContent = `import { Request, Response, NextFunction } from "express";
import ApiError from "../../utils/ApiError";
import ApiResponse from "../../utils/ApiResponse";
import { CommonService } from "../../services/common.services";
import { ${capitalName} } from "../../modals/${lowerName}.model";

const ${lowerName}Service = new CommonService(${capitalName});

export class ${capitalName}Controller {
  static async create${capitalName}(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await ${lowerName}Service.create(req.body);
      if (!result) return res.status(400).json(new ApiError(400, "Failed to create ${capitalName}"));
      return res.status(201).json(new ApiResponse(201, result, "Created successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getAll${capitalName}s(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await ${lowerName}Service.getAll(req.query);
      return res.status(200).json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async get${capitalName}ById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await ${lowerName}Service.getById(req.params.id);
      if (!result) return res.status(404).json(new ApiError(404, "${capitalName} not found"));
      return res.status(200).json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async update${capitalName}ById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await ${lowerName}Service.updateById(req.params.id, req.body);
      if (!result) return res.status(404).json(new ApiError(404, "Failed to update ${capitalName}"));
      return res.status(200).json(new ApiResponse(200, result, "Updated successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async delete${capitalName}ById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await ${lowerName}Service.deleteById(req.params.id);
      if (!result) return res.status(404).json(new ApiError(404, "Failed to delete ${capitalName}"));
      return res.status(200).json(new ApiResponse(200, result, "Deleted successfully"));
    } catch (err) {
      next(err);
    }
  }
}
`;

// Route content
const routeContent = `import express from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { ${capitalName}Controller } from "./${lowerName}.controller";

const router = express.Router();

router
  .post("/", asyncHandler(${capitalName}Controller.create${capitalName}))
  .get("/", asyncHandler(${capitalName}Controller.getAll${capitalName}s))
  .get("/:id", asyncHandler(${capitalName}Controller.get${capitalName}ById))
  .put("/:id", asyncHandler(${capitalName}Controller.update${capitalName}ById))
  .delete("/:id", asyncHandler(${capitalName}Controller.delete${capitalName}ById));

export default router;
`;

// Model content
const modelContent = `// ${capitalName} Model
export interface ${capitalName} {
  id: string;
  name: string;
}
`;

// Write files
fs.writeFileSync(controllerFile, controllerContent, "utf-8");
console.log(`✅ Created: ${controllerFile}`);

fs.writeFileSync(routeFile, routeContent, "utf-8");
console.log(`✅ Created: ${routeFile}`);

fs.writeFileSync(modelFile, modelContent, "utf-8");
console.log(`✅ Created: ${modelFile}`);
