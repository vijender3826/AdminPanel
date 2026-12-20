import {
  IUser,
  User,
  UserRole,
  UserStatus,
  generateReferralCode,
} from "../modals/user.model";
import Brand from "../modals/brand.model";
import Influencer from "../modals/influencer.model";
import Videographer from "../modals/videographer.model";
import Educator from "../modals/educator.model";
import Otp from "../modals/otp.model";
import ApiError from "../utils/ApiError";
import { generateAccessToken, generateRefreshToken } from "../utils/token";
import { sendSMS } from "../utils/smsService";
import { ReferralCode, ReferralEvent } from "../modals/referral.model";
import { RewardService } from "./reward.service";
import {
  TransactionSource,
  TransactionType,
} from "../modals/rewardTransaction.model";
import mongoose from "mongoose";
import { config } from "../config/config";
import { DEFAULT_COUNTRY_CODE, normalizeIndianMobile } from "../utils/phone";

/** Test/demo login numbers come from .env (TEST_LOGIN_*), never from code. */
const isTestLoginMobile = (mobile: string): boolean => {
  const t = config.testLogin;
  if (!t.enabled || !t.otp || !mobile) return false;
  return t.mobiles.includes(mobile) || t.mobilePrefixes.some((p) => mobile.startsWith(p));
};

export interface OtpLoginPayload {
  identifier: string; // email or phone
  role: UserRole; // user, brand, influencer, videographer
}

export interface OtpVerifyPayload {
  identifier: string;
  otp: string;
  role: UserRole;
  referralCode?: string; // Optional referral code to apply on signup
  userData?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    mobile?: string;
    username?: string;
    password?: string; // Required when creating new user
  };
}

export class AuthService {
  private static normalizeIdentifier(identifier: string) {
    const value = String(identifier || "").trim();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    if (isEmail) return value.toLowerCase();
    return normalizeIndianMobile(value); // 10 digits after +91, as stored
  }

  private static isEmailIdentifier(identifier: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(identifier || "").trim());
  }

  private static isPhoneIdentifier(identifier: string) {
    const normalized = this.normalizeIdentifier(identifier);
    return /^\d{10}$/.test(normalized);
  }

  private static getRoleLabel(role: UserRole) {
    return String(role)
      .split("_")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  }

  private static getLoginConflictMessage(
    isEmail: boolean,
    role: UserRole,
  ): string {
    const label = this.getRoleLabel(role);
    return `This ${isEmail ? "account" : "mobile number"} is already linked to a ${label} account. Please use a different ${isEmail ? "account" : "number"} or sign in with the existing ${label} account.`;
  }

  /** Role label as shown in the mobile app's role picker. */
  private static getAppRoleLabel(role: UserRole) {
    return role === UserRole.GENERAL_USER ? "User" : this.getRoleLabel(role);
  }

  /**
   * 409 for "identifier already registered under another role".
   * `data` lets clients offer "continue as <existingRole>" instead of a dead end.
   */
  /**
   * New accounts can only be Influencer, Brand or Videographer (the general "User" role was retired 2026-12-18).
   * Existing general_user accounts can still log in; admins can move them to another role.
   */
  private static readonly SIGNUP_ROLES: UserRole[] = [
    UserRole.INFLUENCER,
    UserRole.BRAND,
    UserRole.VIDEOGRAPHER,
  ];

  private static assertSignupRole(role: UserRole) {
    if (!this.SIGNUP_ROLES.includes(role)) {
      throw new ApiError(400, "Please sign up as an Influencer, Brand or Videographer.");
    }
  }

  private static roleConflictError(
    isEmail: boolean,
    existingRole: UserRole,
    requestedRole: UserRole,
  ) {
    return new ApiError(409, this.getLoginConflictMessage(isEmail, existingRole), {
      code: "ROLE_CONFLICT",
      existingRole,
      existingRoleLabel: this.getAppRoleLabel(existingRole),
      requestedRole,
      requestedRoleLabel: this.getAppRoleLabel(requestedRole),
    });
  }

  private static async resolveEffectiveRole(user: any): Promise<UserRole> {
    if (!user) return UserRole.GENERAL_USER;

    const storedRole = this.normalizeRole(user.role);
    // Admin-assigned roles are final (don't re-derive from leftover role profiles).
    if (storedRole !== UserRole.GENERAL_USER || user.roleAssignedAt) {
      return storedRole;
    }

    const userId = String(user._id);
    const [
      brandProfile,
      influencerProfile,
      videographerProfile,
      educatorProfile,
    ] = await Promise.all([
      Brand.findOne({ userId }).select("_id").lean(),
      Influencer.findOne({ userId }).select("_id").lean(),
      Videographer.findOne({ userId }).select("_id").lean(),
      Educator.findOne({ userId }).select("_id").lean(),
    ]);

    if (brandProfile) return UserRole.BRAND;
    if (influencerProfile) return UserRole.INFLUENCER;
    if (videographerProfile) return UserRole.VIDEOGRAPHER;
    if (educatorProfile) return UserRole.EDUCATOR;

    return UserRole.GENERAL_USER;
  }

  /**
   * Generate and send OTP for login
   */
  static async generateLoginOtp(
    identifier: string,
    role: UserRole,
  ): Promise<{ otpCode: string; message: string }> {
    const normalizedIdentifier = this.normalizeIdentifier(identifier);
    const isEmail = this.isEmailIdentifier(identifier);
    const isPhone = this.isPhoneIdentifier(identifier);

    if (!isEmail && !isPhone) {
      throw new ApiError(400, "Invalid email or phone number");
    }

    // Normalize and validate role
    const normalizedRole = this.normalizeRole(role);
    const validRoles = Object.values(UserRole);
    if (!validRoles.includes(normalizedRole)) {
      throw new ApiError(400, "Invalid role selected");
    }

    const existingUser = await User.findOne(
      isEmail
        ? { email: normalizedIdentifier }
        : { mobile: normalizedIdentifier },
    );

    if (!existingUser) this.assertSignupRole(normalizedRole);

    if (existingUser) {
      const effectiveRole = await this.resolveEffectiveRole(existingUser);
      if (effectiveRole !== normalizedRole) {
        throw this.roleConflictError(isEmail, effectiveRole, normalizedRole);
      }

      if (
        [UserStatus.SUSPENDED, UserStatus.INACTIVE].includes(
          existingUser.status,
        )
      ) {
        throw new ApiError(
          403,
          `Account is ${existingUser.status}. Please contact support.`,
        );
      }
    }

    // Generate OTP (test/demo numbers from .env get the fixed TEST_LOGIN_OTP and no SMS)
    const isTestLogin = isPhone && isTestLoginMobile(normalizedIdentifier);
    const otpCode = isTestLogin
      ? config.testLogin.otp
      : Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 mins expiry

    // Save OTP with role info
    await Otp.findOneAndUpdate(
      { [isEmail ? "email" : "mobile"]: normalizedIdentifier },
      {
        [isEmail ? "email" : "mobile"]: normalizedIdentifier,
        otp: otpCode,
        expiresAt,
        verified: false,
        role: normalizedRole,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    if (isPhone && !isTestLogin) {
      await sendSMS({
        to: normalizedIdentifier,
        message: `Dear Customer, your OTP for COLLABSKOOL PRIVATE LIMITED login is ${otpCode}. Please do not share this OTP with anyone.`,
      });
    }

    if (config.auth.exposeOtpInResponse) console.log(`OTP sent to ${identifier}: ${otpCode}`);

    return {
      otpCode,
      message: "OTP has been sent successfully",
    };
  }

  /**
   * Verify OTP and login/signup user
   */
  static async verifyLoginOtp(payload: OtpVerifyPayload): Promise<{
    token: string;
    refreshToken: string;
    user: any;
    isNewUser: boolean;
  }> {
    const { identifier, otp, role, referralCode, userData } = payload;
    const password = userData?.password || this.generateTempPassword();

    // Validate OTP
    const normalizedIdentifier = this.normalizeIdentifier(identifier);
    const isEmail = this.isEmailIdentifier(identifier);
    const isPhone = this.isPhoneIdentifier(identifier);
    if (!isEmail && !isPhone) {
      throw new ApiError(400, "Invalid email or phone number");
    }
    const isSeededFallbackLogin =
      isPhone && isTestLoginMobile(normalizedIdentifier) && otp === config.testLogin.otp;

    if (isSeededFallbackLogin) {
      await Otp.findOneAndUpdate(
        { mobile: normalizedIdentifier, role: this.normalizeRole(role) },
        {
          mobile: normalizedIdentifier,
          role: this.normalizeRole(role),
          otp,
          expiresAt: new Date(Date.now() + 5 * 60 * 1000),
          verified: false,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
    }

    const otpDoc = await Otp.findOne({
      [isEmail ? "email" : "mobile"]: normalizedIdentifier,
      otp,
    });

    if (!otpDoc || otpDoc.expiresAt < new Date()) {
      throw new ApiError(400, "Invalid or expired OTP");
    }

    if (otpDoc.verified) {
      throw new ApiError(400, "OTP already used");
    }

    // If user doesn't exist, create new user
    let user = await User.findOne({
      $or: [{ email: normalizedIdentifier }, { mobile: normalizedIdentifier }],
    });

    let isNewUser = false;
    const normalizedRole = this.normalizeRole(role);
    const normalizedUserDataEmail = this.normalizeIdentifier(userData?.email || "");
    const normalizedUserDataMobile = this.normalizeIdentifier(userData?.mobile || "");

    // If user doesn't exist, create new user
    if (!user) {
      this.assertSignupRole(normalizedRole);
      isNewUser = true;

      // firstName and lastName are OPTIONAL - user can update later
      const trimmedFirstName = userData?.firstName 
        ? String(userData.firstName).trim() 
        : undefined;
      const trimmedLastName = userData?.lastName 
        ? String(userData.lastName).trim() 
        : undefined;

      // Normalize role for storage
      const emailPart = normalizedIdentifier.split("@")[0];

      // Determine email and mobile for new user
      // If identifier is email, use it; otherwise use from userData (optional)
      // If identifier is mobile, use it; otherwise use from userData (optional)
      const userEmail = isEmail
        ? normalizedIdentifier
        : userData?.email
          ? this.normalizeIdentifier(userData.email).toLowerCase()
          : undefined;
      
      const userMobile = !isEmail
        ? normalizedIdentifier
        : userData?.mobile
          ? this.normalizeIdentifier(userData.mobile)
          : undefined;

      // At least one of email or mobile must be provided (from identifier)
      if (!userEmail && !userMobile) {
        throw new ApiError(400, "Email or mobile number must be provided");
      }

      // Check if email already exists (only if email is provided)
      if (userEmail) {
        const existingUserWithEmail = await User.findOne({
          email: userEmail,
        });
        if (existingUserWithEmail) {
          throw new ApiError(
            400,
            "Email already in use. Please use a different email address.",
          );
        }
      }

      // Check if mobile already exists (only if mobile is provided)
      if (userMobile) {
        const existingUserWithMobile = await User.findOne({
          mobile: userMobile,
        });
        if (existingUserWithMobile) {
          throw new ApiError(
            400,
            "Mobile number already in use. Please use a different mobile number.",
          );
        }
      }

      // Determine username - optional, auto-generate if not provided
      const baseUsername =
        userData?.username || emailPart || `user-${Date.now()}`;

      // Check if username already exists
      const existingUserWithUsername = await User.findOne({
        username: baseUsername,
      });
      if (existingUserWithUsername) {
        throw new ApiError(
          400,
          "Username already in use. Please choose a different username.",
        );
      }

      // Create user with optional firstName/lastName
      const userCreateData: any = {
        password: password, // Use provided password (will be hashed by pre-save hook)
        username: baseUsername,
        role: normalizedRole,
        status:
          normalizedRole !== UserRole.GENERAL_USER
            ? UserStatus.PENDING_VERIFICATION
            : UserStatus.ACTIVE,
        isMobileVerified: !isEmail, // Mark as verified if phone was used
        isEmailVerified: isEmail, // Mark as verified if email was used
        agreedToTerms: true,
        privacyPolicyAccepted: true,
      };

      // Only add email if provided
      if (userEmail) {
        userCreateData.email = userEmail;
      }

      // Only add mobile if provided
      if (userMobile) {
        userCreateData.mobile = userMobile;
        userCreateData.countryCode = DEFAULT_COUNTRY_CODE;
      }

      // Only add firstName/lastName if they were provided and trimmed
      if (trimmedFirstName) {
        userCreateData.firstName = trimmedFirstName;
      }
      if (trimmedLastName) {
        userCreateData.lastName = trimmedLastName;
      }

      user = await User.create(userCreateData);

      // Create role-specific profile if not general user
      if (normalizedRole !== UserRole.GENERAL_USER) {
        const userId = (user._id as any).toString();
        await this.createRoleProfile(normalizedRole, userId, userData);
      }
    } else {
      // Verify status
      if ([UserStatus.SUSPENDED, UserStatus.INACTIVE].includes(user.status)) {
        throw new ApiError(
          403,
          `Account is ${user.status}. Please contact support.`,
        );
      }

      const effectiveRole = await this.resolveEffectiveRole(user);
      if (effectiveRole !== normalizedRole) {
        throw this.roleConflictError(isEmail, effectiveRole, normalizedRole);
      }

      if (user.role !== effectiveRole) {
        user.role = effectiveRole;
      }
    }

    // Mark OTP as verified
    otpDoc.verified = true;
    await otpDoc.save();

    // Update user verification status
    if (isEmail) {
      user.isEmailVerified = true;
    } else {
      user.isMobileVerified = true;
    }

    // Set user to active only if they're general user or already had pending status
    if (
      user.role === UserRole.GENERAL_USER &&
      user.status === UserStatus.PENDING_VERIFICATION
    ) {
      user.status = UserStatus.ACTIVE;
    }

    user.lastLoginAt = new Date();
    await user.save();

    // Handle referral code and rewards for new users
    if (isNewUser) {
      // Generate and assign a unique referral code to the new user
      let generatedCode = generateReferralCode((user._id as any).toString());
      let codeExists = true;
      let attempts = 0;
      const maxAttempts = 10;

      // Generate unique code
      while (codeExists && attempts < maxAttempts) {
        generatedCode = generateReferralCode((user._id as any).toString());
        const existingCode = await ReferralCode.findOne({
          code: generatedCode,
        });
        codeExists = !!existingCode;
        attempts++;
      }

      if (codeExists) {
        throw new ApiError(500, "Failed to generate unique referral code");
      }

      // Create and save referral code for the new user
      await ReferralCode.create({
        user: user._id,
        code: generatedCode,
      });

      // If a referral code was provided, process the referral rewards
      if (referralCode && referralCode.trim()) {
        const referrerCodeDoc = await ReferralCode.findOne({
          code: referralCode,
        });

        if (!referrerCodeDoc) {
          throw new ApiError(404, "Invalid referral code");
        }

        // Prevent using own code
        if (String(referrerCodeDoc.user) === String(user._id)) {
          throw new ApiError(400, "You cannot use your own referral code");
        }

        // Check if this referral has already been applied
        const existingReferral = await ReferralEvent.findOne({
          referred: user._id,
          code: referralCode,
        });

        if (!existingReferral) {
          const bonusCoins = 100;

          // Store referrer info in user model
          user.referredBy = referrerCodeDoc.user.toString();

          // Award coins to referrer
          await RewardService.adjustBalance({
            userId: new mongoose.Types.ObjectId(referrerCodeDoc.user),
            coins: bonusCoins,
            type: TransactionType.EARN,
            source: TransactionSource.REFERRAL_SIGNUP,
            metadata: {
              reason: "referral_bonus",
              referred: (user._id as any).toString(),
              referralCode,
            },
          });

          // Award coins to referred user
          await RewardService.adjustBalance({
            userId: new mongoose.Types.ObjectId(user._id),
            coins: bonusCoins,
            type: TransactionType.EARN,
            source: TransactionSource.REFERRAL_SIGNUP,
            metadata: {
              reason: "referral_signup_bonus",
              referrer: referrerCodeDoc.user.toString(),
              referralCode,
            },
          });

          // Record the referral event
          await ReferralEvent.create({
            referrer: referrerCodeDoc.user,
            referred: user._id,
            code: referralCode,
            bonusCoins,
          });
        }
      }
    }

    // Generate tokens
    const userId = (user._id as any).toString
      ? (user._id as any).toString()
      : String(user._id);
    const tokenPayload = {
      _id: userId,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
    };

    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    // Save refresh token
    user.refreshToken = refreshToken;
    await user.save();

    return {
      token: accessToken,
      refreshToken,
      user: this.buildUserResponse(user),
      isNewUser,
    };
  }

  /**
   * Normalize role input
   */
  private static normalizeRole(input: any): UserRole {
    if (!input) return UserRole.GENERAL_USER;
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
    return map[raw] || UserRole.GENERAL_USER;
  }

  /**
   * Create role-specific profile
   */
  private static async createRoleProfile(
    role: UserRole,
    userId: string,
    userData?: any,
  ): Promise<void> {
    try {
      switch (role) {
        case UserRole.BRAND:
          await Brand.create({
            userId,
            companyName:
              userData?.companyName || userData?.firstName || "Brand",
            status: "pending",
          });
          break;

        case UserRole.INFLUENCER:
          await Influencer.create({
            userId,
            bio: userData?.bio || "",
            status: "pending",
          });
          break;

        case UserRole.VIDEOGRAPHER:
          await Videographer.create({
            userId,
            shortBio: userData?.shortBio || userData?.bio || "",
            contentStrategies: userData?.contentStrategies || [],
            contentStyle: userData?.contentStyle || "",
            collabTypes: userData?.collabTypes || [],
            visibility: userData?.visibility || "public",
            status: "pending",
          });
          break;

        case UserRole.EDUCATOR:
          await Educator.create({
            userId,
            bio: userData?.bio || "",
            status: "pending",
          });
          break;
      }
    } catch (error: any) {
      console.error(`Error creating ${role} profile:`, error.message);
      // Don't throw here, let user be created but profile creation failed
    }
  }

  /**
   * Check if user has profile for a specific role
   */
  private static async checkUserRoleProfile(
    role: UserRole,
    userId: string,
  ): Promise<boolean> {
    try {
      switch (role) {
        case UserRole.BRAND:
          const brand = await Brand.findOne({ userId });
          return !!brand;

        case UserRole.INFLUENCER:
          const influencer = await Influencer.findOne({ userId });
          return !!influencer;

        case UserRole.VIDEOGRAPHER:
          const videographer = await Videographer.findOne({ userId });
          return !!videographer;

        case UserRole.EDUCATOR:
          const educator = await Educator.findOne({ userId });
          return !!educator;

        default:
          return false;
      }
    } catch (error) {
      console.error("Error checking user role profile:", error);
      return false;
    }
  }

  /**
   * Generate temporary password
   */
  private static generateTempPassword(): string {
    const chars =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let password = "";
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  }

  /**
   * Build safe user response
   */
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

    return {
      ...safe,
      phone: safe.mobile,
      image: safe.avatar ?? null,
      name: name || safe.username || safe.email,
      role: safe.role || UserRole.GENERAL_USER,
    };
  }
}
