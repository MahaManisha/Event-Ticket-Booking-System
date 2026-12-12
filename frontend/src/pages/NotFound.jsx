import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="min-h-[65vh] flex flex-col items-center justify-center px-4 text-center space-y-4">
      <h1 className="text-5xl font-bold text-[#1C1B1A]">404</h1>
      <p className="text-base text-[#6B6762]">The page you&apos;re looking for doesn&apos;t exist.</p>
      <Link
        to="/"
        className="px-5 py-2.5 rounded-xl bg-[#D94E28] text-white text-sm font-medium hover:bg-[#B83D1B]"
      >
        Back to Home
      </Link>
    </div>
  );
}
