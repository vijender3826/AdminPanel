import axios from "axios";
import jwt from "jsonwebtoken";
import { config } from "../config/config";
import { Request, Response } from "express";
import { User } from "../modals/user.model";

const TRUECALLER_API_KEY =
  process.env.TRUECALLER_API_KEY || "0HLkO69578bba1f9547cca73489c01e690850";
const TRUECALLER_BASE_URL = "https://api4.truecaller.com/v1";

export class TruecallerService {
  static async initiateLogin(phoneNumber: string, countryCode: string) {
    try {
      const response = await axios.post(
        `${TRUECALLER_BASE_URL}/initiate`,
        {
          phoneNumber: phoneNumber,
          countryCode: countryCode || "+91",
        },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${TRUECALLER_API_KEY}`,
          },
        }
      );
      return {
        success: true,
        data: response.data,
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.response?.data?.message || "Truecaller API error",
      };
    }
  }

  static async verifyToken(token: string) {
    try {
      const response = await axios.post(
        `${TRUECALLER_BASE_URL}/verify`,
        { token },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${TRUECALLER_API_KEY}`,
          },
        }
      );

      return {
        success: true,
        data: response.data,
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.response?.data?.message || "Token verification failed",
      };
    }
  }

  static async getUserProfile(truecallerId: string) {
    try {
      const response = await axios.get(
        `${TRUECALLER_BASE_URL}/profile/${truecallerId}`,
        {
          headers: {
            Authorization: `Bearer ${TRUECALLER_API_KEY}`,
          },
        }
      );

      return {
        success: true,
        data: response.data,
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.response?.data?.message || "Profile fetch failed",
      };
    }
  }
}

export class AuthController {
  static async truecallerLogin(req: Request, res: Response) {
    try {
      const { truecallerToken } = req.body;

      if (!truecallerToken) {
        return res.status(400).json({
          success: false,
          message: "Truecaller token is required",
        });
      }

      const verification = await TruecallerService.verifyToken(truecallerToken);

      if (!verification.success) {
        return res.status(400).json({
          success: false,
          message: "Invalid Truecaller token",
        });
      }

      const {
        email,
        lastName,
        firstName,
        phoneNumber,
        countryCode,
        profileImage,
      } = verification.data;

      let user = await User.findOne({ mobile: phoneNumber, countryCode });
      if (!user) {
        user = await User.create({
          email,
          lastName,
          firstName,
          countryCode,
          mobile: phoneNumber,
          password: "password",
          avatar: profileImage,
          isMobileVerified: true,
          truecallerVerified: true,
          truecallerId: verification.data.id,
        });
      } else {
        user.truecallerId = verification.data.id;
        user.isMobileVerified = true;
        user.truecallerVerified = true;

        if (email && !user.email) user.email = email;
        if (profileImage && !user.avatar) user.avatar = profileImage;
        await user.save();
      }

      const payload = {
        role: "user",
        _id: user._id,
        email: user.email,
        mobile: user.mobile,
      };

      const token = jwt.sign(payload, config.jwt.secret, { expiresIn: "7d" });
      return res.status(200).json({
        success: true,
        data: { user, token },
        message: "Truecaller login successful",
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Truecaller login failed",
      });
    }
  }
}
