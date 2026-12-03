import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { nav } from '../nav';

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">DevAI</div>
        {nav.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
            {item.label}
          </NavLink>
        ))}
        <div className="spacer" />
        <div className="me">
          <b>{user.name}</b><br />
          <span className="muted">{user.role}</span><br />
          <button className="btn small" onClick={logout}>Log out</button>
        </div>
      </aside>
      <main className="main"><Outlet /></main>
    </div>
  );
}
