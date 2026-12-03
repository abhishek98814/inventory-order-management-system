
// import { Routes, Route, Navigate } from 'react-router-dom';
// import { Toaster } from 'react-hot-toast';

// import AuthLayout from './components/layout/AuthLayout';
// import ProtectedLayout from './components/layout/ProtectedLayout';
// import ProtectedRoute from './components/ProtectedRoute';

// import Landing from './pages/Landing';
// import Login from './pages/Login';
// import Register from './pages/Register';

// import Products from './pages/customer/Products';
// import Cart from './pages/customer/Cart';

// import WholesalerProducts from './pages/wholesaler/Products';
// import Overview from './pages/admin/Overview';

// import { ROLES } from './constants/roles';

// const customerOnly = [ROLES.CUSTOMER];
// const staffOnly = [ROLES.WHOLESALER, ROLES.ADMIN];
// const adminOnly = [ROLES.ADMIN];

// export default function App() {
//   return (
//     <>
//       <Toaster position="top-right" />

//       <Routes>
//         {/* Public routes */}
//         <Route path="/" element={<Landing />} />

//         {/* Authentication */}
//         <Route element={<AuthLayout />}>
//           <Route path="/login" element={<Login />} />
//           <Route path="/register" element={<Register />} />
//         </Route>

//         {/* Protected routes */}
//         <Route element={<ProtectedLayout />}>

//           {/* Customer */}
//           <Route
//             path="/products"
//             element={
//               <ProtectedRoute roles={customerOnly}>
//                 <Products />
//               </ProtectedRoute>
//             }
//           />

//           <Route
//             path="/cart"
//             element={
//               <ProtectedRoute roles={customerOnly}>
//                 <Cart />
//               </ProtectedRoute>
//             }
//           />

//           {/* Admin and Wholesaler */}
//           <Route
//             path="/manage-products"
//             element={
//               <ProtectedRoute roles={staffOnly}>
//                 <WholesalerProducts />
//               </ProtectedRoute>
//             }
//           />

//           {/* Admin overview */}
//           <Route
//             path="/overview"
//             element={
//               <ProtectedRoute roles={adminOnly}>
//                 <Overview />
//               </ProtectedRoute>
//             }
//           />

//         </Route>

//         {/* Unknown routes */}
//         <Route path="*" element={<Navigate to="/" replace />} />
//       </Routes>
//     </>
//   );
// }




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
import AdminUsers from './pages/admin/Users';
import AdminCustomers from './pages/admin/Customers';
import AdminProducts from './pages/admin/Products';

import MyOrders from './pages/customer/Order';
import StaffOrders from './pages/wholesaler/Orders';

import { ROLES, STAFF_ROLES } from './constants/roles';

const customerOnly = [ROLES.CUSTOMER];
const adminOnly = [ROLES.ADMIN];

const guard = (roles, page) => <ProtectedRoute roles={roles}>{page}</ProtectedRoute>;

export default function App() {
  return (
    <>
      <Toaster position="top-right" />

      <Routes>
        {/* Public */}
        <Route path="/" element={<Landing />} />

        {/* Authentication */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        {/* Protected */}
        <Route element={<ProtectedLayout />}>
          {/* Customer */}
          <Route path="/products" element={guard(customerOnly, <Products />)} />
          <Route path="/cart" element={guard(customerOnly, <Cart />)} />

          {/* Wholesaler + Admin */}
          <Route path="/manage-products" element={guard(STAFF_ROLES, <WholesalerProducts />)} />
        <Route path="/my-orders" element={guard(customerOnly, <MyOrders />)} />
        <Route path="/orders" element={guard(STAFF_ROLES, <StaffOrders />)} />
          {/* Admin */}
          <Route path="/overview" element={guard(adminOnly, <Overview />)} />
          <Route path="/users" element={guard(adminOnly, <AdminUsers />)} />
          <Route path="/customers" element={guard(adminOnly, <AdminCustomers />)} />
          <Route path="/moderation" element={guard(adminOnly, <AdminProducts />)} />

          {/* Add your Orders route here too, for example: */}
          {/* <Route path="/orders" element={guard(STAFF_ROLES, <Orders />)} /> */}
        </Route>

        {/* Unknown routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
