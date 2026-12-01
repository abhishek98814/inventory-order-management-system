import { createContext, useContext, useState } from 'react';
import api from '../api/axios';
import { ROLES } from '../constants/roles';

const AuthContext = createContext(null);

const VALID_ROLES = Object.values(ROLES);

// Read the saved user so a refresh keeps you logged in.
// Ignore anything that doesn't look like a real user from this app.
const loadUser = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('user'));
    return saved && VALID_ROLES.includes(saved.role) ? saved : null;
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadUser);

  const saveSession = ({ token, user }) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setUser(user);
    return user;
  };

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    return saveSession(res.data.data);
  };

  const register = async (name, email, password) => {
    const res = await api.post('/auth/register', { name, email, password });
    return saveSession(res.data.data);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);