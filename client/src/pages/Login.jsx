import { useState } from "react"
import { useNavigate, Link } from "react-router-dom"
import axios from "axios"
import "../styles/Login.css"

const API_BASE = import.meta.env.VITE_API_URL

export default function Login() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [focusInput, setFocusInput] = useState("")
  const navigate = useNavigate()

  const handleSubmit = async e => {
    e.preventDefault()
    try {
      const res = await axios.post(
        `${API_BASE}/auth/login`,
        { email, password },
        { withCredentials: true }
      )
      const { role } = res.data.user
      if (role === "patient") navigate("/patient/dashboard")
      else if (role === "admin") navigate("/admin/dashboard")
    } catch {
      setError("Invalid credentials")
    }
  }

  return (
    <div className="login-container">
      <div className="login-logo">OralVis</div>
      <div className="login-card">
        {error && <p className="error">{error}</p>}
        <form onSubmit={handleSubmit} className="login-form">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            onFocus={() => setFocusInput("email")}
            onBlur={() => setFocusInput("")}
            className={focusInput === "email" ? "input-focus" : ""}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onFocus={() => setFocusInput("password")}
            onBlur={() => setFocusInput("")}
            className={focusInput === "password" ? "input-focus" : ""}
            required
          />
          <button type="submit" className="login-button">Login</button>
        </form>
        <p className="register-text">
          Don't have an account? <Link to="/register">Register here</Link>
        </p>
      </div>
    </div>
  )
}