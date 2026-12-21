import { useNavigate } from "react-router";

export function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="page">
      <div className="card empty-state">
        <p>Halaman tidak ditemukan.</p>
        <button type="button" className="btn btn--primary" onClick={() => navigate("/home", { replace: true })}>
          Ke Beranda
        </button>
      </div>
    </div>
  );
}
