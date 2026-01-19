import styles from './Button.module.css'

type ButtonVariant = 'primary' | 'ghost'

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  iconLeft?: React.ReactNode
}

const Button: React.FC<ButtonProps> = ({ variant = 'primary', iconLeft, children, ...rest }) => {
  const className = [styles.button, styles[variant], rest.className].filter(Boolean).join(' ')
  return (
    <button type="button" {...rest} className={className}>
      {iconLeft && <span className={styles.icon}>{iconLeft}</span>}
      <span>{children}</span>
    </button>
  )
}

export default Button
