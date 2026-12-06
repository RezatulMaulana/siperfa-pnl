import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(
      new URL("/login?error=verification", url.origin)
    );
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error("AUTH CALLBACK ERROR:", error.message);

    return NextResponse.redirect(
      new URL("/login?error=verification", url.origin)
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email_confirmed_at) {
    await supabase.auth.signOut();

    return NextResponse.redirect(
      new URL("/login?error=verification", url.origin)
    );
  }

  const profile = await prisma.user.findUnique({
    where: { supabaseAuthId: user.id },
    select: { id: true },
  });

  if (!profile) {
    await supabase.auth.signOut();

    return NextResponse.redirect(
      new URL("/login?error=profile", url.origin)
    );
  }

  await supabase.auth.signOut();

  return NextResponse.redirect(
    new URL("/login?verified=1", url.origin)
  );
}