import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="py-16 text-center">
      <h1 className="text-2xl font-bold">That page does not exist</h1>
      <p className="mt-2 text-muted">Check the address, or head back to your tickets.</p>
      <Link to="/" className="mt-5 inline-block font-semibold text-brand-700 hover:underline">
        Go to tickets
      </Link>
    </div>
  );
}
