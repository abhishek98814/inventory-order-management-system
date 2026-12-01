import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Products from './pages/customer/Products';
import Cart from './pages/customer/Cart';
import { ROLES } from './constants/roles';

const customerOnly = [ROLES.CUSTOMER];

export default function App() {
  return (
    <>
      <Toaster position="top-right" />
      <Navbar />
      <main className="mx-auto max-w-5xl p-4">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/products" element={
            <ProtectedRoute roles={customerOnly}><Products /></ProtectedRoute>
          } />
          <Route path="/cart" element={
            <ProtectedRoute roles={customerOnly}><Cart /></ProtectedRoute>
          } />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}