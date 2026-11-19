
import { SignJWT, jwtVerify } from "jose";

const configuredSecret = process.env.JWT_SECRET?.trim();

if (
  configuredSecret &&
  configuredSecret.length < 32
) {
  throw new Error(
    "JWT_SECRET harus memiliki minimal 32 karakter."
  );
}

if (
  process.env.NODE_ENV === "production" &&
  !configuredSecret
) {
  throw new Error(
    "JWT_SECRET wajib dikonfigurasi pada lingkungan production."
  );
}

const secret = new TextEncoder().encode(
  configuredSecret ||
    "development-only-secret-change-before-production-123456"
);

export async function createToken(payload: {
  id: string;
  role: string;
  name: string;
}) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secret);
}

export async function verifyToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });

    return payload;
  } catch {
    return null;
  }
}
