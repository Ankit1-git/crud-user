import { Suspense } from "react";
import { connection } from "next/server";
import { UserCrudApp } from "@/components/UserCrudApp";
import { listUsers } from "@/lib/db";

async function UsersLoader() {
  await connection();
  const users = await listUsers();
  return <UserCrudApp initialUsers={users} />;
}

function LoadingFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-medium text-slate-500">
      Loading users from PostgreSQL...
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <UsersLoader />
    </Suspense>
  );
}
