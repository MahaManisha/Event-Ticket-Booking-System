export default function AdminLayout({ children }) {
  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6">
      <div className="w-full min-w-0">{children}</div>
    </div>
  );
}
