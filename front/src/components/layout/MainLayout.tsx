import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import styles from './MainLayout.module.css'

const MainLayout = () => {
  const location = useLocation()
  const navigate = useNavigate()

  const isAuthPage = location.pathname.startsWith('/auth')

  if (isAuthPage) {
    // Do not render layout around auth pages
    return <Outlet />
  }

  return (
    <div className={styles.root}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <div className={styles.headerTitle}>Pose Recognition</div>
          <div className={styles.headerRight}>
            <div className={styles.logoCircle} />
            <button
              type="button"
              onClick={() => navigate('/auth/sign-in')}
              style={{
                borderRadius: '999px',
                border: '1px solid #e5e7eb',
                padding: '0.4rem 0.9rem',
                fontSize: '0.8rem',
                background: '#fff',
                cursor: 'pointer',
              }}
            >
              Sign In
            </button>
          </div>
        </header>
        <main className={styles.main}>
          <div className={styles.contentCard}>
            <Outlet />
          </div>
        </main>
        <footer className={styles.footer}>
          <nav className={styles.navbar}>
            <NavItem to="/" label="Home" />
            <NavItem to="/history" label="History" />
            <NavItem to="/profile" label="Profile" />
          </nav>
        </footer>
      </div>
    </div>
  )
}

type NavItemProps = {
  to: string
  label: string
}

const NavItem = ({ to, label }: NavItemProps) => {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        isActive ? `${styles.navItem} ${styles.navItemActive}` : styles.navItem
      }
      end={to === '/'}
    >
      <span>{label}</span>
      <span className={styles.navDot} />
    </NavLink>
  )
}

export default MainLayout
