import assert from "node:assert/strict";
import {
  bootstrapRoleAccount,
  validateRoleAccountInput,
  type BootstrapDeps,
} from "../src/lib/role-account-bootstrap";

const tests: Array<[string, () => Promise<void> | void]> = [];

function test(name: string, fn: () => Promise<void> | void) {
  tests.push([name, fn]);
}

function makeDeps(overrides: Partial<BootstrapDeps> = {}): BootstrapDeps {
  return {
    findProfileByEmail: async () => null,
    listAuthUsersPage: async () => ({ users: [], nextPage: null }),
    createAuthUser: async () => ({ userId: "auth-new-1" }),
    deleteAuthUser: async () => {},
    createProfile: async () => {},
    ...overrides,
  };
}

test("hanya mengizinkan role DOSEN dan TEKNISI, menolak ADMIN dan MAHASISWA", () => {
  const dosenOk = validateRoleAccountInput({
    role: " dosen ",
    name: "Dr. Ahmad",
    email: "Ahmad.Dosen@PNL.ac.id ",
    password: "PasswordKuat123!",
  });
  assert.equal(dosenOk.ok, true);
  if (dosenOk.ok) {
    assert.equal(dosenOk.data.role, "DOSEN");
    assert.equal(dosenOk.data.email, "ahmad.dosen@pnl.ac.id");
    assert.equal(dosenOk.data.name, "Dr. Ahmad");
  }

  const teknisiOk = validateRoleAccountInput({
    role: "TEKNISI",
    name: "Budi Teknisi",
    email: "budi.teknisi@pnl.ac.id",
    password: "PasswordKuat123!",
  });
  assert.equal(teknisiOk.ok, true);
  if (teknisiOk.ok) {
    assert.equal(teknisiOk.data.role, "TEKNISI");
  }

  for (const disallowedRole of ["ADMIN", "MAHASISWA", "", "SUPERADMIN", undefined]) {
    const res = validateRoleAccountInput({
      role: disallowedRole,
      name: "Nama Uji",
      email: "uji@pnl.ac.id",
      password: "PasswordKuat123!",
    });
    assert.equal(res.ok, false, `Role ${String(disallowedRole)} harus ditolak`);
  }
});

test("memvalidasi nama, email, dan panjang password tanpa membocorkan password", () => {
  const emptyName = validateRoleAccountInput({
    role: "DOSEN",
    name: "   ",
    email: "dosen@pnl.ac.id",
    password: "PasswordKuat123!",
  });
  assert.equal(emptyName.ok, false);

  const badEmail = validateRoleAccountInput({
    role: "TEKNISI",
    name: "Teknisi",
    email: "bukan-email",
    password: "PasswordKuat123!",
  });
  assert.equal(badEmail.ok, false);

  const shortSecret = "abc1234";
  const shortPw = validateRoleAccountInput({
    role: "DOSEN",
    name: "Dosen",
    email: "dosen@pnl.ac.id",
    password: shortSecret,
  });
  assert.equal(shortPw.ok, false);
  if (!shortPw.ok) {
    assert.equal(shortPw.message.includes(shortSecret), false);
  }

  const longSecret = "x".repeat(129);
  const longPw = validateRoleAccountInput({
    role: "TEKNISI",
    name: "Teknisi",
    email: "teknisi@pnl.ac.id",
    password: longSecret,
  });
  assert.equal(longPw.ok, false);
  if (!longPw.ok) {
    assert.equal(longPw.message.includes(longSecret), false);
  }
});

test("menghentikan proses jika email sudah terdaftar di Prisma tanpa mengubah role atau membuat duplikat", async () => {
  let authCreated = 0;
  let profileCreated = 0;

  const sameRoleResult = await bootstrapRoleAccount(
    {
      role: "DOSEN",
      name: "Dr. Siti",
      email: "siti@pnl.ac.id",
      password: "PasswordKuat123!",
    },
    makeDeps({
      findProfileByEmail: async () => ({
        id: "usr-1",
        role: "DOSEN",
        supabaseAuthId: "auth-existing-1",
      }),
      createAuthUser: async () => {
        authCreated += 1;
        return { userId: "should-not-create" };
      },
      createProfile: async () => {
        profileCreated += 1;
      },
    })
  );

  assert.equal(sameRoleResult.ok, true);
  if (sameRoleResult.ok) {
    assert.equal(sameRoleResult.status, "already_exists");
  }
  assert.equal(authCreated, 0);
  assert.equal(profileCreated, 0);

  const conflictResult = await bootstrapRoleAccount(
    {
      role: "TEKNISI",
      name: "Dr. Siti",
      email: "siti@pnl.ac.id",
      password: "PasswordKuat123!",
    },
    makeDeps({
      findProfileByEmail: async () => ({
        id: "usr-1",
        role: "DOSEN",
        supabaseAuthId: "auth-existing-1",
      }),
      createAuthUser: async () => {
        authCreated += 1;
        return { userId: "should-not-create" };
      },
      createProfile: async () => {
        profileCreated += 1;
      },
    })
  );

  assert.equal(conflictResult.ok, false);
  if (!conflictResult.ok) {
    assert.equal(conflictResult.code, "PROFILE_CONFLICT");
  }
  assert.equal(authCreated, 0);
  assert.equal(profileCreated, 0);
});

test("menangani pagination listUsers Supabase Auth dan menolak penautan otomatis", async () => {
  const queriedPages: number[] = [];
  let authCreated = 0;

  const result = await bootstrapRoleAccount(
    {
      role: "TEKNISI",
      name: "Teknisi Halaman 2",
      email: "page2@pnl.ac.id",
      password: "PasswordKuat123!",
    },
    makeDeps({
      listAuthUsersPage: async ({ page }) => {
        queriedPages.push(page);
        if (page === 1) {
          return {
            users: [{ id: "u-1", email: "other@pnl.ac.id" }],
            nextPage: 2,
          };
        }
        return {
          users: [{ id: "u-2", email: "PAGE2@pnl.ac.id" }],
          nextPage: null,
        };
      },
      createAuthUser: async () => {
        authCreated += 1;
        return { userId: "should-not-create" };
      },
    })
  );

  assert.deepEqual(queriedPages, [1, 2]);
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.code, "AUTH_EXISTS_WITHOUT_PROFILE");
  }
  assert.equal(authCreated, 0);
});

test("membuat akun DOSEN/TEKNISI dan melakukan rollback Auth jika penyimpanan Prisma gagal", async () => {
  const createdProfiles: Array<{
    name: string;
    email: string;
    role: string;
    supabaseAuthId: string;
  }> = [];

  const successResult = await bootstrapRoleAccount(
    {
      role: "DOSEN",
      name: "Dosen Baru",
      email: "DosenBaru@pnl.ac.id",
      password: "PasswordKuat123!",
    },
    makeDeps({
      createAuthUser: async () => ({ userId: "auth-dosen-1" }),
      createProfile: async (profile) => {
        createdProfiles.push(profile);
      },
    })
  );

  assert.equal(successResult.ok, true);
  if (successResult.ok) {
    assert.equal(successResult.status, "created");
    assert.equal(successResult.email, "dosenbaru@pnl.ac.id");
    assert.equal(successResult.role, "DOSEN");
  }
  assert.deepEqual(createdProfiles, [
    {
      name: "Dosen Baru",
      email: "dosenbaru@pnl.ac.id",
      role: "DOSEN",
      supabaseAuthId: "auth-dosen-1",
    },
  ]);

  const deletedUserIds: string[] = [];
  const rollbackResult = await bootstrapRoleAccount(
    {
      role: "TEKNISI",
      name: "Teknisi Gagal DB",
      email: "teknisi.fail@pnl.ac.id",
      password: "PasswordKuat123!",
    },
    makeDeps({
      createAuthUser: async () => ({ userId: "auth-temp-99" }),
      createProfile: async () => {
        throw new Error("Database unique constraint error");
      },
      deleteAuthUser: async (userId) => {
        deletedUserIds.push(userId);
      },
    })
  );

  assert.equal(rollbackResult.ok, false);
  if (!rollbackResult.ok) {
    assert.equal(rollbackResult.code, "PRISMA_CREATE_FAILED");
  }
  assert.deepEqual(deletedUserIds, ["auth-temp-99"]);
});

async function main() {
  let passed = 0;

  for (const [name, fn] of tests) {
    await fn();
    passed += 1;
    console.log(`ok - ${name}`);
  }

  console.log(`\n${passed}/${tests.length} tests passed`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
