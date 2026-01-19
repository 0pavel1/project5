import { FormEvent, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import AuthLayout from "./AuthLayout"
import Button from "../../components/ui/Button"
import styles from "./AuthLayout.module.css"

import { loginUser, registerUser, setToken } from "../../api/auth"

const SignUpPage = () => {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    const fd = new FormData(event.currentTarget)
    const name = String(fd.get("name") ?? "")
    const surname = String(fd.get("surname") ?? "")
    const email = String(fd.get("email") ?? "")
    const password = String(fd.get("password") ?? "")
    const confirmPassword = String(fd.get("confirmPassword") ?? "")

    if (password !== confirmPassword) {
      setError("Пароли не совпадают")
      return
    }

    try {
      await registerUser({ email, password, name, surname })
      const token = await loginUser(email, password)
      setToken(token.access_token)
      navigate("/")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка регистрации")
    }
  }

  return (
    <AuthLayout
      title="Create Account"
      subtitle="Join the pose recognition platform"
      footer={
        <div className={styles.muted}>
          Already have an account?{" "}
          <Link to="/auth/sign-in" className={styles.link}>
            Sign In
          </Link>
        </div>
      }
    >
      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label className={styles.label}>Name</label>
          <input type="text" name="name" className={styles.input} required />
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Surname</label>
          <input type="text" name="surname" className={styles.input} required />
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Email</label>
          <input type="email" name="email" className={styles.input} required />
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Password</label>
          <input type="password" name="password" className={styles.input} required />
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Confirm Password</label>
          <input
            type="password"
            name="confirmPassword"
            className={styles.input}
            required
          />
        </div>

        {error && <p style={{ color: "red" }}>{error}</p>}

        <Button type="submit">Sign Up</Button>
      </form>
    </AuthLayout>
  )
}

export default SignUpPage
