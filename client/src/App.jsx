import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import { RequireAdmin, RequireShop, RequireUser } from "./components/RouteGuards";
import Home from "./pages/Home";
import Search from "./pages/Search";
import MedicineDetails from "./pages/MedicineDetails";
import { UserLogin, UserSignup } from "./pages/UserAuth";
import UserDashboard from "./pages/UserDashboard";
import UploadPrescription from "./pages/UploadPrescription";
import MyPrescriptions from "./pages/MyPrescriptions";
import PrescriptionDetails from "./pages/PrescriptionDetails";
import Suspended from "./pages/Suspended";
import { ShopLogin, ShopRegister } from "./pages/ShopAuth";
import ShopDashboard from "./pages/ShopDashboard";
import ShopPrescriptions from "./pages/ShopPrescriptions";
import ShopPrescriptionRequest from "./pages/ShopPrescriptionRequest";
import ShopResponses from "./pages/ShopResponses";
import { AdminLogin, AdminDashboard } from "./pages/Admin";
import NotFound from "./pages/NotFound";

// URLs are identical to the original Express/EJS app (/medicare/...), so every
// redirect the server sends and every bookmarked link keeps working.
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Navigate to="/medicare" replace />} />
        <Route path="/medicare" element={<Home />} />
        <Route path="/medicare/medicines/search" element={<Search />} />
        <Route path="/medicare/medicines/:name" element={<MedicineDetails />} />

        <Route path="/medicare/user/login" element={<UserLogin />} />
        <Route path="/medicare/user/signup" element={<UserSignup />} />
        <Route element={<RequireUser />}>
          <Route path="/medicare/user/dashboard" element={<UserDashboard />} />
          <Route path="/medicare/user/prescription/new" element={<UploadPrescription />} />
          <Route path="/medicare/user/prescriptions" element={<MyPrescriptions />} />
          <Route path="/medicare/user/prescriptions/:id" element={<PrescriptionDetails />} />
          <Route path="/medicare/user/suspended" element={<Suspended />} />
        </Route>

        <Route path="/medicare/medical-shop/login" element={<ShopLogin />} />
        <Route path="/medicare/medical-shop/register" element={<ShopRegister />} />
        <Route element={<RequireShop />}>
          <Route path="/medicare/medical-shop/dashboard" element={<ShopDashboard />} />
          <Route path="/medicare/medical-shop/prescriptions" element={<ShopPrescriptions />} />
          <Route path="/medicare/medical-shop/prescriptions/:id" element={<ShopPrescriptionRequest />} />
          <Route path="/medicare/medical-shop/responses" element={<ShopResponses />} />
        </Route>

        <Route path="/medicare/admin/login" element={<AdminLogin />} />
        <Route element={<RequireAdmin />}>
          <Route path="/medicare/admin/dashboard" element={<AdminDashboard />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
