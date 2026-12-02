
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import AuthLayout from './components/layout/AuthLayout';
import ProtectedLayout from './components/layout/ProtectedLayout';
import ProtectedRoute from './components/ProtectedRoute';

import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';

import Products from './pages/customer/Products';
import Cart from './pages/customer/Cart';

import WholesalerProducts from './pages/wholesaler/Products';
import Overview from './pages/admin/Overview';

import { ROLES } from './constants/roles';

const customerOnly = [ROLES.CUSTOMER];
const staffOnly = [ROLES.WHOLESALER, ROLES.ADMIN];
const adminOnly = [ROLES.ADMIN];

export default function App() {
  return (
    <>
      <Toaster position="top-right" />

      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Landing />} />

        {/* Authentication */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        {/* Protected routes */}
        <Route element={<ProtectedLayout />}>

          {/* Customer */}
          <Route
            path="/products"
            element={
              <ProtectedRoute roles={customerOnly}>
                <Products />
              </ProtectedRoute>
            }
          />

          <Route
            path="/cart"
            element={
              <ProtectedRoute roles={customerOnly}>
                <Cart />
              </ProtectedRoute>
            }
          />

          {/* Admin and Wholesaler */}
          <Route
            path="/manage-products"
            element={
              <ProtectedRoute roles={staffOnly}>
                <WholesalerProducts />
              </ProtectedRoute>
            }
          />

          {/* Admin overview */}
          <Route
            path="/overview"
            element={
              <ProtectedRoute roles={adminOnly}>
                <Overview />
              </ProtectedRoute>
            }
          />

        </Route>

        {/* Unknown routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
