import { AdminNav } from "./nav";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div>
          <strong>RackTag</strong>
        </div>
        <AdminNav />
      </header>
      <main className="admin-main">{children}</main>
    </div>
  );
}
