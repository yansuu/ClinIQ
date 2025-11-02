import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import BookAppointmentPage from "./pages/BookAppointmentPage";
import DoctorDashboardPage from "./pages/DoctorDashboardPage";
import styles from "./styles/App.module.css";

const Navigation = () => {
  const location = useLocation();

  return (
    <nav className={styles.nav}>
      <Link
        to="/book"
        className={`${styles.navLink} ${location.pathname === "/book" ? styles.navLinkActive : ""}`}
      >
        Book Appointment
      </Link>
      <Link
        to="/doctor"
        className={`${styles.navLink} ${location.pathname === "/doctor" ? styles.navLinkActive : ""}`}
      >
        Doctor Dashboard
      </Link>
    </nav>
  );
};

const App = () => (
  <div className={styles.container}>
    <header className={styles.header}>
      <h1>ClinIQ</h1>
      <p>Lightweight scheduling for solo doctors</p>
      <Navigation />
    </header>
    <main className={styles.main}>
      <Routes>
        <Route path="/" element={<Navigate to="/book" replace />} />
        <Route path="/book" element={<BookAppointmentPage />} />
        <Route path="/doctor" element={<DoctorDashboardPage />} />
      </Routes>
    </main>
  </div>
);

export default App;
