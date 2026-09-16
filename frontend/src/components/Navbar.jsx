import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { IconHome, IconPlus, IconLock, IconInbox } from './Icons.jsx';
import ProfileMenu from './ProfileMenu.jsx';
import LanguageSwitcher from './LanguageSwitcher.jsx';
import logo from '../assets/logo.jpg';

export default function Navbar() {
  const { session } = useAuth();
  const { t } = useLanguage();
  const isAdmin = session?.role === 'ADMIN';
  const isHod = session?.role === 'HOD';
  const isMd = session?.role === 'MD';

  const empLinks = [
    { to: '/dashboard', label: t('navbar.dashboard'), icon: IconHome },
    { to: '/apply-leave', label: t('navbar.applyLeave'), icon: IconPlus },
    { to: '/change-password', label: t('navbar.password'), icon: IconLock },
  ];
  const adminLinks = [
    { to: '/admin', label: t('navbar.leaveHistory'), icon: IconInbox },
    { to: '/admin/reset-password', label: t('navbar.resetPassword'), icon: IconLock },
  ];
  const hodLinks = [
    { to: '/hod', label: t('navbar.requests'), icon: IconInbox },
    { to: '/apply-leave', label: t('navbar.applyLeave'), icon: IconPlus },
    { to: '/hod/change-password', label: t('navbar.password'), icon: IconLock },
  ];
  const mdLinks = [
    { to: '/md', label: t('navbar.requests'), icon: IconInbox },
    { to: '/apply-leave', label: t('navbar.applyLeave'), icon: IconPlus },
    { to: '/md/change-password', label: t('navbar.password'), icon: IconLock },
  ];
  const links = isAdmin ? adminLinks : isMd ? mdLinks : isHod ? hodLinks : empLinks;

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <img src={logo} alt={t('common.appName')} className="brand-mark brand-logo-img" />
            <div className="brand-text">
              <div className="brand-name">{t('common.appName')}</div>
              <div className="brand-sub">{t('navbar.brandSub')}</div>
            </div>
          </div>

          <nav className="side-links">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={({ isActive }) => (isActive ? 'active' : '')}>
                <l.icon width={16} height={16} /> {l.label}
              </NavLink>
            ))}
          </nav>

          <div className="topbar-user" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <LanguageSwitcher />
            <ProfileMenu />
          </div>
        </div>
      </header>

      <nav className="bottom-nav">
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} className={({ isActive }) => (isActive ? 'active' : '')}>
            <l.icon />
            {l.label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
