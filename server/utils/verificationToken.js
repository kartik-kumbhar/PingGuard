import crypto from "crypto";
import jwt from "jsonwebtoken";

// Separate secret, so a verification token can never be used as a login token.
const secret = () => `${process.env.JWT_SECRET}:email-verify`;

// Changes whenever the password hash changes, so old links die if the signup is redone.
export const fingerprint = (passwordHash) =>
  crypto
    .createHash("sha256")
    .update(String(passwordHash))
    .digest("hex")
    .slice(0, 16);

export const createVerificationToken = ({ userId, email, passwordHash }) =>
  jwt.sign(
    {
      sub: userId.toString(),
      email,
      pf: fingerprint(passwordHash),
      purpose: "verify-email",
    },
    secret(),
    { expiresIn: "24h" },
  );

export const readVerificationToken = (token) => {
  const decoded = jwt.verify(token, secret(), { algorithms: ["HS256"] });

  if (decoded.purpose !== "verify-email") {
    throw new Error("Wrong token type");
  }

  return decoded;
};
