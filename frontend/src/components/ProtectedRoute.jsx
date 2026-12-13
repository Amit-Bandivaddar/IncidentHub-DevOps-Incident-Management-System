import React from 'react';
import { Navigate } from 'react-router-dom';
import { useLogin } from '../context/AuthContext';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useLogin();

  if (loading) {
    return (
      <div className="page" style={{ textAlign: 'center', paddingTop: '4rem' }}>
        <p>Loading...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
