import { useEffect } from "react";
import { useNavigate } from "react-router";

const SPLASH_MS = 1500;

export function Splash() {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => navigate("/home", { replace: true }), SPLASH_MS);
    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="page page--splash">
      <div className="splash">
        <h1 className="splash__title">RimbunID</h1>
        <p className="splash__tagline">Deteksi kesehatan tanaman dari foto.</p>
      </div>
    </div>
  );
}
