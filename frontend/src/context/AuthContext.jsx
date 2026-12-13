import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    if (storedToken && storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (err) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
      }
    }
    setLoading(false);
  }, []);

  const login = (token, userObj) => {
    // api.js interceptor unwraps response.data; login endpoint returns { token, user }
    // Ensure we store actual token and user, not the whole envelope
    const actualToken = token && typeof token === 'object' ? token.token : token;
    const actualUser = userObj && userObj.id ? userObj : (token && typeof token === 'object' && token.user ? token.user : userObj);
    localStorage.setItem('token', actualToken);
    localStorage.setItem('user', JSON.stringify(actualUser));
    setUser(actualUser);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useLogin = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useLogin must be used within AuthProvider');
  }
  return context;
};

export const useAuth = useLogin;

export default AuthContext;
