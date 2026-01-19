import { FormEvent, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import AuthLayout from "./AuthLayout"
import Button from "../../components/ui/Button"
import styles from "./AuthLayout.module.css"

import { loginUser, setToken } from "../../api/auth"

const SignInPage = () => {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    const fd = new FormData(event.currentTarget)
    const email = String(fd.get("email") ?? "")
    const password = String(fd.get("password") ?? "")

    try {
      const token = await loginUser(email, password)
      setToken(token.access_token)
      navigate("/")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка входа")
    }
  }

  return (
    <AuthLayout
      title="Pose Recognition"
      subtitle="Skeleton-based action detection"
      footer={
        <div className={styles.muted}>
          Don&apos;t have an account?{" "}
          <Link to="/auth/sign-up" className={styles.link}>
            Sign Up
          </Link>
        </div>
      }
    >
      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label className={styles.label}>Email</label>
          <input type="email" name="email" className={styles.input} required />
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Password</label>
          <input type="password" name="password" className={styles.input} required />
        </div>

        {error && <p style={{ color: "red" }}>{error}</p>}

        <Button type="submit">Sign In</Button>
      </form>
    </AuthLayout>
  )
}

export default SignInPage
