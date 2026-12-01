import AuthGate from "./auth-gate";

export const dynamic = "force-dynamic";

export default async function Home() {
  return <AuthGate />;
}
