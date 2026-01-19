import { ReactNode } from 'react'
import styles from './AuthLayout.module.css'

type AuthLayoutProps = {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
}

const AuthLayout: React.FC<AuthLayoutProps> = ({ title, subtitle, children, footer }) => {
  return (
    <div className={styles.root}>
      <div className={styles.card}>
        <div style={{ display: 'grid', gap: '0.9rem' }}>
          <div className={styles.logoCircle} />
          <div className={styles.title}>{title}</div>
          <div className={styles.subtitle}>{subtitle}</div>
        </div>
        {children}
        {footer}
      </div>
    </div>
  )
}

export default AuthLayout
