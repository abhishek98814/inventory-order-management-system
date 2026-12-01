import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import AuthLayout from './components/layout/AuthLayout';
import ProtectedLayout from './components/layout/ProtectedLayout';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Products from './pages/customer/Products';
import Cart from './pages/customer/Cart';
import WholesalerProducts from './pages/wholesaler/Products';
import { ROLES } from './constants/roles';

const customerOnly = [ROLES.CUSTOMER];
const staffOnly = [ROLES.WHOLESALER, ROLES.ADMIN];

export default function App() {
  return (
    <>
      <Toaster position="top-right" />
      <Routes>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        <Route element={<ProtectedLayout />}>
          <Route path="/" element={<Home />} />

          {/* Customer */}
          <Route path="/products" element={
            <ProtectedRoute roles={customerOnly}><Products /></ProtectedRoute>
          } />
          <Route path="/cart" element={
            <ProtectedRoute roles={customerOnly}><Cart /></ProtectedRoute>
          } />

          {/* Wholesaler / Admin */}
          <Route path="/wholesaler/products" element={
            <ProtectedRoute roles={staffOnly}><WholesalerProducts /></ProtectedRoute>
          } />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}