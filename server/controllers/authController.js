import bcrypt from "bcryptjs";
import { z } from "zod";
import { OAuth2Client } from "google-auth-library";

import User from "../models/User.js";
import generateToken from "../utils/generateToken.js";
import {
  fingerprint,
  readVerificationToken,
} from "../utils/verificationToken.js";
import { sendVerificationEmail } from "../services/verificationEmailService.js";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const googleSchema = z.object({
  credential: z.string().min(20).max(4096),
});

const gmailEmail = z
  .string()
  .trim()
  .max(254)
  .email("Enter a valid email address")
  .transform((v) => v.toLowerCase())
  .refine((v) => v.split("@")[1] === "gmail.com", {
    message: "Only Gmail addresses (@gmail.com) are allowed",
  });

const registerSchema = z.object({
  organization: z.string().trim().max(100).optional().default(""),
  email: gmailEmail,
  password: z.string().min(8).max(72),
});

const resendSchema = z.object({
  email: gmailEmail,
});

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((v) => v.toLowerCase()),
  password: z.string().min(1).max(72),
});

const updateMeSchema = z
  .object({
    organization: z.string().trim().max(100),

    alertEmail: z
      .string()
      .trim()
      .email()
      .max(254)
      .transform((v) => v.toLowerCase()),
    alertThreshold: z.coerce.number().int().min(1).max(3),
    emailEnabled: z.boolean(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

const serializeUser = (user) => ({
  id: user._id,
  organization: user.organization || "",

  email: user.email,
  alertEmail: user.alertEmail,
  alertThreshold: user.alertThreshold,
  emailEnabled: user.emailEnabled,
  telegramEnabled: user.telegramEnabled,
});

// REGISTER: create an UNVERIFIED account and email a verification link.
// No JWT is returned; the user must verify first, then log in.
export const register = async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid registration details",
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const { organization, email, password } = parsed.data;
    
        
    const passwordHash = await bcrypt.hash(password, 12);

    // Set REQUIRE_EMAIL_VERIFICATION=false in the environment to skip verification.
    const requireVerification = process.env.REQUIRE_EMAIL_VERIFICATION !== "false";

    // Same email already signed up but never verified: replace the details.
    let user = await User.findOneAndUpdate(
      { email, emailVerified: false },
      {
        $set: {
          organization,
          passwordHash,
          ...(requireVerification ? {} : { emailVerified: true }),
        },
      },
      { returnDocument: "after" },
    );

    if (!user) {
      try {
        user = await User.create({
          organization,
          email,
          passwordHash,
          alertEmail: email,
          emailVerified: !requireVerification,
        });
      } catch (error) {
        if (error.code === 11000) {
          return res.status(409).json({
            success: false,
            message: "Email already registered",
          });
        }
        throw error;
      }
    }

    // Verification is off: the account is ready, no email needed.
    if (!requireVerification) {
      return res.status(201).json({
        success: true,
        message: "Registration successful. You can log in now.",
      });
    }

    try {
      await sendVerificationEmail({ userId: user._id, email, passwordHash });
    } catch (mailError) {
      console.error("Verification email failed:", mailError.message);

      return res.status(502).json({
        success: false,
        message:
          "Account created, but the verification email could not be sent. Please use resend.",
      });
    }

    return res.status(201).json({
      success: true,
      message:
        "Registration successful. Check your Gmail to verify your email.",
    });
  } catch (error) {
    next(error);
  }
};

// VERIFY EMAIL: opened from the email link, then redirects to the frontend.
export const verifyEmail = async (req, res, next) => {
  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
  const failed = `${clientUrl}/login?verified=false`;

  try {
    let decoded;

    try {
      decoded = readVerificationToken(String(req.query.token || ""));
    } catch {
      return res.redirect(failed); // missing, tampered, wrong type or expired
    }

    const user = await User.findById(decoded.sub).select("+passwordHash");

    if (
      !user ||
      user.email !== decoded.email ||
      !user.passwordHash ||
      fingerprint(user.passwordHash) !== decoded.pf
    ) {
      return res.redirect(failed);
    }

    if (user.emailVerified === false) {
      await User.updateOne(
        { _id: user._id },
        { $set: { emailVerified: true } },
      );
    }

    return res.redirect(`${clientUrl}/login?verified=true`);
  } catch (error) {
    next(error);
  }
};

// RESEND VERIFICATION LINK (same answer whether or not the account exists)
export const resendVerification = async (req, res, next) => {
  try {
    const parsed = resendSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid email",
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const { email } = parsed.data;

    const user = await User.findOne({ email, emailVerified: false }).select(
      "+passwordHash",
    );

    if (user) {
      try {
        await sendVerificationEmail({
          userId: user._id,
          email,
          passwordHash: user.passwordHash,
        });
      } catch (mailError) {
        console.error("Verification email failed:", mailError.message);

        return res.status(502).json({
          success: false,
          message: "Could not send the verification email. Please try again.",
        });
      }
    }

    return res.status(200).json({
      success: true,
      message:
        "If this email has an unverified account, a new verification link has been sent.",
    });
  } catch (error) {
    next(error);
  }
};

// GOOGLE SIGN-IN / SIGN-UP: verifies Google's ID token, then logs in or creates the user.
// export const googleAuth = async (req, res, next) => {
//   try {
//     const parsed = googleSchema.safeParse(req.body);

//     if (!parsed.success) {
//       return res.status(400).json({
//         success: false,
//         message: "Google credential is required",
//       });
//     }

//     let payload;

//     try {
//       // Checks signature, expiry, issuer and that the token was issued for OUR client ID.
//       const ticket = await googleClient.verifyIdToken({
//         idToken: parsed.data.credential,
//         audience: process.env.GOOGLE_CLIENT_ID,
//       });
//       payload = ticket.getPayload();
//     } catch {
//       return res.status(401).json({
//         success: false,
//         message: "Invalid Google sign-in",
//       });
//     }

//     const email = payload?.email?.toLowerCase();

//     if (!payload?.sub || !email || payload.email_verified !== true) {
//       return res.status(401).json({
//         success: false,
//         message: "Google account email is not verified",
//       });
//     }

//     if (email.split("@")[1] !== "gmail.com") {
//       return res.status(403).json({
//         success: false,
//         message: "Only Gmail accounts (@gmail.com) are allowed",
//       });
//     }

//     let isNewUser = false;

//     // 1) Returning Google user
//     let user = await User.findOne({ googleId: payload.sub });

//     // 2a) Unverified email/password signup for this email: Google now proves ownership,
//     //     so link it, mark it verified and drop the password someone else may have set.
//     if (!user) {
//       user = await User.findOneAndUpdate(
//         { email, emailVerified: false, googleId: { $exists: false } },
//         {
//           $set: { googleId: payload.sub, emailVerified: true },
//           $unset: { passwordHash: 1 },
//         },
//         { returnDocument: "after" },
//       );
//     }

//     // 2b) Verified (or older) email/password account with the same email: just link it
//     if (!user) {
//       user = await User.findOneAndUpdate(
//         { email, googleId: { $exists: false } },
//         { $set: { googleId: payload.sub, emailVerified: true } },
//         { returnDocument: "after" },
//       );
//     }

//     // 3) Brand-new user
//     if (!user) {
//       try {
//         user = await User.create({
//           email,
//           googleId: payload.sub,
//           alertEmail: email,
//           emailVerified: true,
//         });
//         isNewUser = true;
//       } catch (error) {
//         if (error.code === 11000) {
//           return res.status(409).json({
//             success: false,
//             message: "An account with this email already exists",
//           });
//         }
//         throw error;
//       }
//     }

//     const token = generateToken(user._id);

//     return res.status(isNewUser ? 201 : 200).json({
//       success: true,
//       message: isNewUser ? "Registration successful" : "Login successful",
//       token,
//       user: {
//         id: user._id,
//         email: user.email,
//       },
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// LOGIN USER
export const login = async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const { email, password } = parsed.data;

    const user = await User.findOne({ email }).select("+passwordHash");

    if (!user || !user.passwordHash) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (user.emailVerified === false) {
      return res.status(403).json({
        success: false,
        code: "EMAIL_NOT_VERIFIED",
        message:
          "Please verify your email first. Check your inbox for the link.",
      });
    }

    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        email: user.email,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET CURRENT USER
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,

      user: serializeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE ALERT SETTINGS
export const updateMe = async (req, res, next) => {
  try {
    const parsed = updateMeSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid settings",
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: parsed.data },
      { new: true, runValidators: true },
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Settings saved",
      user: serializeUser(user),
    });
  } catch (error) {
    next(error);
  }
};
