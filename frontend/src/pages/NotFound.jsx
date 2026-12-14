import { useNavigate } from "react-router-dom";
import { PATHS } from "../app/navigation";

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <p>That page doesn't exist.</p>
      <button className="primary-button" onClick={() => navigate(PATHS.overview)}>
        Back to Overview
      </button>
    </div>
  );
}
