
// import { useState } from 'react';
// import { Outlet } from 'react-router-dom';
// import { Menu, ShoppingCart } from 'lucide-react';
// import { Link } from 'react-router-dom';
// import Sidebar from './Sidebar';
// import { useAuth } from '../../context/AuthContext';
// import { useCart } from '../../context/CartContext';
// import Avatar from '../ui/Avatar';
// import Topbar from './Topbar';

// export default function ProtectedLayout() {
//   const [open, setOpen] = useState(false);
//   const { user } = useAuth();
//   const { count } = useCart();

//   const isCustomer = user?.role === 'customer';

//   return (
//     <div className="flex min-h-screen bg-slate-50">

//       {!isCustomer && (
//         <Sidebar
//           open={open}
//           onClose={() => setOpen(false)}
//         />
//       )}

//       <div className="flex min-w-0 flex-1 flex-col">

//         <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:h-16 md:px-6">

//           <Topbar />
//           {/* <div className="flex items-center gap-3">
//             {!isCustomer && (
//               <button
//                 onClick={() => setOpen(true)}
//                 aria-label="Open menu"
//                 className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
//               >
//                 <Menu size={20} />
//               </button>
//             )}

//             <p className="text-sm font-semibold text-slate-800">
//               {isCustomer ? 'StockFlow' : 'Welcome back'}
//             </p>
//           </div> */}

//           {/* <div className="flex items-center gap-3">

//             {isCustomer && (
//               <Link
//                 to="/cart"
//                 aria-label="Shopping cart"
//                 className="relative rounded-lg p-2 text-slate-600 hover:bg-rose-50 hover:text-[#ec1346]"
//               >
//                 <ShoppingCart size={20} />

//                 {count > 0 && (
//                   <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ec1346] px-1 text-[10px] font-bold text-white">
//                     {count > 99 ? '99+' : count}
//                   </span>
//                 )}
//               </Link>
//             )}

//             <div className="hidden text-right sm:block">
//               <p className="text-sm font-semibold text-slate-800">
//                 {user.name}
//               </p>
//               <p className="text-xs capitalize text-slate-500">
//                 {user.role}
//               </p>
//             </div>

//             <Avatar
//               name={user.name}
//               className="h-9 w-9 text-sm"
//             />
//           </div> */}
//         </header>

//         <main className="flex-1 p-3 sm:p-5 md:p-6">
//           <Outlet />
//         </main>

//       </div>
//     </div>
//   );
// }




import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedLayout() {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();

  const isCustomer = user?.role === 'customer';

  return (
    <div className="flex min-h-screen bg-slate-50">

      {/* Sidebar for admin and wholesaler */}
      {!isCustomer && (
        <Sidebar
          open={open}
          onClose={() => setOpen(false)}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">

        {/* Topbar handles its own header */}
        <Topbar
          onMenuClick={() => setOpen(true)}
          showMenu={!isCustomer}
        />

        {/* Page content */}
        <main className="min-w-0 flex-1 p-3 sm:p-5 md:p-6 lg:p-7">
          <Outlet />
        </main>

      </div>
    </div>
  );
}
