import express from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { StateCityController } from "./statecity.controller";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import { AdminRole } from "../../modals/admin.model";
import { suggestCities, suggestStates } from "./statecity.suggest";
import {
  dynamicUpload,
  s3UploaderMiddleware,
} from "../../middlewares/s3FileUploadMiddleware";

const {
  // Country
  createCountry,
  getAllCountries,
  getCountryById,
  updateCountryById,
  deleteCountryById,

  // State
  createState,
  getAllStates,
  getStateById,
  updateStateById,
  deleteStateById,

  // City
  createCity,
  getAllCity,
  getCityById,
  updateCityById,
  deleteCityById,

  // Pincode
  createPincode,
  getAllPincode,
  getPincodeById,
  updatePincodeById,
  deletePincodeById,

  // Property City
  createProperty,
  getPropertyById,
  getAllPropertyCity,
  updatePropertyById,
  deletePropertyById,

  // Combined
  createStateCity,
  getAllStateCitys,
} = StateCityController;

const router = express.Router();

// ==============================
// 🔎 Suggestions while typing (public: used by the app's forms and filters)
// ==============================
router.get("/suggest/states", asyncHandler(suggestStates));
router.get("/suggest/cities", asyncHandler(suggestCities));

// Everybody sees these lists, so only admin accounts may change them.
const adminOnly = authorize(
  AdminRole.ADMIN,
  AdminRole.SUPER_ADMIN,
  AdminRole.SUB_ADMIN,
  AdminRole.SUPPORT_ADMIN
);
router.use((req, res, next) =>
  req.method === "GET"
    ? next()
    : authenticateToken(req, res, (err?: any) =>
        err ? next(err) : adminOnly(req, res, next)
      )
);

// ==============================
// 🌍 Country Routes
// ==============================
router.post("/country", authenticateToken, asyncHandler(createCountry));
router.get("/country", authenticateToken, asyncHandler(getAllCountries));
router.get("/country/:id", authenticateToken, asyncHandler(getCountryById));
router.put("/country/:id", authenticateToken, asyncHandler(updateCountryById));
router.delete(
  "/country/:id",
  authenticateToken,
  asyncHandler(deleteCountryById)
);

// ==============================
// 📍 State Routes
// ==============================
router.post("/state", authenticateToken, asyncHandler(createState));
router.get("/state", authenticateToken, asyncHandler(getAllStates));
router.get("/state/:id", authenticateToken, asyncHandler(getStateById));
router.put("/state/:id", authenticateToken, asyncHandler(updateStateById));
router.delete("/state/:id", authenticateToken, asyncHandler(deleteStateById));

// ==============================
// 🏙️ City Routes
// ==============================
router.post("/city", authenticateToken, asyncHandler(createCity));
router.get("/city", authenticateToken, asyncHandler(getAllCity));
router.get("/city/all", asyncHandler(getAllCity));
router.get("/city/:id", authenticateToken, asyncHandler(getCityById));
router.put("/city/:id", authenticateToken, asyncHandler(updateCityById));
router.delete("/city/:id", authenticateToken, asyncHandler(deleteCityById));

// ==============================
// 📮 Pincode Routes
// ==============================
router.post("/pincode", authenticateToken, asyncHandler(createPincode));
router.get("/pincode", authenticateToken, asyncHandler(getAllPincode));
router.get("/pincode/all", asyncHandler(getAllPincode));
router.get("/pincode/:id", authenticateToken, asyncHandler(getPincodeById));
router.put("/pincode/:id", authenticateToken, asyncHandler(updatePincodeById));
router.delete(
  "/pincode/:id",
  authenticateToken,
  asyncHandler(deletePincodeById)
);

// ==============================
// 🏙️ Property City Routes
// ==============================
router.post(
  "/propertycity",
  authenticateToken,
  dynamicUpload([{ name: "image", maxCount: 1 }]),
  s3UploaderMiddleware("city"),
  asyncHandler(createProperty)
);
router.get(
  "/propertycity",
  authenticateToken,
  asyncHandler(getAllPropertyCity)
);
router.get(
  "/propertycity/:id",
  authenticateToken,
  asyncHandler(getPropertyById)
);
router.put(
  "/propertycity/:id",
  authenticateToken,
  dynamicUpload([{ name: "image", maxCount: 1 }]),
  s3UploaderMiddleware("city"),
  asyncHandler(updatePropertyById)
);
router.delete(
  "/propertycity/:id",
  authenticateToken,
  asyncHandler(deletePropertyById)
);

// ==============================
// 🌐 Combined Route (Optional)
// ==============================
router.post("/", authenticateToken, asyncHandler(createStateCity));
router.get("/", authenticateToken, asyncHandler(getAllStateCitys));

export default router;
