import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';

const Layout = () => {
  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <header className="header">
          <h1>IncidentHub</h1>
        </header>
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
