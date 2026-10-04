import { Link } from "react-router-dom";
import { FiCompass } from "react-icons/fi";
import { EmptyState } from "../components/ui/Feedback";

export default function NotFound() {
  return (
    <div className="container">
      <EmptyState icon={FiCompass} title="Page Not Found!" text="The page you are looking for doesn't exist or has been moved." action={<Link className="btn btn-primary" to="/medicare">Go to home</Link>} />
    </div>
  );
}
