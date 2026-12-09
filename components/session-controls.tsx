import { auth } from "@/auth";
import { signOutUser } from "@/app/auth-actions";
import Link from "next/link";

export async function SessionControls() {
  const session = await auth();
  return session?.user ? (
    <form action={signOutUser} className="ml-auto">
      <button className="text-sm hover:underline" type="submit">
        Sign out
      </button>
    </form>
  ) : (
    <Link className="ml-auto text-sm hover:underline" href="/login">
      Sign in
    </Link>
  );
}
