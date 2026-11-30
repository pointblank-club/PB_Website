// The admin screens keep their original greys; the public pages use the page tokens.
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-screen bg-pbpages text-white">{children}</div>;
}
