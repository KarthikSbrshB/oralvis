import { useState } from 'react'
import axios from 'axios'
import { useNavigate, Link } from 'react-router-dom'
import '../styles/Register.css'

export default function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('patient')
  const [age, setAge] = useState('')
  const [gender, setGender] = useState('Male')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [focusInput, setFocusInput] = useState('')
  const navigate = useNavigate()

  const BACKEND_URL = import.meta.env.VITE_API_URL

  const handleSubmit = async e => {
    e.preventDefault()
    try {
      const res = await axios.post(`${BACKEND_URL}/auth/register`, {
        name,
        email,
        password,
        role,
        age,
        gender,
        phone
      })
      if (res.status === 201) navigate('/')
    } catch (err) {
      setError(err.response?.data?.message || 'Server error')
    }
  }

  return (
    <div className="register-container">
      <div className="register-logo">OralVis</div>
      <div className="register-card">
        {error && <p className="error">{error}</p>}
        <form onSubmit={handleSubmit} className="register-form">
          <input
            type="text"
            placeholder="Name"
            value={name}
            onChange={e => setName(e.target.value)}
            onFocus={() => setFocusInput('name')}
            onBlur={() => setFocusInput('')}
            className={focusInput === 'name' ? 'input-focus' : ''}
            required
          />
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            onFocus={() => setFocusInput('email')}
            onBlur={() => setFocusInput('')}
            className={focusInput === 'email' ? 'input-focus' : ''}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onFocus={() => setFocusInput('password')}
            onBlur={() => setFocusInput('')}
            className={focusInput === 'password' ? 'input-focus' : ''}
            required
          />
          <input
            type="number"
            placeholder="Age"
            value={age}
            onChange={e => setAge(e.target.value)}
            onFocus={() => setFocusInput('age')}
            onBlur={() => setFocusInput('')}
            className={focusInput === 'age' ? 'input-focus' : ''}
            required
          />
          <select
            value={gender}
            onChange={e => setGender(e.target.value)}
            className="role-select"
          >
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
          <input
            type="text"
            placeholder="Phone"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            onFocus={() => setFocusInput('phone')}
            onBlur={() => setFocusInput('')}
            className={focusInput === 'phone' ? 'input-focus' : ''}
            required
          />
          <select
            value={role}
            onChange={e => setRole(e.target.value)}
            className="role-select"
          >
            <option value="patient">Patient</option>
            <option value="admin">Admin</option>
          </select>
          <button type="submit" className="register-button">Register</button>
        </form>
        <p className="login-text">
          Already have an account? <Link to="/">Login here</Link>
        </p>
      </div>
    </div>
  )
}