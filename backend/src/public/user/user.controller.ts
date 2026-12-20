import jwt from "jsonwebtoken";
import Otp from "../../modals/otp.model";
import ApiError from "../../utils/ApiError";
import { config } from "../../config/config";
import ApiResponse from "../../utils/ApiResponse";
import { randomBytes } from "crypto";
import { extractImageUrl } from "../../utils/helper";
import { DEFAULT_COUNTRY_CODE, isValidIndianMobile, normalizeIndianMobile } from "../../utils/phone";
import { sendEmail } from "../../utils/emailService";
import { Request, Response, NextFunction } from "express";
import { CommonService } from "../../services/common.services";
import { IUser, User, UserRole, UserStatus } from "../../modals/user.model";
import { generateAccessToken, generateRefreshToken } from "../../utils/token";
import Influencer from "../../modals/influencer.model";
import Brand from "../../modals/brand.model";
import Educator from "../../modals/educator.model";
import Videographer from "../../modals/videographer.model";
import { Bank } from "../../modals/bank.model";
import Kyc from "../../modals/kyc.model";
import SocialAccount from "../../modals/socialAccount.model";
import mongoose from "mongoose";
import { AdminRole } from "../../modals/admin.model";
import { UserSubscription, SubscriptionStatus } from "../../modals/userSubscription.model";
import { AuthService } from "../../services/auth.service";
import { PlatformPricingSettings } from "../../modals/platformPricingSettings.model";
import {
  registerUserFcmToken,
  removeUserFcmToken,
} from "../../services/fcmToken.service";
import { sendAccountCreatedNotification } from "../../services/notification.service";
import { Notification, NotificationType } from "../../modals/notification.model";
import { sendSMS } from "../../utils/smsService";

const otpService = new CommonService(Otp);
import {
  changeUserRole,
  deleteUserCascade,
  notifyAccountStatusChanged,
  verificationForStatus,
} from "../../services/accountEvents.service";

const userService = new CommonService(User);

const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export class UserController {
  private static isEmailIdentifier(value?: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
  }

  private static normalizeEmailValue(value?: string) {
    return String(value || "").trim().toLowerCase();
  }

  /** Mobiles are stored as the 10 digits after +91 (see utils/phone). */
  private static normalizePhoneValue(value?: string) {
    return normalizeIndianMobile(value);
  }

  private static normalizeOptionalString(value: any) {
    const normalized = String(value || "").trim();
    return normalized || undefined;
  }

  private static parsePossibleJson(input: any) {
    if (typeof input !== "string") return input;
    const trimmed = input.trim();
    if (!trimmed) return undefined;
    try {
      return JSON.parse(trimmed);
    } catch {
      return input;
    }
  }

  private static extractBankDetailsSource(body: any) {
    return (
      UserController.parsePossibleJson(body?.bankDetails) ||
      {
        bankName:
          body?.bankName ??
          body?.["bankDetails.bankName"] ??
          body?.["bankDetails[bankName]"],
        accountHolderName:
          body?.accountHolderName ??
          body?.["bankDetails.accountHolderName"] ??
          body?.["bankDetails[accountHolderName]"],
        accountNumber:
          body?.accountNumber ??
          body?.["bankDetails.accountNumber"] ??
          body?.["bankDetails[accountNumber]"],
        ifscCode:
          body?.ifscCode ??
          body?.["bankDetails.ifscCode"] ??
          body?.["bankDetails[ifscCode]"],
        branchName:
          body?.branchName ??
          body?.["bankDetails.branchName"] ??
          body?.["bankDetails[branchName]"],
        branchLocation:
          body?.branchLocation ??
          body?.["bankDetails.branchLocation"] ??
          body?.["bankDetails[branchLocation]"],
        upiId:
          body?.upiId ??
          body?.["bankDetails.upiId"] ??
          body?.["bankDetails[upiId]"],
      }
    );
  }

  private static async normalizeBankDetails(
    body: any,
    existingDetails: Record<string, any> = {},
  ) {
    const source = UserController.extractBankDetailsSource(body);
    if (!source || typeof source !== "object" || Array.isArray(source)) {
      return undefined;
    }

    const bankName = UserController.normalizeOptionalString(
      source.bankName ?? existingDetails.bankName,
    );
    const accountHolderName = UserController.normalizeOptionalString(
      source.accountHolderName ?? existingDetails.accountHolderName,
    );
    const accountNumber = UserController.normalizeOptionalString(
      source.accountNumber ?? existingDetails.accountNumber,
    );
    const ifscCode = UserController.normalizeOptionalString(
      source.ifscCode ?? existingDetails.ifscCode,
    )?.toUpperCase();
    const branchName = UserController.normalizeOptionalString(
      source.branchName ?? existingDetails.branchName,
    );
    const branchLocation = UserController.normalizeOptionalString(
      source.branchLocation ?? existingDetails.branchLocation,
    );
    const upiId = UserController.normalizeOptionalString(
      source.upiId ?? existingDetails.upiId,
    );

    const hasAnyInput = Boolean(
      bankName ||
        accountHolderName ||
        accountNumber ||
        ifscCode ||
        branchName ||
        branchLocation ||
        upiId,
    );

    if (!hasAnyInput) return undefined;

    if (!bankName || !accountHolderName || !accountNumber || !ifscCode) {
      throw new ApiError(
        400,
        "bankName, accountHolderName, accountNumber and ifscCode are required",
      );
    }

    const bankExists = await Bank.findOne({
      name: new RegExp(`^${escapeRegExp(bankName)}$`, "i"),
      isActive: true,
    }).lean();

    const existingBankName = UserController.normalizeOptionalString(
      existingDetails.bankName,
    );

    if (!bankExists && existingBankName?.toLowerCase() !== bankName.toLowerCase()) {
      throw new ApiError(400, "Selected bank is not available");
    }

    return {
      bankName: bankExists?.name ?? bankName,
      accountHolderName,
      accountNumber,
      ifscCode,
      ...(branchName ? { branchName } : {}),
      ...(branchLocation ? { branchLocation } : {}),
      ...(upiId ? { upiId } : {}),
    };
  }

  private static normalizeLookupIdentifier(value?: string) {
    const trimmed = String(value || "").trim();
    if (!trimmed) return "";
    if (UserController.isEmailIdentifier(trimmed)) {
      return UserController.normalizeEmailValue(trimmed);
    }
    return UserController.normalizePhoneValue(trimmed);
  }

  private static extractViewerId(req: Request): string | null {
    try {
      const accessToken = req.header("Authorization")?.replace("Bearer ", "");
      if (!accessToken) return null;
      const decoded = jwt.verify(accessToken, config.jwt.secret) as any;
      const identifier = decoded?._id || decoded?.id;
      return identifier ? String(identifier) : null;
    } catch (error) {
      return null;
    }
  }

  private static buildUserResponse(user: any) {
    if (!user) return null;
    const plain =
      typeof user.toObject === "function"
        ? user.toObject({ getters: false, virtuals: false })
        : { ...user };

    const { password, refreshToken, __v, roles, ...safe } = plain;
    const name = [safe.firstName, safe.lastName]
      .filter(Boolean)
      .join(" ")
      .trim();
    const avatar = safe.avatar ?? safe.image ?? null;

    return {
      ...safe,
      phone: safe.mobile,
      avatar,
      image: avatar,
      name: name || safe.name || safe.username || safe.email,
      role: safe.role || UserRole.GENERAL_USER,
    };
  }

  private static async attachFcmTokenIfProvided(
    userId: string,
    fcmToken?: string,
  ) {
    const normalized = String(fcmToken || "").trim();
    console.log("[FCM Token] Attempting to attach FCM token", {
      userId,
      tokenProvided: !!fcmToken,
      tokenLength: normalized.length,
    });
    
    if (!normalized) {
      console.log("[FCM Token] No FCM token provided, skipping registration");
      return;
    }
    
    try {
      const result = await registerUserFcmToken(userId, normalized);
      console.log("[FCM Token] FCM token registered successfully", {
        userId,
        result: result ? { _id: result._id, deviceTokensCount: result.deviceTokens.length } : null,
      });
    } catch (error) {
      console.log("[FCM Token] Error registering FCM token", {
        userId,
        error: (error as Error).message,
      });
    }
  }

  private static async sendAccountCreatedNotificationSafe(
    userId: string,
    role?: string,
    name?: string,
  ) {
    try {
      // Welcome goes out once per user, only when the account is first created.
      const alreadyWelcomed = await Notification.exists({
        type: NotificationType.ACCOUNT_CREATED,
        "to.user": userId,
      });
      if (alreadyWelcomed) return;

      await sendAccountCreatedNotification({
        userId,
        role: (role as any) || undefined,
        name,
      });
      await UserController.sendSmsNotificationSafe(
        userId,
        `Welcome to CollabSkool${name ? `, ${name}` : ""}. Your account has been created successfully.`,
      );
    } catch (error) {
      console.log(
        `[Notification Warning] Failed to send account-created notification for user=${userId}: ${
          (error as Error)?.message || error
        }`,
      );
    }
  }

  private static async sendSmsNotificationSafe(
    userId: string,
    message: string,
  ) {
    try {
      const userDoc = await User.findById(userId)
        .select("mobile notifications")
        .lean();

      const mobile = UserController.normalizePhoneValue(userDoc?.mobile);
      const smsEnabled = userDoc?.notifications?.sms !== false;

      if (!mobile || !smsEnabled) {
        return;
      }

      await sendSMS({
        to: mobile,
        message,
      });
    } catch (error) {
      console.log(
        `[Notification Warning] Failed to send SMS for user=${userId}: ${
          (error as Error)?.message || error
        }`,
      );
    }
  }

  static async createUser(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        email,
        password,
        username,
        lastName,
        firstName,
        phone,
        mobile: mobileBody,
        role,
        roles,
        agreedToTerms,
        privacyPolicyAccepted,
        interests = [],
        accountType,
        fcmToken,
      } = req.body;

      // Normalize mobile and account type inputs for admin-created users
      const mobile = UserController.normalizePhoneValue(phone || mobileBody);
      const normalizedEmail = UserController.normalizeEmailValue(email);
      const normalizeRoleInput = (input: any): UserRole | undefined => {
        if (!input) return undefined;
        const raw = String(input).toLowerCase().trim();
        const map: Record<string, UserRole> = {
          "general user": UserRole.GENERAL_USER,
          general_user: UserRole.GENERAL_USER,
          "general-user": UserRole.GENERAL_USER,
          user: UserRole.GENERAL_USER,
          influencer: UserRole.INFLUENCER,
          brand: UserRole.BRAND,
          educator: UserRole.EDUCATOR,
          videographer: UserRole.VIDEOGRAPHER,
        };
        return map[raw] || (raw as UserRole);
      };

      // accountType (app) or role/roles (admin form); general user only when none is given.
      // accountType used to default to general_user, which silently dropped the role picked in the admin form.
      const accountTypeInput =
        normalizeRoleInput(accountType) ||
        normalizeRoleInput(role) ||
        normalizeRoleInput(Array.isArray(roles) ? roles[0] : roles) ||
        UserRole.GENERAL_USER;

      // Validate required fields - email and mobile are mandatory, firstName/lastName optional
      if (!email || !mobile || !password) {
        const missingFields = [];
        if (!email) missingFields.push("email");
        if (!mobile) missingFields.push("mobile");
        if (!password) missingFields.push("password");
        
        return res 
          .status(400)
          .json(new ApiError(400, `Missing required fields: ${missingFields.join(", ")}`));
      }

      if (!isValidIndianMobile(mobile)) {
        return res
          .status(400)
          .json(new ApiError(400, "Enter the 10-digit mobile number (without +91)"));
      }

      // If firstName or lastName are provided, trim them (but don't require them)
      const trimmedFirstName = firstName ? String(firstName).trim() : undefined;
      const trimmedLastName = lastName ? String(lastName).trim() : undefined;

      // Check duplicate
      // username only when given: { username: undefined } would match every user without one
      const exists = await User.findOne({
        $or: [{ email: normalizedEmail }, { mobile }, ...(username ? [{ username }] : [])],
      });

      if (exists) {
        return res
          .status(400)
          .json(
            new ApiError(400, "Email or Mobile or username already exists!"),
          );
      }

      const selectedRole = String(
        accountTypeInput || "",
      ).toLowerCase() as UserRole;
      const allowedRoles = [
        UserRole.GENERAL_USER,
        UserRole.INFLUENCER,
        UserRole.BRAND,
        UserRole.EDUCATOR,
        UserRole.VIDEOGRAPHER,
      ];

      if (!allowedRoles.includes(selectedRole)) {
        return res
          .status(400)
          .json(new ApiError(400, "Invalid account type selected"));
      }

      // Allow admins to set status via body.status; otherwise default to pending verification
      const statusFromBodyRaw = req.body?.status as UserStatus | undefined;
      const statusFromBody = statusFromBodyRaw
        ? (String(statusFromBodyRaw).toLowerCase() as UserStatus)
        : undefined;
      const statusOverrideAllowed =
        (req as any)?.user &&
        UserController.isAdminRole((req as any).user?.role) &&
        statusFromBody &&
        Object.values(UserStatus).includes(statusFromBody);

      // Prepare data - firstName/lastName are optional, only add if provided
      const ownerData: Partial<IUser> = {
        email: normalizedEmail,
        mobile,
        countryCode: DEFAULT_COUNTRY_CODE,
        password,
        username,
        ...(trimmedFirstName && { firstName: trimmedFirstName }),
        ...(trimmedLastName && { lastName: trimmedLastName }),
        ...(agreedToTerms !== undefined && { agreedToTerms }),
        ...(privacyPolicyAccepted !== undefined && { privacyPolicyAccepted }),
        isEmailVerified: false,
        isMobileVerified: false,
        status: statusOverrideAllowed
          ? (statusFromBody as UserStatus)
          : UserStatus.PENDING_VERIFICATION,
        interests,
        role: selectedRole,
      };

      const newOwner = await userService.create(ownerData);
      const createdUserId =
        (newOwner as any)?._id?.toString?.() || String((newOwner as any)?._id);

      await UserController.attachFcmTokenIfProvided(createdUserId, fcmToken);
      await UserController.sendAccountCreatedNotificationSafe(
        createdUserId,
        selectedRole,
        [firstName, lastName].filter(Boolean).join(" ") || username || email,
      );

      // Auto-create role application if accountType is a special role
      let application: any = null;
      if (selectedRole !== UserRole.GENERAL_USER) {
        application = await UserController.createRoleApplication(
          selectedRole,
          createdUserId,
          req.body,
        );
      }

      return res.status(201).json(
        new ApiResponse(201, {
          user: UserController.buildUserResponse(newOwner),
          application,
          message:
            selectedRole === UserRole.GENERAL_USER
              ? "User account created successfully!"
              : "Account created and application submitted for review.",
        }),
      );
    } catch (error) {
      next(error);
    }
  }

  static async loginUser(req: Request, res: Response) {
    try {
      const { identifier, password, fcmToken } = req.body;
      if (!identifier || !password) {
        return res
          .status(400)
          .json({ message: "Identifier and password are required" });
      }

      // ✅ Find by email OR mobile
      const normalizedIdentifier = UserController.normalizeLookupIdentifier(
        identifier,
      );
      const lookupByEmail = UserController.isEmailIdentifier(identifier);
      if (!normalizedIdentifier) {
        return res
          .status(400)
          .json({ message: "Invalid email or mobile number" });
      }
      const owner = await User.findOne({
        $or: lookupByEmail
          ? [{ email: normalizedIdentifier }]
          : [{ mobile: normalizedIdentifier }],
      }).select("+password");

      if (!owner) {
        return res
          .status(401)
          .json({ message: "Invalid email/mobile or password" });
      }

      const isMatch = await owner.comparePassword(password);
      if (!isMatch) {
        return res
          .status(401)
          .json({ message: "Invalid email/mobile or password" });
      }

      // Derive role from linked profiles if present
      const brandProfile = await Brand.findOne({ userId: owner._id }).lean();
      const influencerProfile = await Influencer.findOne({
        userId: owner._id,
      }).lean();
      const educatorProfile = await Educator.findOne({
        userId: owner._id,
      }).lean();

      const derivedRole =
        (brandProfile && "brand") ||
        (influencerProfile && "influencer") ||
        (educatorProfile && "educator") ||
        owner.role ||
        "user";

      const payload = {
        role: derivedRole,
        _id: owner._id,
        email: owner.email,
        mobile: owner.mobile,
      };

      const token = jwt.sign(payload, config.jwt.secret, { expiresIn: "7d" });
      owner.lastLoginAt = new Date();
      await owner.save();
      await UserController.attachFcmTokenIfProvided(
        String(owner._id),
        fcmToken,
      );

      const safeOwner = UserController.buildUserResponse({
        ...owner.toObject(),
        role: derivedRole,
      });

      return res.status(200).json({
        token,
        user: safeOwner,
        success: true,
        message: "You've logged in successfully.",
      });
    } catch (error) {
      console.log("Login error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }

  static async socialLogin(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        email,
        avatar,
        lastName,
        provider,
        firstName,
        providerId,
        accessToken,
        refreshToken,
        meta = {},
        fcmToken,
      } = req.body;

      const allowedProviders = [
        "google",
        "facebook",
        "apple",
        "linkedin",
        "instagram",
      ];
      const providerNormalized = provider ? String(provider).toLowerCase() : "";
      if (!allowedProviders.includes(providerNormalized)) {
        return res.status(400).json(new ApiError(400, "Unsupported provider"));
      }

      if (!email && !providerId) {
        return res
          .status(400)
          .json(new ApiError(400, "email or providerId is required"));
      }

      // In production, verify the provider token/signature with the provider SDK.
      // Here we assume the token is already verified by the client or gateway.

      // Upsert user by email first; fallback to providerId
      const normalizedEmail = UserController.normalizeEmailValue(email);
      const providedMobile = UserController.normalizePhoneValue(
        req.body.mobile,
      );

      let user =
        (normalizedEmail ? await User.findOne({ email: normalizedEmail }) : null) ||
        (providerId
          ? await User.findOne({
              [`social.${providerNormalized}Id`]: providerId,
            })
          : null);

      let isNewUser = false;
      if (!user) {
        isNewUser = true;
        if (providedMobile) {
          const existingMobileUser = await User.findOne({
            mobile: providedMobile,
          });
          if (existingMobileUser) {
            return res
              .status(409)
              .json(
                new ApiError(
                  409,
                  "Mobile number already exists. Please use a different mobile number.",
                ),
              );
          }
        }
        const randomPwd = randomBytes(16).toString("hex");
        const socialUserData: any = {
          email: normalizedEmail,
          password: randomPwd,
          mobile: providedMobile || `social-${Date.now()}`,
          isMobileVerified: false,
          isEmailVerified: !!normalizedEmail,
          status: UserStatus.ACTIVE,
          role: UserRole.GENERAL_USER,
          [`social.${providerNormalized}Id`]: providerId,
          avatar,
        };
        
        if (lastName) socialUserData.lastName = lastName;
        if (firstName) socialUserData.firstName = firstName;
        if (req.body.username) socialUserData.username = req.body.username;
        else if (normalizedEmail) socialUserData.username = normalizedEmail.split("@")?.[0];
        
        user = await User.create(socialUserData);
      } else {
        const updates: any = {};
        if (avatar) updates.avatar = avatar;
        if (lastName) updates.lastName = lastName;
        if (firstName) updates.firstName = firstName;
        if (providerId) updates[`social.${providerNormalized}Id`] = providerId;
        await User.updateOne({ _id: user._id }, { $set: updates });
      }

      const userId = String((user as any)._id);
      await UserController.attachFcmTokenIfProvided(userId, fcmToken);
      if (isNewUser) {
        await UserController.sendAccountCreatedNotificationSafe(
          userId,
          user.role,
          [user.firstName, user.lastName].filter(Boolean).join(" ") ||
            user.username ||
            user.email,
        );
      }

      // Link social account record
      if (providerId || accessToken) {
        const platform =
          providerNormalized === "google"
            ? "youtube"
            : providerNormalized === "facebook"
              ? "facebook"
              : providerNormalized === "instagram"
                ? "instagram"
                : providerNormalized === "linkedin"
                  ? "twitter"
                  : "facebook";

        await SocialAccount.findOneAndUpdate(
          { userId: user._id, platform },
          {
            userId: user._id,
            platform,
            username:
              req.body.username ||
              email?.split("@")?.[0] ||
              providerId ||
              `user-${user._id}`,
            accessToken,
            refreshToken,
            meta: { ...meta, providerId },
            expiresAt: req.body.expiresAt
              ? new Date(req.body.expiresAt)
              : undefined,
          },
          { upsert: true, new: true, setDefaultsOnInsert: true },
        );
      }

      const payload = {
        _id: (user as any)._id?.toString?.() || String(user._id),
        email: user.email,
        role: user.role || UserRole.GENERAL_USER,
      };
      const token = generateAccessToken(payload, { expiresIn: "7d" });
      const refresh = generateRefreshToken(payload, { expiresIn: "30d" });

      await User.updateOne(
        { _id: user._id },
        { $set: { refreshToken: refresh } },
      );

      return res.status(200).json(
        new ApiResponse(200, {
          token,
          refreshToken: refresh,
          user: UserController.buildUserResponse(user),
        }),
      );
    } catch (error) {
      next(error);
    }
  }

  static async generateOtp(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<any> {
    try {
      const { mobile } = req.body;
      const normalizedMobile = UserController.normalizePhoneValue(mobile);

      if (!normalizedMobile) {
        return res.status(400).json({
          success: false,
          message: "Phone number is required",
        });
      }

      const user = await User.findOne({ mobile: normalizedMobile });
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "No user found with this phone number",
        });
      }

      const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 mins expiry

      // Save or update OTP
      await Otp.findOneAndUpdate(
        { mobile: normalizedMobile },
        {
          expiresAt,
          mobile: normalizedMobile,
          otp: otpCode,
          verified: false,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );

      await sendSMS({
        to: normalizedMobile,
        message: `Dear Customer, your OTP for COLLABSKOOL PRIVATE LIMITED login is ${otpCode}. Please do not share this OTP with anyone.`,
      });

      if (config.auth.exposeOtpInResponse) console.log(`OTP sent to ${normalizedMobile}: ${otpCode}`);
      await sendEmail({
        otp: otpCode,
        to: user?.email,
        userName: user?.firstName + " " + user?.lastName,
      });

      return res.status(200).json({
        otpCode,
        success: true,
        message: "OTP has been sent successfully",
      });
    } catch (error) {
      next(error);
    }
  }

  static async deleteUserById(req: Request, res: Response, next: NextFunction) {
    try {
      const authUserId = (req as any).user?._id;
      const targetId = req.params.id || authUserId;
      if (!UserController.isOwnerOrAdmin(req as any, targetId)) {
        return res.status(403).json(new ApiError(403, "Forbidden"));
      }
      // Cascade: also removes role profiles, Instagram link, referral code, OTPs… so the same
      // mobile / Instagram account can sign up again cleanly.
      const result = await deleteUserCascade(String(targetId));
      if (!result)
        return res.status(404).json(new ApiError(404, "User not found"));
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Deleted successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getAllUsers(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<any> {
    try {
      const { userType } = req.params;
      const query: any = { ...req.query };
      
      // Only add role filter if userType is provided
      if (userType) {
        query.role = userType;
      }
      
      const result = await userService.getAll(query);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Users fetched successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async getUsersByStatus(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const statusParam = req.params.status?.toLowerCase() as UserStatus;
      const userId = req.params.id;
      const allowedStatuses = Object.values(UserStatus);
      if (!allowedStatuses.includes(statusParam)) {
        return res
          .status(400)
          .json(new ApiError(400, "Invalid status for filtering users"));
      }

      if (userId) {
        const user = await User.findOne({
          _id: userId,
          status: statusParam,
        }).lean();

        if (!user) {
          return res
            .status(404)
            .json(new ApiError(404, "User not found for given status"));
        }

        return res
          .status(200)
          .json(new ApiResponse(200, user, "User fetched successfully"));
      }

      const result = await userService.getAll({
        ...req.query,
        status: statusParam,
      });
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Users fetched successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async updateUserStatusPreset(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const statusParam = req.params.status?.toLowerCase();
      const bodyStatusRaw = req.body?.status as string | undefined;
      const { id } = req.params;
      const allowedStatuses = Object.values(UserStatus);

      const finalStatus = bodyStatusRaw
        ? (bodyStatusRaw.toLowerCase() as UserStatus)
        : (statusParam as UserStatus);

      if (!allowedStatuses.includes(finalStatus)) {
        return res
          .status(400)
          .json(
            new ApiError(
              400,
              `Invalid status provided. Allowed: ${allowedStatuses.join(", ")}`,
            ),
          );
      }

      if (!id) {
        return res.status(400).json(new ApiError(400, "User id is required"));
      }

      const existingUser = await User.findById(id);
      if (!existingUser) {
        return res.status(404).json(new ApiError(404, "User not found"));
      }

      const previousStatus = existingUser.status;
      existingUser.status = finalStatus;
      existingUser.verificationStatus = verificationForStatus(finalStatus);
      await existingUser.save();
      await notifyAccountStatusChanged({
        userId: String(existingUser._id),
        status: finalStatus,
        previousStatus,
        actor: (req as any).user,
      });

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            existingUser,
            "User status updated successfully",
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  static async createUserByStatus(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const statusParam = req.params.status?.toLowerCase() as UserStatus;
      const allowedStatuses = Object.values(UserStatus);
      if (!allowedStatuses.includes(statusParam)) {
        return res
          .status(400)
          .json(new ApiError(400, "Invalid status provided"));
      }

      req.body = { ...req.body, status: statusParam };
      return UserController.createUser(req, res, next);
    } catch (error) {
      next(error);
    }
  }

  static async getUserByUsername(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<any> {
    try {
      const { username } = req.params;
      const result = await userService.getAll({ ...req.query, username });
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Users fetched successfully"));
    } catch (error) {
      next(error);
    }
  }

  private static isAdminRole(role: any): boolean {
    return (
      role === AdminRole.ADMIN ||
      role === AdminRole.SUPER_ADMIN ||
      role === AdminRole.SUB_ADMIN ||
      role === AdminRole.SUPPORT_ADMIN
    );
  }

  private static isOwnerOrAdmin(req: any, targetUserId: string): boolean {
    const auth = req.user;
    if (!auth) return false;
    if (UserController.isAdminRole(auth.role)) return true;
    return String(auth._id) === String(targetUserId);
  }

  static async updateUser(
    req: Request | any,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { _id } = req.user;
      const { id } = req.params;
      const userId = id || _id;
      if (!UserController.isOwnerOrAdmin(req, userId)) {
        return res.status(403).json(new ApiError(403, "Forbidden"));
      }
      const existingUser = await User.findById(userId);
      if (!existingUser) {
        return res.status(404).json(new ApiError(404, "user not found"));
      }

      console.log("[PUT /api/user] req.body:", req.body);
      console.log("[PUT /api/user] req.files:", req.files);

      // Prevent non-admin users from updating their own status
      if (req.body.status && !UserController.isAdminRole(req.user?.role)) {
        return res
          .status(403)
          .json(
            new ApiError(
              403,
              "You cannot update your status. Only admins can change user status.",
            ),
          );
      }

      const body = {
        ...req.body,
      };
      if (body.firstName === undefined && body.name !== undefined) {
        body.firstName = body.name;
      }
      if (body.avatar === undefined && body.image !== undefined) {
        body.avatar = body.image;
      }

      const emailRaw =
        body.email !== undefined && body.email !== null
          ? String(body.email).trim()
          : "";
      const normalizedEmail = emailRaw
        ? UserController.normalizeEmailValue(emailRaw)
        : "";

      if (emailRaw) {
        if (!UserController.isEmailIdentifier(emailRaw)) {
          return res
            .status(400)
            .json(new ApiError(400, "Please enter a valid email address"));
        }

        const emailExists = await User.findOne({
          email: normalizedEmail,
          _id: { $ne: existingUser._id },
        });

        if (emailExists) {
          return res.status(409).json(
            new ApiError(
              409,
              "Email already in use. Please use a different email address.",
            ),
          );
        }
      }

      // Mobile: only the 10 digits after +91 are stored; the country code is always +91.
      const mobileRaw =
        body.mobile !== undefined && body.mobile !== null ? String(body.mobile).trim() : "";
      const normalizedMobile = mobileRaw ? normalizeIndianMobile(mobileRaw) : "";
      if (mobileRaw) {
        if (!isValidIndianMobile(normalizedMobile)) {
          return res
            .status(400)
            .json(new ApiError(400, "Enter the 10-digit mobile number (without +91)"));
        }
        const mobileExists = await User.findOne({
          mobile: normalizedMobile,
          _id: { $ne: existingUser._id },
        });
        if (mobileExists) {
          return res
            .status(409)
            .json(new ApiError(409, "Mobile number already in use by another account."));
        }
      }

      const usernameRaw =
        typeof body.username === "string" ? body.username.trim() : "";
      if (usernameRaw && usernameRaw !== existingUser.username) {
        const usernameExists = await User.findOne({
          username: usernameRaw,
          _id: { $ne: existingUser._id },
        });
        if (usernameExists) {
          return res
            .status(409)
            .json(new ApiError(409, "Username already taken. Please choose another."));
        }
      }

      const parseNotifications = (input: any, fallback: any = {}) => {
        if (input === undefined || input === null) return undefined;

        let raw = input;
        if (typeof raw === "string") {
          const trimmed = raw.trim();
          if (!trimmed) return undefined;
          try {
            raw = JSON.parse(trimmed);
          } catch {
            return undefined;
          }
        }

        if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
          return undefined;
        }

        const toBool = (value: any, defaultValue: boolean) => {
          if (typeof value === "boolean") return value;
          if (typeof value === "number") return value !== 0;
          if (typeof value === "string") {
            const normalized = value.trim().toLowerCase();
            if (["true", "1", "yes", "on"].includes(normalized)) return true;
            if (["false", "0", "no", "off"].includes(normalized)) return false;
          }
          return defaultValue;
        };

        const frequencyRaw =
          typeof raw.frequency === "string"
            ? raw.frequency.trim().toLowerCase()
            : "";
        const allowedFrequencies = ["immediate", "daily", "weekly"];
        const fallbackFrequency =
          typeof fallback.frequency === "string" && fallback.frequency
            ? String(fallback.frequency).trim().toLowerCase()
            : "immediate";

        return {
          sms: toBool(raw.sms, fallback.sms ?? true),
          push: toBool(raw.push, fallback.push ?? true),
          email: toBool(raw.email, fallback.email ?? true),
          frequency: allowedFrequencies.includes(frequencyRaw)
            ? frequencyRaw
            : allowedFrequencies.includes(fallbackFrequency)
              ? fallbackFrequency
              : "immediate",
        };
      };

      const resolveUploadValue = (input: any): string | undefined => {
        if (input === undefined || input === null) return undefined;
        if (Array.isArray(input)) {
          if (input.length === 0) return undefined;
          const first = input[0];
          if (!first) return undefined;
          if (typeof first === "string") return first;
          if (typeof first === "object") {
            if ("url" in first) return (first as any).url ?? "";
            if ("location" in first) return (first as any).location ?? "";
            if ("path" in first) return (first as any).path ?? "";
          }
          return undefined;
        }
        if (typeof input === "object") {
          if ("url" in input) return (input as any).url ?? "";
          if ("location" in input) return (input as any).location ?? "";
          if ("path" in input) return (input as any).path ?? "";
        }
        if (typeof input === "string") return input.trim();
        return undefined;
      };

      const allowedFields = [
        "firstName",
        "lastName",
        "name",
        "email",
        "bio",
        "headline",
        "location",
        "website",
        "username",
        "pan",
        "gstin",
        "accountVerificationId",
        "gender",
        "dateOfBirth",
        "status",
        "avatar",
        "interests",
        "referralCode",
        "referredBy",
        "city",
        "state",
        "country",
        "notifications",
        "bankDetails",
      ];

      const payload: any = {};
      allowedFields.forEach((field) => {
        if (body[field] !== undefined && body[field] !== null) {
          let value: any =
            typeof body[field] === "string" ? body[field].trim() : body[field];
          if (field === "status" && typeof value === "string") {
            value = value.toLowerCase();
          }
          if (field === "gender" && typeof value === "string") {
            value = value.toLowerCase();
          }
          if (field === "email") {
            value = normalizedEmail;
          }
          if (field === "name") {
            payload.firstName = value;
            return;
          }
          if (field === "email" && !value) {
            return;
          }
          payload[field] = value;
        }
      });

      if (normalizedMobile && normalizedMobile !== existingUser.mobile) {
        payload.mobile = normalizedMobile;
      }
      if (existingUser.countryCode !== DEFAULT_COUNTRY_CODE) {
        payload.countryCode = DEFAULT_COUNTRY_CODE;
      }

      const notificationsValue = parseNotifications(
        body.notifications,
        (existingUser as any)?.notifications || {},
      );
      if (notificationsValue !== undefined) {
        payload.notifications = notificationsValue;
      }

      const avatarInput =
        body.profilePicture ||
        body.avatar ||
        body.image ||
        (req.files as any)?.profilePicture ||
        (req.files as any)?.avatar;
      const avatarValue = resolveUploadValue(avatarInput);
      if (avatarValue !== undefined) {
        if (avatarValue === "") {
          payload.avatar = "";
        } else {
          payload.avatar = await extractImageUrl(
            avatarInput,
            existingUser.avatar as string,
          );
        }
      }

      const heroValue = resolveUploadValue(body.heroImage);
      if (heroValue !== undefined) {
        payload.heroImage = heroValue;
      }

      const social: Record<string, string> = {};
      const socialMappings: Record<string, keyof typeof social> = {
        socialInstagram: "instagram",
        socialTwitter: "twitter",
        socialLinkedin: "linkedin",
      };

      Object.entries(socialMappings).forEach(([formKey, socialKey]) => {
        if (body[formKey] !== undefined) {
          const value = String(body[formKey] || "").trim();
          social[socialKey] = value;
        }
      });

      if (Object.keys(social).length > 0) {
        payload.social = {
          ...(existingUser?.social || {}),
          ...social,
        };
      }

      const accountPhotoValue = resolveUploadValue(
        body.accountVerificationPhoto,
      );
      if (accountPhotoValue !== undefined) {
        payload.accountVerificationPhoto = accountPhotoValue;
      }

      const accountDocumentValue = resolveUploadValue(
        body.accountVerificationDocument,
      );
      if (accountDocumentValue !== undefined) {
        payload.accountVerificationDocument = accountDocumentValue;
      }

      const bankDetails = await UserController.normalizeBankDetails(
        body,
        existingUser?.bankDetails || {},
      );
      if (bankDetails !== undefined) {
        payload.bankDetails = bankDetails;
      }

      const isAdminRequest = UserController.isAdminRole(req.user?.role);
      const previousStatus = existingUser.status;
      if (isAdminRequest && payload.status && payload.status !== previousStatus) {
        payload.verificationStatus = verificationForStatus(payload.status);
      }

      let updatedUser = await userService.updateById(userId, payload);

      if (isAdminRequest) {
        // Role change from the admin panel: profile + notification, applied live in the app.
        const requestedRole =
          typeof body.role === "string" ? body.role.trim().toLowerCase() : "";
        if (requestedRole && requestedRole !== existingUser.role) {
          if (!Object.values(UserRole).includes(requestedRole as UserRole)) {
            return res.status(400).json(new ApiError(400, `Invalid role: ${requestedRole}`));
          }
          const { user: roleUser } = await changeUserRole({
            userId: String(userId),
            role: requestedRole as UserRole,
            actor: req.user,
          });
          updatedUser = roleUser;
        }
        if (payload.status && payload.status !== previousStatus) {
          await notifyAccountStatusChanged({
            userId: String(userId),
            status: payload.status,
            previousStatus,
            actor: req.user,
          });
        }
      }

      const result = UserController.buildUserResponse(updatedUser);
      return res
        .status(200)
        .json(new ApiResponse(200, result, `User updated successfully`));
    } catch (error) {
      next(error);
    }
  }

  static async updateUserBankDetails(
    req: Request | any,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const authUserId = req.user?._id;
      const targetUserId = req.params.id || authUserId;

      if (!targetUserId) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      if (!UserController.isOwnerOrAdmin(req, targetUserId)) {
        return res.status(403).json(new ApiError(403, "Forbidden"));
      }

      const existingUser = await User.findById(targetUserId);
      if (!existingUser) {
        return res.status(404).json(new ApiError(404, "User not found"));
      }

      const bankDetails = await UserController.normalizeBankDetails(req.body, {
        ...(existingUser.bankDetails || {}),
      });

      if (!bankDetails) {
        return res
          .status(400)
          .json(new ApiError(400, "Bank details are required"));
      }

      const updatedUser = await userService.updateById(targetUserId, {
        bankDetails,
      });

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            UserController.buildUserResponse(updatedUser),
            "Bank details updated successfully",
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  static async getMyBankDetails(
    req: Request | any,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = req.user?._id;
      if (!userId) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      const user = await User.findById(userId)
        .select("bankDetails firstName lastName username email mobile")
        .lean();

      if (!user) {
        return res.status(404).json(new ApiError(404, "User not found"));
      }

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            {
              bankDetails: user.bankDetails || null,
              user: {
                _id: userId,
                firstName: user.firstName,
                lastName: user.lastName,
                username: user.username,
                email: user.email,
                mobile: user.mobile,
              },
            },
            "Bank details fetched successfully",
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  static async changePassword(
    req: Request | any,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = req.user?._id;
      if (!userId) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      const currentPassword = String(req.body?.currentPassword || "").trim();
      const newPassword = String(req.body?.newPassword || "").trim();

      if (!currentPassword || !newPassword) {
        return res
          .status(400)
          .json(
            new ApiError(400, "Current password and new password are required"),
          );
      }

      if (newPassword.length < 6) {
        return res
          .status(400)
          .json(
            new ApiError(400, "New password must be at least 6 characters"),
          );
      }

      if (currentPassword === newPassword) {
        return res
          .status(400)
          .json(
            new ApiError(
              400,
              "New password must be different from current password",
            ),
          );
      }

      const user = await User.findById(userId).select("+password");
      if (!user) {
        return res.status(404).json(new ApiError(404, "User not found"));
      }

      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        return res
          .status(400)
          .json(new ApiError(400, "Current password is incorrect"));
      }

      user.password = newPassword;
      await user.save();

      return res
        .status(200)
        .json(new ApiResponse(200, {}, "Password changed successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async updateUserStatus(
    req: Request | any,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { id } = req.params;
      const statusInput = req.body?.status;

      if (!statusInput) {
        return res
          .status(400)
          .json(new ApiError(400, "Status field is required"));
      }

      const status =
        typeof statusInput === "string"
          ? (statusInput.toLowerCase() as UserStatus)
          : statusInput;

      // Validate status against enum
      if (!Object.values(UserStatus).includes(status)) {
        return res
          .status(400)
          .json(
            new ApiError(
              400,
              `Invalid status value. Allowed values are: ${Object.values(
                UserStatus,
              ).join(", ")}`,
            ),
          );
      }

      const existingUser = await User.findById(id);
      if (!existingUser) {
        return res.status(404).json(new ApiError(404, "User not found"));
      }

      // Only update the status field (+ the verified badge that follows it)
      const previousStatus = existingUser.status;
      existingUser.status = status as any;
      existingUser.verificationStatus = verificationForStatus(status);
      await existingUser.save();
      await notifyAccountStatusChanged({
        userId: String(existingUser._id),
        status,
        previousStatus,
        actor: req.user,
      });

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            existingUser,
            "User status updated successfully",
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  static async verifyOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const { mobile, otp, fcmToken } = req.body;
      const normalizedMobile = UserController.normalizePhoneValue(mobile);

      if (!normalizedMobile || !otp) {
        return res.status(400).json({
          success: false,
          message: "Phone number and OTP are required",
        });
      }

      const otpDoc = await Otp.findOne({ mobile: normalizedMobile, otp });

      if (!otpDoc || otpDoc.expiresAt < new Date()) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid or expired OTP" });
      }

      if (otpDoc.verified) {
        return res
          .status(400)
          .json({ success: false, message: "OTP already used" });
      }

      otpDoc.verified = true;
      await otpDoc.save();

      const user: any = await User.findOne({ mobile: normalizedMobile });
      if (!user) {
        return res
          .status(404)
          .json({ success: false, message: "User not found" });
      }

      if ([UserStatus.SUSPENDED, UserStatus.INACTIVE].includes(user.status)) {
        return res
          .status(403)
          .json({ success: false, message: `Account ${user.status}` });
      }

      user.isMobileVerified = true;
      user.status = UserStatus.ACTIVE;

      const payload = { _id: user._id, email: user.email, role: "user" };
      const accessToken = generateAccessToken(payload);
      const refreshToken = generateRefreshToken(payload);
      user.refreshToken = refreshToken;
      await user.save();
      await UserController.attachFcmTokenIfProvided(String(user._id), fcmToken);

      res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        sameSite: "strict",
        secure: config.env === "production",
        maxAge: config.jwt.maxAge * 24 * 60 * 60 * 1000,
      });

      return res.status(200).json({
        success: true,
        message: "OTP verified successfully. Login complete.",
        token: accessToken,
        user: UserController.buildUserResponse(user),
      });
    } catch (error) {
      next(error);
    }
  }

  static async getCurrentUser(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<any> {
    try {
      const { _id: userId, role: tokenRole } = (req as any).user;

      const userDoc = await User.findById(userId)
        .select("-password -refreshToken")
        .lean();

      if (!userDoc) {
        return res
          .status(404)
          .json(new ApiError(404, "User profile not found"));
      }

      // Determine the actual role - use tokenRole if available, otherwise use userDoc.role
      let userRole = tokenRole || userDoc.role;

      // Additional check: if user has a brand profile but role hasn't been updated, set it to brand
      // (skipped when an admin explicitly assigned the role)
      if ((!userRole || userRole === UserRole.GENERAL_USER) && !(userDoc as any).roleAssignedAt) {
        const brandProfile = await Brand.findOne({ userId }).lean();
        if (brandProfile) {
          userRole = UserRole.BRAND;
        }
      }

      let result: any = {};

      // Return data based on user role
      switch (userRole) {
        case UserRole.BRAND:
          // If brand, fetch and return brand information
          const brandProfile = await Brand.findOne({ userId })
            .populate("industry", "name")
            .lean();

          if (brandProfile) {
            result = {
              ...UserController.buildUserResponse(userDoc),
              _id: brandProfile._id,
              userId: brandProfile.userId,
              companyName: brandProfile.companyName,
              logo: brandProfile.logo,
              website: brandProfile.website,
              industry: brandProfile.industry,
              companyBio: brandProfile.companyBio,
              gstin: brandProfile.gstin,
              pan: brandProfile.pan,
              msme: brandProfile.msme,
              registrationDoc: brandProfile.registrationDoc,
              gstDocument: brandProfile.gstDocument,
              panDocument: brandProfile.panDocument,
              msmeDocument: brandProfile.msmeDocument,
              incorporationCertificate: brandProfile.incorporationCertificate,
              businessLicense: brandProfile.businessLicense,
              city: brandProfile.city,
              state: brandProfile.state,
              country: brandProfile.country,
              status: brandProfile.status,
              role: UserRole.BRAND,
            };
          } else {
            result = UserController.buildUserResponse(userDoc);
          }
          break;

        case UserRole.INFLUENCER:
          // If influencer, fetch and return influencer information
          result = UserController.buildUserResponse(userDoc);
          const influencer = (await Influencer.findOne({
            userId,
          })
            .populate("userId")) as any;
          
          if (influencer) {
            // Convert to plain object for response
            const influencerData = influencer.toObject ? influencer.toObject() : influencer;
            
            result.portfolio = influencerData.portfolio;
            result.bio = influencerData.bio;
            result.niches = influencerData.niches;
            result.languages = influencerData.languages;
            result.platforms = influencerData.platforms;
            result.followers = influencerData.followers;
            result.engagementRate = influencerData.engagementRate;
            result.shoutout = influencerData.shoutout;
            result.birthdayWishesEnabled = influencerData.birthdayWishesEnabled;
            result.status = influencerData.status;
            result.categories = influencerData.categories;
            result.contentStyles = influencerData.contentStyles;
            result.audienceSize = influencerData.audienceSize;
            result.avgEngagementRate = influencerData.avgEngagementRate;
            result.socialLinks = influencerData.socialLinks;
            result.collaborationTypes = influencerData.collaborationTypes;
            result.pricePerCollaboration = influencerData.pricePerCollaboration;
            result.collaborationsCompleted = influencerData.collaborationsCompleted;
            result.isInstagramVerified =
              influencerData.platforms?.instagram?.isInstagramVerified ?? false;
            
            console.log("[getCurrentUser] Influencer data::", {
              influencerId: influencerData._id,
              hasInstagramStats: !!influencerData.platforms?.instagram?.username,
              instagramUsername: influencerData.platforms?.instagram?.username,
            });
          }
          break;

        case UserRole.VIDEOGRAPHER:
          // If videographer, fetch and return videographer information
          result = UserController.buildUserResponse(userDoc);
          const videographer = (await Videographer.findOne({
            userId,
          }).lean()) as any;
          if (videographer) {
            result.portfolio = videographer.portfolio;
            result.bio = videographer.bio;
            result.shortBio = videographer.shortBio;
            result.categories = videographer.categories;
            result.languages = videographer.languages;
            result.contentStyle = videographer.contentStyle;
            result.availability = videographer.availability;
            result.status = videographer.status;
          }
          break;

        case UserRole.EDUCATOR:
          // If educator, fetch and return educator information
          result = UserController.buildUserResponse(userDoc);
          const educator = (await Educator.findOne({ userId }).lean()) as any;
          if (educator) {
            result.qualifications = educator.qualifications;
            result.expertise = educator.expertise;
            result.bio = educator.bio;
            result.languages = educator.languages;
            result.status = educator.status;
          }
          break;

        case UserRole.GENERAL_USER:
        default:
          // If general user, return basic user information only
          result = UserController.buildUserResponse(userDoc);
          break;
      }

      // Fetch platform settings to include subscription status
      const platformSettings = await PlatformPricingSettings.findOne({ key: "global" });
      const subscriptionEnabled = platformSettings?.subscription?.enabled ?? false;
      const notificationPageEnabled = platformSettings?.notificationPage?.enabled ?? true;

      // Account-level fields the app uses for the verified badge. `status` above may be the
      // role profile's status (approved/pending), so the user account status is sent separately.
      result.role = userRole || userDoc.role;
      result.accountStatus = userDoc.status;
      result.verificationStatus = userDoc.verificationStatus;
      result.isVerified = userDoc.verificationStatus === "verified";

      // Flatten response - add subscriptionEnabled at top level
      result.subscriptionEnabled = subscriptionEnabled;
      result.notificationPageEnabled = notificationPageEnabled;

      // Fetch user's current active subscription (if acceptor)
      let isSubscriptionActive = false;
      if (userRole === UserRole.INFLUENCER || userRole === UserRole.VIDEOGRAPHER) {
        const currentSubscription = await UserSubscription.findOne({
          userId,
          status: SubscriptionStatus.ACTIVE,
          endDate: { $gt: new Date() },
        })
          .populate("planId", "-createdBy -updatedBy")
          .lean();

        result.currentSubscription = currentSubscription || null;
        isSubscriptionActive = !!currentSubscription;
      } else {
        result.currentSubscription = null;
      }

      // Add subscription active flag at top level
      result.isSubscriptionActive = isSubscriptionActive;

      return res
        .status(200)
        .json(new ApiResponse(200, result, `User fetched successfully`));
    } catch (error) {
      next(error); // Pass errors to the error handling middleware
    }
  }

  static async getProfile(req: Request, res: Response, next: NextFunction) {
    return UserController.getCurrentUser(req, res, next);
  }

  static async updateProfileBasic(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      req.body = {
        ...req.body,
      };
      return UserController.updateUser(req as any, res, next);
    } catch (error) {
      next(error);
    }
  }

  static async updateProfileInterests(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      req.body = { interests: req.body.interests };
      return UserController.updateUser(req as any, res, next);
    } catch (error) {
      next(error);
    }
  }

  static async updateProfileAvatar(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const profilePicture =
        Array.isArray((req as any).files) || !(req as any).files
          ? undefined
          : (req as any).files?.profilePicture;
      req.body = { avatar: req.body.avatar, profilePicture };
      return UserController.updateUser(req as any, res, next);
    } catch (error) {
      next(error);
    }
  }

  static async getAllOTPLogs(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<any> {
    try {
      const response = await otpService.getAll(req.query);
      return res
        .status(200)
        .json(new ApiResponse(200, response, "User fetched successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async getUserById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<any> {
    try {
      const userId = req.params.id;
      if (!UserController.isOwnerOrAdmin(req as any, userId)) {
        return res.status(403).json(new ApiError(403, "Forbidden"));
      }
      const response = await userService.getById(userId);
      const user = UserController.buildUserResponse(response);
      return res
        .status(200)
        .json(new ApiResponse(200, user, "User fetched successfully"));
    } catch (error) {
      next(error);
    }
  }

  // -------------------- ROLE UPGRADE FLOWS --------------------
  private static async setUserRole(userId: string, role: UserRole) {
    await User.updateOne({ _id: userId }, { $set: { role } }).exec();
  }

  private static async createRoleApplication(
    role: UserRole,
    userId: string,
    body: any,
  ) {
    if (role === UserRole.INFLUENCER) {
      const existing = await Influencer.findOne({ userId });
      if (existing) return existing;

      return Influencer.create({
        userId,
        bio: body.bio,
        niches: body.niches || [],
        languages: body.languages || [],
        platforms: body.platforms || {},
        portfolio: body.portfolio || [],
        followers: body.followers,
        engagementRate: body.engagementRate,
        shoutout: body.shoutout || {},
        isApproved: false,
        status: "pending",
      });
    }

    if (role === UserRole.BRAND) {
      const existing = await Brand.findOne({ userId });
      if (existing) return existing;

      const brand = await Brand.create({
        userId,
        companyName: body.companyName,
        logo: body.logo,
        website: body.website,
        industry: body.industry,
        companyBio: body.companyBio,
        gstin: body.gstin,
        pan: body.pan,
        msme: body.msme,
        registrationDoc: body.registrationDoc,
        address: body.address,
        kycStatus: "pending",
      });

      if (Array.isArray(body.documents) && body.documents.length) {
        await Kyc.create({
          userId,
          ownerType: "brand",
          status: "pending",
          documents: body.documents,
        });
      }
      return brand;
    }

    if (role === UserRole.EDUCATOR) {
      const existing = await Educator.findOne({ userId });
      if (existing) return existing;

      return Educator.create({
        userId,
        bio: body.bio,
        specialization: body.specialization,
        qualifications: body.qualifications || [],
        certificates: body.certificates || [],
        experienceYears: body.experienceYears,
        status: "pending",
      });
    }

    if (role === UserRole.VIDEOGRAPHER) {
      const existing = await Videographer.findOne({ userId });
      if (existing) return existing;

      const categories = Array.isArray(body.categories)
        ? body.categories
        : body.category
          ? [body.category]
          : [];

      return Videographer.create({
        userId,
        bio: body.bio,
        categories,
        portfolio: body.portfolio || [],
        workExperience: body.workExperience || [],
        equipments: body.equipments || [],
        pricingPackages: body.pricingPackages || [],
        skills: body.skills || [],
        languages: body.languages || [],
        status: "pending",
      });
    }

    return null;
  }

  static async getApplications(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const [influencer, brand, educator, videographer] = await Promise.all([
        Influencer.findOne({ userId }).lean(),
        Brand.findOne({ userId }).lean(),
        Educator.findOne({ userId }).lean(),
        Videographer.findOne({ userId }).lean(),
      ]);

      const buildStatus = (doc: any, role: string) =>
        doc
          ? {
              role,
              id: doc._id,
              status:
                doc.status ||
                doc.kycStatus ||
                doc.approvalStatus ||
                (doc.isApproved ? "approved" : "pending"),
              isApproved: doc.isApproved ?? doc.approvalStatus === "approved",
              data: doc,
            }
          : null;

      const payload = {
        influencer: buildStatus(influencer, "influencer"),
        brand: buildStatus(brand, "brand"),
        educator: buildStatus(educator, "educator"),
        videographer: buildStatus(videographer, "videographer"),
      };

      return res
        .status(200)
        .json(new ApiResponse(200, payload, "Applications fetched"));
    } catch (error) {
      next(error);
    }
  }

  static async getApplicationByRole(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const role = String(req.params.role || "").toLowerCase();
      const roleMap: Record<string, any> = {
        influencer: Influencer,
        brand: Brand,
        educator: Educator,
        videographer: Videographer,
      };

      const Model = roleMap[role];
      if (!Model) {
        return res
          .status(400)
          .json(new ApiError(400, "Invalid role requested"));
      }

      const doc = await Model.findOne({ userId }).lean();
      if (!doc)
        return res
          .status(404)
          .json(new ApiError(404, "Application not found for this role"));

      const status =
        doc.status ||
        doc.kycStatus ||
        doc.approvalStatus ||
        (doc.isApproved ? "approved" : "pending");

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            { role, id: doc._id, status, data: doc },
            "Application fetched",
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  private static conflictResponse(res: Response, message: string) {
    return res.status(400).json(new ApiError(400, message));
  }

  static async applyInfluencer(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const existing = await Influencer.findOne({ userId });
      if (existing) {
        return UserController.conflictResponse(
          res,
          "Influencer application already submitted.",
        );
      }

      const doc = await UserController.createRoleApplication(
        UserRole.INFLUENCER,
        userId,
        req.body,
      );

      return res
        .status(201)
        .json(new ApiResponse(201, doc, "Influencer application submitted"));
    } catch (error) {
      next(error);
    }
  }

  static async applyBrand(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const existing = await Brand.findOne({ userId });
      if (existing) {
        return UserController.conflictResponse(
          res,
          "Brand application already submitted.",
        );
      }

      const brand = await UserController.createRoleApplication(
        UserRole.BRAND,
        userId,
        req.body,
      );

      return res
        .status(201)
        .json(new ApiResponse(201, brand, "Brand application submitted"));
    } catch (error) {
      next(error);
    }
  }

  static async applyEducator(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const existing = await Educator.findOne({ userId });
      if (existing) {
        return UserController.conflictResponse(
          res,
          "Educator application already submitted.",
        );
      }

      const doc = await UserController.createRoleApplication(
        UserRole.EDUCATOR,
        userId,
        req.body,
      );
      return res
        .status(201)
        .json(new ApiResponse(201, doc, "Educator application submitted"));
    } catch (error) {
      next(error);
    }
  }

  static async applyVideographer(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const existing = await Videographer.findOne({ userId });
      if (existing) {
        return UserController.conflictResponse(
          res,
          "Videographer application already submitted.",
        );
      }

      const doc = await UserController.createRoleApplication(
        UserRole.VIDEOGRAPHER,
        userId,
        req.body,
      );

      return res
        .status(201)
        .json(new ApiResponse(201, doc, "Videographer application submitted"));
    } catch (error) {
      next(error);
    }
  }

  // -------------------- ADMIN APPROVAL FLOWS --------------------
  static async approveInfluencer(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { id } = req.params;
      const influencer = await Influencer.findById(id);
      if (!influencer)
        return res.status(404).json(new ApiError(404, "Influencer not found"));

      influencer.isApproved = true;
      influencer.status = "pending";
      await influencer.save();
      await UserController.setUserRole(
        influencer.userId.toString(),
        UserRole.INFLUENCER,
      );

      return res
        .status(200)
        .json(new ApiResponse(200, influencer, "Influencer approved"));
    } catch (error) {
      next(error);
    }
  }

  static async approveBrand(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const brand =
        (mongoose.Types.ObjectId.isValid(id) && (await Brand.findById(id))) ||
        (await Brand.findOne({ userId: id }));
      if (!brand)
        return res.status(404).json(new ApiError(404, "Brand not found"));

      brand.status = "approved";
      await brand.save();

      await Kyc.updateMany(
        { userId: brand.userId, ownerType: "brand" },
        { status: "approved" },
      );

      await UserController.setUserRole(brand.userId.toString(), UserRole.BRAND);

      return res
        .status(200)
        .json(new ApiResponse(200, brand, "Brand approved"));
    } catch (error) {
      next(error);
    }
  }

  static async approveEducator(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { id } = req.params;
      const educator = await Educator.findById(id);
      if (!educator)
        return res.status(404).json(new ApiError(404, "Educator not found"));

      educator.status = "approved";
      await educator.save();

      await UserController.setUserRole(
        educator.userId.toString(),
        UserRole.EDUCATOR,
      );

      return res
        .status(200)
        .json(new ApiResponse(200, educator, "Educator approved"));
    } catch (error) {
      next(error);
    }
  }

  /**
   * NEW FLOW: Generate OTP for login/signup with role
   * POST /user/auth/send-otp
   * Body: { identifier: "email@example.com" or "9876543210", role: "user|brand|influencer|videographer" }
   */
  static async sendOtpForAuth(req: Request, res: Response, next: NextFunction) {
    try {
      const { identifier, role } = req.body;

      if (!identifier || !role) {
        return res
          .status(400)
          .json(
            new ApiError(400, "Identifier (email/phone) and role are required"),
          );
      }
      const result = await AuthService.generateLoginOtp(identifier, role);

      return res.status(200).json(
        new ApiResponse(200, {
          // Only exposed when EXPOSE_OTP_IN_RESPONSE=true and NODE_ENV != production (see config.auth)
          ...(config.auth.exposeOtpInResponse ? { otpCode: result.otpCode } : {}),
          message: result.message,
        }),
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * NEW FLOW: Verify OTP and login/signup user
   * POST /user/auth/verify-otp
   * Body: {
   *   identifier: "email@example.com" or "9876543210",
   *   otp: "123456",
   *   role: "user|brand|influencer|videographer",
   *   referralCode?: "REFER-CODE-HERE", // Optional referral code for signup
   *   userData?: { firstName, lastName, email, mobile, username, ... }
   * }
   */
  static async verifyOtpForAuth(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { identifier, otp, role, referralCode, userData, fcmToken } =
        req.body;

      console.log("[OTP Auth] Starting OTP verification", {
        identifier: identifier ? `${String(identifier).substring(0, 4)}...` : "N/A",
        role,
        fcmTokenProvided: !!fcmToken,
        timestamp: new Date().toISOString(),
      });

      if (!identifier || !otp || !role) {
        return res
          .status(400)
          .json(new ApiError(400, "Identifier, OTP, and role are required"));
      }

      console.log("[OTP Auth] Calling AuthService.verifyLoginOtp()");
      const result = await AuthService.verifyLoginOtp({
        identifier,
        otp,
        role,
        referralCode,
        userData,
      });

      const authUserId = String(result?.user?._id || "");
      console.log("[OTP Auth] OTP verified successfully", {
        userId: authUserId,
        role: result.user?.role,
        isNewUser: result.isNewUser,
        timestamp: new Date().toISOString(),
      });

      if (authUserId) {
        console.log("[OTP Auth] Registering FCM token", {
          userId: authUserId,
          fcmTokenLength: fcmToken ? String(fcmToken).length : 0,
        });

        await UserController.attachFcmTokenIfProvided(authUserId, fcmToken);

        // Welcome (in-app + push + SMS) only for a brand-new account; a normal login sends nothing.
        if (result.isNewUser) {
          console.log("[OTP Auth] Sending account created notification");
          await UserController.sendAccountCreatedNotificationSafe(
            authUserId,
            result.user?.role,
            [result.user?.firstName, result.user?.lastName].filter(Boolean).join(" ") ||
              result.user?.name || result.user?.fullName || result.user?.email,
          );
        }

        console.log("[OTP Auth] All notifications sent successfully", {
          userId: authUserId,
          timestamp: new Date().toISOString(),
        });
      } else {
        console.log("[OTP Auth] WARNING: No user ID returned from verification", {
          timestamp: new Date().toISOString(),
        });
      }

      console.log("[OTP Auth] Setting refresh token cookie and preparing response");

      // Set refresh token as HTTP-only cookie
      res.cookie("refreshToken", result.refreshToken, {
        httpOnly: true,
        sameSite: "strict",
        secure: config.env === "production",
        maxAge: config.jwt.maxAge * 24 * 60 * 60 * 1000,
      });

      console.log("[OTP Auth] Login/Signup completed successfully", {
        userId: authUserId,
        isNewUser: result.isNewUser,
        timestamp: new Date().toISOString(),
      });

      return res.status(200).json(
        new ApiResponse(200, {
          token: result.token,
          refreshToken: result.refreshToken,
          user: result.user,
          isNewUser: result.isNewUser,
          message: result.isNewUser
            ? `${role.charAt(0).toUpperCase() + role.slice(1)} account created and logged in successfully`
            : "Logged in successfully",
        }),
      );
    } catch (error) {
      console.log("[OTP Auth ERROR] Exception during OTP verification", {
        error: (error as Error).message,
        errorStack: (error as Error).stack,
        timestamp: new Date().toISOString(),
      });
      next(error);
    }
  }

  static async upsertFcmToken(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = String((req as any).user?._id || "");
      const fcmToken = String(req.body?.fcmToken || "").trim();

      if (!userId) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      if (!fcmToken) {
        return res
          .status(400)
          .json(new ApiError(400, "fcmToken is required in request body"));
      }

      const updated = await registerUserFcmToken(userId, fcmToken);

      return res
        .status(200)
        .json(
          new ApiResponse(200, updated, "FCM token registered successfully."),
        );
    } catch (error) {
      next(error);
    }
  }

  static async removeFcmToken(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = String((req as any).user?._id || "");
      const fcmToken = String(req.body?.fcmToken || "").trim();

      if (!userId) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      const updated = await removeUserFcmToken(
        userId,
        fcmToken.length > 0 ? fcmToken : undefined,
      );

      return res
        .status(200)
        .json(new ApiResponse(200, updated, "FCM token removed successfully."));
    } catch (error) {
      next(error);
    }
  }
}
